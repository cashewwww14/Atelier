"use client";

import { useEffect, useRef, useState } from "react";
import { useScene } from "@/lib/scene-state";
import { askFor, input, useStage } from "@/lib/stage";
import type { ModelKey } from "@/world/layout";

/** Stand-in for browsers without WebGL. Purely a picture; the page carries the words. */
function Picture({ of }: { of: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`/world/${of}.webp`} alt="" className="absolute inset-0 h-full w-full object-contain" />
  );
}

interface StageProps {
  id: string;
  className?: string;
}

interface HeroStageProps extends StageProps {
  /** Says that it can be turned. Left out where the place fills its frame. */
  hint?: boolean;
}

/** A box one of the four places is seen through, at the end of another's page. */
export function PlaceStage({ id, className = "" }: StageProps) {
  const ref = useStage(`next:${id}`);
  const { webgl } = useScene();
  return (
    <div ref={ref} aria-hidden className={`relative ${className}`}>
      {!webgl && <Picture of={id} />}
    </div>
  );
}

/**
 * The place at the top of its own section, which can be turned by hand.
 *
 * The drag surface is this element, not the canvas, so the text around it stays
 * selectable and a vertical swipe on a phone still scrolls the page.
 */
export function HeroStage({ id, className = "", hint = true }: HeroStageProps) {
  const ref = useStage(`hero:${id}`);
  const { webgl } = useScene();
  const last = useRef({ x: 0, t: 0 });
  const [touched, setTouched] = useState(false);

  useEffect(() => () => void (input.dragging = false), []);

  if (!webgl) {
    return (
      <div aria-hidden className={className}>
        <Picture of={id} />
      </div>
    );
  }

  return (
    <div
      ref={ref}
      aria-hidden
      className={`group cursor-grab touch-pan-y select-none active:cursor-grabbing ${className}`}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        input.dragging = true;
        input.dragVelocity = 0;
        last.current = { x: e.clientX, t: e.timeStamp };
        setTouched(true);
      }}
      onPointerMove={(e) => {
        if (!input.dragging) return;
        const dx = (e.clientX - last.current.x) * 0.006;
        const dt = Math.max(e.timeStamp - last.current.t, 1) / 1000;
        input.dragYaw += dx;
        input.dragVelocity = Math.max(-5, Math.min(5, dx / dt));
        last.current = { x: e.clientX, t: e.timeStamp };
      }}
      onPointerUp={() => (input.dragging = false)}
      onPointerCancel={() => (input.dragging = false)}
    >
      {hint && (
        // Under the place where the words are too, on the line the title starts with.
        <span
          className="label pointer-events-none absolute right-[var(--shell-pad)] top-[calc(100%+1svh)] whitespace-nowrap text-[1rem]! transition-opacity duration-700 beside:top-5 [@media(max-height:500px)]:hidden"
          style={{ opacity: touched ? 0 : 1 }}
        >
          Drag to look around
        </span>
      )}
    </div>
  );
}

/** Where the opening of any section will be, so the camera can set off early. */
export function StageGhost() {
  const ref = useStage("ghost");
  return <div ref={ref} aria-hidden className="hero-stage pointer-events-none invisible" style={{ position: "fixed" }} />;
}

interface PropStageProps {
  /** A detail of the world; see `PROPS` in `canvas/sights.ts`. */
  name: string;
  /** A model it needs that the hub does not. */
  model?: ModelKey;
  className?: string;
}

/** A corner of the world shown on its own, further down a page. */
export function PropStage({ name, model, className = "" }: PropStageProps) {
  const register = useStage(`prop:${name}`);
  const el = useRef<HTMLDivElement>(null);
  const { webgl } = useScene();

  useEffect(() => {
    const node = el.current;
    if (!node) return;
    // Not a stage until it is near, or the page would open with it.
    let release: (() => void) | undefined;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        if (model) askFor(model);
        release = register(node) ?? undefined;
        io.disconnect();
      },
      { rootMargin: "60% 0px" },
    );
    io.observe(node);
    return () => {
      io.disconnect();
      release?.();
    };
  }, [register, model]);

  return (
    <div ref={el} aria-hidden className={`relative ${className}`}>
      {!webgl && <Picture of={name} />}
    </div>
  );
}
