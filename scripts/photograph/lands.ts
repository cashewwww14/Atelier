import type { WorldLayout } from "../../src/world/layout";

/**
 * A patch of ground for each project to stand on.
 *
 * Cut from the same card as the rest of the world and lit by the same sun, but
 * never drawn in the browser: `photograph-world.mjs` takes one picture of each.
 * The project's own screen stands at the middle of it, leaning back a little,
 * so that it casts a real shadow and has real grass in front of its foot.
 */
export interface Land {
  /** Shape of the screen that stands on it, and how tall that is in the world. */
  board: { ratio: number; height: number };
  /** What the picture takes in, in world units: this wide, this far above the top of the screen and below its foot. */
  frame: { width: number; above: number; below: number };
  /** The part of it that shows, where the usual ellipse would leave something out. */
  focus?: { z: number; inner: number; outer: number; wide: number };
  ground: Ground;
}

/** What makes one patch of land different from the next. */
export type Ground = Pick<WorldLayout, "country" | "groves" | "loose"> & Partial<Pick<WorldLayout, "stream" | "seed" | "tufts">>;

const BROWSER = 1280 / 800;
const PHONE = 740 / 1510;
/** Applications come on paper. */
const PAPER = 300 / 392;

export const hill = (x: number, z: number, rx: number, rz: number, h: number, flat = 0, turn = 0) => ({ x, z, rx, rz, h, flat, turn });
const plain = { board: { ratio: BROWSER, height: 2.7 }, frame: { width: 7.4, above: 0.12, below: 1.16 } };

/** What every screen stands on: a wide low sheet and a terrace on top of it. */
const floor = (terrace = 3.5) => [hill(0, 0.1, 3.75, 1.95, 1.7, 0.84), hill(0, 0.05, 2.95, 1.2, terrace, 0.74)];

/** Grass at the foot of the screen, unevenly, so that it looks planted there and not placed. */
export const foot = (half: number, seed: number, z = 0.17): [number, number][] =>
  Array.from({ length: Math.round(half * 4.5) }, (_, i, all = Math.round(half * 4.5)) => {
    const jitter = Math.sin(seed * 12.9 + i * 78.2);
    return [-half + ((i + 0.5 + jitter * 0.45) / all) * half * 2, z + Math.abs(jitter) * 0.12];
  });

/** One tree at each of these spots, instead of a wood. */
export const rank = (kind: "fir" | "poplar" | "round", size: number, spots: [number, number][]) =>
  spots.map(([x, z]) => ({ x, z, r: [0.01, 0.01] as const, n: 1, kinds: [kind], size: [size, size] as const }));

export const LANDS: Record<string, Land> = {
  // The largest: hills behind, a stream coming down between them.
  hero: {
    board: { ratio: BROWSER, height: 3.1 },
    frame: { width: 8.3, above: 0.22, below: 1.3 },
    focus: { z: -0.9, inner: 3.1, outer: 3.95, wide: 0.98 },
    ground: {
      seed: 11,
      tufts: foot(2.4, 1),
      country: [hill(0.1, 0.1, 4.3, 2.3, 1.7, 0.82), hill(0, 0.05, 3.4, 1.3, 3.5, 0.74), hill(-3.0, -2.9, 2.6, 1.8, 10.5, 0.12, 0.2), hill(2.5, -3.3, 2.9, 1.9, 13.5, 0.1, -0.2)],
      stream: { width: 0.3, path: [[0.2, -4.4], [-0.5, -2.6], [-1.9, -1.55], [-3.6, -0.7], [-4.3, 0.9], [-5.2, 2.2]] },
      groves: [
        { x: 3.2, z: 0.12, r: [0.4, 0.34], n: 4, kinds: ["fir"], size: [1.1, 2.0] },
        { x: 3.3, z: -1.6, r: [0.5, 0.4], n: 3, kinds: ["fir"], size: [1.1, 1.7] },
        { x: -2.75, z: -1.9, r: [0.6, 0.35], n: 4, kinds: ["fir", "poplar"], size: [1, 1.6] },
      ],
      loose: [
        { model: "fence", x: -3.1, z: 0.72, yaw: 0.5, size: 1.05 },
        { model: "daisy", x: -2.42, z: 1.12, yaw: 0.2, size: 0.72 },
        { model: "forgetmenot", x: 2.28, z: 1.3, yaw: 0.5, size: 0.52 },
        { model: "harebell", x: 2.78, z: 0.98, yaw: 2.2, size: 1.05 },
      ],
    },
  },
  // Gold ones, for money.
  moment: {
    board: { ratio: PHONE, height: 3.3 },
    frame: { width: 6.3, above: 0.12, below: 1.24 },
    focus: { z: -0.3, inner: 2.2, outer: 2.85, wide: 0.86 },
    ground: {
      seed: 3,
      tufts: foot(0.8, 3),
      country: [hill(0, 0.1, 3.0, 1.95, 1.7, 0.84), hill(0, 0.05, 1.95, 1.2, 4.6, 0.62), hill(-2.0, -1.7, 1.7, 1.2, 7.5, 0.2)],
      groves: [
        { x: -1.75, z: -0.75, r: [0.5, 0.35], n: 4, kinds: ["poplar"], size: [1.2, 2.0] },
        ...rank("round", 1.75, [[2.15, 0.12]]),
        ...rank("round", 1.25, [[1.62, 0.42]]),
      ],
      loose: [
        { model: "buttercup", x: -1.12, z: 0.72, yaw: 0.3, size: 0.78 },
        { model: "buttercup", x: 1.12, z: 0.95, yaw: 2.2, size: 0.62 },
        { model: "daisy", x: 1.8, z: 1.1, yaw: 1.2, size: 0.6 },
      ],
    },
  },
  // Trees that stand where they are told.
  edisiplin: {
    ...plain,
    ground: {
      seed: 5,
      tufts: foot(2.1, 5),
      country: floor(4.5),
      groves: [...rank("fir", 1.7, [[-2.5, -0.42], [2.5, 0.12]]), ...rank("fir", 1.35, [[-2.86, -0.12], [2.84, 0.32]]), ...rank("fir", 1.0, [[-3.1, 0.2], [3.06, 0.55]])],
      loose: [
        { model: "cornflower", x: -2.2, z: 0.95, yaw: 0.4, size: 0.72 },
        { model: "cornflower", x: 2.2, z: 0.95, yaw: 1.9, size: 0.72 },
      ],
    },
  },
  // Hills of uneven height, like bars that have stopped mid-song. And bells.
  moditium: {
    ...plain,
    ground: {
      seed: 8,
      tufts: foot(2.1, 8),
      country: [...floor(), hill(-3.0, -1.4, 0.95, 0.9, 8.5, 0.3), hill(-1.7, -1.9, 0.9, 0.9, 13.5, 0.3), hill(1.8, -1.9, 0.9, 0.9, 9.5, 0.3), hill(3.05, -1.4, 0.95, 0.9, 14.5, 0.3)],
      groves: rank("round", 1.4, [[2.85, 0.3]]),
      loose: [
        { model: "harebell", x: -2.5, z: 0.72, yaw: 0.3, size: 1.2 },
        { model: "harebell", x: 2.3, z: 0.98, yaw: 2.6, size: 0.95 },
      ],
    },
  },
  // Three sheets off the top of the stack.
  "cv-analyzer": {
    board: { ratio: PAPER, height: 3.1 },
    frame: { width: 6.7, above: 0.12, below: 1.18 },
    focus: { z: -0.3, inner: 2.3, outer: 3.0, wide: 0.84 },
    ground: {
      seed: 14,
      tufts: foot(1.15, 14),
      country: [hill(0, 0.1, 3.3, 1.95, 1.7, 0.84), hill(0, 0.05, 2.3, 1.2, 3.6, 0.68), hill(-2.3, -1.6, 1.6, 1.1, 5.5, 0.3)],
      groves: [
        { x: -2.05, z: -0.55, r: [0.5, 0.5], n: 5, kinds: ["poplar"], size: [1.3, 2.1] },
        ...rank("poplar", 1.6, [[2.05, 0.0]]),
        ...rank("poplar", 1.15, [[2.4, 0.28]]),
      ],
      loose: [
        { model: "forgetmenot", x: -1.5, z: 0.95, yaw: 0.4, size: 0.62 },
        { model: "fence", x: 1.95, z: 0.92, yaw: -0.5, size: 0.95 },
      ],
    },
  },
  // Steps going up to the right, which is what everyone hopes a chart will do.
  kpi: {
    ...plain,
    ground: {
      seed: 21,
      tufts: foot(2.1, 21),
      country: [...floor(), hill(-3.05, -0.5, 0.62, 0.55, 4.6, 0.62), hill(-2.3, -1.0, 0.62, 0.55, 8.6, 0.62), hill(2.28, -0.42, 0.42, 0.42, 9.6, 0.62), hill(2.8, -0.2, 0.4, 0.4, 14.6, 0.62)],
      groves: rank("fir", 0.8, [[-3.05, -0.5], [-2.3, -1.0]]),
      loose: [
        { model: "buttercup", x: 2.2, z: 1.0, yaw: 0.3, size: 0.62 },
        { model: "daisy", x: -2.35, z: 0.9, yaw: 1.2, size: 0.62 },
      ],
    },
  },
  // Bare on purpose.
  "floor-socket": {
    ...plain,
    ground: {
      seed: 34,
      tufts: foot(2.1, 34),
      country: floor(3),
      groves: rank("round", 1.8, [[2.56, -0.22]]),
      loose: [{ model: "cornflower", x: -2.35, z: 0.9, yaw: 0.9, size: 0.82 }],
    },
  },
  // The first one: everything on it is still small.
  "news-portal": {
    ...plain,
    ground: {
      seed: 2,
      tufts: foot(2.1, 2),
      country: [...floor(), hill(-2.6, -1.4, 1.7, 1.1, 5.5, 0.3)],
      groves: [
        { x: -2.75, z: -0.7, r: [0.5, 0.45], n: 6, kinds: ["fir", "poplar"], size: [0.45, 0.8] },
        { x: 2.9, z: 0.2, r: [0.3, 0.22], n: 3, kinds: ["fir"], size: [0.4, 0.75] },
      ],
      loose: [
        { model: "signpost", x: 2.45, z: 0.82, yaw: -0.3, size: 0.95 },
        { model: "daisy", x: -2.3, z: 0.95, yaw: 0.2, size: 0.62 },
      ],
    },
  },
};
