"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import type { WebGLRenderer } from "three";
import { JOURNEY } from "@/data/journey";
import { getStage, input, reportLoaded } from "@/lib/stage";
import { World } from "@/world/build";
import { Director } from "@/world/director";
import { Door } from "@/world/door";
import { fetchFigure, fetchModel } from "@/world/files";
import { TALL, WIDE, type ModelKey } from "@/world/layout";
import { DOOR_FILE, MODEL_FILES } from "@/world/models";
import { groundAt } from "@/world/view";
import { Pace } from "./pace";
import { readSights } from "./sights";

export interface WorldSceneProps {
  onHub: boolean;
  leaving: string | null;
  entered: boolean;
  /** No motion of its own, and cuts instead of journeys. */
  calm: boolean;
  /** The portrait arrangement. */
  tall: boolean;
  /** Fewer triangles, smaller shadows. */
  lite: boolean;
  /** Called with how many pixels to draw to each of the page's. */
  onSharpness: (sharpness: number) => void;
  /** Called when even the least of it is too much for this machine. */
  onTooSlow: () => void;
}

/** From the click to the arch being behind you. */
const WALK_SECONDS = 1.5;

interface Rig {
  world: World;
  director: Director;
  door: Door | null;
  /** Seconds since the door was drawn first, and since it was opened. */
  doorAge: number;
  walked: number;
  /** Everything there is has been brought, or has failed to come, and the door has yet to hear of it. */
  furnished: boolean;
  /** There is land to be seen. */
  shown: boolean;
  time: number;
  lean: { x: number; y: number };
  pace: Pace;
  /** What the world held at the last frame. */
  revision: number;
  /** What the last still frame was of. */
  signature: string;
}

/** When everything asked for has been drawn. Reading a pixel back has to wait for that. */
function finished(gl: WebGLRenderer) {
  const context = gl.getContext();
  context.readPixels(0, 0, 1, 1, context.RGBA, context.UNSIGNED_BYTE, new Uint8Array(4));
  return performance.now();
}

/** Puts everything in its place as it comes. */
async function furnish(rig: Rig, withDoor: boolean, alive: () => boolean) {
  const bring = async <T,>(key: string, file: Promise<T>, put: (made: T) => void) => {
    try {
      const made = await file;
      if (alive()) put(made);
    } catch {
      // One piece missing is a gap in the scenery, not a broken page.
    }
    if (alive()) reportLoaded(key);
  };
  await Promise.all([
    withDoor && bring("door", fetchModel(DOOR_FILE), (made) => (rig.door = new Door(made, rig.director.environment))),
    bring("figure", fetchFigure(), (made) => rig.world.addFigure(made)),
    ...(Object.keys(MODEL_FILES) as ModelKey[]).map((key) => bring(key, fetchModel(MODEL_FILES[key]), (made) => rig.world.addModel(key, made))),
  ]);
  rig.furnished = true;
}

/**
 * Runs the world inside React's canvas.
 *
 * Everything in it is built and moved by the classes in `src/world`; this only
 * makes one when the window calls for it, tells it what the page is doing, and
 * draws. It returns nothing because there is nothing for React to reconcile.
 */
export function WorldScene({ onHub, leaving, entered, calm, tall, lite, onSharpness, onTooSlow }: WorldSceneProps) {
  const gl = useThree((state) => state.gl);
  const rig = useRef<Rig | null>(null);
  // Whether there is still a door to open, should the world be built again.
  const inside = useRef(entered);
  useEffect(() => {
    inside.current = entered;
  }, [entered]);

  useEffect(() => {
    const world = new World(tall ? TALL : WIDE, { step: lite ? 0.105 : 0.075, grass: lite ? 0.6 : 1, line: gl.getPixelRatio() > 1.4 ? 0.5 : 0.36, stops: JOURNEY.length });
    const director = new Director(world, gl, { shadow: lite ? 1024 : 2048 });
    const made: Rig = { world, director, door: null, doorAge: 0, walked: 0, furnished: false, shown: false, time: 0, lean: { x: 0, y: 0 }, pace: new Pace(), revision: -1, signature: "" };
    rig.current = made;
    let alive = true;
    void furnish(made, !inside.current, () => alive);

    return () => {
      alive = false;
      rig.current = null;
      made.door?.dispose();
      director.dispose();
      world.dispose();
    };
  }, [gl, tall, lite]);

  useFrame(({ size, viewport }, delta) => {
    const r = rig.current;
    if (!r || !size.width) return;
    const began = performance.now();
    const { world, director } = r;

    // Nothing is shown that the card has not drawn once already, out of sight.
    // The door stays shut until that has been done for all of it.
    const rehearsing = director.rehearse();
    if (r.furnished && !rehearsing) {
      r.furnished = false;
      finished(gl);
      reportLoaded("rehearsal");
    }
    // The arch comes up in a quiet moment, so that it does so in one go.
    const door = r.door?.ready(gl) && (r.doorAge || !rehearsing) ? r.door : null;
    if (!world.laid) return;
    if (!r.shown) {
      r.shown = true;
      if (!calm) gl.domElement.animate({ opacity: [0, 1] }, { duration: 900, easing: "ease-out" });
    }

    const win = { width: size.width, height: size.height };
    // A tab coming back, or one bad frame, should not throw anything forward.
    const dt = Math.min(delta, 1 / 20);
    r.time += dt;

    const follow = 1 - Math.exp(-2.6 * dt);
    r.lean.x += ((calm ? 0 : input.x) - r.lean.x) * follow;
    r.lean.y += ((calm ? 0 : input.y) - r.lean.y) * follow;

    // What was thrown slows down, and what was turned comes back round.
    if (!input.dragging) {
      input.dragYaw += input.dragVelocity * dt;
      input.dragVelocity *= Math.exp(-3.4 * dt);
      input.dragYaw *= Math.exp(-0.35 * dt);
    }

    const sights = readSights(world, win, { onHub, entered, leaving, lean: r.lean, calm });
    director.direct(sights, win, dt, calm);

    // Without motion there is nothing to redraw until the page moves.
    if (calm) {
      const signature = `${sights.map((s) => `${s.key}${s.view.cx.toFixed(1)},${s.view.cy.toFixed(1)},${s.view.scale.toFixed(1)},${s.view.tx.toFixed(2)},${s.view.azimuth.toFixed(3)}`).join()}|${world.revision}|${entered}|${input.hovered}|${input.dragYaw.toFixed(3)}|${win.width}x${win.height}|${viewport.dpr}|${door ? 1 : 0}`;
      if (signature === r.signature) return;
      r.signature = signature;
    }

    const view = onHub && entered && !leaving ? director.viewOf("hub") : undefined;
    world.animate(dt, r.time, input.hovered, { x: r.lean.x, ground: view && input.over ? groundAt(view, win, input.px, input.py, 0.2) : null }, calm);
    const drawn = director.draw(sights);

    if (door) {
      r.doorAge += dt;
      if (entered) r.walked += dt / (calm ? 0.001 : WALK_SECONDS);
      const stage = getStage("door");
      if (r.walked >= 1) {
        door.dispose();
        r.door = null;
      } else if (stage) {
        const here = calm ? 1 : 1 - (1 - Math.min(1, r.doorAge / 1.2)) ** 3;
        door.draw(gl, stage.getBoundingClientRect(), win, { here, walk: r.walked, lean: r.lean.x, dt });
      }
    }

    if (!drawn || document.visibilityState !== "visible") return;
    // A window out of sight gets a frame or two a second, and does not always say
    // that it is hidden. How long the drawing takes tells it from a slow machine.
    if (delta > 0.4 && finished(gl) - began < 100) return;
    if (rehearsing || r.revision !== world.revision) {
      r.revision = world.revision;
      r.pace.excuse();
    }
    const sharpness = r.pace.next(delta, viewport.dpr);
    if (sharpness === null) onTooSlow();
    else if (sharpness !== viewport.dpr) onSharpness(sharpness);
  }, 1);

  return null;
}
