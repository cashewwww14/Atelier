import { hubView } from "@/world/layout";
import { isWide, layoutFor } from "@/world/signs";
import type { Window } from "@/world/view";

/**
 * A photograph of the world, for browsers that cannot draw it.
 *
 * Taken by `scripts/photograph-world.mjs` through a window of a known size, so
 * the same arithmetic that places the labels can lay it exactly under them.
 */
export const PHOTO = {
  wide: { src: "/world/hub-wide.webp", window: { width: 2000, height: 900 } },
  tall: { src: "/world/hub-tall.webp", window: { width: 900, height: 1200 } },
} as const;

export function WorldPicture({ win }: { win: Window }) {
  const photo = isWide(win) ? PHOTO.wide : PHOTO.tall;
  const layout = layoutFor(win);
  const here = hubView(layout, win);
  const there = hubView(layout, photo.window);
  const k = here.scale / there.scale;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={photo.src}
      alt=""
      className="hub-picture absolute z-[5] max-w-none"
      style={{
        width: photo.window.width * k,
        height: photo.window.height * k,
        left: here.cx - there.cx * k,
        top: here.cy - there.cy * k,
      }}
    />
  );
}
