"use client";

import { useMemo } from "react";
import {
  Box3,
  FrontSide,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  Vector3,
  type Side,
} from "three";

export interface Fitted {
  object: Object3D;
  /** Extents after scaling, so a stage can be filled without overflowing it. */
  extent: Vector3;
  /** This copy's own materials, free to be faded without touching any other. */
  materials: MeshStandardMaterial[];
}

/**
 * The source models come out of a generator at arbitrary scale — anywhere from
 * 0.5 to 1.1 units for objects metres apart in reality. This normalises one to
 * a longest axis of 1, stands it on y = 0 over its own footprint, and reports
 * what it ended up measuring.
 */
export function useFitted(source: Object3D, side?: Side): Fitted {
  return useMemo(() => {
    const object = source.clone(true);

    const box = new Box3().setFromObject(object);
    const extent = box.getSize(new Vector3());
    const center = box.getCenter(new Vector3());
    const longest = Math.max(extent.x, extent.y, extent.z);
    const scale = longest > 0 ? 1 / longest : 1;

    object.scale.multiplyScalar(scale);
    object.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);

    const materials: MeshStandardMaterial[] = [];
    object.traverse((child) => {
      const mesh = child as Mesh;
      if (!mesh.isMesh) return;
      const material = (mesh.material as MeshStandardMaterial).clone();
      // Scans arrive double-sided, which draws the inside of every solid
      // through its own surface as soon as it fades.
      material.side = side ?? FrontSide;
      material.envMapIntensity = 1.15;
      material.dithering = true;
      mesh.material = material;
      materials.push(material);
    });

    return { object, extent: extent.multiplyScalar(scale), materials };
  }, [source, side]);
}
