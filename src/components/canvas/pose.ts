import type { MeshStandardMaterial, Vector3 } from "three";

/** Where an object is and how it looks, at one instant. */
export interface Pose {
  x: number;
  y: number;
  z: number;
  scale: number;
  opacity: number;
  yaw: number;
}

/** The canvas in both units: pixels, and world units on the z = 0 plane. */
export interface Frame {
  width: number;
  height: number;
  vw: number;
  vh: number;
}

export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** Frame-rate independent approach toward a value. */
export const damp = (a: number, b: number, lambda: number, dt: number) =>
  mix(a, b, 1 - Math.exp(-lambda * dt));

export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 4);

export function mixPose(a: Pose, b: Pose, t: number): Pose {
  return {
    x: mix(a.x, b.x, t),
    y: mix(a.y, b.y, t),
    z: mix(a.z, b.z, t),
    scale: mix(a.scale, b.scale, t),
    opacity: mix(a.opacity, b.opacity, t),
    yaw: mix(a.yaw, b.yaw, t),
  };
}

/**
 * Stand an object on the bottom edge of a page element, as large as fits.
 * Returns null while the element has no size, which is the case mid-layout.
 */
export function standIn(el: HTMLElement, extent: Vector3, frame: Frame, yaw: number | null = null): (Pose & { onScreen: boolean }) | null {
  const r = el.getBoundingClientRect();
  if (r.width === 0 || r.height === 0) return null;
  const unit = frame.vh / frame.height;
  // How wide it is from here. An object that can be turned all the way round
  // gets room for its widest angle; one that only sways, for the angle it holds.
  const across =
    yaw === null
      ? Math.hypot(extent.x, extent.z)
      : extent.x * Math.abs(Math.cos(yaw)) + extent.z * Math.abs(Math.sin(yaw));
  const scale = Math.min((r.height * unit) / (extent.y + extent.z * 0.2), (r.width * unit) / (across * 1.04));
  return {
    x: (r.left + r.width / 2 - frame.width / 2) * unit,
    // The near edge of the base hangs below its centre once the object is
    // pitched toward you. Raised by that much, its feet stay inside the box.
    y: (frame.height / 2 - r.bottom) * unit + scale * extent.z * 0.13,
    z: 0,
    scale,
    opacity: 1,
    yaw: 0,
    onScreen: r.bottom > -r.height * 0.5 && r.top < frame.height + r.height * 0.25,
  };
}

export function applyOpacity(materials: MeshStandardMaterial[], opacity: number) {
  for (const material of materials) {
    material.opacity = opacity;
    // Only blended while it is actually fading. Depth is always written: with
    // it off, every far wall of the model shows through the near ones.
    material.transparent = opacity < 0.995;
  }
}
