"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { useScene } from "@/lib/scene-state";

/**
 * A normal link whose plain click hands over to the scene, so the page clears
 * and the right object travels before the route changes. `onNavigate` only
 * fires for in-page navigation — new-tab clicks are left alone.
 */
export function SceneLink({ href, ...rest }: Omit<ComponentProps<typeof Link>, "href" | "onNavigate"> & { href: string }) {
  const { go } = useScene();
  return (
    <Link
      href={href}
      onNavigate={(e) => {
        e.preventDefault();
        go(href);
      }}
      {...rest}
    />
  );
}
