import type { Shot, View, Window } from "./view";
import { project } from "./view";

/**
 * Where everything stands.
 *
 * A *place* is one location with its own pieces around it, written relative to
 * its middle. A *layout* says where the places go and what lies between them.
 * There are two layouts, because a portrait screen is not a narrow landscape
 * one: it gets the same four places climbing a hillside instead of standing
 * along a valley.
 */

export type ModelKey =
  | "totem"
  | "bench"
  | "bust"
  | "gate"
  | "cabin"
  | "well"
  | "bridge"
  | "fence"
  | "rune"
  | "signpost"
  | "tools"
  | "harebell"
  | "daisy"
  | "cornflower"
  | "buttercup"
  | "forgetmenot";

export const FLOWERS: ReadonlySet<ModelKey> = new Set(["harebell", "daisy", "cornflower", "buttercup", "forgetmenot"]);
/** Modelled with the earth still on its roots: how much of its height belongs under the ground. */
export const ROOTS: Partial<Record<ModelKey, number>> = { buttercup: 0.09, forgetmenot: 0.2 };

export type TreeKind = "fir" | "poplar" | "round";
export type Point = readonly [x: number, z: number];

export interface Piece {
  model: ModelKey;
  x: number;
  z: number;
  yaw?: number;
  /** Longest side, in world units. */
  size: number;
  /** Raised above the ground it stands on. */
  lift?: number;
  /** Left out on the hillside, where the name of the place goes instead. */
  wide?: boolean;
}

/** A hill or terrace. `h` is in sheets; `flat` is the share of the radius that is level. */
export interface Bump {
  x: number;
  z: number;
  rx: number;
  rz: number;
  h: number;
  flat?: number;
  turn?: number;
}

export interface Grove {
  x: number;
  z: number;
  /** Radii of the ellipse the trees are scattered over. */
  r: readonly [number, number];
  n: number;
  kinds: readonly TreeKind[];
  size: readonly [number, number];
  /** Not on the hillside, where a name is printed instead. */
  wide?: boolean;
}

export type PlaceId = "about" | "work" | "craft" | "contact" | "figure" | "signpost" | "tools";

/** A pile of the books that need no download. */
export interface Books {
  x: number;
  z: number;
  count: number;
  width: number;
  seed: number;
}

/** Relative to the middle of the library. The first pile is what the bust stands on. */
export const BOOKS: Books[] = [
  { x: 0, z: 0, count: 3, width: 0.62, seed: 3 },
  { x: -0.86, z: -0.12, count: 7, width: 0.4, seed: 5 },
  { x: 0.84, z: 0.22, count: 4, width: 0.4, seed: 8 },
];
export const OPEN_BOOK = { x: -0.12, z: 0.82, yaw: 0.25, width: 0.56 };

export interface Place {
  /** Terraces it stands on. */
  bumps: Bump[];
  pieces: Piece[];
  /** Trees that belong to it rather than to the country around. */
  groves?: Grove[];
  /** How a page shows it. Missing for places that are only ever seen from the hub. */
  shot?: Shot;
}

const hill = (x: number, z: number, rx: number, rz: number, h: number, flat = 0, turn = 0): Bump => ({ x, z, rx, rz, h, flat, turn });

export const PLACES: Record<PlaceId, Place> = {
  about: {
    bumps: [hill(0, 0, 2.7, 2.3, 7.5, 0.36, 0.2)],
    pieces: [
      { model: "totem", x: 0, z: 0, yaw: 0.5, size: 2.05 },
      { model: "rune", x: -1.2, z: 1.9, yaw: 0.45, size: 1.05 },
      { model: "harebell", x: -0.45, z: 3.05, yaw: 0.2, size: 0.95 },
      { model: "daisy", x: 0.2, z: 3.45, yaw: -0.3, size: 0.6, wide: true },
      { model: "buttercup", x: 1.35, z: 1.5, yaw: 1.2, size: 0.5 },
    ],
    groves: [
      { x: -1.75, z: -1.0, r: [0.9, 0.8], n: 6, kinds: ["fir", "poplar"], size: [1, 1.7] },
      { x: 0.9, z: -2.0, r: [0.9, 0.6], n: 6, kinds: ["fir"], size: [0.9, 1.5] },
    ],
    shot: { at: [0, 1.12, 0.6], azimuth: -0.12, elevation: 0.24, width: 3.9, height: 4.1, inner: 1.7, outer: 3.7, wide: 0.72 },
  },
  work: {
    bumps: [hill(0.05, 0, 2.3, 1.9, 3.5, 0.62), hill(-0.05, 2.45, 1.9, 1.35, 2.5, 0.62)],
    pieces: [
      { model: "cabin", x: 0, z: -0.05, yaw: 0.34, size: 2.6 },
      { model: "bench", x: -0.1, z: 2.5, yaw: 0.36, size: 1.6 },
      { model: "fence", x: -1.7, z: 2.35, yaw: 0.75, size: 0.95 },
      { model: "forgetmenot", x: 1.0, z: 3.55, yaw: 0.4, size: 0.46, wide: true },
    ],
    groves: [{ x: -0.6, z: -2.1, r: [1.5, 0.6], n: 8, kinds: ["fir"], size: [1.1, 1.8], wide: true }],
    shot: { at: [-0.05, 0.56, 1.1], azimuth: 0.1, elevation: 0.3, width: 3.5, height: 3.12, inner: 1.9, outer: 3.8, wide: 0.74 },
  },
  craft: {
    bumps: [hill(0, 0.1, 1.75, 1.5, 3.5, 0.55, -0.2)],
    pieces: [
      { model: "bust", x: 0, z: 0, yaw: -0.3, size: 1.25, lift: 0.373 },
      { model: "cornflower", x: 0.62, z: 1.22, yaw: 0.4, size: 0.62 },
      { model: "buttercup", x: -0.92, z: 1.0, yaw: 0, size: 0.55 },
    ],
    groves: [{ x: -0.7, z: -2.6, r: [0.9, 0.6], n: 5, kinds: ["poplar", "fir"], size: [0.9, 1.5], wide: true }],
    shot: { at: [0, 0.72, 0.2], azimuth: -0.12, elevation: 0.27, width: 2.75, height: 2.5, inner: 1.35, outer: 2.9, wide: 0.74 },
  },
  contact: {
    bumps: [hill(0, 0, 2.1, 1.9, 3.5, 0.55), hill(0.55, 2.0, 1.7, 1.2, 1.9, 0.5)],
    pieces: [
      { model: "gate", x: 0, z: 0, yaw: -0.42, size: 1.95 },
      { model: "bridge", x: -1.25, z: 1.3, yaw: 1.12, size: 1.3 },
      { model: "fence", x: 1.3, z: 1.45, yaw: -0.8, size: 1 },
      { model: "daisy", x: 0.35, z: 2.6, yaw: 0.6, size: 0.66, wide: true },
      { model: "harebell", x: 1.05, z: 2.45, yaw: 3.2, size: 0.95 },
    ],
    groves: [
      { x: 0.6, z: -2.4, r: [1.4, 0.7], n: 9, kinds: ["fir", "round"], size: [1, 1.8] },
      { x: 2.3, z: -0.6, r: [0.6, 0.8], n: 5, kinds: ["fir"], size: [0.9, 1.5] },
    ],
    shot: { at: [-0.2, 0.62, 0.55], azimuth: -0.14, elevation: 0.27, width: 3.8, height: 2.85, inner: 1.9, outer: 3.7, wide: 0.74 },
  },
  figure: {
    bumps: [hill(0, -0.2, 1.65, 1.25, 2.5, 0.6)],
    pieces: [],
  },
  signpost: {
    bumps: [],
    pieces: [{ model: "signpost", x: 0, z: 0, yaw: -0.2, size: 0.85 }],
    shot: { at: [0, 0.45, 0], azimuth: -0.1, elevation: 0.2, width: 1.3, height: 1.25, inner: 0.7, outer: 1.7, wide: 0.7 },
  },
  // Off the map: laid out flat on the page and photographed on its own.
  tools: {
    bumps: [],
    pieces: [{ model: "tools", x: 0, z: 0, size: 3 }],
    shot: { at: [0, 0.77, 0], azimuth: 0, elevation: 0.02, width: 3.1, height: 1.6, inner: 4, outer: 5 },
  },
};

/** Beside the tower, relative to the middle of its hill. */
export const TELESCOPE = { x: -0.92, z: 0.62, yaw: 2.35 };
/** Where he sits on his own page. */
export const FIGURE_AT_TOWER = { x: 1.0, z: 1.95, height: 2.1 };

/** The middle of each place, a little in front of what stands there. */
export const HEARTS: readonly (readonly [PlaceId, number, number])[] = [
  ["about", 0.1, 0.5],
  ["work", -0.05, 1.1],
  ["craft", 0, 0.2],
  ["contact", -0.1, 0.55],
  ["figure", 0, -0.1],
  ["signpost", 0, 0],
];

/** The stone on the tower hill has a page of its own to appear on. */
export const RUNE_SHOT: Shot = { at: [-1.2, 0.42, 2.0], azimuth: -0.2, elevation: 0.22, width: 1.75, height: 1.4, inner: 0.5, outer: 1.08, wide: 0.86 };

/** Walking from place to place: whatever is within a few steps of the path. */
export const WALK_SHOT: Shot = { at: [0, 1.05, 0], azimuth: 0, elevation: 0.44, width: 5.1, height: 5, inner: 1.4, outer: 2.9, wide: 0.94 };

/** Where a place has been put, and how large it is there. */
export interface Spot {
  x: number;
  z: number;
  s: number;
}
const spot = (x: number, z: number, s = 1): Spot => ({ x, z, s });

export interface WorldLayout {
  bounds: { x0: number; x1: number; z0: number; z1: number };
  seed: number;
  /** Portrait: some of the pieces give way to the names. */
  tall?: boolean;
  places: Record<PlaceId, Spot>;
  country: Bump[];
  stream: { path: Point[]; width: number };
  trails: Point[][];
  /** The way through it that the About page takes, from the tower back to where it began. */
  walk: Point[];
  groves: Grove[];
  /** Pieces that belong to nobody: a well, the flowers near the glass. */
  loose: (Piece & { near?: boolean })[];
  /** Where grass is wanted in particular. */
  tufts?: Point[];
  figure: { height: number };
  /**
   * Foot of each place, where its name belongs. With `row`, the names keep to
   * one line under the land and a thread runs up to that point instead.
   */
  signs: Record<"about" | "work" | "craft" | "contact", { x: number; z: number; row?: boolean }>;
  camera: {
    target: readonly [x: number, y: number, z: number];
    elevation: number;
    /** World width and height that must always be in frame. */
    width: number;
    height: number;
    /** z of the land's front edge; it is held clear of the labels below it. */
    front: number;
    /** The furthest height that has to stay clear of the words above it. */
    peak: { y: number; z: number };
    /** Where distance starts to tell, and where it wins, past the middle. */
    haze: readonly [near: number, far: number];
  };
}

export const WIDE: WorldLayout = {
  bounds: { x0: -11, x1: 11, z0: -11, z1: 6 },
  seed: 41,
  places: {
    about: spot(-4.78, -1.75),
    work: spot(-2.3, -1.3),
    craft: spot(2.25, 0.62),
    contact: spot(5.0, -1.0),
    figure: spot(0, 2.0),
    signpost: spot(1.12, 3.02),
    tools: spot(60, 0),
  },
  country: [
    hill(0, -0.9, 8.6, 4.9, 1.5, 0.74),
    hill(-7.9, -6.4, 4.2, 3.2, 14.5, 0.1, 0.3),
    hill(-3.0, -8.2, 4.8, 2.7, 18.5, 0.08, -0.1),
    hill(1.7, -7.4, 3.8, 2.6, 11.5, 0.1),
    hill(6.2, -8.0, 4.6, 2.9, 17.5, 0.08, 0.2),
    hill(9.4, -5.4, 3.4, 2.8, 11.5, 0.1),
  ],
  stream: {
    width: 0.44,
    path: [
      [3.4, -10.5],
      [2.4, -6.0],
      [3.4, -3.6],
      [3.05, -1.9],
      [3.8, -0.5],
      [3.95, 0.8],
      [4.05, 2.0],
      [5.1, 2.95],
      [6.6, 3.55],
      [8.4, 5.2],
    ],
  },
  trails: [
    [[0.3, 6.6], [0.5, 5.0], [0.3, 3.75], [-0.7, 3.3], [-1.9, 2.75], [-3.0, 2.2], [-3.9, 1.6], [-4.55, 0.7], [-4.78, -0.4], [-4.78, -1.1]],
    [[0.3, 3.75], [1.2, 3.55], [1.95, 2.8], [2.25, 2.1], [2.2, 1.5]],
    [[2.25, 2.1], [2.95, 1.2], [3.75, 0.38], [4.4, -0.1], [4.9, -0.6], [5.35, -1.5], [6.3, -2.5], [7.3, -3.6]],
  ],
  walk: [[-4.78, -1.1], [-4.78, -0.4], [-4.55, 0.7], [-3.9, 1.6], [-3.0, 2.2], [-1.9, 2.75], [-0.7, 3.3], [0.3, 3.75], [1.2, 3.55], [1.95, 2.8], [2.25, 2.1], [2.95, 1.2], [3.75, 0.38], [4.4, -0.1], [4.9, -0.6]],
  groves: [
    { x: -7.3, z: -2.2, r: [0.9, 1.3], n: 8, kinds: ["fir", "poplar"], size: [0.9, 1.7] },
    { x: 0.1, z: -3.5, r: [1.3, 0.8], n: 9, kinds: ["round", "poplar"], size: [0.8, 1.4] },
    { x: 7.9, z: -2.4, r: [0.8, 1.2], n: 7, kinds: ["fir"], size: [0.9, 1.5] },
    // A few on the far ridges, only to say how far away they are.
    { x: -3.4, z: -7.6, r: [2.6, 0.9], n: 12, kinds: ["fir"], size: [0.4, 0.65] },
    { x: 6.0, z: -7.3, r: [2.6, 0.9], n: 12, kinds: ["fir"], size: [0.4, 0.65] },
  ],
  loose: [
    { model: "well", x: 0.98, z: -1.7, yaw: -0.3, size: 1.15 },
    { model: "harebell", x: -4.42, z: 5.0, yaw: 0.6, size: 1.5, lift: -0.74, near: true },
    { model: "daisy", x: -3.98, z: 5.2, yaw: 0.2, size: 0.85, lift: -0.62, near: true },
  ],
  figure: { height: 2.75 },
  signs: {
    about: { x: 0, z: 4.35, row: true },
    work: { x: 0, z: 4.45, row: true },
    craft: { x: 0, z: 2.6, row: true },
    contact: { x: 0, z: 3.3, row: true },
  },
  camera: { target: [0, 1.02, 0], elevation: 0.27, width: 12.1, height: 7.3, front: 3.6, peak: { y: 1.6, z: -8.2 }, haze: [1.6, 13] },
};

/**
 * Portrait. The same four places climb a hillside: the tower and the gate at
 * the top, the workshop and the library at the foot of it, him in between.
 */
export const TALL: WorldLayout = {
  bounds: { x0: -7, x1: 7, z0: -15, z1: 8 },
  seed: 23,
  tall: true,
  places: {
    about: spot(-1.72, -5.5, 0.92),
    work: spot(-1.55, 1.9, 0.8),
    craft: spot(1.72, 2.95, 0.94),
    contact: spot(1.75, -4.9, 0.84),
    figure: spot(-0.05, 0.35),
    signpost: spot(0.28, 4.35, 0.9),
    tools: spot(60, 0),
  },
  country: [
    hill(0, -1.2, 6.4, 7.6, 1.5, 0.78),
    hill(0.3, -5.4, 5.6, 4.0, 2.5, 0.7),
    hill(-4.6, -10.6, 3.6, 3.2, 13.5, 0.1, 0.3),
    hill(-0.9, -12.2, 3.2, 2.6, 15.5, 0.08),
    hill(3.1, -10.8, 3.4, 2.8, 15.5, 0.08, 0.2),
    hill(6.2, -8.6, 2.6, 2.8, 9.5, 0.1),
  ],
  stream: {
    width: 0.4,
    path: [
      [1.6, -14.5],
      [0.7, -9.6],
      [0.35, -7.2],
      [0.3, -5.2],
      [0.72, -3.8],
      [1.2, -2.3],
      [2.6, -1.1],
      [4.2, -0.5],
      [5.8, 0.6],
      [8, 1.2],
    ],
  },
  trails: [
    [[-0.05, 8.4], [0.05, 6.4], [-0.1, 5.1], [-0.55, 4.4], [-1.0, 3.6]],
    [[-0.1, 5.1], [0.7, 4.85], [1.35, 4.2], [1.7, 3.7]],
    [[-0.3, 4.75], [-0.35, 3.0], [-0.55, 1.75], [-0.95, 0.4], [-1.05, -1.0], [-1.5, -2.4], [-1.72, -3.6], [-1.72, -4.7]],
    [[-1.05, -1.0], [-0.5, -2.4], [0.1, -3.4], [0.72, -3.82], [1.3, -4.2], [1.7, -4.7], [2.1, -5.8], [2.8, -7.4]],
  ],
  walk: [[-1.72, -4.7], [-1.72, -3.6], [-1.5, -2.4], [-1.05, -1.0], [-0.95, 0.4], [-0.55, 1.75], [-0.35, 3.0], [-0.3, 4.75], [-0.1, 5.1], [0.7, 4.85], [1.35, 4.2], [1.7, 3.7]],
  groves: [
    { x: -4.6, z: -4.6, r: [1.1, 2.6], n: 14, kinds: ["fir", "poplar"], size: [0.8, 1.5] },
    { x: 4.7, z: -4.0, r: [1.0, 2.2], n: 12, kinds: ["fir", "round"], size: [0.8, 1.5] },
    { x: -4.7, z: 1.8, r: [0.9, 1.9], n: 9, kinds: ["round", "poplar"], size: [0.7, 1.2] },
    { x: 4.8, z: 2.6, r: [0.8, 1.6], n: 8, kinds: ["fir", "poplar"], size: [0.7, 1.2] },
    { x: 0.1, z: -8.6, r: [1.6, 0.7], n: 8, kinds: ["fir"], size: [0.7, 1.2] },
    // Between the names, not behind them.
    { x: 0.62, z: 0.2, r: [0.35, 0.8], n: 4, kinds: ["fir", "poplar"], size: [0.7, 1.15] },
    { x: 3.0, z: 1.2, r: [0.5, 0.5], n: 3, kinds: ["fir"], size: [0.8, 1.1] },
    { x: -2.6, z: -10.8, r: [2.2, 0.9], n: 10, kinds: ["fir"], size: [0.4, 0.65] },
    { x: 3.2, z: -10.2, r: [1.8, 0.9], n: 9, kinds: ["fir"], size: [0.4, 0.65] },
  ],
  loose: [
    { model: "well", x: -3.35, z: -1.5, yaw: 0.35, size: 0.95 },
    { model: "daisy", x: -2.95, z: 0.1, yaw: 0.4, size: 0.5 },
  ],
  figure: { height: 2.35 },
  signs: {
    about: { x: 0.34, z: 2.05 },
    work: { x: 0, z: 3.7 },
    craft: { x: 0, z: 1.85 },
    contact: { x: 0.12, z: 2.45 },
  },
  camera: { target: [0, 1, 0], elevation: 0.46, width: 6.5, height: 13.2, front: 4.9, peak: { y: 1.7, z: -12.2 }, haze: [6, 16] },
};

/** Space kept under the land for the labels and the player, in pixels. */
export const LABEL_BAND = 168;
/** The least of it that puts the names of the wide map above the player. */
const ABOVE_PLAYER = 160;
/**
 * A window no taller than this cannot spare even that. There the names and the
 * player share one line, and the player is the small one: see `roomy` in the CSS.
 */
export const LOW = 600;

export const bandOf = (layout: WorldLayout, { height }: Window) =>
  Math.min(LABEL_BAND, Math.max(layout.tall || height <= LOW ? 0 : ABOVE_PLAYER, height * 0.21));

const between = (low: number, v: number, high: number) => Math.max(low, Math.min(high, v));

/** How high the land may reach. The same sums as the classes on the words in `Hub.tsx`. */
function ceiling(layout: WorldLayout, { width, height }: Window) {
  const pad = between(17.6, height * 0.029, 32);
  // Upright, it stays under the last of the words. Lying down, only treetops
  // stand in front of the name: the hills stop a hair above its baseline.
  if (layout.tall) return pad + 1.72 * Math.min(width * 0.174, height * 0.106) + 12 + 1.15 * between(16.8, width * 0.026, 24) + 6;
  return pad + 1.25 * between(16.8, width * 0.0135, 22.4) + 0.77 * Math.min(width * 0.097, height * 0.18);
}

/** The whole world, framed for a window. */
export function hubView(layout: WorldLayout, win: Window): View {
  const c = layout.camera;
  const view: View = {
    tx: c.target[0],
    ty: c.target[1],
    tz: c.target[2],
    azimuth: 0,
    elevation: c.elevation,
    scale: Math.min(win.width / c.width, win.height / c.height),
    cx: win.width / 2,
    cy: 0,
    fx: 0,
    fz: 0,
    inner: 40,
    outer: 50,
    wide: 1,
    rise: 1,
    guests: 1,
  };
  // Hung from its front edge, so what is below it never changes size.
  const foot = win.height - bandOf(layout, win);
  const front = () => project(view, win, 0, 0, c.front)[1];
  const room = foot - ceiling(layout, win);
  // A smaller picture is also seen from further off, hence more than once.
  for (let i = 0; i < 4; i++) {
    const used = front() - project(view, win, 0, c.peak.y, c.peak.z)[1];
    if (used > room) view.scale *= room / used;
  }
  view.cy = foot - front();
  return view;
}
