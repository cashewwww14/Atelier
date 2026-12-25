import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageShell } from "@/components/PageShell";
import { CaseStudySections } from "@/components/ui/CaseStudySections";
import { Land, OnLand } from "@/components/ui/Land";
import { LiveMockup } from "@/components/ui/LiveMockup";
import { Reveal } from "@/components/ui/Reveal";
import { SceneLink } from "@/components/ui/SceneLink";
import { projects, type Project } from "@/data/projects";
import { pageMeta } from "@/lib/meta";

export function generateStaticParams() {
  // Externally hosted projects have no write-up to build.
  return projects.filter((p) => !p.externalUrl).map((p) => ({ id: p.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const project = projects.find((p) => p.id === id);
  return project ? pageMeta(`/work/${id}`, `${project.title} — ${project.kicker}`, project.summary) : {};
}

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const project = projects.find((p) => p.id === id);
  if (!project || project.externalUrl) notFound();

  // Skip past anything that only exists as a live link.
  const order = projects.filter((p) => !p.externalUrl);
  const next = order[(order.indexOf(project) + 1) % order.length];
  const phone = project.frame === "phone";

  return (
    <PageShell
      object="work"
      compact
      eyebrow={project.status ?? `${project.role}, ${project.year}`}
      title={project.title}
      lede={project.kicker}
      end={<NextProject project={next} />}
    >
      <Reveal>
        <figure className={`mx-auto ${phone ? "max-w-[24.5rem]" : "lg:max-w-[78vw]"}`}>
          <figcaption className={`label mb-4 ${phone ? "text-center" : ""}`}>
            This runs. Click around; all the data in it is made up.
            {!phone && <span className="md:hidden"> Swipe sideways to see the rest.</span>}
          </figcaption>
          <OnLand project={project}>
            <LiveMockup id={project.id} accent={project.accent} frame={project.frame} />
          </OnLand>
        </figure>
      </Reveal>

      {!project.caseStudy && (
        <section className="mt-[clamp(3rem,6vw,5rem)]">
          <Reveal>
            <h2 className="label">The problem</h2>
            <p className="mt-3 max-w-[24ch] text-balance font-display text-[clamp(2.1rem,4.6vw,3.9rem)] leading-[1.04] text-ink sm:max-w-[26ch]">{project.problem}</p>
          </Reveal>
        </section>
      )}

      <div className="mt-[clamp(3.5rem,8vw,6.5rem)] grid gap-x-[clamp(2.5rem,7vw,7rem)] gap-y-14 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <div>
          <Reveal>
            <h2 className="label">What it is</h2>
            <p className="mt-3 text-pretty font-display text-[clamp(1.4rem,2.1vw,1.85rem)] leading-[1.36] text-ink">{project.summary}</p>
          </Reveal>

          <Reveal delay={0.08}>
            <h2 className="label mt-14">{project.caseStudy ? "What I did" : "How it works"}</h2>
            <ul className="mt-3">
              {project.highlights.map((h) => (
                <li key={h} className="max-w-[62ch] border-t border-rule py-4 text-[16px] leading-relaxed text-body">
                  {h}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>

        <Reveal delay={0.06}>
          <aside className="lg:sticky lg:top-24">
            <h2 className="label">My role</h2>
            <p className="mt-2 font-display text-[1.4rem] leading-tight text-ink">
              {project.role}
              <span className="mt-1 block font-sans text-[14px] tracking-normal text-muted">{project.year}</span>
            </p>

            <h2 className="label mt-9">Built with</h2>
            <dl className="mt-3 border-b border-rule">
              {project.stack.map((tech) => (
                <div key={tech.name} className="flex items-baseline justify-between gap-6 border-t border-rule py-2.5 text-[15px]">
                  <dt className="text-ink">{tech.name}</dt>
                  <dd className="text-right text-muted">{tech.role}</dd>
                </div>
              ))}
            </dl>
            {project.award && <p className="label mt-4 text-moss!">{project.award}</p>}

            <div className="mt-8 flex flex-wrap gap-3">
              {project.repo && (
                <a href={project.repo} target="_blank" rel="noreferrer noopener" className="button-solid">
                  View code <span aria-hidden>↗</span>
                </a>
              )}
              {project.live && (
                <a href={project.live} target="_blank" rel="noreferrer noopener" className="button-line">
                  {project.liveLabel ?? "Open the original"} <span aria-hidden>↗</span>
                </a>
              )}
            </div>
          </aside>
        </Reveal>
      </div>

      {project.caseStudy && <CaseStudySections study={project.caseStudy} accent={project.accent} />}
    </PageShell>
  );
}

/** Further along the same path, with its land already in sight. */
function NextProject({ project }: { project: Project }) {
  return (
    <section aria-label="Next project" className="mt-[clamp(6rem,14vh,10rem)] px-[var(--shell-pad)]">
      <div className="works mx-auto max-w-[1240px]">
        <div className="work group" data-side="right">
          <Reveal className="work-land" y={36}>
            <Land project={project} sizes="(min-width: 1024px) 62vw, 140vw" />
          </Reveal>
          <div className="work-words">
            <p className="label">Next along the path</p>
            <h2 className="mt-2 text-balance font-display text-[clamp(2.8rem,5.6vw,5rem)] leading-[0.95] text-ink">
              <SceneLink href={`/work/${project.id}`} className="outline-none after:absolute after:inset-0 after:content-['']">
                {project.title}
              </SceneLink>
            </h2>
            <p className="mt-4 max-w-[34ch] text-pretty text-[clamp(1.08rem,1.35vw,1.22rem)] leading-snug text-body">{project.kicker}</p>
            <p aria-hidden className="mt-5 flex items-center gap-2 text-[16px] text-ink">
              <span className="nav-link">{project.caseStudy ? "Read the case" : "Try the interface"}</span>
              <span className="transition-transform duration-500 [transition-timing-function:var(--ease-out-expo)] group-hover:translate-x-1.5">→</span>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
