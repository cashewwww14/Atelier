"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { hubObject } from "@/data/hub";
import { useScene } from "@/lib/scene-state";
import { input, useSceneProp, useStage } from "@/lib/stage";

/** Stand-in for browsers without WebGL. Purely a picture; the page carries the words. */
function Poster({ src }: { src: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" className="absolute inset-0 h-full w-full object-contain object-bottom" />
  );
}

interface StageProps {
  id: string;
  className?: string;
  style?: CSSProperties;
}

/** A box one of the four navigation objects stands in. */
export function ObjectStage({ slot, id, className = "", style }: StageProps & { slot: "hub" | "hero" | "next" }) {
  const ref = useStage(`${slot}:${id}`);
  const { webgl } = useScene();
  return (
    <div ref={ref} aria-hidden className={`relative ${className}`} style={style}>
      {!webgl && <Poster src={hubObject(id)!.poster} />}
    </div>
  );
}

/**
 * The object at the top of its own section, which can be turned by hand.
 *
 * The drag surface is this element, not the canvas, so the text around it stays
 * selectable and a vertical swipe on a phone still scrolls the page.
 */
export function HeroStage({ id, className = "" }: StageProps) {
  const ref = useStage(`hero:${id}`);
  const { webgl } = useScene();
  const last = useRef({ x: 0, t: 0 });
  const [touched, setTouched] = useState(false);

  useEffect(() => () => void (input.dragging = false), []);

  if (!webgl) {
    return (
      <div aria-hidden className={`relative ${className}`}>
        <Poster src={hubObject(id)!.poster} />
      </div>
    );
  }

  return (
    <div
      ref={ref}
      aria-hidden
      className={`group relative cursor-grab touch-pan-y select-none active:cursor-grabbing ${className}`}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        input.dragging = true;
        input.dragVelocity = 0;
        last.current = { x: e.clientX, t: e.timeStamp };
        setTouched(true);
      }}
      onPointerMove={(e) => {
        if (!input.dragging) return;
        const dx = (e.clientX - last.current.x) * 0.0085;
        const dt = Math.max(e.timeStamp - last.current.t, 1) / 1000;
        input.dragYaw += dx;
        input.dragVelocity = Math.max(-7, Math.min(7, dx / dt));
        last.current = { x: e.clientX, t: e.timeStamp };
      }}
      onPointerUp={() => (input.dragging = false)}
      onPointerCancel={() => (input.dragging = false)}
    >
      <span
        className="label pointer-events-none absolute -bottom-9 left-1/2 -translate-x-1/2 whitespace-nowrap lg:left-0 lg:translate-x-0 transition-opacity duration-700"
        style={{ opacity: touched ? 0 : 1 }}
      >
        Drag to turn
      </span>
    </div>
  );
}

interface PropStageProps {
  name: string;
  model: string;
  poster: string;
  yaw?: number;
  pitch?: number;
  turn?: number;
  hung?: boolean;
  className?: string;
}

/** A one-off model. It starts loading when its place on the page comes near. */
export function PropStage({ name, model, poster, yaw = 0, pitch = 0.08, turn = 0.6, hung, className = "" }: PropStageProps) {
  const register = useStage(`prop:${name}`);
  const el = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const { webgl } = useScene();
  useSceneProp({ key: name, model, yaw, pitch, turn, hung }, near && webgl);

  useEffect(() => {
    const node = el.current;
    if (!node) return;
    const release = register(node);
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setNear(true);
        io.disconnect();
      },
      { rootMargin: "60% 0px" },
    );
    io.observe(node);
    return () => {
      io.disconnect();
      release?.();
    };
  }, [register]);

  return (
    <div ref={el} aria-hidden className={`relative ${className}`}>
      {!webgl && <Poster src={poster} />}
    </div>
  );
}
