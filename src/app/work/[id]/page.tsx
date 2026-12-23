import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { PageShell } from "@/components/PageShell";
import { CaseStudySections } from "@/components/ui/CaseStudySections";
import { LiveMockup } from "@/components/ui/LiveMockup";
import { Reveal } from "@/components/ui/Reveal";
import { SceneLink } from "@/components/ui/SceneLink";
import { projects, type Project } from "@/data/projects";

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
  return {
    title: project ? `${project.title} — ${project.kicker}` : "Work",
    description: project?.summary,
  };
}

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const project = projects.find((p) => p.id === id);
  if (!project || project.externalUrl) notFound();

  // Skip past anything that only exists as a live link.
  const order = projects.filter((p) => !p.externalUrl);
  const next = order[(order.indexOf(project) + 1) % order.length];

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
        <LiveMockup id={project.id} accent={project.accent} frame={project.frame} />
      </Reveal>

      <div className="mt-[clamp(4rem,9vw,7.5rem)] grid gap-x-[clamp(2.5rem,7vw,7rem)] gap-y-14 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <div>
          <Reveal>
            <p className="text-pretty font-display text-[clamp(1.45rem,2.3vw,2rem)] leading-[1.34] text-ink">
              {project.summary}
            </p>
          </Reveal>

          <Reveal delay={0.08}>
            <h2 className="label mt-14">{project.caseStudy ? "What I did" : "What it does"}</h2>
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
            <h2 className="label">Built with</h2>
            <dl className="mt-3">
              {project.stack.map((tech) => (
                <div key={tech.name} className="flex items-baseline justify-between gap-6 border-t border-rule py-2.5 text-[15px]">
                  <dt className="text-ink">{tech.name}</dt>
                  <dd className="text-right text-muted">{tech.role}</dd>
                </div>
              ))}
              <div className="flex items-baseline justify-between gap-6 border-t border-rule py-2.5 text-[15px]">
                <dt className="text-ink">My role</dt>
                <dd className="text-right text-muted">
                  {project.role}, {project.year}
                </dd>
              </div>
            </dl>
            {project.award && <p className="label mt-4 text-moss">{project.award}</p>}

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

function NextProject({ project }: { project: Project }) {
  const phone = project.frame === "phone";
  return (
    <section aria-label="Next project" className="mt-[clamp(6rem,14vh,10rem)] px-[var(--shell-pad)]">
      <SceneLink
        href={`/work/${project.id}`}
        className="group mx-auto grid max-w-[1240px] overflow-hidden rounded-lg sm:grid-cols-2"
        style={{ background: `color-mix(in oklab, ${project.accent} 13%, var(--color-paper))` }}
      >
        <span className="flex flex-col justify-between gap-10 p-[clamp(1.5rem,3.4vw,3.2rem)]">
          <span className="label">Next off the bench</span>
          <span>
            <span className="block font-display text-[clamp(2.6rem,6vw,5rem)] leading-[0.95] text-ink">{project.title}</span>
            <span className="mt-3 block max-w-[34ch] text-[16px] text-body">{project.kicker}</span>
          </span>
        </span>
        <span className="relative block h-[16rem] overflow-hidden sm:h-[24rem]">
          <Image
            src={`/work/${project.id}.webp`}
            alt=""
            width={phone ? 740 : 1280}
            height={phone ? 1510 : 800}
            sizes={phone ? "300px" : "(max-width: 640px) 100vw, 50vw"}
            className={`shot absolute max-w-none shadow-[0_24px_60px_-30px_rgb(40_20_10_/_0.5)] ${
              phone ? "left-1/2 top-[12%] ml-[-8.5rem] w-[17rem] rounded-[2rem]" : "left-[6%] top-[14%] w-[118%] rounded-lg"
            }`}
          />
        </span>
      </SceneLink>
    </section>
  );
}
