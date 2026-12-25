"use client";

import { useState } from "react";
import { DISCIPLINES, projects, type Discipline, type Project } from "@/data/projects";
import { Land } from "./ui/Land";
import { Reveal } from "./ui/Reveal";
import { SceneLink } from "./ui/SceneLink";

const list = new Intl.ListFormat("en-GB");
const kinds = (project: Project) => list.format(DISCIPLINES.filter((d) => project.disciplines.includes(d.id)).map((d) => d.one));

const SHOWN = [
  { id: null, label: "Everything", count: projects.length },
  ...DISCIPLINES.map((d) => ({ id: d.id, label: d.label, count: projects.filter((p) => p.disciplines.includes(d.id)).length })),
];

/**
 * Everything that was built, along one path.
 *
 * Each project stands on its own ground, left and right of the trail by turns,
 * newest first. The trail is the one from the map, and darkens as far as it has
 * been walked.
 */
export function WorkList() {
  const [only, setOnly] = useState<Discipline | null>(null);
  const shown = only ? projects.filter((p) => p.disciplines.includes(only)) : projects;

  return (
    <>
      <div role="group" aria-label="Show" className="flex flex-wrap items-baseline gap-x-[clamp(1.25rem,2.6vw,2.25rem)] gap-y-2">
        {SHOWN.map((s) => (
          <button
            key={s.label}
            type="button"
            aria-pressed={only === s.id}
            onClick={() => setOnly(s.id)}
            className={`sorter font-display text-[clamp(1.35rem,2vw,1.7rem)] leading-tight ${only === s.id ? "text-ink" : "text-muted hover:text-ink"}`}
          >
            {s.label}
            <span className="ml-1 align-super text-[0.55em] tabular-nums">{s.count}</span>
          </button>
        ))}
      </div>
      <p aria-live="polite" className="sr-only">
        {only ? `${shown.length} of ${projects.length} projects` : ""}
      </p>

      {/* Keyed, so that a new choice walks in from the start instead of shuffling. */}
      <ol key={only ?? "all"} className="works">
        {shown.map((project, i) => (
          <Entry key={project.id} project={project} first={project === projects[0]} side={i % 2 ? "left" : "right"} last={i === shown.length - 1} />
        ))}
      </ol>
    </>
  );
}

function Entry({ project, first, side, last }: { project: Project; first: boolean; side: "left" | "right"; last: boolean }) {
  return (
    <li className="work group" data-side={side} data-first={first || undefined}>
      {!last && <Turn />}
      <Reveal className="work-land" y={36}>
        <Land project={project} sizes={first ? "(min-width: 1024px) 74vw, 140vw" : "(min-width: 1024px) 62vw, 140vw"} />
      </Reveal>
      <Reveal className="work-words" delay={0.08}>
        <p className="label">{project.status ?? `${project.year}, ${kinds(project)}`}</p>
        <h2 className={`mt-2 text-balance font-display leading-[0.95] text-ink ${first ? "text-[clamp(3.4rem,7.4vw,6.6rem)]" : "text-[clamp(2.5rem,4.3vw,3.9rem)]"}`}>
          <Opening project={project} />
        </h2>
        <p className="mt-4 max-w-[34ch] text-pretty text-[clamp(1.08rem,1.35vw,1.22rem)] leading-snug text-body">{project.kicker}</p>

        {/* It has no page of its own to say this on. */}
        {project.externalUrl && (
          <ul className="mt-5 max-w-[46ch]">
            {project.highlights.map((h) => (
              <li key={h} className="border-t border-rule py-2.5 text-[15px] leading-snug text-body">
                {h}
              </li>
            ))}
          </ul>
        )}

        <dl className="mt-6 max-w-[46ch] text-[15px] leading-snug">
          <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] border-t border-rule py-2.5">
            <dt className="text-muted">Role</dt>
            <dd className="text-ink">{project.role}</dd>
          </div>
          <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] border-y border-rule py-2.5">
            <dt className="text-muted">Built with</dt>
            <dd className="text-ink">{project.stack.map((t) => t.name).join(", ")}</dd>
          </div>
        </dl>
        {project.award && <p className="label mt-3 text-[1rem]! text-moss!">{project.award}</p>}

        <p className="mt-5 flex flex-wrap items-baseline gap-x-7 gap-y-2 text-[16px] text-ink">
          <span aria-hidden className="flex items-center gap-2">
            <span className="nav-link">{project.externalUrl ? "Open the live app" : project.caseStudy ? "Read the case" : "Try the interface"}</span>
            <span className="transition-transform duration-500 [transition-timing-function:var(--ease-out-expo)] group-hover:translate-x-1.5">
              {project.externalUrl ? "↗" : "→"}
            </span>
          </span>
          {project.repo && (
            <a href={project.repo} target="_blank" rel="noreferrer noopener" className="relative z-10 text-muted underline decoration-rule underline-offset-4 transition-colors hover:text-ink hover:decoration-ink">
              Code<span className="sr-only"> of {project.title}</span> <span aria-hidden>↗</span>
            </a>
          )}
        </p>
      </Reveal>
    </li>
  );
}

/** The title carries the link, stretched over the whole entry. */
function Opening({ project }: { project: Project }) {
  const className = "outline-none after:absolute after:inset-0 after:content-['']";
  return project.externalUrl ? (
    <a href={project.externalUrl} target="_blank" rel="noreferrer noopener" className={className}>
      {project.title}
    </a>
  ) : (
    <SceneLink href={`/work/${project.id}`} className={className}>
      {project.title}
    </SceneLink>
  );
}

/** The path from under one patch of ground to behind the next. */
function Turn() {
  const path = <path d="M0 0C0 62 100 38 100 100" vectorEffect="non-scaling-stroke" />;
  return (
    <span aria-hidden className="turn">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none">
        {path}
      </svg>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none">
        {path}
      </svg>
    </span>
  );
}
