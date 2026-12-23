import type { Metadata } from "next";
import Image from "next/image";
import type { CSSProperties } from "react";
import { PageShell } from "@/components/PageShell";
import { Reveal } from "@/components/ui/Reveal";
import { SceneLink } from "@/components/ui/SceneLink";
import { WORK_TITLE } from "@/data/hub";
import { profile } from "@/data/profile";
import { projects, type Project } from "@/data/projects";

export const metadata: Metadata = {
  title: `Work — ${profile.name}`,
  description: `${WORK_TITLE}: systems that were built and used.`,
};

/** Columns out of twelve. Rows alternate so the page has a rhythm, not a grid; a card left alone takes its whole row. */
const SPANS = ["lg:col-span-7", "lg:col-span-5", "lg:col-span-5", "lg:col-span-7"];

export default function WorkPage() {
  const [first, ...rest] = projects;
  return (
    <PageShell
      object="work"
      title={WORK_TITLE}
      lede="From a framework-free PHP news portal to a regulatory assistant for a national authority. Open one and its interface runs in the page: the data inside is invented, but the buttons work."
    >
      <ul className="grid gap-x-[clamp(1.25rem,2.6vw,2.5rem)] gap-y-[clamp(3rem,7vw,5.5rem)] lg:grid-cols-12">
        <Reveal as="li" className="lg:col-span-12">
          <ProjectLink project={first}>
            <span className="grid overflow-hidden rounded-lg lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)]" style={tint(first)}>
              <span className="flex flex-col p-[clamp(1.5rem,3.2vw,3rem)]">
                <span className="label" style={{ color: "var(--accent)" }}>
                  {first.status}
                </span>
                <span className="mt-4 block font-display text-[clamp(3.4rem,8vw,7rem)] leading-[0.86] text-ink">
                  {first.title}
                </span>
                <span className="mt-5 block max-w-[30ch] text-[clamp(1.05rem,1.5vw,1.25rem)] leading-snug text-body">
                  {first.kicker}
                </span>
                <span className="mt-8 block text-[15px] text-body lg:mt-auto">{first.role}</span>
                <OpenLine project={first} />
              </span>
              <span className="relative block aspect-[16/11] overflow-hidden lg:aspect-auto lg:min-h-[30rem]">
                {/* Set larger than its window and cut off by it, so it reads as a
                    screen you are looking at part of. */}
                <span className="shot absolute -right-[6%] bottom-[-6%] left-[5%] top-[9%] block overflow-hidden rounded-tl-lg shadow-[0_24px_60px_-30px_rgb(40_20_10_/_0.55)]">
                  <Image
                    src={`/work/${first.id}.webp`}
                    alt=""
                    fill
                    sizes="(max-width: 1024px) 100vw, 60vw"
                    className="object-cover object-left-top"
                  />
                </span>
              </span>
            </span>
          </ProjectLink>
        </Reveal>

        {rest.map((project, i) => (
          <Reveal key={project.id} as="li" delay={(i % 2) * 0.09} className={i === rest.length - 1 && i % 2 === 0 ? "lg:col-span-12" : SPANS[i % 4]}>
            <ProjectLink project={project}>
              <span className="relative block h-[clamp(17rem,30vw,25rem)] overflow-hidden rounded-lg" style={tint(project)}>
                <Picture project={project} />
              </span>
              <span className="mt-5 flex items-baseline justify-between gap-6">
                <span className="font-display text-[clamp(1.9rem,3vw,2.6rem)] leading-none text-ink">{project.title}</span>
                <span className="shrink-0 text-[14px] text-muted">{project.year}</span>
              </span>
              <span className="mt-2.5 block max-w-[46ch] text-[16px] leading-snug text-body">{project.kicker}</span>
              <span className="mt-1.5 block text-[14px] text-muted">
                {project.role}. {project.stack.slice(0, 3).map((t) => t.name).join(", ")}
              </span>
              {project.award && <span className="label mt-2 block text-moss">{project.award}</span>}
              <OpenLine project={project} />
            </ProjectLink>
          </Reveal>
        ))}
      </ul>
    </PageShell>
  );
}

/** The panel behind a project's picture: its own accent, diluted into the paper. */
function tint(project: Project) {
  return {
    "--accent": project.accent,
    background: `color-mix(in oklab, ${project.accent} 13%, var(--color-paper))`,
  } as CSSProperties;
}

function Picture({ project }: { project: Project }) {
  if (project.externalUrl) {
    // It lives on someone else's server, so there is no interface to picture.
    return (
      <span
        aria-hidden
        className="shot absolute inset-x-[8%] bottom-[-6%] top-[14%] flex flex-col gap-4 rounded-t-lg bg-surface p-[clamp(1.25rem,2.4vw,2rem)] shadow-[0_24px_60px_-30px_rgb(40_20_10_/_0.5)]"
      >
        {project.highlights.slice(0, 3).map((h) => (
          <span key={h} className="border-b border-rule pb-4 font-display text-[clamp(1.05rem,1.5vw,1.35rem)] leading-snug text-ink">
            {h}
          </span>
        ))}
      </span>
    );
  }
  const phone = project.frame === "phone";
  return (
    <Image
      src={`/work/${project.id}.webp`}
      alt=""
      width={phone ? 740 : 1280}
      height={phone ? 1510 : 800}
      sizes={phone ? "300px" : "(max-width: 1024px) 100vw, 55vw"}
      className={`shot absolute left-1/2 max-w-none shadow-[0_24px_60px_-30px_rgb(40_20_10_/_0.5)] ${
        phone ? "top-[12%] ml-[-8.5rem] w-[17rem] rounded-[2rem]" : "top-[13%] ml-[-43%] w-[86%] rounded-lg"
      }`}
    />
  );
}

function OpenLine({ project }: { project: Project }) {
  return (
    <span className="mt-4 flex items-center gap-2 text-[15px] text-ink">
      <span className="nav-link">{project.externalUrl ? "Open the live app" : project.caseStudy ? "Read the case" : "Try the interface"}</span>
      <span aria-hidden className="transition-transform duration-500 [transition-timing-function:var(--ease-out-expo)] group-hover:translate-x-1.5">
        {project.externalUrl ? "↗" : "→"}
      </span>
    </span>
  );
}

function ProjectLink({ project, children }: { project: Project; children: React.ReactNode }) {
  const className = "group block";
  return project.externalUrl ? (
    <a href={project.externalUrl} target="_blank" rel="noreferrer noopener" className={className}>
      {children}
    </a>
  ) : (
    <SceneLink href={`/work/${project.id}`} className={className}>
      {children}
    </SceneLink>
  );
}
