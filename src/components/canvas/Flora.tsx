"use client";

import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { DoubleSide, type Group } from "three";
import { getStage, input } from "@/lib/stage";
import { useFitted } from "./Fit";
import { damp } from "./pose";

const MODELS = {
  harebell: "/models/harebell.glb",
  daisy: "/models/daisy.glb",
  cornflower: "/models/cornflower.glb",
} as const;

interface Plant {
  model: keyof typeof MODELS;
  /** Hub stage it grows beside. */
  at: string;
  /** Offset from the middle of that stage, in half-widths. */
  dx: number;
  /** Height in pixels on a 900px-tall window; scales with the window. */
  h: number;
  /** Drop below the ground line in pixels, which reads as standing nearer. */
  drop: number;
  yaw: number;
  /** Left out on small screens, where the line-up needs the room. */
  wide?: boolean;
}

const PLANTS: Plant[] = [
  { model: "harebell", at: "about", dx: -0.5, h: 118, drop: 6, yaw: 0.2 },
  { model: "daisy", at: "about", dx: 0.62, h: 74, drop: 12, yaw: -0.4 },
  { model: "cornflower", at: "work", dx: 0.94, h: 84, drop: 10, yaw: 0.9, wide: true },
  { model: "daisy", at: "work", dx: -0.98, h: 58, drop: 16, yaw: 1.1, wide: true },
  { model: "harebell", at: "figure", dx: 0.92, h: 96, drop: 8, yaw: 2.6, wide: true },
  { model: "cornflower", at: "craft", dx: -0.72, h: 92, drop: 10, yaw: -0.3 },
  { model: "daisy", at: "craft", dx: 0.7, h: 64, drop: 14, yaw: 0.5, wide: true },
  { model: "daisy", at: "contact", dx: -0.78, h: 96, drop: 12, yaw: 0.3 },
  { model: "cornflower", at: "contact", dx: -0.6, h: 62, drop: 18, yaw: 1.7, wide: true },
  { model: "harebell", at: "contact", dx: 0.86, h: 124, drop: 8, yaw: 3.4 },
];

function Stem({ plant, index, growing, reduced }: { plant: Plant; index: number; growing: boolean; reduced: boolean }) {
  const gltf = useGLTF(MODELS[plant.model]);
  // Petals and leaves are single sheets, so both faces have to be drawn.
  const { object, extent } = useFitted(gltf.scene, DoubleSide);
  const group = useRef<Group>(null);
  const size = useThree((s) => s.size);
  const viewport = useThree((s) => s.viewport);
  const growth = useRef(0);
  const bend = useRef(0);
  const waited = useRef(0);

  useFrame(({ clock }, delta) => {
    const g = group.current;
    if (!g) return;
    const dt = Math.min(delta, 1 / 20);
    waited.current = growing ? waited.current + dt : 0;
    const up = growing && waited.current > 0.75 + index * 0.09;
    growth.current = reduced ? (growing ? 1 : 0) : damp(growth.current, up ? 1 : 0, up ? 2.6 : 9, dt);

    const el = getStage(`hub:${plant.at}`);
    g.visible = growth.current > 0.01 && Boolean(el);
    if (!g.visible || !el) return;

    const r = el.getBoundingClientRect();
    const unit = viewport.height / size.height;
    const cx = r.left + r.width / 2 + (plant.dx * r.width) / 2;
    const s = ((plant.h * unit * (size.height / 900)) / extent.y) * growth.current;
    g.position.set((cx - size.width / 2) * unit, (size.height / 2 - r.bottom - plant.drop) * unit, 0.6);
    g.scale.setScalar(s);

    if (reduced) return;
    // Bends away from a pointer passing close by, as if brushed.
    const px = ((input.x + 1) / 2) * size.width;
    const py = ((1 - input.y) / 2) * size.height;
    const dist = Math.hypot(px - cx, (py - r.bottom + plant.h * 0.6) * 0.8);
    const push = dist < 130 ? (1 - dist / 130) * Math.sign(cx - px || 1) : 0;
    bend.current = damp(bend.current, push, 4, dt);
    const t = clock.elapsedTime;
    g.rotation.set(
      0.05,
      plant.yaw,
      -bend.current * 0.42 + Math.sin(t * 0.9 + index * 1.3) * 0.035 + Math.sin(t * 2.1 + index) * 0.012,
    );
  });

  return (
    <group ref={group} visible={false}>
      <primitive object={object} />
    </group>
  );
}

/** Flowers at the feet of the line-up. They come up once someone has arrived. */
export function Flora({ growing, compact, reduced }: { growing: boolean; compact: boolean; reduced: boolean }) {
  return PLANTS.filter((p) => !compact || !p.wide).map((plant, i) => (
    <Stem key={`${plant.at}-${plant.dx}`} plant={plant} index={i} growing={growing} reduced={reduced} />
  ));
}
