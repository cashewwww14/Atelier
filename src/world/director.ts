import { Color, DoubleSide, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, Vector4, type Object3D, type Texture, type WebGLRenderer, type WebGLRenderTarget } from "three";
import type { World } from "./build";
import { compiled } from "./shade";
import { distanceOf, FOV, type View, type Window } from "./view";

/**
 * Who is looking at the world, from where, and how they get there.
 *
 * Every box on the page the world should show through is a *sight*: a key and
 * the view that box asks for. The director keeps one camera per sight. When a
 * page changes, the camera that was showing the old one is handed to the new
 * one and travels, so nothing is ever swapped: the hub closes in on a place,
 * and one place becomes the next by crossing the land between them.
 */

export interface Sight {
  key: string;
  /** Where in the world it is, so a camera already there can be recognised. */
  place: string;
  view: View;
  /** Off the screen: keep the camera, draw nothing. */
  hidden?: boolean;
  /** What the view was measured from. A new one means the box moved, not the page. */
  source?: unknown;
  /** How briskly to take up a change of source, where that is an occasion. */
  pace?: number;
}

const FIELDS = ["tx", "ty", "tz", "azimuth", "elevation", "scale", "cx", "cy", "fx", "fz", "inner", "outer", "wide", "rise", "guests"] as const;
const SCALE = FIELDS.indexOf("scale");
const RISE = FIELDS.indexOf("rise");
const N = FIELDS.length;

/** How briskly a camera closes on where it should be. */
const PACE = 3.9;

const read = (v: View) => FIELDS.map((f) => (f === "scale" ? Math.log(v.scale) : v[f]));

class Camera {
  /** What is left between here and there, and how fast it is closing. */
  private rest = new Float64Array(N);
  private speed = new Float64Array(N);
  private pace = PACE;
  private trip = 0;
  /** Where it set out from, until it arrives. */
  before: { place: string; left: number } | null = null;
  private last: number[];
  private source: unknown;
  /** Off the screen at the last step, so nobody saw where it was. */
  private away = false;
  /** How long nobody has asked for it. */
  private idle = 0;
  readonly view: View;

  constructor(
    public key: string,
    public place: string,
    target: View,
  ) {
    this.last = read(target);
    this.view = { ...target };
  }

  static for(sight: Sight, calm: boolean) {
    const camera = new Camera(sight.key, sight.place, sight.view);
    camera.source = sight.source;
    if (!calm) camera.grow();
    return camera;
  }

  /** Starts from nothing: the land comes up out of the page. */
  grow() {
    this.rest.fill(0);
    this.speed.fill(0);
    this.rest[RISE] = -1;
    this.trip = 0;
    this.before = null;
  }

  /** Same camera, new errand. */
  handTo(sight: Sight) {
    const now = this.last.map((v, i) => v + this.rest[i]);
    const next = read(sight.view);
    for (let i = 0; i < N; i++) this.rest[i] = now[i] - next[i];
    this.pace = PACE;
    this.trip = Math.hypot(this.rest[0], this.rest[2]);
    this.before = this.place === sight.place ? null : { place: this.place, left: 1 };
    this.key = sight.key;
    this.place = sight.place;
    this.last = next;
    this.source = sight.source;
  }

  step(sight: Sight | null, dt: number, calm: boolean) {
    if (sight) {
      const next = read(sight.view);
      if (sight.source !== this.source) {
        // The box itself was swapped for another: take up the difference, or
        // start again if the old one was out of sight.
        if (this.away) this.grow();
        else for (let i = 0; i < N; i++) this.rest[i] += this.last[i] - next[i];
        this.pace = sight.pace ?? PACE;
        this.source = sight.source;
      }
      this.last = next;
      this.away = sight.hidden ?? false;
      this.idle = 0;
    }
    if (calm) {
      this.rest.fill(0);
      this.speed.fill(0);
    } else {
      // Critically damped, solved exactly, so a slow frame cannot overshoot.
      const { pace } = this;
      const decay = Math.exp(-pace * dt);
      for (let i = 0; i < N; i++) {
        const k = (this.speed[i] + pace * this.rest[i]) * dt;
        this.rest[i] = (this.rest[i] + k) * decay;
        this.speed[i] = (this.speed[i] - pace * k) * decay;
      }
    }
    const v = this.view;
    FIELDS.forEach((f, i) => (v[f] = this.last[i] + this.rest[i]));
    v.scale = Math.exp(v.scale);

    // Crossing the country, it stands back and more of the land comes up.
    if (this.trip > 0.5) {
      const left = Math.hypot(this.rest[0], this.rest[2]) / this.trip;
      const arc = Math.sin(Math.PI * Math.min(1, Math.max(0, left))) * Math.min(1, this.trip / 6);
      v.scale *= 1 - arc * 0.24;
      v.inner += arc * 2.2;
      v.outer += arc * 3;
      // Whatever it passes on the way stands up to be passed.
      v.guests = Math.max(v.guests, Math.min(1, arc * 1.5));
      if (this.before) this.before.left = Math.min(1, left);
      if (left < 0.01) {
        this.trip = 0;
        this.before = null;
      }
    } else this.before = null;
    return v;
  }

  /**
   * Nobody is looking through it any more: let the land go back down. It waits
   * a moment first, because a page can let go of a box just before the next
   * one asks for the camera that was behind it.
   */
  fold(dt: number, calm: boolean) {
    this.idle += dt;
    if (this.idle > 0.12 && this.last[RISE] !== 0) {
      this.rest[RISE] += this.last[RISE];
      this.last[RISE] = 0;
    }
    this.step(null, this.last[RISE] === 0 ? dt * 1.7 : dt, calm);
    return this.away || this.view.rise < 0.02;
  }

  /** Out of sight when it was let go, so there is nothing to follow. */
  get lost() {
    return this.away;
  }

  get settled() {
    return Math.abs(this.rest[RISE]) < 0.004 && Math.abs(this.rest[SCALE]) < 0.002 && Math.hypot(this.rest[0], this.rest[2]) < 0.004;
  }
}

/** Where the light comes from, as an offset from whatever it falls on. */
const SUN = { x: -7, y: 8.4, z: 4.4 } as const;

/** New things drawn out of sight in one frame. */
const FEW = 2;
/** Frames to wait for a shader. After that it is asked for, whatever that takes. */
const LONG = 500;

export class Director {
  readonly camera = new PerspectiveCamera(FOV, 1, 0.3, 60);
  /** What brass and marble reflect. */
  readonly environment: Texture;
  private readonly room: WebGLRenderTarget;
  private cameras = new Map<string, Camera>();
  private readonly win: Window = { width: 1, height: 1 };
  private shadowFor = "";
  private shadowAge = 0;
  private shadowRevision = -1;
  private blank = false;
  /** What the card has been told is coming, and the shapes and materials it has drawn. */
  private readonly announced = new WeakSet<Object3D>();
  private readonly drawn = new WeakSet<object>();
  /** Frames in a row in which there was nothing to do but wait for shaders. */
  private waited = 0;

  constructor(
    private readonly world: World,
    private readonly gl: WebGLRenderer,
    options: { shadow: number },
  ) {
    const { shadow } = world.light;
    shadow.mapSize.set(options.shadow, options.shadow);
    shadow.radius = options.shadow > 1500 ? 3.2 : 2.2;
    shadow.normalBias = 0.02;
    shadow.bias = -0.0004;
    shadow.autoUpdate = false;
    shadow.camera.near = 0.1;
    shadow.camera.far = 34;
    this.room = studio(gl);
    world.scene.environment = this.environment = this.room.texture;
    world.scene.environmentIntensity = 0.55;
  }

  dispose() {
    this.room.dispose();
  }

  /** The camera a key is being shown through, for whoever has to follow it. */
  viewOf(key: string) {
    return this.cameras.get(key)?.view;
  }

  /** Moves every camera on, and hands them over where the page has changed. */
  direct(sights: readonly Sight[], win: Window, dt: number, calm: boolean) {
    Object.assign(this.win, win);
    const wanted = new Map(sights.map((s) => [s.key, s]));
    const idle = [...this.cameras.values()].filter((c) => !wanted.has(c.key));

    for (const sight of sights) {
      if (this.cameras.has(sight.key)) continue;
      // Best is one already looking at the same place; otherwise the main one.
      const from = idle.find((c) => c.place === sight.place) ?? (sight.key.startsWith("next:") || sight.key.startsWith("prop:") ? undefined : idle.find((c) => c.key === "hub" || c.key.startsWith("hero:")));
      if (from && !sight.hidden && !from.lost) {
        idle.splice(idle.indexOf(from), 1);
        this.cameras.delete(from.key);
        from.handTo(sight);
        this.cameras.set(sight.key, from);
        continue;
      }
      this.cameras.set(sight.key, Camera.for(sight, calm));
    }

    for (const [key, camera] of this.cameras) {
      const sight = wanted.get(key);
      if (sight) camera.step(sight, dt, calm);
      else if (camera.fold(dt, calm)) this.cameras.delete(key);
    }
  }

  /**
   * Draws a little of what is new to the graphics card, where nobody sees it:
   * under the frame that is about to be drawn. Returns whether there is more.
   *
   * A card leaves most of the work a thing gives it until the first time it has
   * to draw it, and the page stands still while it catches up. All of it used to
   * be drawn for the first time in the second after the door was opened.
   */
  rehearse() {
    const { gl, world, announced, drawn } = this;
    if (!world.unseen.size) return false;
    const few: Object3D[] = [];
    const known: Object3D[] = [];
    for (const node of world.unseen) {
      if (!announced.has(node)) {
        announced.add(node);
        gl.compile(node, this.camera, world.scene);
      }
      // Shaders are made on the side. Drawing with one before it is done stops everything until it is.
      if (few.length === FEW || (this.waited < LONG && !compiled(gl, node))) continue;
      const parts: object[] = [];
      node.traverse((part) => {
        const { geometry, material } = part as Mesh;
        if (geometry) parts.push(geometry, material);
      });
      if (parts.every((part) => drawn.has(part))) known.push(node);
      else {
        few.push(node);
        for (const part of parts) drawn.add(part);
      }
    }
    if (!few.length && !known.length) {
      this.waited++;
      return true;
    }
    this.waited = 0;
    if (few.length) {
      const putBack = world.single(few);
      const whole = gl.getViewport(new Vector4());
      gl.setViewport(0, 0, 1, 1);
      world.light.shadow.needsUpdate = true;
      gl.render(world.scene, this.camera);
      gl.setViewport(whole);
      gl.clear();
      putBack();
      // The shadows are of these few now, and have to be thrown again.
      this.shadowFor = "";
    }
    world.admit([...known, ...few]);
    return world.unseen.size > 0;
  }

  /** Draws what each camera sees, over one another, on the one canvas. */
  draw(sights: readonly Sight[]) {
    const { gl, world, win } = this;
    const hidden = new Set(sights.filter((s) => s.hidden).map((s) => s.key));
    const seen = [...this.cameras].filter(([key]) => !hidden.has(key));
    // Nothing in view and nothing left over from the last frame: rest.
    if (!seen.length && this.blank) return 0;
    this.blank = !seen.length;
    gl.autoClear = false;
    gl.clear();
    let drawn = 0;
    for (const [key, camera] of seen) {
      if (drawn++) gl.clearDepth();
      const { view } = camera;
      world.dress(camera.place, camera.before, view, win);
      this.aim(view);
      this.shine(key, view, camera.settled);
      gl.render(world.scene, this.camera);
    }
    return drawn;
  }

  private aim(view: View) {
    const { camera, win } = this;
    const d = distanceOf(view, win);
    const flat = Math.cos(view.elevation) * d;
    camera.position.set(view.tx + Math.sin(view.azimuth) * flat, view.ty + Math.sin(view.elevation) * d, view.tz + Math.cos(view.azimuth) * flat);
    camera.lookAt(view.tx, view.ty, view.tz);
    camera.aspect = win.width / win.height;
    camera.near = Math.max(0.2, d * 0.12);
    camera.far = d + 24;
    camera.setViewOffset(win.width, win.height, win.width / 2 - view.cx, win.height / 2 - view.cy, win.width, win.height);
  }

  /** Points the sun's shadow at what is in view, and only as often as it shows. */
  private shine(key: string, view: View, settled: boolean) {
    const { light } = this.world;
    const { bounds } = this.world.layout;
    const whole = Math.min(view.outer * 1.15, Math.max(bounds.x1, bounds.z1));
    light.target.position.set(view.fx, 0, view.fz);
    light.position.set(view.fx + SUN.x, SUN.y, view.fz + SUN.z);
    light.target.updateMatrixWorld();
    light.updateMatrixWorld();

    const cam = light.shadow.camera;
    const tall = whole * (view.outer > 8 ? 0.72 : 0.92);
    if (cam.right !== whole || cam.top !== tall) {
      cam.left = -whole;
      cam.right = whole;
      cam.top = tall;
      cam.bottom = -tall;
      cam.updateProjectionMatrix();
    }
    // Wind is slow. Its shadows can be a few frames behind it.
    this.shadowAge++;
    const stale = this.shadowFor !== key || !settled || this.shadowAge >= 3 || this.shadowRevision !== this.world.revision;
    light.shadow.needsUpdate = stale;
    if (stale) {
      this.shadowFor = key;
      this.shadowAge = 0;
      this.shadowRevision = this.world.revision;
    }
  }
}

/** A white room with a window, for brass and marble to reflect. */
function studio(gl: WebGLRenderer) {
  const room = new Scene();
  room.background = new Color("#d9d3c6");
  const pane = new PlaneGeometry(12, 9);
  const panel = (colour: string, strength: number, at: [number, number, number]) => {
    const mesh = new Mesh(pane, new MeshBasicMaterial({ color: new Color(colour).multiplyScalar(strength), side: DoubleSide }));
    mesh.position.set(...at);
    mesh.lookAt(0, 0, 0);
    room.add(mesh);
    return mesh.material;
  };
  const light = [panel("#ffffff", 3, [-5, 6, 7]), panel("#e6eef5", 1.2, [7, 2, 5])];
  const pmrem = new PMREMGenerator(gl);
  const seen = pmrem.fromScene(room, 0.04);
  for (const made of [pmrem, pane, ...light]) made.dispose();
  return seen;
}
