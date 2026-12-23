"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import type { Group, Mesh, MeshBasicMaterial } from "three";
import type { HubObject } from "@/data/hub";
import { EXIT_MS } from "@/lib/scene-state";
import { getStage, input, reportLoaded } from "@/lib/stage";
import { useFitted } from "./Fit";
import {
  applyOpacity,
  clamp01,
  damp,
  easeInOut,
  easeOut,
  mix,
  mixPose,
  standIn,
  type Frame,
  type Pose,
} from "./pose";
import { Shadow } from "./Shadow";

/**
 * What the object is doing:
 *
 *   waiting   behind the arch, before the door is opened
 *   hub       in its slot in the line-up
 *   diving    picked up — coming to the middle of the frame, turning
 *   swept     not picked — clearing the stage
 *   hero      standing in the opening of its own section
 *   next      waiting at the end of someone else's
 *   away      nowhere on this page
 */
type Phase = "waiting" | "hub" | "diving" | "swept" | "hero" | "next" | "away";

/** How long each phase takes to reach, in ms. `next` and `away` just happen. */
const TRAVEL: Record<Phase, number> = {
  waiting: 0,
  hub: 1350,
  diving: EXIT_MS,
  swept: 620,
  hero: 1250,
  next: 0,
  away: 420,
};

const TURN = Math.PI * 2;

export interface SceneFlags {
  focused: string | null;
  leaving: string | null;
  onHub: boolean;
  entered: boolean;
  reduced: boolean;
}

interface Props extends SceneFlags {
  item: HubObject;
  index: number;
}

/**
 * One of the four navigation objects.
 *
 * Every move is a tween from wherever the object is *now* to a target that is
 * recomputed each frame. That is what lets a journey be interrupted at any
 * point without a jump, and lets the target itself keep moving — the page can
 * scroll while the object is still on its way to it. Once the tween is over the
 * object is locked to its stage with no lag.
 */
export function WorkshopObject({ item, index, focused, leaving, onHub, entered, reduced }: Props) {
  const gltf = useGLTF(item.model);
  const { object, extent, materials } = useFitted(gltf.scene);
  const outer = useRef<Group>(null);
  const inner = useRef<Group>(null);
  const shadow = useRef<Mesh>(null);
  const size = useThree((s) => s.size);
  const viewport = useThree((s) => s.viewport);

  const phaseRef = useRef<Phase | null>(null);
  const from = useRef<Pose | null>(null);
  const now = useRef<Pose | null>(null);
  const startedAt = useRef(0);

  const hover = useRef(0);
  const hoverTurn = useRef(0);
  const lean = useRef({ x: 0, y: 0 });

  useEffect(() => reportLoaded(item.id), [item.id]);

  const phase: Phase =
    leaving === item.id
      ? "diving"
      : leaving !== null
        ? "swept"
        : focused === item.id
          ? "hero"
          : onHub
            ? entered
              ? "hub"
              : "waiting"
            : focused !== null
              ? "next"
              : "away";

  useFrame(({ clock }, delta) => {
    const g = outer.current;
    const model = inner.current;
    if (!g || !model) return;
    const dt = Math.min(delta, 1 / 20);
    const t = clock.elapsedTime;
    const ms = performance.now();
    const frame: Frame = {
      width: size.width,
      height: size.height,
      vw: viewport.width,
      vh: viewport.height,
    };

    /* ---- where it should be ---- */

    let target: Pose | null = null;
    let onScreen = true;

    if (phase === "hub" || phase === "waiting") {
      const el = getStage(`hub:${item.id}`);
      const pose = el && standIn(el, extent, frame, item.yaw);
      if (pose) {
        target =
          phase === "hub"
            ? pose
            : // Far back, gathered toward the middle and unseen: the arch frames
              // the words, and going through it is what brings these forward.
              { ...pose, x: pose.x * 0.42, y: pose.y * 0.55, z: -9, opacity: 0, yaw: -0.8 };
      }
    } else if (phase === "diving") {
      // Close to the camera, filling most of the frame, a little over half a
      // turn in. The rest of the turn happens on the way to the stage.
      const reach = 5;
      const h = frame.vh * (reach / 12);
      const w = frame.vw * (reach / 12);
      const s = Math.min((h * 0.86) / extent.y, (w * 0.8) / Math.max(extent.x, extent.z));
      target = { x: 0, y: -(s * extent.y) / 2, z: 12 - reach, scale: s, opacity: 1, yaw: TURN * 0.6 };
    } else if (phase === "hero" || phase === "next") {
      const el = getStage(`${phase}:${item.id}`);
      const pose = el && standIn(el, extent, frame);
      if (pose) {
        onScreen = pose.onScreen;
        target = { ...pose, yaw: phase === "hero" ? TURN : 0 };
      }
    }

    /* ---- how it gets there ---- */

    if (phaseRef.current !== phase) {
      phaseRef.current = phase;
      startedAt.current = ms;
      from.current = now.current;
    }

    if (!target) {
      const last = from.current ?? now.current;
      if (!last) {
        g.visible = false;
        return;
      }
      if (phase === "swept") {
        const side = last.x === 0 ? (index < 2 ? -1 : 1) : Math.sign(last.x);
        target = { ...last, x: last.x + side * frame.vw * 0.55, opacity: 0, yaw: last.yaw + side * 0.8 };
      } else {
        // Its page has not mounted its stage yet (or has none): hold still, or
        // fade where it stands.
        target = phase === "hero" ? last : { ...last, opacity: 0 };
      }
    }

    // First appearance, or a hero stage reached without a dive: rise into place
    // rather than being there already.
    if (!from.current) from.current = { ...target, y: target.y - 0.5, opacity: 0, yaw: target.yaw - 0.7 };

    const delay = phase === "hub" ? index * 70 : 0;
    const duration = reduced ? 0 : TRAVEL[phase];
    const p = duration === 0 ? 1 : clamp01((ms - startedAt.current - delay) / duration);
    const k = phase === "swept" ? p * p : phase === "diving" ? easeInOut(p) : easeOut(p);
    const pose = mixPose(from.current, target, k);
    now.current = pose;

    g.visible = pose.opacity > 0.01 && onScreen;
    if (!g.visible) return;

    /* ---- what it does while it is there ---- */

    const calm = reduced ? 0 : 1;
    const settled = phase === "hub" || phase === "hero" || phase === "next" ? k * calm : 0;

    const wants = phase === "hub" && input.hovered === item.id;
    hover.current = damp(hover.current, wants ? 1 : 0, 6, dt);
    if (wants && !reduced) {
      hoverTurn.current += dt * 0.7;
    } else {
      // To the nearest whole turn, not to zero, so a long hover never unwinds.
      hoverTurn.current = damp(hoverTurn.current, Math.round(hoverTurn.current / TURN) * TURN, 2.6, dt);
    }

    lean.current.x = damp(lean.current.x, input.x * settled, 3.5, dt);
    lean.current.y = damp(lean.current.y, input.y * settled, 3.5, dt);

    let extraYaw = hoverTurn.current + lean.current.x * 0.16;
    if (phase === "hero") {
      if (!input.dragging) {
        input.dragYaw += input.dragVelocity * dt;
        input.dragVelocity = damp(input.dragVelocity, 0, 2.2, dt);
      }
      extraYaw += input.dragYaw;
      // Turns as its section scrolls away: you walk past it.
      extraYaw += (window.scrollY / frame.height) * 1.5 * calm;
    }

    const lift = hover.current * 0.16 * calm;
    g.position.set(
      pose.x + lean.current.x * 0.05 * (index % 2 ? 1 : 1.6),
      pose.y,
      pose.z,
    );
    g.scale.setScalar(pose.scale * (1 + hover.current * 0.045));

    model.position.y = lift / Math.max(pose.scale, 0.001);
    model.rotation.set(
      item.pitch - lean.current.y * 0.05,
      item.yaw + pose.yaw + extraYaw + Math.sin(t * 0.3 + index * 1.7) * 0.035 * settled,
      0,
    );

    applyOpacity(materials, pose.opacity);
    if (shadow.current) {
      // Only on the ground: gone while the object is in the air.
      const grounded = phase === "hub" || phase === "hero" || phase === "next" ? k : phase === "waiting" ? 0.5 : 1 - k;
      (shadow.current.material as MeshBasicMaterial).opacity =
        pose.opacity * grounded * mix(0.42, 0.26, hover.current);
    }
  });

  return (
    <group ref={outer} visible={false}>
      <Shadow ref={shadow} width={Math.max(extent.x, extent.z * 0.8)} depth={extent.z} />
      <group ref={inner}>
        <primitive object={object} />
      </group>
    </group>
  );
}
