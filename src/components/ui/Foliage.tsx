"use client";

import { useMemo } from "react";
import { makeRandom } from "@/lib/random";
import { useReducedMotion } from "@/lib/env";
import { useScene } from "@/lib/scene-state";

/**
 * Dry leaves drifting across the page.
 *
 * Hand-drawn marks floating around the subject — the trick Heartstopper uses —
 * tied here to the site's own motif. Pure SVG and CSS transforms, so it
 * composites on the GPU and costs nothing beside the WebGL canvas.
 *
 * The outlines are generated rather than drawn, so no two leaves repeat. There
 * are two builders because there are two kinds of leaf, and one function
 * cannot make both:
 *
 *   `buildMaple`  palmate — five lobes radiating from the petiole, deep
 *                 sinuses between them, veins fanning out from the same point
 *   `buildBlade`  pinnate — one midrib with a toothed blade either side
 *
 * An earlier pass tried to get a maple out of the pinnate builder by running a
 * lobe wave along the midrib. It cannot work: a maple's lobes all spring from
 * one point at the base, they do not march up the spine. Waving the width of a
 * spine-based blade five times produces something closer to a fir frond, which
 * is exactly how it looked.
 *
 * Nothing here aims at botanical accuracy. It is illustration: a readable
 * silhouette, a toothed margin, veins that go where the lobes are.
 */

interface LeafGeometry {
  blade: string;
  veins: string;
}

/** Polar around the petiole junction. Angle 0 points straight up the leaf. */
function polar(cx: number, cy: number, angle: number, radius: number): [number, number] {
  return [cx + radius * Math.sin(angle), cy - radius * Math.cos(angle)];
}

/**
 * Triangular teeth for a margin, as a function of position along an edge.
 *
 * Maple and birch margins are serrated, and at these sizes the teeth are most
 * of what separates a leaf from a paper cut-out.
 */
function tooth(u: number, count: number, depth: number) {
  return depth * (1 - 2 * Math.abs(((u * count) % 1) - 0.5));
}

const AXIS_X = 24;
const BASE_Y = 41;

/**
 * A dry maple leaf, built palmately.
 *
 * Control points alternate lobe tip and sinus around the fan; each pair is
 * interpolated separately, which leaves a corner at every tip and every notch.
 * That is the point — smoothing across them rounds a maple into a fig.
 */
function buildMaple(rand: () => number): LeafGeometry {
  const R = 31;
  /** Per-side, so the two halves never mirror each other exactly. */
  const vary = () => 1 + (rand() - 0.5) * 0.13;

  // Angles measured from straight up: centre lobe, upper pair, basal pair.
  // The basal pair sits near 1.7rad; pushed out to 1.95 it splayed sideways
  // and the leaf read as a hand.
  const lobeAngle = [0, 0.86 + rand() * 0.1, 1.68 + rand() * 0.13];
  const lobeLen = [1, 0.9, 0.68];
  // Sinuses stay shallow. At 0.3 the blade between lobes all but vanishes and
  // what is left are five fingers on a stalk — the single thing that made the
  // earlier shape read as anything but a maple.
  const sinusAngle = [0.53, 1.34];
  const sinusLen = [0.46 + rand() * 0.05, 0.41 + rand() * 0.05];
  const skirt = 2.45;

  // Around the fan: base, up the left side, over the centre, down the right.
  const control: [number, number][] = [
    [-skirt, 0.15],
    [-lobeAngle[2], lobeLen[2] * vary()],
    [-sinusAngle[1], sinusLen[1]],
    [-lobeAngle[1], lobeLen[1] * vary()],
    [-sinusAngle[0], sinusLen[0]],
    [0, lobeLen[0] * vary()],
    [sinusAngle[0], sinusLen[0]],
    [lobeAngle[1], lobeLen[1] * vary()],
    [sinusAngle[1], sinusLen[1]],
    [lobeAngle[2], lobeLen[2] * vary()],
    [skirt, 0.15],
  ];

  const teeth = 2 + Math.floor(rand() * 2);
  const depth = 0.02 + rand() * 0.015;
  const points: string[] = [];

  for (let i = 0; i < control.length - 1; i++) {
    const [a0, r0] = control[i];
    const [a1, r1] = control[i + 1];
    const steps = 9;
    // The base skirt has no teeth; a serrated stem socket reads as damage.
    const edge = i === 0 || i === control.length - 2 ? 0 : depth;

    for (let j = 0; j < steps; j++) {
      const u = j / steps;
      // Linear, deliberately. Easing the radius flattens it as it approaches
      // a lobe tip, which rounds the point off into a finger; straight in
      // polar space gives a tapering lobe that ends in an actual corner.
      const angle = a0 + (a1 - a0) * u;
      const radius = (r0 + (r1 - r0) * u + tooth(u, teeth, edge)) * R;
      const [x, y] = polar(AXIS_X, BASE_Y, angle, radius);
      points.push(`${x.toFixed(2)},${y.toFixed(2)}`);
    }
  }

  const blade = `M${points.join(" L")} Z`;

  // Palmate venation: one vein per lobe, all from the petiole junction. This
  // is the single strongest signal that the shape is a maple.
  const veins = [`M${AXIS_X} ${(BASE_Y + 5.5).toFixed(2)} V${BASE_Y.toFixed(2)}`];
  for (const [i, angle] of [-lobeAngle[2], -lobeAngle[1], 0, lobeAngle[1], lobeAngle[2]].entries()) {
    const reach = lobeLen[[2, 1, 0, 1, 2][i]] * R * 0.78;
    const [x, y] = polar(AXIS_X, BASE_Y, angle, reach);
    veins.push(`M${AXIS_X} ${BASE_Y.toFixed(2)} L${x.toFixed(2)} ${y.toFixed(2)}`);
  }

  return { blade, veins: veins.join("") };
}

/**
 * The plain broadleaf: one midrib, a toothed blade either side.
 *
 * `bend` curves the whole spine. A perfectly straight leaf reads as a template;
 * a dry one has always curled a little one way.
 */
function buildBlade(rand: () => number): LeafGeometry {
  const STEPS = 60;
  const LENGTH = 33;
  const width = 8 + rand() * 4.5;
  const taper = 1 + rand() * 0.85;
  const bend = (rand() - 0.5) * 6;
  const teeth = 7 + Math.floor(rand() * 6);
  const depth = 0.42 + rand() * 0.5;

  const axisAt = (t: number) => AXIS_X + bend * Math.sin(Math.PI * t * 0.8);
  const halfWidth = (t: number) => Math.sin(Math.PI * Math.pow(t, 0.82)) ** taper * width;

  const right: string[] = [];
  const left: string[] = [];

  for (let i = 0; i <= STEPS; i++) {
    const t = i / STEPS;
    // Teeth swell in the middle, vanish at both ends, and are never allowed
    // to exceed a third of the blade they sit on. Fading them by position
    // alone still frayed the apex: near the tip a fixed-depth tooth is wider
    // than what is left of the leaf.
    const hw = halfWidth(t);
    const w = hw + Math.min(tooth(t, teeth, depth) * Math.sin(Math.PI * t), hw * 0.34);
    const x = axisAt(t);
    const y = BASE_Y - t * LENGTH;
    right.push(`${(x + w).toFixed(2)},${y.toFixed(2)}`);
    left.push(`${(x - w).toFixed(2)},${y.toFixed(2)}`);
  }

  const blade = `M${right.join(" L")} L${left.reverse().join(" L")} Z`;

  // Midrib plus the petiole below it, stopping short of the tip — run it the
  // whole length and a hairline spikes out past the point.
  const rib: string[] = [`M${AXIS_X} ${(BASE_Y + 5.5).toFixed(2)}`];
  for (let i = 0; i <= 12; i++) {
    const t = (i / 12) * 0.93;
    rib.push(`L${axisAt(t).toFixed(2)} ${(BASE_Y - t * LENGTH).toFixed(2)}`);
  }
  const veins = [rib.join(" ")];

  for (let i = 1; i <= 6; i++) {
    const t = i / 7;
    // A vein angles upward as it goes out, so it must be measured against the
    // blade at the height it ends at, not the one it started from — sized on
    // the origin it punched straight through the margin near the tip.
    const w = Math.min(halfWidth(t), halfWidth(t + 0.06)) * 0.78;
    const x = axisAt(t);
    const y = BASE_Y - t * LENGTH;
    // Angled toward the tip, the way veins actually leave a midrib.
    const yTo = (y - LENGTH * 0.06).toFixed(2);
    veins.push(`M${x.toFixed(2)} ${y.toFixed(2)} L${(x + w).toFixed(2)} ${yTo}`);
    veins.push(`M${x.toFixed(2)} ${y.toFixed(2)} L${(x - w).toFixed(2)} ${yTo}`);
  }

  return { blade, veins: veins.join("") };
}

/** Autumn, not summer: everything here has already dried on the branch. */
const TINTS = [
  "#a8863f",
  "#b5763a",
  "#8f6b32",
  "#c19553",
  "#7d5f2e",
  "#9a8340",
  "#8a6a3c",
  "#a4622f",
  "#b8925a",
];

interface Drifter {
  left: number;
  top: number;
  size: number;
  delay: number;
  duration: number;
  dx: number;
  dy: number;
  swayX: number;
  swayY: number;
  spin: number;
  /** Scale at the start, middle and end — the leaf drifts toward you and away. */
  scaleFrom: number;
  scaleMid: number;
  scaleTo: number;
  geometry: LeafGeometry;
  tint: string;
  opacity: number;
}

function Leaf({ geometry, size }: { geometry: LeafGeometry; size: number }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden>
      <path d={geometry.blade} fill="currentColor" />
      <path
        d={geometry.veins}
        fill="none"
        stroke="currentColor"
        strokeWidth="0.85"
        strokeLinecap="round"
        // Darkened against the blade it sits on, rather than a second colour.
        style={{ filter: "brightness(0.68)" }}
      />
    </svg>
  );
}

export function Foliage({ count = 11, seed = 0x1eaf }: { count?: number; seed?: number }) {
  const reduced = useReducedMotion();
  const { onHub } = useScene();

  const leaves = useMemo<Drifter[]>(() => {
    const rand = makeRandom(seed);

    return Array.from({ length: count }, () => {
      // A direction anywhere on the circle, weighted a little downward so the
      // drift still reads as leaves rather than confetti.
      const angle = rand() * Math.PI * 2;
      const bias = 0.3;
      const dirX = Math.cos(angle);
      const dirY = Math.sin(angle) * (1 - bias) + bias;

      // Long enough that a leaf crosses the frame and keeps going, but not so
      // long that it spends its cycle off-screen. An earlier pass used 400vmax
      // and the page looked empty: at four screens of travel, almost none of
      // the track is ever in view. What actually hides the repetition is the
      // slow clock plus the spread of directions and depths, not raw distance.
      const distance = 130 + rand() * 90;

      // Sway happens across the line of travel, not along it.
      const swayAmount = 60 + rand() * 180;

      // Depth: the leaf swims toward the viewer and away again.
      const near = 1.15 + rand() * 0.55;
      const far = 0.45 + rand() * 0.3;
      const startNear = rand() > 0.5;

      // Maple-led, with plain broadleaves for contrast. A screen of nothing
      // but maples reads as a pattern; they need something to be distinct
      // against, and the two silhouettes at different sizes do that.
      const isMaple = rand() < 0.62;
      const geometry = isMaple ? buildMaple(rand) : buildBlade(rand);

      return {
        // Start anywhere, well outside the frame included, so leaves enter from
        // every edge instead of raining from the top.
        left: rand() * 150 - 25,
        top: rand() * 150 - 25,
        // Maples carry more detail, so they need the size to show it.
        size: (isMaple ? 20 : 15) + rand() * 16,
        // Very long, heavily staggered cycles. Between this and the distance,
        // no two leaves are ever at a comparable point in their track.
        delay: -rand() * 140,
        duration: 42 + rand() * 54,
        dx: dirX * distance,
        dy: dirY * distance,
        swayX: -dirY * swayAmount,
        swayY: dirX * swayAmount,
        spin: (rand() - 0.5) * 1080,
        scaleFrom: startNear ? near : far,
        scaleMid: startNear ? far : near,
        scaleTo: startNear ? near * 0.85 : far * 1.2,
        geometry,
        tint: TINTS[Math.floor(rand() * TINTS.length)],
        // Faint enough to stay behind the content, solid enough that the
        // veins and lobes actually read — below about 0.2 the detail is there
        // in the markup and invisible on screen.
        opacity: 0.26 + rand() * 0.24,
      };
    });
  }, [count, seed]);

  if (reduced) return null;

  return (
    // Thinned right out behind a page of text, where anything moving under the
    // words is a distraction before it is an atmosphere.
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-[1] overflow-hidden transition-opacity duration-1000 print:hidden"
      style={{ opacity: onHub ? 1 : 0.2 }}
    >
      {leaves.map((leaf, i) => (
        <span
          key={i}
          className="absolute block will-change-transform"
          style={{
            left: `${leaf.left.toFixed(3)}%`,
            top: `${leaf.top.toFixed(3)}%`,
            color: leaf.tint,
            animation: `leaf-travel ${leaf.duration.toFixed(2)}s linear ${leaf.delay.toFixed(2)}s infinite`,
            ["--dx" as string]: `${leaf.dx.toFixed(2)}vmax`,
            ["--dy" as string]: `${leaf.dy.toFixed(2)}vmax`,
            ["--sway-x" as string]: `${leaf.swayX.toFixed(2)}px`,
            ["--sway-y" as string]: `${leaf.swayY.toFixed(2)}px`,
            ["--spin" as string]: `${leaf.spin.toFixed(2)}deg`,
            ["--peak" as string]: leaf.opacity.toFixed(3),
            ["--s-from" as string]: leaf.scaleFrom.toFixed(3),
            ["--s-mid" as string]: leaf.scaleMid.toFixed(3),
            ["--s-to" as string]: leaf.scaleTo.toFixed(3),
          }}
        >
          <Leaf geometry={leaf.geometry} size={leaf.size} />
        </span>
      ))}
    </div>
  );
}
