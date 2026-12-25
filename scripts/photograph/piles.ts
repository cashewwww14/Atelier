import { slug, STACK } from "../../src/data/craft";
import { makeRandom } from "../../src/lib/random";
import { CLOTH } from "../../src/world/makers";
import { foot, hill, rank, type Ground } from "./lands";

/**
 * The four piles of books on the Craft page.
 *
 * There is a book for everything in `profile.stack`, and how thick it is comes
 * from its `weight`, so a change there needs these pictures taken again:
 *
 *   node scripts/photograph-world.mjs piles
 */
interface Book {
  id: string;
  cloth: string;
  thick: number;
  /** Along the spine, and from the spine to the edge of the pages. */
  long: number;
  deep: number;
  x: number;
  z: number;
  yaw: number;
}

interface Pile {
  id: string;
  /** The heaviest at the bottom. */
  books: Book[];
  ground: Ground;
  ornament?: "lantern" | "telescope";
  /** World units: how wide, where its middle is, and what is above and below the pile. */
  frame: { width: number; x: number; above: number; below: number };
}

/** A thing used every day is nearly twice the book of one that was used once. */
const thick = (weight: number) => 0.335 + Math.max(0, (weight - 0.55) / 0.45) ** 1.4 * 0.25;

const mound = [hill(0, 0.1, 2.0, 1.6, 1.7, 0.78), hill(0, 0, 1.6, 1.15, 3.4, 0.72)];
/** At the corners only: in the middle it would grow up over the lowest title. */
const tufts = (seed: number) => foot(1.25, seed, 0.84).filter(([x]) => Math.abs(x) > 0.72);

/** What stands around each, in the order of the groups. */
const AROUND: Pick<Pile, "ornament" | "ground">[] = [
  // Something has to be up at two in the morning.
  {
    ornament: "lantern",
    ground: { seed: 3, country: mound, tufts: tufts(3), groves: [...rank("fir", 2.1, [[1.12, -0.85]]), ...rank("fir", 1.5, [[1.36, -0.3]])], loose: [{ model: "daisy", x: -1.3, z: 0.62, yaw: 0.4, size: 0.6 }] },
  },
  {
    ground: {
      seed: 6,
      country: mound,
      tufts: tufts(6),
      groves: rank("poplar", 2.1, [[-1.22, -0.5]]),
      loose: [{ model: "cornflower", x: 1.2, z: 0.62, yaw: 0.9, size: 0.62 }],
    },
  },
  {
    ground: { seed: 9, country: mound, tufts: tufts(9), groves: [], loose: [{ model: "harebell", x: 1.3, z: 0.3, yaw: 2.4, size: 1.1 }, { model: "buttercup", x: -1.28, z: 0.72, yaw: 1.4, size: 0.55 }] },
  },
  // For looking at things that are far away.
  {
    ornament: "telescope",
    ground: { seed: 12, country: mound, tufts: tufts(12), groves: rank("round", 1.5, [[1.3, -0.35]]), loose: [{ model: "forgetmenot", x: -1.24, z: 0.74, yaw: 0.4, size: 0.5 }] },
  },
];

const above = { lantern: 0.62, telescope: 0.98 };

export const PILES: Pile[] = STACK.map((group, g) => {
  const rand = makeRandom(41 + g * 17);
  const around = AROUND[g % AROUND.length];
  return {
    ...around,
    id: slug(group.group),
    frame: { width: 3.5, x: -0.12, above: around.ornament ? above[around.ornament] : 0.18, below: 0.66 },
    books: group.items.map((item, i) => ({
      id: slug(item.name),
      // Three on from the last each time: no two alike touch.
      cloth: CLOTH[(g * 2 + i * 3) % CLOTH.length],
      thick: thick(item.weight),
      long: 2 - i * 0.03 - rand() * 0.13,
      deep: 1.4 - i * 0.02 - rand() * 0.08,
      x: (rand() - 0.5) * 0.12,
      z: (rand() - 0.6) * 0.05,
      yaw: (rand() - 0.5) * 0.12,
    })),
  };
});
