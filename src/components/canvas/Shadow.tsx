"use client";

import { useMemo, type Ref } from "react";
import { CanvasTexture, type Mesh } from "three";

let texture: CanvasTexture | null = null;

/** One soft radial spot, shared by every shadow in the scene. */
function shadowTexture() {
  if (texture) return texture;
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.35, "rgba(255,255,255,0.55)");
  g.addColorStop(0.7, "rgba(255,255,255,0.14)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  texture = new CanvasTexture(canvas);
  return texture;
}

/**
 * The contact shadow. A painted ellipse rather than a shadow map: the objects
 * stand on a page, not on a floor, so there is no surface to cast onto — and
 * this costs two triangles.
 */
export function Shadow({ ref, width, depth }: { ref: Ref<Mesh>; width: number; depth: number }) {
  const map = useMemo(() => shadowTexture(), []);
  return (
    <mesh ref={ref} position={[0, 0.004, -0.12]} scale={[width * 1.45, 0.075 + depth * 0.16, 1]} renderOrder={-1}>
      <planeGeometry />
      <meshBasicMaterial map={map} color="#574b3b" transparent opacity={0} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}
