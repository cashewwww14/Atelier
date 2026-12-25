"use client";

import dynamic from "next/dynamic";
import { Component, type ReactNode } from "react";
import { useQuality, useReducedMotion, useWideWindow } from "@/lib/env";
import { useScene } from "@/lib/scene-state";

const WorldCanvas = dynamic(() => import("./WorldCanvas").then((m) => m.WorldCanvas), { ssr: false });

/** A lost context or a driver that gives up must not take the page with it. */
class Quiet extends Component<{ children: ReactNode; onFail: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * The 3D layer, mounted once in the root layout and never unmounted.
 *
 * Putting the canvas in a page would restart it on every navigation: a WebGL
 * context torn down, a dozen models loaded again, and a hard cut where the
 * whole design depends on continuity. Here it keeps running while the pages
 * change around it, and a page change is a camera move.
 *
 * It sits between the page's background and its words, so the name on the hub
 * is behind the treetops while every label stays in front, and it never takes
 * the pointer: what is clicked, tabbed to and read is always a real element.
 */
export function SceneRoot() {
  const { focused, leaving, onHub, entered, webgl, giveUp } = useScene();
  const reduced = useReducedMotion();
  const wide = useWideWindow();
  const quality = useQuality();
  if (!webgl) return null;

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[5] print:hidden">
      <Quiet onFail={giveUp}>
        <WorldCanvas
          onHub={onHub}
          focused={focused}
          leaving={leaving}
          entered={entered}
          calm={reduced}
          tall={!wide}
          lite={quality !== "high"}
          onTooSlow={giveUp}
        />
      </Quiet>
    </div>
  );
}
