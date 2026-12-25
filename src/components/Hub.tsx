"use client";

import { useMemo, useSyncExternalStore, type CSSProperties } from "react";
import { HUB, type HubPlace } from "@/data/hub";
import { profile } from "@/data/profile";
import { useScene } from "@/lib/scene-state";
import { input } from "@/lib/stage";
import { signFor } from "@/world/signs";
import type { Window } from "@/world/view";
import { Preloader } from "./ui/Preloader";
import { SceneLink } from "./ui/SceneLink";
import { SplitText } from "./ui/SplitText";
import { WorldPicture } from "./ui/WorldPicture";

const onResize = (fn: () => void) => {
  window.addEventListener("resize", fn);
  return () => window.removeEventListener("resize", fn);
};

/** The window's size, or null while there is no window. */
function useWindow(): Window | null {
  const size = useSyncExternalStore(onResize, () => `${window.innerWidth} ${window.innerHeight}`, () => "");
  return useMemo(() => {
    if (!size) return null;
    const [width, height] = size.split(" ").map(Number);
    return { width, height };
  }, [size]);
}

/**
 * The hub: a name, and the world it belongs to.
 *
 * Three layers. The name is on the page itself, behind the canvas, so the tower
 * and the treetops stand in front of it. The world is drawn over that. And the
 * four places in it are named by real links laid over the drawing, each one as
 * large as the thing it names, so the whole of it can be hovered, tapped or
 * tabbed to.
 */
export function Hub() {
  const { exiting, entered, webgl } = useScene();
  const win = useWindow();

  return (
    <main
      className="hub pointer-events-none relative h-[100svh] w-full overflow-hidden"
      data-entered={entered || undefined}
      data-leaving={exiting || undefined}
    >
      <Preloader />

      <header inert={!entered} className="hub-words px-[var(--shell-pad)] pt-[clamp(1.1rem,2.9svh,2rem)]">
        <div className="hub-line hidden items-baseline justify-between gap-x-8 whitespace-nowrap font-display text-[clamp(1.05rem,1.35vw,1.4rem)] leading-tight text-body wide:flex">
          <p className="flex-1">{profile.role}</p>
          <p className="hidden italic text-muted lg:block">{profile.tagline}</p>
          <p className="flex-1 text-right">{profile.location}</p>
        </div>
        <h1 className="font-display text-[min(17.4vw,10.6svh)] leading-[0.86] tracking-[-0.03em] text-ink wide:whitespace-nowrap wide:text-center wide:text-[min(9.7vw,18svh)] wide:leading-[0.92]">
          <SplitText text={profile.name} by="letter" play={entered} delay={360} />
        </h1>
        <p className="hub-line mt-3 font-display text-[clamp(1.05rem,2.6vw,1.5rem)] leading-[1.15] text-body wide:hidden">
          {profile.role}
        </p>
        <p className="sr-only">
          A small world cut from paper, with four places in it and a path between them. {profile.shortName} sits in the middle, on a pile of books.
        </p>
      </header>

      {!webgl && win && <WorldPicture win={win} />}

      <nav inert={!entered} aria-label="Places" className="absolute inset-0 z-10">
        {HUB.map((item, i) => (
          <PlaceLink key={item.id} item={item} win={win} order={i} />
        ))}
      </nav>
    </main>
  );
}

function PlaceLink({ item, win, order }: { item: HubPlace; win: Window | null; order: number }) {
  const { prefetch } = useScene();
  const sign = useMemo(() => win && signFor(item.id, win), [item.id, win]);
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
      className="hub-place group pointer-events-auto absolute flex flex-col items-center justify-end"
      style={
        {
          "--order": order,
          "--leader": `${sign?.leader ?? 0}px`,
          "--aside": `${sign?.aside ?? 0}px`,
          left: sign?.left,
          top: sign?.top,
          width: sign?.width,
          height: sign?.height,
          // The server does not know the window, so until there is one they are nowhere.
          visibility: sign ? undefined : "hidden",
        } as CSSProperties
      }
    >
      <span className="hub-label relative flex h-[52px] flex-col items-center text-center">
        <span aria-hidden className="hub-leader" />
        <span className="nav-link whitespace-nowrap font-display text-[clamp(1.45rem,max(2vw,2svh),1.85rem)] leading-none text-ink">
          {item.label}
        </span>
        <span className="hub-caption mt-1 font-display text-[clamp(0.98rem,max(1.2vw,1.25svh),1.1rem)] italic leading-tight text-body">
          <span>{item.place}</span>
          <span aria-hidden>{item.caption}</span>
        </span>
      </span>
    </SceneLink>
  );
}
