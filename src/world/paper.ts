import {
  CanvasTexture,
  Color,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RedFormat,
  RepeatWrapping,
  ShaderMaterial,
  UniformsLib,
  UniformsUtils,
  Vector2,
  Vector3,
  Vector4,
  type IUniform,
  type Texture,
} from "three";
import { makeRandom } from "@/lib/random";
import type { Point } from "./layout";
import { SHEET } from "./terrain";

/**
 * Card stock.
 *
 * The land, the trees and the page's own shadows are all drawn by one small
 * shader that works in the page's colours directly: a fully lit sheet comes out
 * as exactly the colour written here, with no light rig or tone curve between
 * the stylesheet and the scene. That is what lets the lowest sheet *be* the
 * page.
 */

/** Uniforms every paper material shares, so one assignment moves the world. */
export interface WorldUniforms {
  /** Centre x, z of what is being looked at, then the radii it fades between. */
  uFocus: IUniform<Vector4>;
  /** Stretches the focus sideways: 1 is a circle. */
  uFocusWide: IUniform<number>;
  /** 0 flat page, 1 fully risen. */
  uRise: IUniform<number>;
  /** x, z it rises from first, and how far away the last of it is. */
  uRiseFrom: IUniform<Vector3>;
  /** Middle of every place, and which one this view is of (-1 for all of them). */
  uHearts: IUniform<Vector2[]>;
  uHome: IUniform<number>;
  uGuests: IUniform<number>;
  /** x, z of the pointer on the ground, and how hard it brushes what grows there. */
  uBrush: IUniform<Vector3>;
  uTime: IUniform<number>;
  /** Depth from the camera where the haze begins and where it is total. */
  uHaze: IUniform<Vector2>;
  /** x, z, radius and strength of the light on whatever is pointed at. */
  uSpot: IUniform<Vector4>;
  uPage: IUniform<Color>;
  uShade: IUniform<Color>;
}

/** A colour the shader should print as written, with no working-space conversion. */
export const asWritten = (hex: string) => {
  const c = new Color();
  const n = parseInt(hex.slice(1), 16);
  c.r = ((n >> 16) & 255) / 255;
  c.g = ((n >> 8) & 255) / 255;
  c.b = (n & 255) / 255;
  return c;
};

/** Room for the middle of every place. */
const PLACES_MAX = 6;

export function makeWorldUniforms(): WorldUniforms {
  return {
    uFocus: { value: new Vector4(0, 0, 40, 50) },
    uFocusWide: { value: 1 },
    uRise: { value: 1 },
    uRiseFrom: { value: new Vector3(0, 2, 9) },
    uHearts: { value: Array.from({ length: PLACES_MAX }, () => new Vector2(99, 99)) },
    uHome: { value: -1 },
    uGuests: { value: 1 },
    uBrush: { value: new Vector3(0, 0, 0) },
    uTime: { value: 0 },
    uHaze: { value: new Vector2(18, 34) },
    uSpot: { value: new Vector4(0, 0, 1, 0) },
    uPage: { value: asWritten("#f9f6f1") },
    uShade: { value: asWritten("#7d6c53") },
  };
}

/**
 * How much of the land shows at a point: 1 in focus, 0 back in the page.
 * The same arithmetic as `shownAt` in the shader, for solid objects.
 */
export function shownAt(u: WorldUniforms, x: number, z: number): { land: number; size: number } {
  const f = u.uFocus.value;
  const d = Math.hypot((x - f.x) * u.uFocusWide.value, z - f.y);
  const s = Math.max(0, Math.min(1, (d - f.z) / (f.w - f.z)));
  const near = 1 - s * s * (3 - 2 * s);
  // Rises from one point outward, the way a pop-up book opens from its fold.
  const o = u.uRiseFrom.value;
  const away = Math.min(1, Math.hypot(x - o.x, z - o.y) / o.z);
  const r = Math.max(0, Math.min(1, u.uRise.value * 1.9 - away * 0.9));
  const up = 1 - Math.pow(1 - r, 3);
  // What stands there is either in the picture or not: only a thin rim of the
  // focus has anything half grown in it.
  const g = Math.max(0, Math.min(1, (near - 0.55) / 0.2)) * Math.max(0, Math.min(1, (up - 0.35) / 0.6));
  return { land: near * up, size: g * g * (3 - 2 * g) };
}

const SHOWN = /* glsl */ `
  uniform vec4 uFocus;
  uniform float uFocusWide;
  uniform float uRise;
  uniform vec3 uRiseFrom;
  float shownAt(vec2 p) {
    float near = 1.0 - smoothstep(uFocus.z, uFocus.w, length((p - uFocus.xy) * vec2(uFocusWide, 1.0)));
    float away = min(1.0, length(p - uRiseFrom.xy) / uRiseFrom.z);
    float r = clamp(uRise * 1.9 - away * 0.9, 0.0, 1.0);
    return near * (1.0 - pow(1.0 - r, 3.0));
  }
  float sizeAt(vec2 p) {
    float near = 1.0 - smoothstep(uFocus.z, uFocus.w, length((p - uFocus.xy) * vec2(uFocusWide, 1.0)));
    float away = min(1.0, length(p - uRiseFrom.xy) / uRiseFrom.z);
    float up = 1.0 - pow(1.0 - clamp(uRise * 1.9 - away * 0.9, 0.0, 1.0), 3.0);
    float g = clamp((near - 0.55) / 0.2, 0.0, 1.0) * clamp((up - 0.35) / 0.6, 0.0, 1.0);
    return g * g * (3.0 - 2.0 * g);
  }
`;

const VERTEX = /* glsl */ `
  #include <common>
  #include <shadowmap_pars_vertex>
  ${SHOWN}
  uniform float uTime;
  varying vec3 vWorld;
  varying vec3 vNormalW;
  varying float vShown;
  varying float vDepth;

  #ifdef LAND
    attribute vec3 aLand;
    varying vec3 vLand;
  #endif
  #ifdef LINES
    varying float vLine;
  #endif
  #ifdef PLANT
    uniform vec3 uBrush;
    attribute vec3 aTint;
    /* x: sway phase, y: how far it bends */
    attribute vec2 aSway;
    varying vec3 vTint;
  #endif

  void main() {
    vec3 transformedNormal = normalMatrix * normal;
    vNormalW = normal;

    #ifdef LAND
      vShown = shownAt(position.xz);
      vec3 p = vec3(position.x, position.y * ${SHEET.toFixed(4)} * vShown, position.z);
      vLand = aLand;
    #elif defined(LINES)
      /* The contours as a map draws them: flat on the page wherever the land is
         not standing up, and fading out some way past the edge of it. */
      vShown = shownAt(position.xz);
      vec3 p = vec3(position.x, 0.004, position.z);
      float d = length((position.xz - uFocus.xy) * vec2(uFocusWide, 1.0));
      vLine = (1.0 - smoothstep(0.0, 0.42, vShown)) * (1.0 - smoothstep(uFocus.w * 0.95, uFocus.w * 1.9, d));
    #else
      vec3 p = position;
      vShown = shownAt(position.xz);
    #endif

    #ifdef PLANT
      vec4 root = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      vShown = shownAt(root.xz);
      float grown = sizeAt(root.xz);
      vNormalW = normalize(mat3(instanceMatrix) * normal);
      transformedNormal = normalMatrix * vNormalW;
      vec3 q = (instanceMatrix * vec4(p, 1.0)).xyz - root.xyz;
      float up = max(q.y, 0.0);
      float wind = sin(uTime * 0.8 + aSway.x + root.x * 0.6) + 0.4 * sin(uTime * 1.9 + aSway.x * 2.0);
      q.x += wind * aSway.y * up * up;
      /* Parts around the pointer, as grass does around a hand. */
      vec2 off = root.xz - uBrush.xy;
      float near = exp(-dot(off, off) * 2.2) * uBrush.z;
      q.xz += normalize(off + vec2(0.001)) * near * up * min(0.55, aSway.y * 6.0);
      q *= grown;
      p = root.xyz + q;
      p.y -= root.y * (1.0 - vShown);
      /* uv.x carries how light this part of the plant is against the rest. */
      vTint = aTint * uv.x;
    #endif

    vec4 worldPosition = modelMatrix * vec4(p, 1.0);
    vWorld = worldPosition.xyz;
    vec4 mvPosition = viewMatrix * worldPosition;
    vDepth = -mvPosition.z;
    gl_Position = projectionMatrix * mvPosition;
    #include <shadowmap_vertex>
  }
`;

const FRAGMENT = /* glsl */ `
  #include <common>
  #include <bsdfs>
  #include <lights_pars_begin>
  #include <shadowmap_pars_fragment>
  #include <shadowmask_pars_fragment>
  uniform vec3 uPage;
  uniform vec3 uShade;
  uniform vec2 uHaze;
  uniform vec4 uSpot;
  uniform vec4 uFocus;
  uniform float uFocusWide;
  uniform float uTime;
  uniform sampler2D uGrain;
  varying vec3 vWorld;
  varying vec3 vNormalW;
  varying float vShown;
  varying float vDepth;

  #ifdef LAND
    uniform vec3 uRamp[RAMP];
    varying vec3 vLand;
  #endif
  #if defined(LAND) || defined(PAGE)
    uniform sampler2D uPaint;
    uniform vec4 uPaintBox;
    uniform vec3 uInk;
    uniform vec3 uWater;
    uniform vec2 uHearts[${PLACES_MAX}];
    uniform float uHome;
    uniform float uGuests;
    /* What stands elsewhere is put away in a close-up, and its shade with it. */
    float footing(vec2 p) {
      if (uGuests > 0.99) return 1.0;
      float mine = 99.0;
      float other = 99.0;
      for (int i = 0; i < ${PLACES_MAX}; i++) {
        float d = distance(p, uHearts[i]);
        if (float(i) == uHome) mine = d;
        else other = min(other, d);
      }
      return max(uGuests, step(mine, other));
    }
  #endif
  #ifdef PLANT
    varying vec3 vTint;
  #endif

  #ifdef LINES
    varying float vLine;
    uniform vec3 uInk;
    uniform float uLine;
  #endif

  void main() {
    #ifdef LINES
      gl_FragColor = vec4(uInk, vLine * uLine * (1.0 - smoothstep(uHaze.x, uHaze.y, vDepth)));
      return;
    #endif
    float shadow = 1.0 - getShadowMask();
    float grain = texture2D(uGrain, vWorld.xz * 0.55 + vWorld.y * 0.31).r - 0.5;
    grain += (texture2D(uGrain, vWorld.zx * 2.7 - vWorld.y).r - 0.5) * 0.7;

    /* How dark it is here, 0 to 1. Everything that darkens adds to this one
       number, so overlapping shadows deepen instead of muddying. */
    float dark = shadow * 0.46;
    vec3 colour;
    float alpha = 1.0;

    #if defined(LAND) || defined(PAGE)
      vec4 paint = texture2D(uPaint, (vWorld.xz - uPaintBox.xy) * uPaintBox.zw);
    #endif

    #ifdef PAGE
      dark += paint.g * 0.42 * footing(vWorld.xz);
      float shown = smoothstep(0.02, 0.5, vShown);
      /* The page only carries shadow: it has no colour of its own to add. */
      colour = uShade;
      alpha = clamp(dark, 0.0, 1.0) * shown;
      /* Water is the page, tinted, in the bed the stream was cut down to. */
      float wave = sin((vWorld.z * 5.0 + sin(vWorld.x * 3.0) * 1.2) - uTime * 0.55);
      float line = smoothstep(0.93, 1.0, wave) * smoothstep(0.25, 0.8, paint.b);
      vec3 water = mix(uWater, uPage, line * 0.55 + grain * 0.1);
      water = mix(water, uShade, clamp(dark * 0.9, 0.0, 1.0));
      float wet = smoothstep(0.04, 0.5, paint.b) * smoothstep(0.0, 0.95, vShown);
      /* Before the land has risen this is a printed map: the path and the river
         are already on it. */
      float beyond = length((vWorld.xz - uFocus.xy) * vec2(uFocusWide, 1.0));
      float print = uGuests * (1.0 - smoothstep(0.0, 0.6, vShown)) * (1.0 - smoothstep(uFocus.w * 0.9, uFocus.w * 1.4, beyond));
      wet = max(wet, smoothstep(0.3, 0.6, paint.b) * print * 0.55);
      float path = paint.r * max(0.5 * shown, 0.42 * print);
      colour = mix(colour, water, clamp(wet / max(alpha, 0.001), 0.0, 1.0));
      alpha = max(alpha, wet);
      colour = mix(colour, uInk, clamp(path / max(alpha, 0.001), 0.0, 1.0) * (1.0 - wet * 0.8));
      alpha = max(alpha, path);
    #endif

    #ifdef LAND
      int sheet = int(clamp(vLand.x - 0.5, 0.0, float(RAMP - 1)));
      vec3 card = uRamp[sheet];
      if (vLand.y < 0.5) {
        colour = card * (1.0 + grain * 0.055);
        /* The next sheet up keeps some light off this one. */
        dark += exp(-vLand.z / 0.06) * 0.26 + exp(-vLand.z / 0.28) * 0.1;
        dark += paint.g * 0.42 * footing(vWorld.xz);
        colour = mix(colour, uInk, paint.r * 0.55);
      } else {
        /* The cut edge: the core of the card is paler than its face. */
        float up = vLand.y - 1.0;
        colour = mix(card, vec3(1.0, 0.985, 0.95), 0.42) * (1.0 + grain * 0.04);
        float facing = dot(normalize(vNormalW), normalize(vec3(-0.75, 0.0, 0.66)));
        dark += 0.17 - facing * 0.12 + (1.0 - up) * 0.1;
      }
      float lit = uSpot.w * (1.0 - smoothstep(uSpot.z * 0.35, uSpot.z, distance(vWorld.xz, uSpot.xy)));
      colour = mix(colour, vec3(1.0, 0.985, 0.93), lit * 0.34);
      colour = mix(colour, uShade, clamp(dark, 0.0, 0.85));
      alpha = smoothstep(0.0, 0.3, vShown);
      colour = mix(uPage, colour, smoothstep(0.05, 0.75, vShown));
    #endif

    #ifdef PLANT
      vec3 n = normalize(vNormalW);
      float facing = dot(n, normalize(vec3(-0.62, 0.62, 0.42)));
      colour = vTint * (1.0 + grain * 0.07);
      colour = mix(colour, vec3(1.0, 0.985, 0.93), max(facing, 0.0) * 0.2);
      dark += (0.5 - 0.5 * facing) * 0.42;
      colour = mix(colour, uShade * 0.8, clamp(dark, 0.0, 0.85));
    #endif

    /* Distance hands everything back to the page. */
    colour = mix(colour, uPage, smoothstep(uHaze.x, uHaze.y, vDepth));
    gl_FragColor = vec4(colour, alpha);
  }
`;

/** Fibre: a small tile of soft noise, drawn once and used by every sheet. */
let grainTile: DataTexture | null = null;
function grain() {
  if (grainTile) return grainTile;
  const size = 256;
  const rand = makeRandom(77);
  let field = Float32Array.from({ length: size * size }, () => rand());
  // Blurred along one direction more than the other: paper has a grain.
  const blur = (dx: number, dy: number, reach: number) => {
    const next = new Float32Array(size * size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        let sum = 0;
        for (let k = -reach; k <= reach; k++) {
          sum += field[((y + dy * k + size) % size) * size + ((x + dx * k + size) % size)];
        }
        next[y * size + x] = sum / (reach * 2 + 1);
      }
    }
    field = next;
  };
  blur(1, 0, 3);
  blur(0, 1, 1);
  let low = 1;
  let high = 0;
  for (const v of field) {
    if (v < low) low = v;
    if (v > high) high = v;
  }
  const bytes = Uint8Array.from(field, (v) => ((v - low) / (high - low)) * 255);
  grainTile = new DataTexture(bytes, size, size, RedFormat);
  grainTile.wrapS = grainTile.wrapT = RepeatWrapping;
  grainTile.magFilter = LinearFilter;
  grainTile.minFilter = LinearMipmapLinearFilter;
  grainTile.generateMipmaps = true;
  grainTile.anisotropy = 4;
  grainTile.needsUpdate = true;
  return grainTile;
}

export type PaperKind = "LAND" | "PAGE" | "PLANT" | "LINES";

/** Marks painted onto the ground: see `paintGround`. */
export interface Paint {
  texture: Texture;
  /** x0, z0, 1 / width, 1 / depth of the world rectangle it covers. */
  box: Vector4;
}

export function paperMaterial(kind: PaperKind, world: WorldUniforms, options: { ramp?: string[]; paint?: Paint; line?: number } = {}) {
  const ramp = options.ramp ?? ["#ffffff"];
  const material = new ShaderMaterial({
    defines: { [kind]: "", RAMP: ramp.length },
    uniforms: {
      ...UniformsUtils.clone(UniformsLib.lights),
      ...world,
      uGrain: { value: grain() },
      uRamp: { value: ramp.map(asWritten) },
      uPaint: { value: options.paint?.texture ?? null },
      uPaintBox: { value: options.paint?.box ?? new Vector4(0, 0, 1, 1) },
      uInk: { value: asWritten("#6a5840") },
      uWater: { value: asWritten("#c9d2cc") },
      uLine: { value: options.line ?? 0.34 },
    },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    lights: true,
    transparent: kind !== "PLANT",
    // Laid on the page, not standing on it.
    depthWrite: kind === "LAND" || kind === "PLANT",
  });
  return material;
}

/**
 * The same shape, for the shadow pass. The shadow map keeps depth only, so this
 * has nothing to say about colour — it just has to move the way the land does.
 */
export function paperDepthMaterial(kind: PaperKind, world: WorldUniforms) {
  return new ShaderMaterial({
    defines: { [kind]: "" },
    uniforms: { ...world } as unknown as Record<string, IUniform>,
    vertexShader: VERTEX.replace("#include <shadowmap_pars_vertex>", "").replace("#include <shadowmap_vertex>", ""),
    fragmentShader: /* glsl */ `
      varying float vShown;
      void main() {
        if (vShown < 0.36) discard;
        gl_FragColor = vec4(1.0);
      }
    `,
  });
}

/* ------------------------------------------------------------------ */
/* Painting the ground                                                 */
/* ------------------------------------------------------------------ */

export interface GroundMarks {
  bounds: { x0: number; x1: number; z0: number; z1: number };
  /** Walked paths, drawn the way a map draws them. */
  trails: readonly (readonly Point[])[];
  stream?: { path: readonly Point[]; width: number };
  /** Where something stands: soft dark ground under it. */
  feet: { x: number; z: number; rx: number; rz: number; turn?: number; depth?: number }[];
}

/**
 * Everything drawn *on* the ground, in one texture: red for the trail, green
 * for the dark under things that stand there, blue for water.
 */
export function paintGround(marks: GroundMarks, pixels = 2048): Paint {
  const { x0, x1, z0, z1 } = marks.bounds;
  const scale = pixels / (x1 - x0);
  const canvas = document.createElement("canvas");
  canvas.width = pixels;
  canvas.height = Math.round((z1 - z0) * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  // Channels never overwrite one another.
  ctx.globalCompositeOperation = "lighter";
  ctx.setTransform(scale, 0, 0, scale, -x0 * scale, -z0 * scale);

  const trace = (path: readonly Point[]) => {
    ctx.beginPath();
    path.forEach(([x, z], i) => (i ? ctx.lineTo(x, z) : ctx.moveTo(x, z)));
  };

  for (const foot of marks.feet) {
    ctx.save();
    ctx.translate(foot.x, foot.z);
    ctx.rotate(-(foot.turn ?? 0));
    ctx.scale(foot.rx, foot.rz);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    const d = foot.depth ?? 1;
    g.addColorStop(0, `rgba(0,255,0,${d})`);
    g.addColorStop(0.45, `rgba(0,255,0,${d * 0.72})`);
    g.addColorStop(0.75, `rgba(0,255,0,${d * 0.24})`);
    g.addColorStop(1, "rgba(0,255,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (marks.stream) {
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgb(0,0,255)";
    ctx.lineWidth = marks.stream.width * 1.7;
    // It runs out onto the page and is gone, instead of stopping at an edge.
    const run = ctx.createLinearGradient(0, z1 - 2.6, 0, z1 - 0.2);
    run.addColorStop(0, "rgb(0,0,255)");
    run.addColorStop(1, "rgb(0,0,0)");
    ctx.strokeStyle = run;
    trace(marks.stream.path);
    ctx.stroke();
  }

  ctx.lineCap = "round";
  ctx.lineWidth = 0.034;
  ctx.setLineDash([0.1, 0.105]);
  ctx.strokeStyle = "rgb(255,0,0)";
  for (const trail of marks.trails) {
    trace(trail);
    ctx.stroke();
  }

  const texture = new CanvasTexture(canvas);
  texture.flipY = false;
  texture.anisotropy = 8;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  return { texture, box: new Vector4(x0, z0, 1 / (x1 - x0), 1 / (z1 - z0)) };
}
