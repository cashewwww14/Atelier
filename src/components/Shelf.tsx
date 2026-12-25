"use client";

import Image from "next/image";
import { Fragment, useId, useState, type CSSProperties } from "react";
import { slug, STACK, usesOf, type Where } from "@/data/craft";
import shelf from "@/data/shelf.json";
import { Reveal } from "./ui/Reveal";
import { SceneLink } from "./ui/SceneLink";

interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
  pixels: number[];
}

interface Picture {
  width: number;
  height: number;
  front: Box;
  /** `title` is the clear stretch of the spine, between the gilt bands. */
  books: Record<string, Box & { title: { x: number; y: number; width: number; height: number; slant: number } }>;
}

type Group = (typeof STACK)[number];

/** Everything in the pictures is measured in widths of the picture. */
const box = (b: Box): CSSProperties => ({ left: `${b.left}cqw`, top: `${b.top}cqw`, width: `${b.width}cqw`, height: `${b.height}cqw` });

/**
 * What he works with, as books.
 *
 * The thicker the book the more it is used, and the most used is at the bottom
 * where the weight is. The books and the ground under them come out of the
 * site's own scene (`scripts/photograph-world.mjs`), one picture each, so that
 * one can be drawn out of the pile; what is printed on them is text.
 */
export function Shelf() {
  return (
    <div className="shelf">
      {STACK.map((group, i) => (
        <Pile key={group.group} group={group} delay={i * 0.08} />
      ))}
    </div>
  );
}

function Pile({ group, delay }: { group: Group; delay: number }) {
  const heading = useId();
  const [picked, setPicked] = useState(0);
  /** Nothing is out of the pile until somebody touches it. */
  const [touched, setTouched] = useState(false);
  const id = slug(group.group);
  const picture = (shelf as Record<string, Picture>)[id];
  const pick = (i: number) => {
    setPicked(i);
    setTouched(true);
  };
  const open = group.items[picked];

  return (
    <section aria-labelledby={heading} className="pile">
      <h2 id={heading} className="font-display text-[clamp(1.6rem,2vw,1.95rem)] leading-tight text-ink">
        {group.group}
      </h2>

      <Reveal className="pile-picture" delay={delay} y={34}>
        <div className="pile-frame" style={{ aspectRatio: `${picture.width} / ${picture.height}` }}>
          <Image src={`/world/pile-${id}.webp`} alt="" fill sizes="(min-width: 1280px) 30vw, (min-width: 1024px) 50vw, 112vw" />
          <ul>
            {group.items.map((item, i) => {
              const book = picture.books[slug(item.name)];
              // Added since the pictures were taken. The index below still has it.
              if (!book) return null;
              const { title } = book;
              return (
                <li key={item.name}>
                  <button
                    type="button"
                    aria-pressed={touched && picked === i}
                    className="tome"
                    style={box(book)}
                    onClick={() => pick(i)}
                    onFocus={() => pick(i)}
                    onPointerEnter={(e) => e.pointerType === "mouse" && pick(i)}
                  >
                    <Image src={`/world/book-${slug(item.name)}.webp`} alt="" width={book.pixels[0]} height={book.pixels[1]} unoptimized className="h-full w-full" />
                    <span
                      className="tome-title"
                      style={
                        {
                          left: `${title.x - book.left}cqw`,
                          top: `${title.y - book.top}cqw`,
                          width: `${title.width}cqw`,
                          height: `${title.height}cqw`,
                          transform: `translate(-50%, -50%) skewY(${title.slant}deg)`,
                          // As large as the spine is thick, unless the name is a long one.
                          "--name": `${Math.min(title.height * 0.43, title.width / (item.name.length * 0.47)).toFixed(2)}cqw`,
                        } as CSSProperties
                      }
                    >
                      <span className="tome-name">{item.name}</span>
                      <span className="tome-note">{item.note}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <Image
            src={`/world/pile-${id}-front.webp`}
            alt=""
            width={picture.front.pixels[0]}
            height={picture.front.pixels[1]}
            unoptimized
            className="pointer-events-none absolute"
            style={box(picture.front)}
          />
        </div>
      </Reveal>

      <p aria-live="polite" className="pile-uses text-[15px] leading-snug text-muted">
        <span className="text-ink">{open.name}.</span> <Uses name={open.name} note={open.note} />
      </p>
    </section>
  );
}

/** "Used in HERO and MoMent, at Peruri, and on this site." */
function Uses({ name, note }: { name: string; note: string }) {
  if (name === "Git") return "Used for all of it.";
  const { projects, jobs, here } = usesOf(name);
  const parts = [
    projects.length > 0 && (
      <>
        in <Several of={projects} />
      </>
    ),
    jobs.length > 0 && `at ${jobs.join(" and ")}`,
    here && "on this site",
  ].filter(Boolean);
  if (!parts.length) return `${note}.`;
  return (
    <>
      Used{" "}
      {parts.map((part, i) => (
        <Fragment key={i}>
          {i > 0 && (i === parts.length - 1 ? " and " : ", ")}
          {part}
        </Fragment>
      ))}
      .
    </>
  );
}

export function Several({ of }: { of: Where[] }) {
  return of.map((w, i) => (
    <Fragment key={w.title}>
      {i > 0 && ", "}
      {w.external ? (
        <a href={w.href} target="_blank" rel="noreferrer noopener" className="quiet-link">
          {w.title}
        </a>
      ) : (
        <SceneLink href={w.href} className="quiet-link">
          {w.title}
        </SceneLink>
      )}
    </Fragment>
  ));
}
