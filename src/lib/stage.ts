"use client";

import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";

/**
 * Stages: ordinary page elements that a 3D object stands in.
 *
 * The scene used to be placed by hand — fractions of the viewport, with label
 * positions derived from the same numbers — and every breakpoint needed its own
 * set. Now the page lays itself out with CSS, marks a box as a stage, and the
 * render loop reads that box each frame and stands the model on its bottom
 * edge. Layout decides where things go; the scene follows, including while the
 * page scrolls.
 *
 * Keys in use:
 *   hub:<id>    the object's slot on the hub
 *   hero:<id>   the opening of that object's own section
 *   next:<id>   the end of another section, where it waits to be picked up
 *   prop:<key>  a one-off model that belongs to a page, not to navigation
 *   door        the arch over the opening screen
 */
const stages = new Map<string, HTMLElement>();

export const getStage = (key: string) => stages.get(key);

export function useStage(key: string) {
  return useCallback(
    (el: HTMLElement | null) => {
      if (!el) return;
      stages.set(key, el);
      return () => {
        // A new page can register the same key before the old one lets go.
        if (stages.get(key) === el) stages.delete(key);
      };
    },
    [key],
  );
}

/** A model that lives on one page. The canvas loads it only once it is asked for. */
export interface PropSpec {
  key: string;
  model: string;
  yaw: number;
  pitch: number;
  /** How far it turns as its stage crosses the screen, in radians. */
  turn: number;
  /** Hangs instead of standing, so it casts nothing at its base. */
  hung?: boolean;
}

let props: readonly PropSpec[] = [];
const propListeners = new Set<() => void>();
const NO_PROPS: readonly PropSpec[] = [];

function setProps(next: readonly PropSpec[]) {
  props = next;
  propListeners.forEach((fn) => fn());
}

function subscribeProps(fn: () => void) {
  propListeners.add(fn);
  return () => propListeners.delete(fn);
}

export const useSceneProps = () =>
  useSyncExternalStore(
    subscribeProps,
    () => props,
    () => NO_PROPS,
  );

export function useSceneProp(spec: PropSpec, active: boolean) {
  const { key, model, yaw, pitch, turn, hung } = spec;
  const stable = useMemo(() => ({ key, model, yaw, pitch, turn, hung }), [key, model, yaw, pitch, turn, hung]);

  useEffect(() => {
    if (!active) return;
    setProps([...props.filter((p) => p.key !== stable.key), stable]);
    return () => setProps(props.filter((p) => p !== stable));
  }, [stable, active]);
}

/* ------------------------------------------------------------------ */
/* Loading                                                             */
/* ------------------------------------------------------------------ */

/**
 * What the opening screen waits for, counted by the scene itself.
 *
 * drei's `useProgress` does this too, but importing it from the hub pulled the
 * whole of three.js into the page's first bundle — in front of the very screen
 * that exists to cover that download.
 */
const loaded = new Set<string>();
const loadListeners = new Set<() => void>();

export function reportLoaded(key: string) {
  if (loaded.has(key)) return;
  loaded.add(key);
  loadListeners.forEach((fn) => fn());
}

export const useLoadedCount = () =>
  useSyncExternalStore(
    (fn) => {
      loadListeners.add(fn);
      return () => loadListeners.delete(fn);
    },
    () => loaded.size,
    () => 0,
  );

/* ------------------------------------------------------------------ */
/* Input shared with the render loop                                   */
/* ------------------------------------------------------------------ */

/**
 * Mutable on purpose. The render loop reads these every frame; routing them
 * through React would re-render the tree on every pointer move.
 */
export const input = {
  /** Pointer in -1..1, y up. */
  x: 0,
  y: 0,
  /** Hub object under the pointer or holding keyboard focus. */
  hovered: null as string | null,
  /** Turn applied by dragging the hero object, plus what is left of the throw. */
  dragYaw: 0,
  dragVelocity: 0,
  dragging: false,
};
