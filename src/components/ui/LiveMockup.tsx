"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { Frame } from "@/data/projects";
import { BrowserFrame } from "./frames/BrowserFrame";
import { PhoneFrame } from "./frames/PhoneFrame";
import { MOCKUPS, MOCKUP_URLS } from "./mockups";

const DESIGN = { w: 1280, h: 800 };

/** Below this the type inside a desktop interface stops being readable. */
const MIN_SCALE = 0.56;

/**
 * Scales the desktop mockups to fit while keeping them usable.
 *
 * `zoom` rather than `transform: scale()` — transform promotes the panel to
 * its own composited layer and leaves hit-testing to fight the matrix, while
 * zoom scales during layout, so text is laid out at its final size and every
 * button still sits exactly where it is drawn.
 *
 * On a phone, fitting 1280px across would shrink the type to four pixels, so
 * it stops shrinking and scrolls sideways instead. The height is in container
 * units: right before anything is measured, so the page never jumps.
 */
function Scaled({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = (width: number) => setScale(Math.max(MIN_SCALE, width / DESIGN.w));
    fit(el.clientWidth);
    const ro = new ResizeObserver(([entry]) => fit(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div style={{ containerType: "inline-size" }}>
      <div
        ref={ref}
        className="overflow-x-auto overflow-y-hidden overscroll-x-contain"
        style={{ height: `max(${(DESIGN.h / DESIGN.w) * 100}cqw, ${DESIGN.h * MIN_SCALE}px)` }}
      >
        <div
          style={{
            width: DESIGN.w,
            height: DESIGN.h,
            zoom: scale || undefined,
            visibility: scale ? "visible" : "hidden",
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

interface LiveMockupProps {
  id: string;
  accent: string;
  frame: Frame;
}

/**
 * The running interface. Nothing here is a screenshot — the controls work, and
 * every figure inside is invented sample data.
 */
export function LiveMockup({ id, accent, frame }: LiveMockupProps) {
  const Mockup = MOCKUPS[id];
  if (!Mockup) return null;

  return (
    <figure className="m-0">
      {frame === "phone" ? (
        <div className="flex justify-center">
          <PhoneFrame accent={accent}>
            <Mockup />
          </PhoneFrame>
        </div>
      ) : (
        <BrowserFrame url={MOCKUP_URLS[id]} accent={accent}>
          <Scaled>
            <Mockup />
          </Scaled>
        </BrowserFrame>
      )}

      <figcaption className="label mt-4 text-center">
        This runs. Click around; all the data in it is made up.
        {frame === "browser" && <span className="md:hidden"> Swipe sideways to see the rest.</span>}
      </figcaption>
    </figure>
  );
}
