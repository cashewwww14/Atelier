import type { ReactNode } from "react";
import { PrintButton } from "@/components/ui/PrintButton";
import { SceneLink } from "@/components/ui/SceneLink";
import { profile } from "@/data/profile";
import { projects } from "@/data/projects";
import { pageMeta } from "@/lib/meta";
import { SITE_HOST } from "@/lib/site";

export const metadata = pageMeta(
  "/resume",
  `Résumé — ${profile.name}`,
  `${profile.role} in ${profile.location}. Experience, projects, education and tools on one sheet, ready to print.`,
);

const { education } = profile;
const bare = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "");

/**
 * The whole record on one sheet of paper, for people who need to pass it on.
 *
 * Everything on it comes from the same data the rest of the site is made of, so
 * it cannot fall behind. Printed, the site around it is left out.
 */
export default function ResumePage() {
  return (
    <main id="page" tabIndex={-1} className="pointer-events-auto relative z-10 px-[var(--shell-pad)] pb-32 pt-24 outline-none print:p-0">
      <div className="mx-auto max-w-[56rem]">
        <div className="mb-7 flex flex-wrap items-center gap-3 print:hidden">
          <PrintButton />
          <SceneLink href="/contact" className="button-line">
            Back to the gate
          </SceneLink>
        </div>

        <article className="resume card-sheets">
          <header>
            <h1 className="font-display text-[clamp(2.3rem,5.6vw,3.5rem)] leading-none text-ink print:text-[25pt]">{profile.name}</h1>
            <p className="label mt-2">
              {profile.role}, {profile.location}
            </p>
            <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-1">
              <li>
                <a href={`mailto:${profile.email}`} className="quiet-link">
                  {profile.email}
                </a>
              </li>
              {[profile.github.url, profile.linkedin.url].map((url) => (
                <li key={url}>
                  <a href={url} target="_blank" rel="noreferrer noopener" className="quiet-link">
                    {bare(url)}
                  </a>
                </li>
              ))}
              {SITE_HOST && <li>{SITE_HOST}</li>}
            </ul>
            <p className="mt-5 max-w-[68ch] text-pretty">{profile.intro[1]}</p>
          </header>

          <Part title="Experience">
            {profile.experience.map((job) => (
              <Entry key={job.org} title={job.org} note={job.role} when={job.period} where={job.place}>
                <ul className="resume-points">
                  {job.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </Entry>
            ))}
          </Part>

          <Part title="Projects">
            {projects.map((project) => (
              <Entry
                key={project.id}
                title={
                  <a href={project.externalUrl ?? `/work/${project.id}`} className="quiet-link">
                    {project.title}
                  </a>
                }
                note={project.role}
                when={project.year}
              >
                <p>
                  {project.kicker}. <span className="text-muted">{project.stack.map((t) => t.name).join(", ")}.</span>
                </p>
              </Entry>
            ))}
          </Part>

          <Part title="Education">
            <Entry title={education.school} note={education.degree} when={education.period}>
              <p>GPA {education.gpa}</p>
            </Entry>
          </Part>

          <Part title="Tools">
            <dl>
              {profile.stack.map((group) => (
                <div key={group.group} className="mb-1.5">
                  <dt className="inline text-ink">{group.group}: </dt>
                  <dd className="inline">{group.items.map((item) => item.name).join(", ")}</dd>
                </div>
              ))}
            </dl>
          </Part>

          <Part title="Registered">
            <Entry title={profile.publication.title} note={profile.publication.issuer} when={profile.publication.year}>
              <p>{profile.publication.detail}</p>
            </Entry>
          </Part>

          <Part title="Certificates">
            <ul>
              {profile.certifications.map((c) => (
                <li key={c.name} className="mb-1.5">
                  <span className="text-ink">{c.name}</span>, {c.issuer}
                </li>
              ))}
            </ul>
          </Part>

          <Part title="Volunteering">
            {profile.volunteer.map((v) => (
              <Entry key={v.org + v.role} title={v.org} note={v.role} when={v.period}>
                <p>{v.desc}</p>
              </Entry>
            ))}
          </Part>
        </article>
      </div>
    </main>
  );
}

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="resume-part">
      <h2 className="label">{title}</h2>
      <div>{children}</div>
    </section>
  );
}

interface EntryProps {
  title: ReactNode;
  note: string;
  when: string;
  where?: string;
  children: ReactNode;
}

function Entry({ title, note, when, where, children }: EntryProps) {
  return (
    <div className="resume-entry">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6">
        <h3>
          <span className="font-display text-[1.3rem] leading-tight text-ink print:text-[12.5pt]">{title}</span>
          <span className="text-ink">, {note}</span>
        </h3>
        <p className="text-muted">{where ? `${when}, ${where}` : when}</p>
      </div>
      <div className="mt-1">{children}</div>
    </div>
  );
}
