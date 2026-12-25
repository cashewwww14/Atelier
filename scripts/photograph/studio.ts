import {
  ACESFilmicToneMapping,
  BoxGeometry,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  PCFShadowMap,
  PlaneGeometry,
  TextureLoader,
  Vector3,
  WebGLRenderer,
  type Material,
  type Object3D,
  type ShaderMaterial,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { World } from "@/world/build";
import { Director, type Sight } from "@/world/director";
import { hubView, PLACES, RUNE_SHOT, TALL, WALK_SHOT, WIDE, type ModelKey, type PlaceId, type WorldLayout } from "@/world/layout";
import { book, brass, lantern, painted, telescope, timber } from "@/world/makers";
import { FIGURE_FILE, MODEL_FILES } from "@/world/models";
import { project, throughStage, type View } from "@/world/view";
import { LANDS, type Ground } from "./lands";
import { PILES } from "./piles";

/**
 * The darkroom: the site's own world, run in a browser that nobody is looking
 * at, so that pictures of it can be kept. Bundled and driven by
 * `photograph-world.mjs`; none of this is ever sent to a visitor.
 */

/** Drawn at twice the size and scaled down, for edges a live frame cannot afford. */
const FINE = 2;

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const loaded = new Map<ModelKey, Promise<Object3D>>();
const model = (key: ModelKey) => {
  let file = loaded.get(key);
  if (!file) loaded.set(key, (file = loader.loadAsync(MODEL_FILES[key]).then((gltf) => gltf.scene)));
  return file.then((scene) => scene.clone(true));
};

interface Set {
  gl: WebGLRenderer;
  world: World;
  director: Director;
  shoot: (sight: Sight) => string;
}

async function build(layout: WorldLayout, width: number, height: number, models: ModelKey[], figure: boolean): Promise<Set> {
  const gl = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  gl.setPixelRatio(FINE);
  gl.setSize(width, height);
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = PCFShadowMap;
  // The same curve the canvas in the app applies to brass, wood and marble.
  gl.toneMapping = ACESFilmicToneMapping;
  const world = new World(layout, { step: 0.05, grass: 1, line: 0.62, stops: 0 });
  const director = new Director(world, gl, { shadow: 4096 });
  for (const key of models) world.addModel(key, await model(key));
  if (figure) world.addFigure(await new TextureLoader().loadAsync(FIGURE_FILE));
  while (director.rehearse()) await new Promise(requestAnimationFrame);
  const win = { width, height };
  const shoot = (sight: Sight) => {
    director.direct([sight], win, 0, true);
    world.animate(0.016, 0, null, { x: 0, ground: null }, true);
    // Shadows are a few frames behind on purpose, so let them catch up.
    for (let i = 0; i < 4; i++) director.draw([sight]);
    return gl.domElement.toDataURL("image/png");
  };
  return { gl, world, director, shoot };
}

/** Everything the layouts themselves call for. */
const ALL = Object.keys(MODEL_FILES) as ModelKey[];

/* ------------------------------------------------------------------ */
/* The places, for browsers that cannot draw them                      */
/* ------------------------------------------------------------------ */

async function hub(which: "wide" | "tall", width: number, height: number) {
  const layout = which === "wide" ? WIDE : TALL;
  const set = await build(layout, width, height, ALL.filter((k) => k !== "tools"), true);
  return { png: set.shoot({ key: "hub", place: "hub", view: hubView(layout, { width, height }) }) };
}

async function place(id: string, width: number, height: number) {
  const set = await build(WIDE, width, height, ALL, true);
  const rect = { left: 0, top: 0, width, height };
  if (id === "walk") {
    const [x, z] = set.world.walkAt(0.5);
    const view = throughStage(WALK_SHOT, { x, z, s: 1 }, set.world.slopeAt(x, z), rect);
    return { png: set.shoot({ key: "prop:walk", place: "walk", view: { ...view, guests: 1 } }) };
  }
  const at = (id === "rune" ? "about" : id) as PlaceId;
  const spot = WIDE.places[at];
  const view = throughStage(id === "rune" ? RUNE_SHOT : PLACES[at].shot!, spot, set.world.groundAt(spot.x, spot.z), rect);
  // Inside the frame of a picture there is nowhere for the land to run out to.
  if (id !== "tools") Object.assign(view, { inner: view.inner * 0.86, outer: view.outer * 0.74, wide: 0.94 });
  return { png: set.shoot({ key: `hero:${id}`, place: at, view }) };
}

/* ------------------------------------------------------------------ */
/* The ground each project stands on                                   */
/* ------------------------------------------------------------------ */

/** How high the camera stands, which is also how far back a screen has to lean to face it. */
const RAISED = 0.27;

/** Pixels to a world unit. A project's own page shows its land close to this large on a sharp screen. */
const SCALE = 300;

/** A world with nothing in it but one patch of ground. */
const patch = (ground: Ground): WorldLayout => {
  const off = (i: number) => ({ x: 60 + i * 12, z: 0, s: 1 });
  return {
    ...WIDE,
    seed: 1,
    bounds: { x0: -5.6, x1: 5.6, z0: -5.4, z1: 3.4 },
    // Not part of the picture. The world still wants to know where they are.
    places: { about: off(0), work: off(1), craft: off(2), contact: off(3), figure: off(4), signpost: off(5), tools: off(6) },
    trails: [],
    stream: { width: 0.1, path: [[50, 0], [51, 0]] },
    ...ground,
    camera: { ...WIDE.camera, haze: [1.4, 9.5] },
  };
};

/** Leaves only what grows, so it can be laid over something else. */
function strip(world: World) {
  world.scene.traverse((o) => {
    const { defines } = ((o as Mesh).material ?? {}) as ShaderMaterial;
    if (defines && ("LAND" in defines || "PAGE" in defines || "LINES" in defines)) o.visible = false;
  });
}

/** Hides whatever is behind it without being seen. */
function wall(y: number, z: number) {
  const mesh = new Mesh(new PlaneGeometry(40, 40), new MeshBasicMaterial({ colorWrite: false }));
  mesh.position.set(0, y, z);
  mesh.renderOrder = -10;
  return mesh;
}

async function land(id: string) {
  const { board, frame, ground, focus } = LANDS[id];
  const width = Math.round(frame.width * SCALE);
  const height = Math.round((frame.above + board.height + frame.below) * SCALE);
  /** From the middle of the picture down to the foot of the screen. */
  const foot = (board.height + frame.above - frame.below) / 2;
  const layout = patch(ground);
  const { gl, world, shoot } = await build(layout, width, height, [...new Set(ground.loose.map((p) => p.model))], false);

  const w = board.height * board.ratio;
  const y = world.groundAt(0, 0.12);
  const view: View = {
    tx: 0,
    ty: y + foot * Math.cos(RAISED),
    tz: -foot * Math.sin(RAISED),
    azimuth: 0,
    elevation: RAISED,
    scale: SCALE,
    cx: width / 2,
    cy: height / 2,
    fx: 0,
    fz: focus?.z ?? -0.3,
    inner: focus?.inner ?? 2.5,
    outer: focus?.outer ?? 3.25,
    wide: focus?.wide ?? 0.8,
    rise: 1,
    guests: 1,
  };

  // Stands there for its shadow only: the real one is an image on the page.
  const screen = new Mesh(new BoxGeometry(w, board.height, 0.05).translate(0, board.height / 2, -0.025), new MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
  screen.position.y = y;
  screen.rotation.x = -RAISED;
  screen.castShadow = true;
  world.scene.add(screen);
  const sight: Sight = { key: "hub", place: "hub", view };
  const png = shoot(sight);

  // Then only what grows in front of it, to be laid back over the screen's foot.
  // The wall is upright and a little nearer than the screen, or blades growing
  // behind it would lean through and leave their tips floating.
  world.scene.add(wall(y, 0.06));
  strip(world);
  const front = shoot(sight);
  gl.dispose();

  return {
    png,
    front,
    /** Where the screen goes, in pixels of the picture. */
    board: { left: width / 2 - (w * SCALE) / 2, top: height / 2 + (foot - board.height) * SCALE, width: w * SCALE, height: board.height * SCALE },
  };
}

/* ------------------------------------------------------------------ */
/* The books on the Craft page                                         */
/* ------------------------------------------------------------------ */

/** Lower than for a screen, and a little to one side: the spines, and enough of the pages to see that they are books. */
const LOW = 0.19;
const ASIDE = -0.3;

/**
 * One pile, taken apart: the ground with everyone's shadow on it, each book by
 * itself, then the grass in front. The page puts it back together, so that one
 * book can be drawn out of it.
 */
async function pile(index: number) {
  const { books, ground, ornament, frame } = PILES[index];
  const tall = books.reduce((sum, b) => sum + b.thick, 0);
  const up = Math.cos(LOW);
  const width = Math.round(frame.width * SCALE);
  const height = Math.round(((tall + frame.above) * up + frame.below) * SCALE);
  const { gl, world, shoot } = await build(patch(ground), width, height, [...new Set(ground.loose.map((p) => p.model))], false);
  const y = world.groundAt(0, 0);
  const front = books[0].deep / 2;
  const view: View = {
    tx: frame.x,
    ty: y + (height / 2 / SCALE - frame.below) / up,
    tz: front,
    azimuth: ASIDE,
    elevation: LOW,
    scale: SCALE,
    cx: width / 2,
    cy: height / 2,
    fx: 0,
    fz: 0,
    inner: 1.5,
    outer: 2.1,
    wide: 0.9,
    rise: 1,
    guests: 1,
  };
  const sight: Sight = { key: "hub", place: "hub", view };
  const win = { width, height };

  const cloth = painted();
  const wood = timber("#5f4630");
  const metal = brass();
  const stack: Group[] = [];
  const titles: { x: number; y: number; width: number; height: number; slant: number }[] = [];
  let level = y;
  for (const b of books) {
    const group = new Group();
    const mesh = new Mesh(book(b.deep, b.thick, b.long, new Color(b.cloth)), cloth);
    mesh.castShadow = mesh.receiveShadow = true;
    // Spine to the front.
    mesh.rotation.y = Math.PI / 2;
    group.add(mesh);
    group.position.set(b.x, level, front - b.deep / 2 + b.z);
    group.rotation.y = b.yaw;
    group.updateMatrixWorld(true);
    world.scene.add(group);
    stack.push(group);
    const at = (along: number, high: number) => {
      const p = group.localToWorld(new Vector3(along * b.long, high * b.thick, b.deep / 2 + b.thick * 0.18));
      return project(view, win, p.x, p.y, p.z);
    };
    // The clear stretch between the two gilt bands.
    const [left, right, top, bottom] = [at(-0.315, 0.5), at(0.315, 0.5), at(0, 0.97), at(0, 0.03)];
    titles.push({
      x: (left[0] + right[0]) / 2,
      y: (left[1] + right[1]) / 2,
      width: Math.hypot(right[0] - left[0], right[1] - left[1]),
      height: bottom[1] - top[1],
      // Upright things stay upright, so on the page this is a slant and not a turn.
      slant: (Math.atan2(right[1] - left[1], right[0] - left[0]) * 180) / Math.PI,
    });
    level += b.thick;
  }
  const top = stack[stack.length - 1];
  const thick = books[books.length - 1].thick;
  if (ornament === "lantern") {
    const lamp = lantern(metal);
    lamp.glow.emissiveIntensity = 1.5;
    lamp.root.scale.setScalar(2.5);
    lamp.root.position.set(0.42, thick, 0.05);
    top.add(lamp.root);
  } else if (ornament === "telescope") {
    const scope = telescope(metal, wood);
    scope.root.scale.setScalar(0.82);
    scope.root.position.set(0.12, thick, -0.05);
    scope.root.rotation.y = 1.1;
    scope.tube.rotation.x = -0.45;
    top.add(scope.root);
  }

  // Someone who is not in the picture still throws a shadow into it.
  const own = new Map<Mesh, Material | Material[]>();
  const nobody = new MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  for (const group of stack)
    group.traverse((o) => {
      const mesh = o as Mesh;
      if (mesh.isMesh) own.set(mesh, mesh.material);
    });
  const only = (group: Group | null) => {
    for (const [mesh, material] of own) {
      let mine = false;
      for (let o: Object3D | null = mesh; o; o = o.parent) if (o === group) mine = true;
      mesh.material = mine ? material : nobody;
    }
  };

  only(null);
  const png = shoot(sight);
  const planted = world.scene.children.filter((o) => !stack.includes(o as Group) && !("isLight" in o));
  planted.forEach((o) => (o.visible = false));
  const pictures = stack.map((group) => {
    only(group);
    return shoot(sight);
  });
  planted.forEach((o) => (o.visible = true));
  only(null);
  world.scene.add(wall(y, front + 0.04));
  strip(world);
  const grass = shoot(sight);
  gl.dispose();
  return { png, books: books.map((b, i) => ({ id: b.id, png: pictures[i], title: titles[i] })), front: grass };
}

/* ------------------------------------------------------------------ */

Object.assign(window, { hub, place, land, pile, LANDS: Object.keys(LANDS), PILES: PILES.map((p) => p.id), ready: true });
