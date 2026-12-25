"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * Media queries read through useSyncExternalStore rather than an effect that
 * calls setState. The store is the MediaQueryList itself, so the first render
 * already has the right answer instead of correcting itself on the next pass.
 */
function useMediaQuery(query: string, serverFallback = false) {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    [query],
  );

  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => serverFallback,
  );
}

/** The same question the `wide:` variant asks in CSS: a landscape, or a hillside. */
export const useWideWindow = () => useMediaQuery("(min-width: 640px) and (min-aspect-ratio: 1/1)", true);
export const useIsCompact = () => useMediaQuery("(max-width: 860px)");
export const useReducedMotion = () => useMediaQuery("(prefers-reduced-motion: reduce)");
export const useCoarsePointer = () => useMediaQuery("(pointer: coarse)");

/**
 * How much of the scene to build. Decided before the first frame from what the
 * device admits to; the render loop then trades resolution for smoothness by
 * itself, and gives way to pictures if even that is not enough.
 */
export type Quality = "high" | "low";

let weakDevice: boolean | null = null;

function isWeakDevice() {
  if (weakDevice !== null) return weakDevice;
  if (typeof navigator === "undefined") return false;
  const cores = navigator.hardwareConcurrency ?? 4;
  // Only Chromium says how much memory there is. Silence is not weakness.
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  weakDevice = cores <= 4 || memory <= 4;
  return weakDevice;
}

export function useQuality(): Quality {
  const compact = useIsCompact();
  return compact || isWeakDevice() ? "low" : "high";
}
