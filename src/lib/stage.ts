"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { ModelKey } from "@/world/layout";

/**
 * Stages: ordinary page elements the world shows through.
 *
 * The page lays itself out with CSS and marks a box as a stage. Every frame the
 * scene reads where that box is and points a camera at the right place for it,
 * so layout decides where things go and the scene follows, including while the
 * page scrolls.
 *
 * Keys in use:
 *   hero:<id>   the opening of a place's own section
 *   next:<id>   the end of another section, where it waits to be visited
 *   prop:<key>  a detail of the world that belongs to one page
 *   stop:<n>    an entry in the journey on the About page; measured, not drawn in
 *   ghost       where the opening of a section *will* be, before it is mounted
 *   door        the arch over the opening screen
 */
const stages = new Map<string, HTMLElement>();

export const getStage = (key: string) => stages.get(key);
export const allStages = () => stages.entries();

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

/* ------------------------------------------------------------------ */
/* Models only one page needs                                          */
/* ------------------------------------------------------------------ */

const asked = new Set<ModelKey>();
const askListeners = new Set<(key: ModelKey) => void>();

/** Fetches a model that is not part of the hub, once its page comes near it. */
export function askFor(key: ModelKey) {
  if (asked.has(key)) return;
  asked.add(key);
  askListeners.forEach((fn) => fn(key));
}

/** Told about everything asked for, including before anyone was listening. */
export function onAsked(fn: (key: ModelKey) => void) {
  askListeners.add(fn);
  asked.forEach(fn);
  return () => {
    askListeners.delete(fn);
  };
}

/* ------------------------------------------------------------------ */
/* Loading                                                             */
/* ------------------------------------------------------------------ */

/**
 * What the opening screen waits for, counted by the scene itself, so that the
 * screen covering the download of three.js does not have to import it.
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
  /** Pointer in -1..1, y up, and in pixels. `over` once a mouse has been seen. */
  x: 0,
  y: 0,
  px: 0,
  py: 0,
  over: false,
  /** Place under the pointer or holding keyboard focus. */
  hovered: null as string | null,
  /** Turn applied by dragging the opening of a section, plus what is left of the throw. */
  dragYaw: 0,
  dragVelocity: 0,
  dragging: false,
};
