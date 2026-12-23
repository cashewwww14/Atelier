"use client";

import type { ReactNode } from "react";
import { sectionAfter } from "@/data/hub";
import { profile } from "@/data/profile";
import { useReducedMotion } from "@/lib/env";
import { useScene } from "@/lib/scene-state";
import { useLenis } from "@/lib/scroll";
import { SceneLink } from "./ui/SceneLink";
import { SplitText } from "./ui/SplitText";
import { HeroStage, ObjectStage } from "./ui/Stage";

interface PageShellProps {
  /** Which of the four objects this page belongs to. */
  object: string;
  /** Small line over the title. Left out where the title already says it. */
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
 * The background is transparent and the object is not behind the words any
 * more: it stands in the opening, at full strength, beside the title, and
 * scrolls away with it. At the far end the next section's object is already
 * waiting, so leaving a page means picking something up again.
 */
export function PageShell({ object, eyebrow, title, lede, children, compact = false, end }: PageShellProps) {
  const reduced = useReducedMotion();
  const { exiting } = useScene();
  useLenis(!reduced);

  return (
    <div
      className="pointer-events-auto relative min-h-screen transition-opacity duration-300"
      style={{ opacity: exiting ? 0 : 1 }}
    >
      <main className="px-[var(--shell-pad)]">
        <div className="mx-auto max-w-[1240px]">
          <header
            className={`grid items-end gap-x-10 pt-24 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] ${
              compact ? "lg:min-h-[62svh] lg:pt-28" : "lg:min-h-[88svh] lg:pt-32"
            }`}
          >
            <HeroStage
              id={object}
              className={`mx-auto w-full max-w-[26rem] lg:order-2 lg:mb-20 lg:max-w-none ${
                compact ? "h-[24svh] lg:h-[38svh]" : "h-[34svh] lg:h-[60svh]"
              }`}
            />
            <div className="mt-16 pb-4 lg:mt-0 lg:pb-14">
              {eyebrow && <p className="label mb-4">{eyebrow}</p>}
              <h1 className="text-balance font-display text-[clamp(3.1rem,8.2vw,7.4rem)] leading-[0.97] text-ink">
                <SplitText text={title} delay={180} />
              </h1>
              {lede && (
                <p className="rise mt-7 max-w-[52ch] text-pretty text-[clamp(1.05rem,1.45vw,1.22rem)] leading-[1.6] text-body">
                  {lede}
                </p>
              )}
            </div>
          </header>

          <div className="mt-[clamp(3rem,9vh,6.5rem)]">{children}</div>
        </div>
      </main>

      {end ?? <NextSection after={object} />}

      <footer className="px-[var(--shell-pad)] pb-28 pt-8 sm:pb-8">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-baseline gap-x-8 gap-y-2 text-[14px] text-muted">
          <p>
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

function NextSection({ after }: { after: string }) {
  const next = sectionAfter(after);
  return (
    <section aria-label="Next section" className="mt-[clamp(6rem,16vh,11rem)] border-t border-rule px-[var(--shell-pad)]">
      <SceneLink
        href={next.href}
        className="group mx-auto grid max-w-[1240px] items-end gap-x-10 py-14 sm:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]"
      >
        <span className="order-2 mt-10 block sm:order-1 sm:mt-0 sm:pb-6">
          <span className="label block">Next, {next.caption.charAt(0).toLowerCase() + next.caption.slice(1)}</span>
          <span className="mt-2 flex items-baseline gap-5 font-display text-[clamp(3rem,8vw,7rem)] leading-none text-ink">
            {next.label}
            <span
              aria-hidden
              className="text-[0.55em] text-moss transition-transform duration-700 [transition-timing-function:var(--ease-out-expo)] group-hover:translate-x-3"
            >
              →
            </span>
          </span>
        </span>
        <ObjectStage slot="next" id={next.id} className="order-1 h-[30svh] sm:order-2 sm:h-[44svh]" />
      </SceneLink>
    </section>
  );
}
