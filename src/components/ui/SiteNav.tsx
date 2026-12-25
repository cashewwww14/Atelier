"use client";

import { HUB } from "@/data/hub";
import { profile } from "@/data/profile";
import { useScene } from "@/lib/scene-state";
import { SceneLink } from "./SceneLink";

/**
 * The way between sections, once you are inside one.
 *
 * The hub has no menu, because the places are the menu. From inside a section
 * the same four names are here as words. Mounted in the layout, so the underline can slide
 * from one to the next instead of being redrawn.
 */
export function SiteNav() {
  const { onHub, focused, leaving, prefetch } = useScene();
  const current = leaving ?? focused;

  return (
    <header
      inert={onHub}
      className="fixed inset-x-0 top-0 z-40 print:hidden transition-[opacity,transform] duration-700 [transition-timing-function:var(--ease-out-expo)]"
      style={{ opacity: onHub ? 0 : 1, transform: onHub ? "translateY(-100%)" : "none" }}
    >
      <div className="nav-veil absolute inset-0 -bottom-5" aria-hidden />
      <a href="#page" className="skip-link button-solid">
        Skip to the page
      </a>
      <nav
        aria-label="Sections"
        className="relative mx-auto flex h-16 max-w-[1360px] items-center justify-between gap-4 px-[var(--shell-pad)]"
      >
        <SceneLink href="/" className="group flex items-center gap-2.5 py-3 text-ink">
          <span aria-hidden className="transition-transform duration-500 [transition-timing-function:var(--ease-out-expo)] group-hover:-translate-x-1">
            ←
          </span>
          <span className="font-display text-[1.2rem] leading-none">
            <span className="sr-only">Back to the atelier — </span>
            {profile.shortName}
            <span className="hidden text-muted italic sm:inline">, the atelier</span>
          </span>
        </SceneLink>

        <ul className="flex items-center gap-[clamp(0.9rem,2.6vw,2.2rem)]">
          {HUB.map((item) => {
            const active = current === item.id;
            return (
              <li key={item.id}>
                <SceneLink
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  onPointerEnter={() => prefetch(item.href)}
                  className={`nav-link block py-3 text-[14px] sm:text-[15px] ${active ? "text-ink" : "text-muted hover:text-ink"}`}
                >
                  {item.label}
                </SceneLink>
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
}
