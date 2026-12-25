import { bandOf, hubView, LOW, TALL, WIDE, type PlaceId, type WorldLayout } from "./layout";
import { project, type Window } from "./view";

/**
 * Where the names of the places go on the hub.
 *
 * Arithmetic only, so the labels are laid out by the page itself: they are
 * right before the scene has loaded, and still right if it never does.
 */

export const isWide = (win: Window) => win.width >= 640 && win.width >= win.height;
export const layoutFor = (win: Window): WorldLayout => (isWide(win) ? WIDE : TALL);

/** The part of the world a pointer should find each place under, in world units. */
const REACH: Record<"about" | "work" | "craft" | "contact", { half: number; top: number }> = {
  about: { half: 1.12, top: 3.85 },
  work: { half: 1.42, top: 2.05 },
  craft: { half: 1.25, top: 1.95 },
  contact: { half: 1.2, top: 1.85 },
};

export interface Sign {
  /** Box of the whole link, in pixels: the place from its top down to its name. */
  left: number;
  top: number;
  width: number;
  height: number;
  /** Length of the line between the name and the land, or 0 for none. */
  leader: number;
  /** How far the name itself has to stand to one side of its place. */
  aside: number;
}

/** Height of a name and the line under it. */
const NAME = 52;

/** In a low window the names close up to the left of the player, which has this much of the line. */
const PLAYER = 180;
const NAME_WIDTH = 104;
const RIGHT_TO_LEFT = ["contact", "craft", "work", "about"];

export function signFor(id: PlaceId, win: Window): Sign {
  const layout = layoutFor(win);
  const view = hubView(layout, win);
  const { x, z, s } = layout.places[id];
  const { half, top } = REACH[id as keyof typeof REACH];
  const [cx, y0, depth] = project(view, win, x, top * s, z);
  const [, , middle] = project(view, win, 0, view.ty, 0);
  const across = half * s * view.scale * (middle / depth);

  const sign = layout.signs[id as keyof typeof layout.signs];
  const [sx, sy] = project(view, win, x + sign.x * s, 0, z + sign.z * s);
  // Along the landscape the names share one line. On the hillside each one
  // stands at the foot of its own place.
  const nameTop = sign.row ? win.height - bandOf(layout, win) + 10 : sy;
  const centre = sign.row ? cx : sx;
  const left = Math.max(4, Math.min(cx - across, centre - 60));
  const right = Math.min(win.width - 4, Math.max(cx + across, centre + 60));
  const low = sign.row && win.height <= LOW;
  const furthest = win.width - PLAYER - NAME_WIDTH * (0.5 + RIGHT_TO_LEFT.indexOf(id));
  return {
    left,
    top: y0,
    width: right - left,
    height: nameTop + NAME - y0,
    leader: sign.row && !low ? Math.max(0, nameTop - sy - 8) : 0,
    aside: low ? Math.min(0, furthest - (left + right) / 2) : 0,
  };
}
