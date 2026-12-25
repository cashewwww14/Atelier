"use client";

import { useEffect, useState } from "react";
import { profile } from "@/data/profile";
import { useScene } from "@/lib/scene-state";
import { useLoadedCount, useStage } from "@/lib/stage";
import { EXPECTED } from "@/world/models";
import { Magnetic } from "./Magnetic";

/** After this long the door opens whether or not everything has arrived. */
const PATIENCE_MS = 12000;
const TICK_MS = 500;

/**
 * The opening screen — a door, not a timer.
 *
 * Browsers refuse to play audio with sound until the visitor has interacted
 * with the page, so a screen that dismisses itself would land them in a silent
 * hub. Asking them to step inside collects that gesture honestly.
 *
 * The door is a real one: a birch arch, drawn by the scene around these words,
 * with the map of the place lying behind it. Clicking does not fade it away, it
 * walks you through it, and the map stands up.
 *
 * All of the world is made ready behind it, down to having been drawn once, so
 * that nothing is left to do on the way in. But it must always open. A model
 * that never loads, or a browser with no WebGL at all, used to leave this at
 * zero per cent with no way past.
 */
export function Preloader() {
  const { entered, enterSite, webgl } = useScene();
  const count = useLoadedCount();
  const [impatient, setImpatient] = useState(false);
  const [gone, setGone] = useState(entered);
  const door = useStage("door");

  const ready = !webgl || impatient || count >= EXPECTED;
  const share = ready ? 1 : count / EXPECTED;

  // Only time somebody is looking counts: in a tab behind another nothing is drawn.
  useEffect(() => {
    let waited = 0;
    const t = setInterval(() => {
      if (document.visibilityState === "visible") waited += TICK_MS;
      if (waited >= PATIENCE_MS) setImpatient(true);
    }, TICK_MS);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!entered) return;
    const t = setTimeout(() => setGone(true), 900);
    return () => clearTimeout(t);
  }, [entered]);

  if (gone) return null;

  return (
    <div
      inert={entered}
      className="absolute inset-0 z-40 grid place-items-center"
      style={{
        opacity: entered ? 0 : 1,
        transform: entered ? "scale(1.35)" : "none",
        transition: "opacity 420ms ease-out, transform 900ms var(--ease-in-out-quint)",
        pointerEvents: entered ? "none" : "auto",
      }}
    >
      {/* One square holds both the arch and the words in its opening, so they
          stay together at every window. A phone on its side has no height to
          spare: the arch takes nearly all of it, and the words come down. */}
      <div className="relative grid aspect-square h-[min(max(86svh,min(97svh,20rem)),96vw)] place-items-center">
        <div ref={door} aria-hidden className="absolute inset-0" />

        <div className="door-words relative mt-[14%] flex w-[56%] flex-col items-center text-center">
          <p className="rise font-display text-[clamp(min(1.55rem,6.6svh),min(6.2vw,5.4svh),3.1rem)] leading-[1.02] text-ink">
            {profile.shortName}&rsquo;s atelier
          </p>
          <p className="rise mt-2.5 text-balance text-[clamp(0.78rem,4.4svh,0.875rem)] leading-snug text-muted roomy:text-[15px]" style={{ animationDelay: "120ms" }}>
            {profile.role}
          </p>

          {/* Loading and ready share one slot, so the swap happens in place. */}
          <div className="relative mt-[7%] grid h-14 w-full place-items-center">
            <span
              role="progressbar"
              aria-label="Loading the atelier"
              aria-valuenow={Math.round(share * 100)}
              className="absolute h-px w-40 overflow-hidden bg-edge transition-opacity duration-500"
              style={{ opacity: ready ? 0 : 1 }}
            >
              <span
                className="block h-full w-full origin-left bg-moss transition-transform duration-700 [transition-timing-function:var(--ease-out-expo)]"
                style={{ transform: `scaleX(${0.06 + share * 0.94})` }}
              />
            </span>

            <span
              className="transition-[opacity,transform] duration-700 [transition-timing-function:var(--ease-out-expo)]"
              style={{ opacity: ready ? 1 : 0, transform: ready ? "none" : "translateY(10px)" }}
            >
              <Magnetic>
                <button onClick={enterSite} disabled={!ready} className="button-solid">
                  Step inside
                </button>
              </Magnetic>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
