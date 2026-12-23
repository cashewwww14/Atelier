"use client";

import { useRef, type ReactNode } from "react";

/** Leans its child toward a nearby mouse. For the one or two controls that matter. */
export function Magnetic({ children, strength = 0.28 }: { children: ReactNode; strength?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  return (
    <span
      ref={ref}
      className="magnetic inline-block"
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse" || !ref.current) return;
        const r = e.currentTarget.getBoundingClientRect();
        ref.current.style.setProperty("--mx", `${(e.clientX - r.left - r.width / 2) * strength}px`);
        ref.current.style.setProperty("--my", `${(e.clientY - r.top - r.height / 2) * strength}px`);
      }}
      onPointerLeave={() => {
        ref.current?.style.setProperty("--mx", "0px");
        ref.current?.style.setProperty("--my", "0px");
      }}
    >
      <span className="magnetic-body inline-block">{children}</span>
    </span>
  );
}
