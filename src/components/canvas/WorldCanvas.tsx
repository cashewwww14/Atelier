"use client";

import { useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { setConsoleFunction } from "three";
import { sendFor } from "@/world/files";
import { canCompareDepth } from "@/world/shade";
import { WorldScene, type WorldSceneProps } from "./WorldScene";

// Fiber still keeps time with a THREE.Clock, which three has started to warn
// about on every visit. Anything else it has to say is passed on.
setConsoleFunction((type: "log" | "warn" | "error", message: string, ...rest: unknown[]) => {
  if (!message.startsWith("THREE.Clock:")) console[type](message, ...rest);
});

interface WorldCanvasProps extends Omit<WorldSceneProps, "onSharpness"> {
  /** The place the current page belongs to. */
  focused: string | null;
}

/** The canvas itself: transparent, as wide as the window, and never in the way. */
export function WorldCanvas({ focused, ...props }: WorldCanvasProps) {
  // A little under a laptop's own density: nobody can tell on a moving
  // miniature, and it is a third fewer pixels to fill.
  const [sharpness, setSharpness] = useState<number | null>(null);
  const [shadows, setShadows] = useState<"percentage" | "basic">("percentage");

  // Sent for before there is a world to put it in, which takes a while to cut.
  const start = useRef({ focused, entered: props.entered });
  useEffect(() => sendFor(start.current.focused, !start.current.entered), []);

  return (
    <Canvas
      dpr={[1, sharpness ?? (props.lite ? 1.6 : 1.75)]}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance", stencil: false }}
      shadows={shadows}
      onCreated={({ gl }) => {
        if (!canCompareDepth(gl)) setShadows("basic");
      }}
      style={{ pointerEvents: "none" }}
      resize={{ scroll: false, debounce: { scroll: 0, resize: 60 } }}
    >
      <WorldScene {...props} onSharpness={setSharpness} />
    </Canvas>
  );
}
