"use client";

import type { ReactNode } from "react";
import { hubPlace, sectionAfter } from "@/data/hub";
import { profile } from "@/data/profile";
import { useReducedMotion } from "@/lib/env";
import { useScene } from "@/lib/scene-state";
import { useLenis } from "@/lib/scroll";
import { SceneLink } from "./ui/SceneLink";
import { SplitText } from "./ui/SplitText";
import { HeroStage, PlaceStage } from "./ui/Stage";

interface PageShellProps {
  /** Which of the four places this page belongs to. */
  object: string;
  /** Small line over the title. The name of the place, unless told otherwise. */
  eyebrow?: ReactNode;
  title: string;
  lede?: string;
  children: ReactNode;
  /** Shorter opening, for pages whose content is the point rather than the title. */
  compact?: boolean;
  /** Replaces the hand-over to the next section. */
  end?: ReactNode;
}

/**
 * Frame for every destination page.
 *
 * It opens standing in the place it belongs to: the camera that came from the
 * hub stops here, beside the title, and the land it stands on runs out under
 * the words. At the far end the next place is already in sight, so leaving a
 * page means walking on rather than going back to a menu.
 */
export function PageShell({ object, eyebrow, title, lede, children, compact = false, end }: PageShellProps) {
  const reduced = useReducedMotion();
  const { exiting } = useScene();
  useLenis(!reduced);

  return (
    <div
      className="pointer-events-auto relative z-10 min-h-screen overflow-x-clip transition-opacity duration-300"
      style={{ opacity: exiting ? 0 : 1 }}
    >
      {/* The page itself, laid back over the land where the words are. */}
      <div aria-hidden className={`hero-veil ${compact ? "hero-veil-short" : ""}`} />
      <HeroStage id={object} hint={!compact} className={`hero-stage ${compact ? "hero-stage-short" : ""}`} />

      <main id="page" tabIndex={-1} className="px-[var(--shell-pad)] outline-none">
        <div className="mx-auto max-w-[1240px]">
          <header className={`pointer-events-none relative flex flex-col justify-end ${compact ? "hero-words-short" : "hero-words"}`}>
            <div className="beside:max-w-[min(50%,44rem)]">
              <p className="label rise mb-4" style={{ animationDelay: "120ms" }}>
                {eyebrow ?? hubPlace(object)?.place}
              </p>
              <h1 className="text-balance font-display text-[clamp(3rem,7.6vw,6.9rem)] leading-[0.96] text-ink">
                <SplitText text={title} delay={180} />
              </h1>
              {lede && (
                <p className="rise pointer-events-auto mt-6 max-w-[46ch] text-pretty text-[clamp(1.08rem,1.35vw,1.22rem)] leading-[1.6] text-body">
                  {lede}
                </p>
              )}
            </div>
          </header>

          <div className="mt-[clamp(3.5rem,9vh,6.5rem)]">{children}</div>
        </div>
      </main>

      {end ?? <NextSection after={object} />}

      <footer className="px-[var(--shell-pad)] pb-28 pt-8 sm:pb-8">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-baseline gap-x-8 gap-y-2 text-[14px] text-muted">
          {/* Written at build time, so in January the page and the browser may not agree. */}
          <p suppressHydrationWarning>
            {profile.name}, {new Date().getFullYear()}
          </p>
          <a href={`mailto:${profile.email}`} className="ink-link">
            {profile.email}
          </a>
        </div>
      </footer>
    </div>
  );
}

/** The next place along the path, framed the way its own page will open. */
function NextSection({ after }: { after: string }) {
  const next = sectionAfter(after);
  return (
    <section aria-label="Next section" className="mt-[clamp(6rem,16vh,11rem)]">
      <SceneLink href={next.href} className="group relative block overflow-hidden px-[var(--shell-pad)] pb-14 beside:pb-0">
        <PlaceStage id={next.id} className="-mx-[var(--shell-pad)] h-[42svh] beside:absolute beside:inset-y-0 beside:right-0 beside:mx-0 beside:h-auto beside:w-[56vw]" />
        <span aria-hidden className="next-veil beside:hidden" />
        <span className="relative mx-auto flex max-w-[1240px] flex-col justify-end pt-4 beside:min-h-[72svh] beside:pb-16">
          <span className="label block">Next along the path, {next.place}</span>
          <span className="mt-2 flex items-baseline gap-5 font-display text-[clamp(3rem,8vw,7rem)] leading-none text-ink">
            {next.label}
            <span
              aria-hidden
              className="text-[0.55em] text-moss transition-transform duration-700 [transition-timing-function:var(--ease-out-expo)] group-hover:translate-x-3"
            >
              →
            </span>
          </span>
          <span className="mt-3 block text-[1.05rem] text-body">{next.caption}</span>
        </span>
      </SceneLink>
    </section>
  );
}
