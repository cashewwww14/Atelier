import { allStages, getStage, input } from "@/lib/stage";
import type { World } from "@/world/build";
import type { Sight } from "@/world/director";
import { hubView, PLACES, RUNE_SHOT, WALK_SHOT, type PlaceId } from "@/world/layout";
import { throughStage, type Rect, type Shot, type Window } from "@/world/view";

export interface Whereabouts {
  onHub: boolean;
  entered: boolean;
  /** Where the visitor is on the way to: a place, or "hub". */
  leaving: string | null;
  /** The pointer, smoothed, in -1..1. */
  lean: { x: number; y: number };
  /** From one stop to the next by cuts, not by walking. */
  calm: boolean;
}

/** A detail of one place that a page shows on its own. */
const PROPS: Record<string, { place: PlaceId; shot: Shot }> = {
  rune: { place: "about", shot: RUNE_SHOT },
  tools: { place: "tools", shot: PLACES.tools.shot! },
  signpost: { place: "signpost", shot: PLACES.signpost.shot! },
};

/** The map as it lies on the table, before anyone has stepped into it. */
const TABLE = { elevation: 0.98, scale: 0.94 };

const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v));

/**
 * How far along the journey the reader is, 0 to 1. The stops are read off the
 * page, so a long entry is a long wait beside its flag. The camera stands there
 * for the first part of each one and spends the rest walking to the next.
 */
function strolled(win: Window, calm: boolean) {
  const line = win.height * 0.46;
  let from = -Infinity;
  let i = -1;
  let to = Infinity;
  let last = 0;
  for (let el; (el = getStage(`stop:${last}`)); last++) {
    const { top } = el.getBoundingClientRect();
    if (top <= line) {
      from = top;
      i = last;
    } else to = Math.min(to, top);
  }
  if (i < 0 || last < 2) return 0;
  const part = to === Infinity ? 0 : clamp(((line - from) / (to - from) - 0.3) / 0.7, 0, 1);
  return (i + (calm ? 0 : part * part * (3 - 2 * part))) / (last - 1);
}

/**
 * Reads the page: which boxes want the world in them, and how each one looks at
 * it. Layout and scroll arrive here as plain rectangles and leave as views.
 */
export function readSights(world: World, win: Window, at: Whereabouts): Sight[] {
  const { layout } = world;

  const hub = (): Sight => {
    const view = hubView(layout, win);
    if (at.entered) {
      view.azimuth = -at.lean.x * 0.045;
      view.elevation += -at.lean.y * 0.022;
    } else {
      view.elevation = TABLE.elevation;
      view.scale *= TABLE.scale;
      view.rise = 0;
    }
    // Stepping in is a change of the same view, and worth taking slowly: the
    // table tips up and the paper on it stands.
    return { key: "hub", place: "hub", view, source: at.entered ? "land" : "table", pace: 2.7 };
  };

  const through = (key: string, id: PlaceId, shot: Shot, rect: Rect, source: unknown): Sight => {
    const spot = layout.places[id];
    const view = throughStage(shot, spot, world.groundAt(spot.x, spot.z), rect);
    // Walks round a little as the box crosses the screen, and leans with the pointer.
    const passed = clamp(0.5 - (rect.top + rect.height / 2) / win.height, -1, 1);
    view.azimuth += passed * 0.5 - at.lean.x * 0.05;
    view.elevation += passed * 0.1 - at.lean.y * 0.02;
    // Beside a column of words the land stops short of them.
    if (id !== "tools" && rect.width < win.width * 0.8 && !key.startsWith("prop:")) {
      view.fx += 0.35 * spot.s;
      view.inner *= 0.86;
      view.outer *= 0.74;
      view.wide = 0.94;
    }
    if (key.startsWith("hero:")) view.azimuth -= Math.tanh(input.dragYaw / 1.2) * 1.2;
    const spill = rect.height * 0.3;
    return { key, place: id, view, source, hidden: rect.top + rect.height < -spill || rect.top - spill > win.height };
  };

  const strolling = (key: string, rect: Rect, source: unknown): Sight => {
    const t = strolled(win, at.calm);
    const [x, z] = world.walkAt(t);
    const view = throughStage(WALK_SHOT, { x, z, s: 1 }, world.slopeAt(x, z), rect);
    // Looks a little to one side and then the other, as anyone walking does.
    view.azimuth = Math.sin(t * Math.PI * 3) * 0.2 - at.lean.x * 0.05;
    view.elevation -= at.lean.y * 0.02;
    view.guests = 1;
    return { key, place: "walk", view, source, hidden: rect.top + rect.height < 0 || rect.top > win.height };
  };

  // Already on the way: aim for where the next page is going to put it, so the
  // camera is most of the way there by the time the page arrives.
  if (at.leaving === "hub") return [hub()];
  if (at.leaving) {
    const ghost = getStage("ghost");
    const shot = PLACES[at.leaving as PlaceId]?.shot;
    if (ghost && shot) return [through(`hero:${at.leaving}`, at.leaving as PlaceId, shot, ghost.getBoundingClientRect(), ghost)];
  }
  if (at.onHub) return [hub()];

  const sights: Sight[] = [];
  for (const [key, el] of allStages()) {
    if (key === "prop:walk") {
      sights.push(strolling(key, el.getBoundingClientRect(), el));
      continue;
    }
    const [kind, id] = key.split(":");
    const prop = kind === "prop" ? PROPS[id] : undefined;
    const place = prop?.place ?? (id as PlaceId);
    const shot = prop?.shot ?? (kind === "hero" || kind === "next" ? PLACES[place]?.shot : undefined);
    if (shot) sights.push(through(key, place, shot, el.getBoundingClientRect(), el));
  }
  return sights;
}
