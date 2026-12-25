/**
 * How the world is looked at. Plain arithmetic, no three.js: the page needs it
 * to place labels before the scene has loaded, and again when it never does.
 */

/** Vertical field of view of the lens, in degrees. Long, as for a miniature. */
export const FOV = 24;
const HALF = Math.tan((FOV * Math.PI) / 360);

export interface View {
  /** The point being looked at. */
  tx: number;
  ty: number;
  tz: number;
  azimuth: number;
  elevation: number;
  /** Pixels per world unit at that point. Zooming is this, not the lens. */
  scale: number;
  /** Where on the window that point falls, in pixels. */
  cx: number;
  cy: number;
  /** The land that shows: centre, then the radii it sinks back between. */
  fx: number;
  fz: number;
  inner: number;
  outer: number;
  /** Below 1 the patch of land is wider than it is deep. */
  wide: number;
  /** 0 flat page, 1 fully risen. */
  rise: number;
  /** How much of what belongs to other places is standing too. */
  guests: number;
}

/** One place, framed: what has to fit, and how much of its surroundings comes along. */
export interface Shot {
  /** Offset of the framed point from the middle of the place. */
  at: readonly [x: number, y: number, z: number];
  azimuth: number;
  elevation: number;
  /** World width and height that must fit inside the stage. */
  width: number;
  height: number;
  inner: number;
  outer: number;
  wide?: number;
}

export interface Window {
  width: number;
  height: number;
}

/** Distance from the camera to the point it looks at. */
export const distanceOf = (view: View, win: Window) => win.height / view.scale / (2 * HALF);

/** Where a world point lands on the window, in pixels, and how far away it is. */
export function project(view: View, win: Window, x: number, y: number, z: number): [px: number, py: number, depth: number] {
  const sa = Math.sin(view.azimuth);
  const ca = Math.cos(view.azimuth);
  const se = Math.sin(view.elevation);
  const ce = Math.cos(view.elevation);
  const d = distanceOf(view, win);
  const dx = x - view.tx;
  const dy = y - view.ty;
  const dz = z - view.tz;
  const right = dx * ca - dz * sa;
  const up = -dx * sa * se + dy * ce - dz * ca * se;
  const depth = d - (dx * sa * ce + dy * se + dz * ca * ce);
  const f = win.height / 2 / HALF / depth;
  return [view.cx + right * f, view.cy - up * f, depth];
}

/** The ground point under a pixel, on the level `y`. */
export function groundAt(view: View, win: Window, px: number, py: number, y: number): [x: number, z: number] {
  const sa = Math.sin(view.azimuth);
  const ca = Math.cos(view.azimuth);
  const se = Math.sin(view.elevation);
  const ce = Math.cos(view.elevation);
  const d = distanceOf(view, win);
  const f = win.height / 2 / HALF;
  const u = (px - view.cx) / f;
  const v = (view.cy - py) / f;
  // Direction of the ray, one unit deep.
  const rx = u * ca - v * sa * se - sa * ce;
  const ry = v * ce - se;
  const rz = -u * sa - v * ca * se - ca * ce;
  const oy = view.ty + d * se;
  const t = ry < -1e-4 ? (y - oy) / ry : 60;
  return [view.tx + d * sa * ce + rx * t, view.tz + d * ca * ce + rz * t];
}

export interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** A place seen through a box on the page. */
export function throughStage(shot: Shot, spot: { x: number; z: number; s: number }, ground: number, rect: Rect): View {
  const { s } = spot;
  const x = spot.x + shot.at[0] * s;
  const z = spot.z + shot.at[2] * s;
  return {
    tx: x,
    ty: ground + shot.at[1] * s,
    tz: z,
    azimuth: shot.azimuth,
    elevation: shot.elevation,
    scale: Math.max(1, Math.min(rect.width / shot.width, rect.height / shot.height) / s),
    cx: rect.left + rect.width / 2,
    cy: rect.top + rect.height / 2,
    fx: x,
    fz: z,
    inner: shot.inner * s,
    outer: shot.outer * s,
    wide: shot.wide ?? 1,
    rise: 1,
    guests: 0,
  };
}
