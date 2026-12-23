"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import type { Group } from "three";
import { getStage, input, reportLoaded } from "@/lib/stage";
import { useFitted } from "./Fit";
import { applyOpacity, clamp01, damp, easeOut, mix, standIn } from "./pose";

export const ARCH_MODEL = "/models/gerbang-ranting.glb";

/** From the click to the arch being behind you. */
const WALK_MS = 1500;

/**
 * The birch arch over the opening screen.
 *
 * Opening the door does not fade it out — it comes toward the camera and passes
 * either side, so the visitor goes through it and the line-up is what they find
 * on the other side.
 */
export function Arch({ entered, reduced, onGone }: { entered: boolean; reduced: boolean; onGone: () => void }) {
  const gltf = useGLTF(ARCH_MODEL);
  const { object, extent, materials } = useFitted(gltf.scene);
  const group = useRef<Group>(null);
  const size = useThree((s) => s.size);
  const viewport = useThree((s) => s.viewport);
  const appeared = useRef(0);
  const walkedAt = useRef<number | null>(null);
  const rest = useRef<{ x: number; y: number; scale: number } | null>(null);
  const lean = useRef(0);

  useEffect(() => reportLoaded("arch"), []);

  useFrame((_, delta) => {
    const g = group.current;
    if (!g) return;
    const dt = Math.min(delta, 1 / 20);

    if (!entered) {
      const el = getStage("door");
      const pose = el && standIn(el, extent, {
        width: size.width,
        height: size.height,
        vw: viewport.width,
        vh: viewport.height,
      }, 0);
      if (pose) rest.current = pose;
    } else if (walkedAt.current === null) {
      walkedAt.current = performance.now();
    }
    if (!rest.current) return;

    appeared.current = reduced ? 1 : clamp01(appeared.current + dt / 1.2);
    const rise = easeOut(appeared.current);
    const walk = walkedAt.current === null ? 0 : clamp01((performance.now() - walkedAt.current) / (reduced ? 1 : WALK_MS));
    if (walk === 1) {
      onGone();
      return;
    }

    // Accelerates away from a standstill, the way walking off does.
    const go = walk * walk * (3 - 2 * walk);
    lean.current = damp(lean.current, reduced ? 0 : input.x, 3, dt);
    const { x, y, scale } = rest.current;
    g.visible = true;
    g.position.set(
      mix(x, 0, go) - lean.current * 0.06,
      // Eye level drops to the middle of the opening, so the crown passes
      // overhead instead of through the lens.
      mix(y - (1 - rise) * 0.4, -scale * extent.y * 0.46, go),
      go * 12.4,
    );
    g.scale.setScalar(scale);
    g.rotation.y = lean.current * 0.12 * (1 - go);
    applyOpacity(materials, rise * (1 - clamp01((walk - 0.82) / 0.18)));
  });

  return (
    <group ref={group} visible={false}>
      <primitive object={object} />
    </group>
  );
}
