import { BufferAttribute, BufferGeometry } from "three";
import { makeRandom } from "@/lib/random";
import type { Bump, Point } from "./layout";

/**
 * The land, cut from sheets of card.
 *
 * An architect's site model: a height field sliced into steps of equal
 * thickness, each step one sheet. The lowest sheet is the page itself, so the
 * landscape does not sit on the page, it is the page, rising.
 *
 * Everything here is plain geometry and runs once, before the door opens.
 */

/** Thickness of one sheet, in world units. */
export const SHEET = 0.085;

export interface LandSpec {
  /** World rectangle the field is sampled over. */
  bounds: { x0: number; x1: number; z0: number; z1: number };
  /** Grid pitch. Finer costs triangles; coarser shows corners on the contours. */
  step: number;
  bumps: readonly Bump[];
  /** A cut through the sheets, down to the page. */
  stream?: { path: readonly Point[]; width: number };
  seed: number;
}

/* ------------------------------------------------------------------ */
/* Height                                                              */
/* ------------------------------------------------------------------ */

/** Value noise, one octave. Smooth enough that a contour through it curves. */
function makeNoise(seed: number) {
  const rand = makeRandom(seed);
  const size = 64;
  const table = Float32Array.from({ length: size * size }, () => rand() * 2 - 1);
  const at = (i: number, j: number) => table[(((j % size) + size) % size) * size + (((i % size) + size) % size)];
  return (x: number, z: number) => {
    const i = Math.floor(x);
    const j = Math.floor(z);
    const u = x - i;
    const v = z - j;
    const su = u * u * (3 - 2 * u);
    const sv = v * v * (3 - 2 * v);
    const a = at(i, j) + (at(i + 1, j) - at(i, j)) * su;
    const b = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * su;
    return a + (b - a) * sv;
  };
}

/**
 * Union of two heights with the crease between them rounded off. The rounding
 * fades out near the page, or a dozen hills that are all zero somewhere would
 * add up to land there.
 */
function blend(a: number, b: number, reach: number) {
  const k = reach * Math.min(1, Math.min(a, b));
  if (k <= 0) return Math.max(a, b);
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.max(a, b) + h * h * k * 0.25;
}

/** Points along a smooth curve through the given ones (Catmull-Rom). */
export function smoothPath(points: readonly Point[], perSpan = 14): Point[] {
  const out: Point[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(i - 1, 0)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(i + 2, points.length - 1)];
    for (let s = 0; s < perSpan; s++) {
      const t = s / perSpan;
      const at = (k: 0 | 1) =>
        0.5 *
        (2 * p1[k] +
          (p2[k] - p0[k]) * t +
          (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t +
          (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t * t * t);
      out.push([at(0), at(1)]);
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

/** Turns a path into a function of how far along it you are, 0 to 1, at an even pace. */
export function paced(path: readonly Point[]): (t: number) => Point {
  const run = [0];
  for (let i = 1; i < path.length; i++) run.push(run[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  const whole = run[run.length - 1];
  return (t) => {
    const at = Math.max(0, Math.min(1, t)) * whole;
    let i = 1;
    while (i < run.length - 1 && run[i] < at) i++;
    const k = (at - run[i - 1]) / (run[i] - run[i - 1] || 1);
    return [path[i - 1][0] + (path[i][0] - path[i - 1][0]) * k, path[i - 1][1] + (path[i][1] - path[i - 1][1]) * k];
  };
}

function distanceTo(path: readonly Point[], x: number, z: number) {
  let best = Infinity;
  for (let i = 0; i < path.length - 1; i++) {
    const [ax, az] = path[i];
    const dx = path[i + 1][0] - ax;
    const dz = path[i + 1][1] - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    const d = Math.hypot(x - ax - dx * t, z - az - dz * t);
    if (d < best) best = d;
  }
  return best;
}

export type HeightField = (x: number, z: number) => number;

/**
 * Height in sheets at a point, before slicing.
 *
 * Terraces are given heights ending in .5 so that the wobble added here moves
 * the contours about without ever cutting through a level floor.
 */
export function makeHeight(spec: LandSpec): HeightField {
  const coarse = makeNoise(spec.seed);
  const fine = makeNoise(spec.seed + 1);
  const stream = spec.stream && smoothPath(spec.stream.path, 8);
  const { x0, x1, z0, z1 } = spec.bounds;
  const bumps = spec.bumps.map((b) => ({
    ...b,
    flat: b.flat ?? 0,
    c: Math.cos(b.turn ?? 0),
    s: Math.sin(b.turn ?? 0),
    // Nothing it does reaches past this, wobble included.
    reach: Math.max(b.rx, b.rz) * 1.16,
  }));

  return (x, z) => {
    let h = 0;
    for (const b of bumps) {
      const dx = x - b.x;
      const dz = z - b.z;
      if (Math.abs(dx) > b.reach || Math.abs(dz) > b.reach) continue;
      // The outline itself wobbles, so no terrace is a clean ellipse.
      const wob = 1 + coarse(x * 0.55 + b.rx, z * 0.55 + b.h) * 0.13;
      const d = Math.hypot((dx * b.c + dz * b.s) / b.rx, (dz * b.c - dx * b.s) / b.rz) * wob;
      if (d >= 1) continue;
      const t = d <= b.flat ? 1 : 1 - (d - b.flat) / (1 - b.flat);
      h = blend(h, b.h * t * t * (3 - 2 * t), 1.1);
    }
    if (h <= 0) return 0;
    h += (coarse(x * 0.9, z * 0.9) * 0.34 + fine(x * 2.3, z * 2.3) * 0.1) * Math.min(h, 1);

    if (stream && spec.stream) {
      const w = spec.stream.width * (1 + coarse(x * 1.1 + 9, z * 1.1) * 0.22);
      const d = distanceTo(stream, x, z);
      // Steep banks: full depth inside the bed, the land's own height by 2.4 widths out.
      const bank = Math.max(0, Math.min(1, (d - w * 0.5) / (w * 1.5)));
      h *= bank * bank * (3 - 2 * bank);
    }

    // Every contour has to close, so the field is brought to nothing at its rim.
    const rim = Math.min(x - x0, x1 - x, z - z0, z1 - z);
    return rim < 0.3 ? h * Math.max(0, rim / 0.3) : h;
  };
}

/* ------------------------------------------------------------------ */
/* Slicing                                                             */
/* ------------------------------------------------------------------ */

/** Scraps nobody would have cut out: the least area, in square world units, of an island or a hole. */
const SCRAP = 0.035;

/**
 * Takes the scraps out of a surveyed field, sheet by sheet from the bottom up:
 * an island too small to stand on is lowered, and a hole as small is filled.
 */
function tidy(field: Float32Array, wide: number, top: number, least: number) {
  const seen = new Uint8Array(field.length);
  const last = field.length - wide;
  for (let sheet = 1; sheet <= Math.floor(top); sheet++) {
    seen.fill(0);
    for (let start = 0; start < field.length; start++) {
      if (seen[start]) continue;
      const above = field[start] >= sheet;
      const patch = [start];
      let open = false;
      seen[start] = 1;
      for (let n = 0; n < patch.length; n++) {
        const p = patch[n];
        const column = p % wide;
        const edges = [column > 0 ? p - 1 : -1, column < wide - 1 ? p + 1 : -1, p >= wide ? p - wide : -1, p < last ? p + wide : -1];
        for (const q of edges) {
          if (q < 0) open = true;
          else if (!seen[q] && field[q] >= sheet === above) {
            seen[q] = 1;
            patch.push(q);
          }
        }
      }
      if (!open && patch.length < least) for (const p of patch) field[p] = above ? sheet - 0.02 : sheet + 0.02;
    }
  }
}

/**
 * The heights written down on a grid: what the land is cut from, and what
 * everything put on it afterwards stands on.
 *
 * An object, and not a function that the slicing hands back. That would hold on
 * to all that was used to do the cutting, ten megabytes of it, for as long as
 * the land is there.
 */
export class Survey {
  readonly bounds: LandSpec["bounds"];
  readonly step: number;
  /** How many squares there are each way. */
  readonly nx: number;
  readonly nz: number;
  readonly top: number;
  private readonly field: Float32Array;

  constructor({ bounds, step }: LandSpec, height: HeightField) {
    this.bounds = bounds;
    this.step = step;
    this.nx = Math.round((bounds.x1 - bounds.x0) / step);
    this.nz = Math.round((bounds.z1 - bounds.z0) / step);
    const wide = this.nx + 1;
    const field = new Float32Array(wide * (this.nz + 1));
    let top = 0;
    for (let j = 0; j <= this.nz; j++) {
      for (let i = 0; i < wide; i++) {
        const v = height(bounds.x0 + i * step, bounds.z0 + j * step);
        field[j * wide + i] = v;
        if (v > top) top = v;
      }
    }
    tidy(field, wide, top, SCRAP / step ** 2);
    this.field = field;
    this.top = top;
  }

  /** By its place in the grid. Past the edge it goes on as it was. */
  at(i: number, j: number) {
    return this.field[Math.max(0, Math.min(this.nz, j)) * (this.nx + 1) + Math.max(0, Math.min(this.nx, i))];
  }

  /** Height of the sheet you would be standing on, in world units. */
  stand(x: number, z: number) {
    const u = (x - this.bounds.x0) / this.step;
    const v = (z - this.bounds.z0) / this.step;
    const i = Math.floor(u);
    const j = Math.floor(v);
    const a = this.at(i, j) + (this.at(i + 1, j) - this.at(i, j)) * (u - i);
    const b = this.at(i, j + 1) + (this.at(i + 1, j + 1) - this.at(i, j + 1)) * (u - i);
    return Math.max(0, Math.floor(a + (b - a) * (v - j))) * SHEET;
  }
}

/**
 * Marching squares, one pass per sheet, straight to triangles.
 *
 * Each cell contributes the part of its square that lies above the cut, and a
 * strip of wall along the cut itself. Going cell by cell means there are never
 * polygons to assemble or holes to sort out, and cells buried under the next
 * sheet are skipped.
 *
 * Attributes:
 *   position  x, height in sheets, z   (the shader multiplies up, so it can rise)
 *   normal    up for floors, outward for walls
 *   aLand     x: which sheet; y: 0 floor, else height up the wall 0..1 plus 1;
 *             z: distance in world units to the foot of the next sheet
 */
export function sliceLand(survey: Survey): { sheets: BufferGeometry; contours: BufferGeometry } {
  const { bounds: { x0, z0 }, step, nx, nz, top } = survey;
  const at = (i: number, j: number) => survey.at(i, j);
  /** Gradient at a fractional grid position, in sheets per world unit. */
  const slope = (x: number, z: number): [number, number] => {
    const gi = Math.round((x - x0) / step);
    const gj = Math.round((z - z0) / step);
    return [(at(gi + 1, gj) - at(gi - 1, gj)) / (2 * step), (at(gi, gj + 1) - at(gi, gj - 1)) / (2 * step)];
  };

  const position: number[] = [];
  const normal: number[] = [];
  const land: number[] = [];
  const index: number[] = [];
  /** The same cuts as bare lines: the map this land is drawn from. */
  const line: number[] = [];

  const toFoot = (x: number, z: number, v: number, sheet: number) => {
    const [gx, gz] = slope(x, z);
    return Math.min(4, Math.max(0, sheet + 1 - v) / Math.max(Math.hypot(gx, gz), 0.02));
  };

  for (let sheet = 1; sheet <= Math.floor(top); sheet++) {
    // Floors share corners through this map; without it the mesh triples in size.
    const shared = new Map<number, number>();
    const floorVertex = (key: number, x: number, z: number, v: number) => {
      const known = shared.get(key);
      if (known !== undefined) return known;
      const id = position.length / 3;
      position.push(x, sheet, z);
      normal.push(0, 1, 0);
      land.push(sheet, 0, toFoot(x, z, v, sheet));
      shared.set(key, id);
      return id;
    };

    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) {
        const corner = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
        const above = corner.map((v) => v >= sheet);
        if (!above[0] && !above[1] && !above[2] && !above[3]) continue;
        if (corner.every((v) => v >= sheet + 1)) continue;

        const cx = [i, i + 1, i + 1, i];
        const cz = [j, j, j + 1, j + 1];
        const ring: number[] = [];
        /** Beside each corner of the ring: where the cut crosses, if that is what it is. */
        const cut: ({ x: number; z: number } | null)[] = [];
        for (let c = 0; c < 4; c++) {
          const n = (c + 1) % 4;
          if (above[c]) {
            ring.push(
              floorVertex(cz[c] * (nx + 1) + cx[c], x0 + cx[c] * step, z0 + cz[c] * step, corner[c]),
            );
            cut.push(null);
          }
          if (above[c] !== above[n]) {
            const t = (sheet - corner[c]) / (corner[n] - corner[c]);
            const x = x0 + (cx[c] + (cx[n] - cx[c]) * t) * step;
            const z = z0 + (cz[c] + (cz[n] - cz[c]) * t) * step;
            // Each grid edge is crossed at most once per sheet, so it can name the vertex.
            const edge = (c === 0 || c === 2 ? 1 : 2) * 1e7 + Math.min(cz[c], cz[n]) * (nx + 1) + Math.min(cx[c], cx[n]);
            ring.push(floorVertex(edge, x, z, sheet));
            cut.push({ x, z });
          }
        }
        // Corners run clockwise seen from above, which three takes as facing down.
        for (let k = 1; k < ring.length - 1; k++) index.push(ring[0], ring[k + 1], ring[k]);

        // Two crossings side by side make a strip of wall. Following the ring,
        // the land is always on the right of it, so they all face outward.
        for (let k = 0; k < cut.length; k++) {
          const a = cut[k];
          const b = cut[(k + 1) % cut.length];
          if (!a || !b) continue;
          const id = position.length / 3;
          for (const p of [a, b]) {
            const [gx, gz] = slope(p.x, p.z);
            const len = Math.hypot(gx, gz) || 1;
            for (const up of [0, 1]) {
              position.push(p.x, sheet - 1 + up, p.z);
              normal.push(-gx / len, 0, -gz / len);
              land.push(sheet, 1 + up, 4);
            }
          }
          line.push(a.x, sheet, a.z, b.x, sheet, b.z);
          index.push(id, id + 1, id + 2, id + 1, id + 3, id + 2);
        }
      }
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute("normal", new BufferAttribute(new Float32Array(normal), 3));
  geometry.setAttribute("aLand", new BufferAttribute(new Float32Array(land), 3));
  geometry.setIndex(index);
  geometry.computeBoundingSphere();

  const contours = new BufferGeometry();
  contours.setAttribute("position", new BufferAttribute(new Float32Array(line), 3));
  return { sheets: geometry, contours };
}
