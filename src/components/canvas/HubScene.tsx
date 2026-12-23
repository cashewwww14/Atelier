"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer, useGLTF } from "@react-three/drei";
import { ACESFilmicToneMapping } from "three";
import { HUB, sectionAfter } from "@/data/hub";
import { useIsCompact } from "@/lib/env";
import { useSceneProps } from "@/lib/stage";
import { Arch, ARCH_MODEL } from "./Arch";
import { Flora } from "./Flora";
import { StageProp } from "./StageProp";
import { WorkshopObject, type SceneFlags } from "./WorkshopObject";

/**
 * Studio light for a cream page.
 *
 * A light background needs the opposite rig from a dusk scene: enough ambient
 * that nothing crushes to black against the paper, a warm key from upper left
 * for form, and a cool fill opposite it so the shadow side stays a colour
 * rather than a grey hole.
 */
function StudioLight() {
  return (
    <>
      <ambientLight intensity={0.85} color="#fff8ec" />
      <directionalLight position={[-5, 7, 6]} intensity={2.5} color="#fff1da" />
      <directionalLight position={[6, 2, 4]} intensity={0.6} color="#dbe6f0" />
      <directionalLight position={[2, 4, -6]} intensity={0.9} color="#fff6e6" />

      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={2.2} color="#ffffff" scale={[14, 10, 1]} position={[-5, 6, 7]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={0.9} color="#e6eef5" scale={[14, 10, 1]} position={[7, 2, 5]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={0.7} color="#f6efe2" scale={[18, 18, 1]} rotation-x={Math.PI / 2} position={[0, -8, 0]} />
      </Environment>
    </>
  );
}

/**
 * Draws a frame only when there is something in it.
 *
 * Most of a long page has no object on screen, and an empty transparent canvas
 * the size of the window still costs a full clear and composite every frame.
 */
function RenderWhenVisible() {
  const blank = useRef(false);
  useFrame(({ gl, scene, camera }) => {
    const occupied = scene.children.some((c) => c.type === "Group" && c.visible);
    if (!occupied && blank.current) return;
    gl.render(scene, camera);
    blank.current = !occupied;
  }, 1);
  return null;
}

/**
 * Which navigation models to hold. The hub needs all four at once; a section
 * needs its own and the one waiting at its end, and the rest can follow once
 * the page has had the network to itself.
 */
function useWanted({ onHub, focused }: SceneFlags) {
  const [all, setAll] = useState(onHub);
  useEffect(() => {
    if (all) return;
    const t = window.setTimeout(() => setAll(true), onHub ? 0 : 3000);
    return () => window.clearTimeout(t);
  }, [all, onHub]);
  if (all || onHub) return HUB;
  if (!focused) return [];
  const next = sectionAfter(focused).id;
  return HUB.filter((h) => h.id === focused || h.id === next);
}

export function HubScene({ exiting, ...flags }: SceneFlags & { exiting: boolean }) {
  const compact = useIsCompact();
  const wanted = useWanted(flags);
  const props = useSceneProps();
  const { onHub, entered, leaving, reduced } = flags;
  const [archUp, setArchUp] = useState(onHub && !entered);
  // Once planted they stay planted, so coming back to the hub is instant.
  const [planted, setPlanted] = useState(false);
  if (!planted && onHub && entered) setPlanted(true);

  return (
    <Canvas
      dpr={[1, compact ? 1.75 : 2]}
      // A fixed camera: every position in the scene is read off the page, so
      // the camera itself never moves.
      camera={{ fov: 40, near: 0.1, far: 60, position: [0, 0, 12] }}
      gl={{
        antialias: true,
        powerPreference: "high-performance",
        toneMapping: ACESFilmicToneMapping,
        toneMappingExposure: 1.0,
        alpha: true,
      }}
      // Transparent over the page's cream, so 3D and CSS share exactly one
      // background colour and can never drift apart.
      style={{ background: "transparent", pointerEvents: "none" }}
    >
      <StudioLight />
      <RenderWhenVisible />

      {/* One boundary each: a slow model holds up only itself. */}
      {archUp && (
        <Suspense fallback={null}>
          <Arch entered={entered} reduced={reduced} onGone={() => setArchUp(false)} />
        </Suspense>
      )}
      {wanted.map((item) => (
        <Suspense key={item.id} fallback={null}>
          <WorkshopObject item={item} index={HUB.indexOf(item)} {...flags} />
        </Suspense>
      ))}
      {planted && (
        <Suspense fallback={null}>
          <Flora growing={onHub && leaving === null} compact={compact} reduced={reduced} />
        </Suspense>
      )}
      {props.map((spec) => (
        <Suspense key={spec.key} fallback={null}>
          <StageProp spec={spec} exiting={exiting} reduced={reduced} />
        </Suspense>
      ))}
    </Canvas>
  );
}

if (typeof window !== "undefined" && window.location.pathname === "/") {
  useGLTF.preload(ARCH_MODEL);
}
