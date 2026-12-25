import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  type Material,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { makeRandom } from "@/lib/random";
import type { TreeKind } from "./layout";
import { asWritten } from "./paper";

/**
 * The parts of the world that are made rather than modelled: trees and grass
 * cut from the same card as the land, and the few instruments each place needs
 * to be what it says it is.
 */

/* ------------------------------------------------------------------ */
/* Cut from card                                                       */
/* ------------------------------------------------------------------ */

function withLightness(geometry: BufferGeometry, value: number) {
  const n = geometry.attributes.position.count;
  const uv = new Float32Array(n * 2).fill(value);
  geometry.setAttribute("uv", new BufferAttribute(uv, 2));
  return geometry;
}

/**
 * A tree the way a model-maker cuts one: discs threaded on a dowel.
 * One unit tall. `profile` gives the disc radius at each height, 0 to 1.
 */
function discTree(discs: number, from: number, profile: (t: number) => number, sides = 22) {
  const parts: BufferGeometry[] = [];
  const trunk = new CylinderGeometry(0.014, 0.018, 1, 6, 1, true);
  trunk.translate(0, 0.5, 0);
  parts.push(withLightness(trunk, 0.62));
  const thick = ((1 - from) / discs) * 0.42;
  for (let i = 0; i < discs; i++) {
    const t = i / (discs - 1);
    const disc = new CylinderGeometry(profile(t), profile(t), thick, sides, 1);
    // No underside is ever seen from a camera that only looks down.
    disc.translate(0, from + t * (1 - from - thick), 0);
    parts.push(withLightness(disc, 0.94 + t * 0.1));
  }
  return mergeGeometries(parts);
}

export const treeShapes = {
  fir: () => discTree(9, 0.14, (t) => 0.2 * Math.pow(1 - t, 0.85) + 0.012),
  poplar: () => discTree(12, 0.12, (t) => 0.115 * Math.sin(Math.PI * Math.pow(0.08 + t * 0.9, 0.8)) + 0.012),
  round: () => discTree(8, 0.36, (t) => 0.3 * Math.sqrt(Math.max(0, 1 - Math.pow(t * 1.9 - 0.95, 2))) + 0.015),
} satisfies Record<TreeKind, () => BufferGeometry>;

/** A tuft of cut grass, one unit tall, blades leaning out of one root. */
export function grassShape() {
  const rand = makeRandom(5);
  const position: number[] = [];
  const normal: number[] = [];
  const uv: number[] = [];
  const blades = 7;
  for (let i = 0; i < blades; i++) {
    const a = (i / blades) * Math.PI * 2 + rand() * 0.6;
    const lean = 0.18 + rand() * 0.3;
    const tall = 0.62 + rand() * 0.38;
    const w = 0.05 + rand() * 0.025;
    const dx = Math.cos(a);
    const dz = Math.sin(a);
    const root = 0.05;
    const mid: [number, number, number] = [dx * (root + lean * 0.35), tall * 0.55, dz * (root + lean * 0.35)];
    const tip: [number, number, number] = [dx * (root + lean), tall, dz * (root + lean)];
    const side: [number, number] = [-dz * w, dx * w];
    const quad: [number, number, number][] = [
      [dx * root - side[0], 0, dz * root - side[1]],
      [dx * root + side[0], 0, dz * root + side[1]],
      [mid[0] - side[0] * 0.8, mid[1], mid[2] - side[1] * 0.8],
      [mid[0] + side[0] * 0.8, mid[1], mid[2] + side[1] * 0.8],
      tip,
    ];
    for (const [p, q, r] of [[0, 1, 2], [1, 3, 2], [2, 3, 4]]) {
      for (const v of [quad[p], quad[q], quad[r]]) {
        position.push(...v);
        normal.push(dx * 0.35, 0.9, dz * 0.35);
        uv.push(0.74 + v[1] * 0.34, 0);
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(position), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(normal), 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  return g;
}

export interface Planting {
  x: number;
  y: number;
  z: number;
  /** Height in world units. */
  size: number;
  yaw: number;
  tint: string;
  /** How far the wind moves it. */
  bend: number;
}

export function plantOut(shape: BufferGeometry, material: Material, depth: Material, plants: Planting[]) {
  const mesh = new InstancedMesh(shape, material, plants.length);
  const tint = new Float32Array(plants.length * 3);
  const sway = new Float32Array(plants.length * 2);
  const m = new Matrix4();
  const q = new Quaternion();
  const up = new Vector3(0, 1, 0);
  plants.forEach((p, i) => {
    m.compose(new Vector3(p.x, p.y, p.z), q.setFromAxisAngle(up, p.yaw), new Vector3(p.size, p.size, p.size));
    mesh.setMatrixAt(i, m);
    const c = asWritten(p.tint);
    tint.set([c.r, c.g, c.b], i * 3);
    sway.set([p.yaw * 7, p.bend / Math.max(p.size, 0.1)], i * 2);
  });
  shape.setAttribute("aTint", new InstancedBufferAttribute(tint, 3));
  shape.setAttribute("aSway", new InstancedBufferAttribute(sway, 2));
  mesh.customDepthMaterial = depth;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.computeBoundingSphere();
  return mesh;
}

/* ------------------------------------------------------------------ */
/* Books                                                               */
/* ------------------------------------------------------------------ */

/** Cloth and leather, taken from the pile he is sitting on. */
export const CLOTH = ["#2f3b45", "#55562f", "#5a4031", "#6d4a35", "#3d4a3b", "#7a5a3c", "#444036"];

const paint = (geometry: BufferGeometry, colour: Color) => {
  const n = geometry.attributes.position.count;
  const data = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) data.set([colour.r, colour.g, colour.b], i * 3);
  geometry.setAttribute("color", new BufferAttribute(data, 3));
  geometry.deleteAttribute("uv");
  return geometry;
};

/** One closed book lying flat: two boards, a rounded spine, a block of pages set in from them. */
export function book(w: number, t: number, d: number, cloth: Color) {
  const board = t * 0.12;
  const page = new Color("#d9c9a4");
  const gilt = new Color("#a8853f");
  const parts = [
    paint(new BoxGeometry(w, board, d).translate(0, board / 2, 0), cloth),
    paint(new BoxGeometry(w, board, d).translate(0, t - board / 2, 0), cloth),
    paint(new BoxGeometry(w * 0.93, t - board * 2, d * 0.94).translate(w * 0.012, t / 2, 0), page),
  ];
  const spine = new CylinderGeometry(t / 2, t / 2, d, 10, 1, false, Math.PI, Math.PI);
  spine.rotateX(Math.PI / 2);
  spine.scale(0.42, 1, 1);
  spine.translate(-w / 2, t / 2, 0);
  parts.push(paint(spine, cloth));
  for (const at of [-0.34, 0.34]) {
    const band = new CylinderGeometry(t / 2 + 0.002, t / 2 + 0.002, d * 0.028, 10, 1, true, Math.PI, Math.PI);
    band.rotateX(Math.PI / 2);
    band.scale(0.44, 1, 1);
    band.translate(-w / 2, t / 2, d * at);
    parts.push(paint(band, gilt));
  }
  return mergeGeometries(parts);
}

/** A pile, bottom book first, each turned a little against the last. Returns its height. */
export function bookPile(count: number, width: number, seed: number) {
  const rand = makeRandom(seed);
  const parts: BufferGeometry[] = [];
  let y = 0;
  for (let i = 0; i < count; i++) {
    const w = width * (1 - i * 0.045) * (0.9 + rand() * 0.14);
    const d = w * (1.18 + rand() * 0.2);
    const t = width * (0.16 + rand() * 0.13);
    const g = book(w, t, d, new Color(CLOTH[Math.floor(rand() * CLOTH.length)]));
    g.rotateY((rand() - 0.5) * 0.7 + Math.PI / 2 + (rand() > 0.6 ? Math.PI : 0));
    g.translate((rand() - 0.5) * width * 0.08, y, (rand() - 0.5) * width * 0.08);
    parts.push(g);
    y += t;
  }
  return { geometry: mergeGeometries(parts), height: y };
}

/** Lying open, face up: two fans of pages that meet in the gutter, and one leaf that can turn. */
export function openBook(width: number, material: Material) {
  const page = new Color("#e6dabd");
  const cloth = new Color("#5a4031");
  const deep = width * 0.7;
  const parts: BufferGeometry[] = [paint(new BoxGeometry(width * 1.04, width * 0.02, width * 0.74).translate(0, width * 0.01, 0), cloth)];
  // Rises out of the gutter, then falls away to the fore-edge.
  const curve = (u: number) => Math.sin(Math.PI * Math.pow(u, 0.55)) * width * 0.055;
  for (const side of [-1, 1]) {
    const g = new BoxGeometry(width * 0.5, width * 0.05, deep, 9, 1, 1);
    g.translate(side * width * 0.25, width * 0.045, 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) > width * 0.045) p.setY(i, p.getY(i) + curve(Math.abs(p.getX(i)) / (width * 0.5)));
    }
    g.computeVertexNormals();
    parts.push(paint(g, page));
  }
  const block = mergeGeometries(parts);
  const root = new Group();
  root.add(new Mesh(block, material));

  const leafShape = paint(new PlaneGeometry(width * 0.49, deep * 0.98, 10, 1).rotateX(-Math.PI / 2).translate(width * 0.245, 0, 0), new Color("#efe5cc"));
  const flat = Float32Array.from(leafShape.attributes.position.array);
  const leaf = new Mesh(leafShape, material);
  leaf.position.y = width * 0.073;
  leaf.visible = false;
  root.add(leaf);

  /** `t` 0 to 1: from lying on the right to lying on the left, bowing as it goes over. */
  const turn = (t: number) => {
    leaf.visible = t > 0 && t < 1;
    if (!leaf.visible) return;
    const e = t * t * (3 - 2 * t);
    const p = leafShape.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = flat[i * 3] / (width * 0.49);
      // The free edge lags behind the bound one.
      const a = Math.PI * Math.max(0, Math.min(1, e * 1.25 - u * 0.25 * (1 - e)));
      p.setXYZ(i, Math.cos(a) * u * width * 0.49, Math.sin(a) * u * width * 0.49 + curve(u) * Math.abs(Math.cos(a)), flat[i * 3 + 2]);
    }
    p.needsUpdate = true;
    leafShape.computeVertexNormals();
  };
  return { root: cast(root), turn, geometries: [block, leafShape] };
}

/* ------------------------------------------------------------------ */
/* Brass, wood and glass                                               */
/* ------------------------------------------------------------------ */

export const brass = () => new MeshStandardMaterial({ color: "#a98138", metalness: 0.82, roughness: 0.36 });
export const timber = (color = "#6d5138") => new MeshStandardMaterial({ color, metalness: 0, roughness: 0.82 });
export const painted = () => new MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 0.8, side: DoubleSide });

const cast = <T extends Mesh | Group>(object: T): T => {
  object.traverse((o) => {
    if ((o as Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return object;
};

/**
 * An armillary sphere, for the top of the tower: the rings of the sky around a
 * small earth. `rings` is what turns.
 */
export function armillary(metal: Material) {
  const root = new Group();
  const stand = new Mesh(
    mergeGeometries([
      new CylinderGeometry(0.03, 0.09, 0.12, 14).translate(0, 0.06, 0),
      new CylinderGeometry(0.018, 0.018, 0.16, 8).translate(0, 0.18, 0),
      new TorusGeometry(0.3, 0.014, 8, 48).translate(0, 0.54, 0),
      new TorusGeometry(0.3, 0.02, 8, 48).rotateX(Math.PI / 2).translate(0, 0.54, 0),
    ]),
    metal,
  );
  root.add(stand);
  const rings = new Group();
  rings.position.y = 0.54;
  rings.rotation.set(0, 0, -0.41);
  const band = (r: number, tilt: number, y = 0) => new TorusGeometry(r, 0.011, 6, 44).rotateX(Math.PI / 2 + tilt).translate(0, y, 0);
  const spin = new Mesh(
    mergeGeometries([
      band(0.262, 0),
      band(0.262, 0.41),
      band(0.225, 0, 0.13),
      band(0.225, 0, -0.13),
      new TorusGeometry(0.262, 0.011, 6, 44),
      new TorusGeometry(0.262, 0.011, 6, 44).rotateY(Math.PI / 2),
      new CylinderGeometry(0.008, 0.008, 0.62, 6),
      new SphereGeometry(0.075, 18, 12),
    ]),
    metal,
  );
  rings.add(spin);
  root.add(rings);
  return { root: cast(root), spin };
}

/** A brass telescope on a wooden tripod. `tube` is hinged where it meets the stand. */
export function telescope(metal: Material, wood: Material) {
  const root = new Group();
  const legs: BufferGeometry[] = [];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    const leg = new CylinderGeometry(0.018, 0.024, 0.74, 7);
    leg.translate(0, -0.37, 0);
    leg.rotateX(0.36);
    leg.rotateY(a);
    leg.translate(0, 0.69, 0);
    legs.push(leg);
  }
  root.add(new Mesh(mergeGeometries(legs), wood));
  root.add(new Mesh(new SphereGeometry(0.045, 14, 10).translate(0, 0.7, 0), metal));
  const tube = new Group();
  tube.position.y = 0.76;
  const along = (g: BufferGeometry, z: number) => g.rotateX(Math.PI / 2).translate(0, 0, z);
  tube.add(
    new Mesh(
      mergeGeometries([
        along(new CylinderGeometry(0.066, 0.06, 0.44, 18), -0.2),
        along(new CylinderGeometry(0.078, 0.078, 0.05, 18), -0.43),
        along(new CylinderGeometry(0.046, 0.05, 0.28, 16), 0.15),
        along(new CylinderGeometry(0.056, 0.056, 0.03, 16), 0.02),
        along(new CylinderGeometry(0.034, 0.036, 0.16, 14), 0.36),
        along(new CylinderGeometry(0.042, 0.03, 0.04, 14), 0.45),
      ]),
      metal,
    ),
  );
  root.add(tube);
  return { root: cast(root), tube };
}

/** A post box. `flag` stands up when there is something to send. */
export function postBox() {
  const root = new Group();
  const wood = timber("#7b5f43");
  const post = new Mesh(new BoxGeometry(0.07, 0.62, 0.07).translate(0, 0.31, 0), wood);
  const shell = new MeshStandardMaterial({ color: "#4d5136", metalness: 0.15, roughness: 0.6 });
  const body = mergeGeometries([
    new BoxGeometry(0.22, 0.13, 0.36).translate(0, 0.685, 0),
    new CylinderGeometry(0.11, 0.11, 0.36, 20, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2).translate(0, 0.75, 0),
  ]);
  root.add(post, new Mesh(body, shell));
  const dark = new MeshStandardMaterial({ color: "#23240f", roughness: 1 });
  const red = new MeshStandardMaterial({ color: "#a1482f", roughness: 0.7 });
  const slot = new Mesh(new BoxGeometry(0.12, 0.014, 0.01).translate(0, 0.72, 0.182), dark);
  root.add(slot);
  const flag = new Group();
  flag.position.set(0.118, 0.68, -0.02);
  flag.add(
    new Mesh(
      mergeGeometries([
        new BoxGeometry(0.012, 0.22, 0.022).translate(0, 0.11, 0),
        new BoxGeometry(0.012, 0.075, 0.11).translate(0, 0.2, 0.055),
      ]),
      red,
    ),
  );
  root.add(flag);
  return { root: cast(root), flag, materials: [wood, shell, dark, red] };
}

/** A marker by the side of a path: a stick, and a strip of cloth that the wind has. */
export function pennant(wood: Material, dyed: Material) {
  const root = new Group();
  root.add(
    new Mesh(mergeGeometries([new CylinderGeometry(0.013, 0.017, 0.74, 7).translate(0, 0.37, 0), new SphereGeometry(0.024, 10, 8).translate(0, 0.745, 0)]), wood),
  );
  const length = 0.36;
  const strip = new PlaneGeometry(length, 0.2, 9, 2).translate(length / 2, 0, 0);
  const p = strip.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / length;
    p.setY(i, p.getY(i) * (1 - u * 0.94) - u * u * 0.03);
    p.setZ(i, Math.sin(u * 5.2) * 0.026 * u);
  }
  strip.computeVertexNormals();
  const flag = new Group();
  flag.position.y = 0.62;
  flag.add(new Mesh(strip, dyed));
  root.add(flag);
  return { root: cast(root), flag };
}

/** A hanging lantern whose light can be turned up. */
export function lantern(metal: Material) {
  const root = new Group();
  const frame = mergeGeometries([
    new CylinderGeometry(0.05, 0.06, 0.02, 10),
    new CylinderGeometry(0.02, 0.06, 0.05, 10).translate(0, 0.15, 0),
    new TorusGeometry(0.025, 0.006, 6, 14).translate(0, 0.195, 0),
    ...[0, 1, 2, 3].map((i) =>
      new BoxGeometry(0.007, 0.13, 0.007).translate(0.045 * Math.cos((i * Math.PI) / 2), 0.07, 0.045 * Math.sin((i * Math.PI) / 2)),
    ),
  ].map((g) => g.toNonIndexed()));
  root.add(new Mesh(frame, metal));
  const glow = new MeshStandardMaterial({ color: "#f3d9a0", emissive: "#ffb84d", emissiveIntensity: 0.5, roughness: 0.5 });
  root.add(new Mesh(new CylinderGeometry(0.033, 0.036, 0.11, 12).translate(0, 0.07, 0), glow));
  return { root: cast(root), glow };
}
