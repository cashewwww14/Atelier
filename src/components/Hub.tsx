"use client";

import Image from "next/image";
import type { CSSProperties } from "react";
import { HUB, type HubObject } from "@/data/hub";
import { profile } from "@/data/profile";
import { useScene } from "@/lib/scene-state";
import { input, useStage } from "@/lib/stage";
import { Preloader } from "./ui/Preloader";
import { SceneLink } from "./ui/SceneLink";
import { SplitText } from "./ui/SplitText";
import { ObjectStage } from "./ui/Stage";

/**
 * How each object is given room in the line-up. Heights are shares of the
 * line-up's own height, so the relative sizes hold at every window; the scene
 * then fits each model inside whatever box this produces.
 */
const SLOT: Record<string, { grow: number; tall: string; cell: string }> = {
  about: { grow: 0.8, tall: "wide:h-[94%] h-[84%]", cell: "col-span-2 order-1" },
  work: { grow: 1.6, tall: "wide:h-[62%] h-[82%]", cell: "col-span-3 order-4" },
  craft: { grow: 1, tall: "wide:h-[74%] h-[70%]", cell: "col-span-2 order-3" },
  contact: { grow: 1.5, tall: "wide:h-[86%] h-full", cell: "col-span-3 order-5" },
};

/**
 * The hub: a name, and a line-up standing under it.
 *
 * Everything shares one ground line. The objects are the navigation — each cell
 * is a real link whose box is also the stage its model stands in, so the label
 * always sits directly under the thing it names and the whole of it can be
 * hovered, tapped or tabbed to.
 */
export function Hub() {
  const { exiting, entered } = useScene();
  const figure = useStage("hub:figure");
  const [about, work, craft, contact] = HUB;

  return (
    <main
      className="hub pointer-events-none relative h-[100svh] min-h-[560px] w-full overflow-hidden"
      data-entered={entered || undefined}
      data-leaving={exiting || undefined}
    >
      <Preloader />

      <div inert={!entered} className="hub-content absolute inset-0 flex flex-col px-[var(--shell-pad)]">
        <div className="hub-words pt-[clamp(1.25rem,3.6svh,2.6rem)]">
          <h1 className="font-display text-[min(17.4vw,11svh)] leading-[0.86] tracking-[-0.03em] text-ink wide:whitespace-nowrap wide:text-center wide:text-[min(9.7vw,19svh)] wide:leading-[0.92]">
            <SplitText text={profile.name} by="letter" play={entered} delay={420} />
          </h1>
          <div className="hub-line mt-4 flex flex-wrap items-baseline justify-between gap-x-8 text-[clamp(0.95rem,1.25vw,1.12rem)] text-body wide:mt-[3.6svh]">
            <p>{profile.role}</p>
            <p className="hidden text-muted lg:wide:block">{profile.tagline}</p>
            <p className="hidden text-muted wide:block">{profile.location}</p>
          </div>
        </div>

        <nav
          aria-label="Sections"
          className="mt-[2svh] grid min-h-0 flex-1 grid-cols-6 grid-rows-[1.25fr_1fr] gap-x-2 gap-y-3 wide:flex wide:items-stretch wide:gap-x-[1.5vw]"
        >
          <Slot item={about} />
          <Slot item={work} />

          {/* The figure is a 2D illustration, not a model — it carries far more
              character than the model budget could have bought. */}
          <div className="order-2 col-span-2 flex min-h-0 flex-col justify-end wide:order-none wide:flex-[1.15]">
            <div ref={figure} className="hub-figure relative min-h-0 flex-1">
              <Image
                src="/figure.webp"
                alt="Illustration of Ahmad Zaky sitting on a stack of books, a laptop balanced on his head"
                fill
                preload
                sizes="(max-aspect-ratio: 1/1) 34vw, 22vw"
                className="select-none object-contain object-bottom"
              />
            </div>
            <span aria-hidden className="block h-0 wide:h-[5rem]" />
          </div>

          <Slot item={craft} />
          <Slot item={contact} />
        </nav>

        {/* The player owns the right of this band; see NowPlaying. */}
        <p className="hub-hint label flex h-[5.6rem] shrink-0 items-center sm:h-[7rem] wide:h-[6.4rem]">
          <span className="hidden wide:inline">Pick something up to begin</span>
        </p>
      </div>
    </main>
  );
}

function Slot({ item }: { item: HubObject }) {
  const { prefetch } = useScene();
  const slot = SLOT[item.id];
  const wake = () => {
    input.hovered = item.id;
    prefetch(item.href);
  };
  const rest = () => {
    if (input.hovered === item.id) input.hovered = null;
  };

  return (
    <SceneLink
      href={item.href}
      onPointerEnter={wake}
      onPointerLeave={rest}
      onFocus={wake}
      onBlur={rest}
      className={`hub-slot group pointer-events-auto flex min-h-0 flex-col justify-end wide:order-none wide:flex-[var(--grow)] ${slot.cell}`}
      style={{ "--grow": slot.grow } as CSSProperties}
    >
      <span className="flex min-h-0 flex-1 items-end">
        <ObjectStage slot="hub" id={item.id} className={`w-full ${slot.tall}`} />
      </span>
      <span className="hub-label flex shrink-0 flex-col items-center pt-3 text-center wide:h-[5rem] wide:pt-6">
        <span className="nav-link font-display text-[clamp(1.2rem,1.9vw,1.75rem)] leading-none text-ink">
          {item.label}
        </span>
        <span className="mt-1.5 text-[13px] leading-tight text-muted wide:text-[14px]">{item.caption}</span>
      </span>
    </SceneLink>
  );
}
