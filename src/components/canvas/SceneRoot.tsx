"use client";

import dynamic from "next/dynamic";
import { Component, type ReactNode } from "react";
import { useReducedMotion } from "@/lib/env";
import { useScene } from "@/lib/scene-state";

const HubScene = dynamic(() => import("./HubScene").then((m) => m.HubScene), { ssr: false });

/** A model that fails to load, or a lost context, must not take the page with it. */
class Quiet extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * The 3D layer, mounted once in the root layout and never unmounted.
 *
 * Putting the canvas in a page would restart it on every navigation — a WebGL
 * context teardown, a reload of four models, and a hard cut where the whole
 * design depends on continuity. Here it simply keeps running while the pages
 * change above it.
 *
 * It never takes the pointer. The page's own buttons and links sit over the
 * stages, so hovering, clicking, tabbing and touching all go through real
 * elements and the scene only reacts.
 */
export function SceneRoot() {
  const { focused, leaving, exiting, onHub, entered, webgl } = useScene();
  const reduced = useReducedMotion();
  if (!webgl) return null;

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0">
      <Quiet>
        <HubScene
          focused={focused}
          leaving={leaving}
          exiting={exiting}
          onHub={onHub}
          entered={entered}
          reduced={reduced}
        />
      </Quiet>
    </div>
  );
}
