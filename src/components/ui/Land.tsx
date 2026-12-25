import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import type { Project } from "@/data/projects";
import lands from "@/data/lands.json";
import { Applications } from "./Applications";

type LandId = keyof typeof lands;

/** Pixels in the widest ordinary land. The rest are drawn to the same scale as it. */
const USUAL = 2220;

const at = (b: { left: number; top: number; width: number; height: number }): CSSProperties => ({
  left: `${b.left}%`,
  top: `${b.top}%`,
  width: `${b.width}%`,
  height: `${b.height}%`,
});

/**
 * A project's screen, standing on its own patch of the world.
 *
 * Three layers: the ground with its trees and the shadow the screen throws, the
 * screen, and the grass in front of its foot. The two pictures of the land come
 * out of the site's own scene; see `scripts/photograph-world.mjs`.
 *
 * On a wide window every land is drawn to one scale, so a fir is as tall as a
 * fir everywhere. On a phone the screen sets the size and the land runs off the
 * edges.
 */
export function Land({ project, sizes, className = "" }: { project: Project; sizes: string; className?: string }) {
  const id = project.id as LandId;
  const { width, height, board, front } = lands[id];
  return (
    <span
      className={`land ${className}`}
      data-frame={project.externalUrl ? "paper" : project.frame}
      style={{ aspectRatio: `${width} / ${height}`, "--share": width / USUAL, "--board": board.width / 100 } as CSSProperties}
    >
      <Image src={`/world/land-${id}.webp`} alt="" fill sizes={sizes} />
      <span className="land-screen" style={at(board)}>
        <Screen project={project} />
      </span>
      <Image src={`/world/land-${id}-front.webp`} alt="" width={front.pixels[0]} height={front.pixels[1]} unoptimized className="land-grass" style={at(front)} />
    </span>
  );
}

function Screen({ project }: { project: Project }) {
  // It runs on someone else's server, so there is no interface to picture.
  if (project.externalUrl) return <Applications />;
  const phone = project.frame === "phone";
  return (
    <Image
      src={`/work/${project.id}.webp`}
      alt=""
      width={phone ? 740 : 1280}
      height={phone ? 1510 : 800}
      sizes={phone ? "(min-width: 1024px) 14vw, 50vw" : "(min-width: 1024px) 44vw, 80vw"}
      className={phone ? "land-phone" : "land-window"}
    />
  );
}

/**
 * The same land under something that is not a picture: the running interface on
 * a project's own page. That has a shape of its own, so the land is hung from
 * its foot rather than fitted round it.
 */
export function OnLand({ project, children }: { project: Project; children: ReactNode }) {
  const id = project.id as LandId;
  const { width, height, board, front } = lands[id];
  /** From per cent of the picture to widths of whatever stands on it. */
  const across = 100 / board.width;
  const down = (across * height) / width;
  const below = (100 - board.top - board.height) * down;
  return (
    <div className="on-land">
      <Image
        src={`/world/land-${id}.webp`}
        alt=""
        width={width}
        height={height}
        sizes="(min-width: 1024px) 130vw, 175vw"
        className="absolute -z-10 h-auto max-w-none"
        style={{ width: `${100 * across}cqw`, left: `${-board.left * across}cqw`, bottom: 0 }}
      />
      {children}
      <Image
        src={`/world/land-${id}-front.webp`}
        alt=""
        width={front.pixels[0]}
        height={front.pixels[1]}
        unoptimized
        className="land-grass h-auto max-w-none"
        style={{ width: `${front.width * across}cqw`, left: `${(front.left - board.left) * across}cqw`, bottom: `${(100 - front.top - front.height) * down}cqw` }}
      />
      <div aria-hidden style={{ height: `${below}cqw` }} />
    </div>
  );
}
