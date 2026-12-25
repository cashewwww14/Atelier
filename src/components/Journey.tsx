"use client";

import Image from "next/image";
import { JOURNEY, type Stop } from "@/data/journey";
import { useStage } from "@/lib/stage";
import { Flag } from "./ui/Flag";
import { Reveal } from "./ui/Reveal";
import { SceneLink } from "./ui/SceneLink";
import { PropStage } from "./ui/Stage";

/**
 * Where he has worked, as a walk.
 *
 * The entries are the trail: a dashed path runs down beside them with a flag at
 * every stop. On a wide window the same path is beside them in the world too,
 * and reading down the list walks the camera along it, from the tower back to
 * the gate, with each flag coming up as its entry does.
 */
export function Journey() {
  return (
    <div className="grid gap-x-[clamp(2rem,4vw,4rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.06fr)]">
      <div className="hidden lg:block">
        <div className="sticky top-[9svh]">
          <PropStage name="walk" className="-ml-[var(--shell-pad)] h-[80svh]" />
        </div>
      </div>
      <ol className="trail relative">
        {JOURNEY.map((stop, i) => (
          <Entry key={stop.org} stop={stop} n={i} last={i === JOURNEY.length - 1} />
        ))}
      </ol>
    </div>
  );
}

function Entry({ stop, n, last }: { stop: Stop; n: number; last: boolean }) {
  const ref = useStage(`stop:${n}`);
  return (
    <li ref={ref} className={`relative pl-[3.4rem] sm:pl-[4.6rem] ${last ? "lg:min-h-[44svh]" : "pb-[clamp(3.5rem,9vh,6rem)] lg:min-h-[58svh]"}`}>
      <Flag className="absolute left-0 top-[-1.1rem]" />
      <Reveal>
        <p className="label flex flex-wrap items-baseline gap-x-3">
          <span className="text-ink">{stop.period}</span>
          {stop.place && <span>{stop.place}</span>}
        </p>
        <h3 className="mt-3 text-balance font-display text-[clamp(1.7rem,2.7vw,2.35rem)] leading-[1.06] text-ink">{stop.role}</h3>
        {/* A logo carries the name by itself, so printing both would say it
            twice. Its alternative text keeps the name for screen readers. */}
        <p className="mt-3 flex min-h-7 items-center text-[17px] text-body">
          {stop.logo ? (
            <Image
              src={stop.logo.src}
              alt={stop.org}
              width={stop.logo.w}
              height={stop.logo.h}
              style={{ height: stop.logo.d, width: "auto" }}
              // 2–8KB each, and they are what this list is scanned by.
              loading="eager"
            />
          ) : (
            stop.org
          )}
        </p>
        <ul className="mt-5 space-y-3">
          {stop.points.map((point) => (
            <li key={point} className="max-w-[58ch] text-pretty text-[16px] leading-relaxed text-body">
              {point}
            </li>
          ))}
        </ul>
        {stop.certificate && (
          <a href={stop.certificate.url} target="_blank" rel="noopener noreferrer" className="ink-link mt-5 inline-block text-[15px]">
            {stop.certificate.label} <span aria-hidden>↗</span>
          </a>
        )}
        {stop.project && (
          <SceneLink href={stop.project.href} className="ink-link mt-5 inline-block text-[15px]">
            {stop.project.label} <span aria-hidden>→</span>
          </SceneLink>
        )}
      </Reveal>
    </li>
  );
}
