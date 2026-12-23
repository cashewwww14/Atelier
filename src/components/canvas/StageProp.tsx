"use client";

import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import type { Group, Mesh, MeshBasicMaterial } from "three";
import { getStage, input, type PropSpec } from "@/lib/stage";
import { useFitted } from "./Fit";
import { applyOpacity, damp, standIn } from "./pose";
import { Shadow } from "./Shadow";

/** A model that belongs to one page: stands in its stage and turns as you pass. */
export function StageProp({ spec, exiting, reduced }: { spec: PropSpec; exiting: boolean; reduced: boolean }) {
  const gltf = useGLTF(spec.model);
  const { object, extent, materials } = useFitted(gltf.scene);
  const outer = useRef<Group>(null);
  const inner = useRef<Group>(null);
  const shadow = useRef<Mesh>(null);
  const size = useThree((s) => s.size);
  const viewport = useThree((s) => s.viewport);
  const presence = useRef(0);
  const lean = useRef(0);

  useFrame((_, delta) => {
    const g = outer.current;
    const model = inner.current;
    if (!g || !model) return;
    const dt = Math.min(delta, 1 / 20);
    const el = getStage(`prop:${spec.key}`);
    const pose = el && standIn(el, extent, {
      width: size.width,
      height: size.height,
      vw: viewport.width,
      vh: viewport.height,
    }, spec.yaw);
    g.visible = Boolean(pose?.onScreen);
    if (!pose || !el || !pose.onScreen) return;

    presence.current = reduced ? 1 : damp(presence.current, exiting ? 0 : 1, exiting ? 9 : 2.4, dt);
    lean.current = damp(lean.current, reduced ? 0 : input.x, 3, dt);

    // -1 as the stage comes in at the bottom of the window, +1 as it leaves.
    const r = el.getBoundingClientRect();
    const passed = reduced ? 0 : 1 - ((r.top + r.height / 2) / size.height) * 2;

    g.position.set(pose.x, pose.y - (1 - presence.current) * 0.4, 0);
    g.scale.setScalar(pose.scale);
    model.rotation.set(spec.pitch, spec.yaw + passed * spec.turn + lean.current * 0.14, 0);
    applyOpacity(materials, presence.current);
    if (shadow.current) (shadow.current.material as MeshBasicMaterial).opacity = presence.current * 0.36;
  });

  return (
    <group ref={outer} visible={false}>
      {!spec.hung && <Shadow ref={shadow} width={Math.max(extent.x, extent.z)} depth={extent.z} />}
      <group ref={inner}>
        <primitive object={object} />
      </group>
    </group>
  );
}
