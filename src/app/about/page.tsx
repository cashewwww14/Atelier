import type { Metadata } from "next";
import Image from "next/image";
import type { ReactNode } from "react";
import { PageShell } from "@/components/PageShell";
import { Reveal } from "@/components/ui/Reveal";
import { SceneLink } from "@/components/ui/SceneLink";
import { PropStage } from "@/components/ui/Stage";
import { profile } from "@/data/profile";

export const metadata: Metadata = {
  title: `About — ${profile.name}`,
  description: profile.tagline,
};

export default function AboutPage() {
  return (
    <PageShell object="about" title="Who works here" lede={profile.intro.join(" ")}>
      <Reveal>
        <dl className="grid grid-cols-2 gap-x-8 gap-y-8 border-t border-ink pt-6 lg:grid-cols-4">
          <Fact label="Studying" value={profile.education.degree} sub={profile.education.school} />
          <Fact label="GPA" value={profile.education.gpa} sub={profile.education.period} />
          <Fact label="Based in" value={profile.location} sub="Open to remote" />
          <Fact label="Copyright" value={profile.publication.year} sub="Moditium, registered with DJKI" />
        </dl>
      </Reveal>

      <Section title="Track record">
        <ol>
          {profile.experience.map((job) => (
            <Reveal
              key={job.org}
              as="li"
              className="grid gap-x-[clamp(2rem,5vw,5rem)] gap-y-5 border-t border-rule py-9 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]"
            >
              <div>
                {/* The logo carries the name, so printing both would say it
                    twice. The heading keeps the text for screen readers; the
                    capstone has no mark of its own and is set in type. */}
                <h3 className="flex min-h-9 items-center font-display text-[1.5rem] leading-tight text-ink">
                  {"logo" in job ? (
                    <Image
                      src={job.logo.src}
                      alt={job.org}
                      width={job.logo.w}
                      height={job.logo.h}
                      style={{ height: job.logo.d, width: "auto" }}
                      // 2–8KB each, and they are the headings of this list.
                      loading="eager"
                    />
                  ) : (
                    job.org
                  )}
                </h3>
                <p className="mt-3 text-[15px] text-ink">{job.period}</p>
                <p className="text-[15px] text-muted">{job.place}</p>
              </div>

              <div>
                <p className="font-display text-[1.5rem] leading-tight text-ink">{job.role}</p>
                <ul className="mt-4 space-y-3">
                  {job.points.map((point) => (
                    <li key={point} className="max-w-[64ch] text-[16px] leading-relaxed text-body">
                      {point}
                    </li>
                  ))}
                </ul>
                {"certificate" in job && (
                  <a href={job.certificate.url} target="_blank" rel="noopener noreferrer" className="ink-link mt-5 inline-block text-[15px]">
                    {job.certificate.label} <span aria-hidden>↗</span>
                  </a>
                )}
                {"project" in job && (
                  <SceneLink href={job.project.href} className="ink-link mt-5 inline-block text-[15px]">
                    {job.project.label} <span aria-hidden>→</span>
                  </SceneLink>
                )}
              </div>
            </Reveal>
          ))}
        </ol>
      </Section>

      <section className="mt-[clamp(5rem,12vw,9rem)] grid items-end gap-x-10 gap-y-8 border-t border-rule pt-[clamp(2rem,5vw,4rem)] md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <PropStage
          name="rune"
          model="/models/batu-rune.glb"
          poster="/posters/batu-rune.webp"
          yaw={0.35}
          pitch={0.1}
          turn={-0.5}
          className="mx-auto h-[clamp(15rem,42vh,25rem)] w-full max-w-[26rem]"
        />
        <Reveal>
          <p className="label">Set in stone</p>
          <h2 className="mt-3 text-balance font-display text-[clamp(2.2rem,4.6vw,3.9rem)] leading-[0.98] text-ink">
            {profile.publication.title}
          </h2>
          <p className="mt-6 max-w-[54ch] text-[16px] leading-relaxed text-body">
            {profile.publication.detail} Issued by the {profile.publication.issuer}, {profile.publication.year}.
          </p>
          <SceneLink href="/work/moditium" className="ink-link mt-6 inline-block text-[15px]">
            Try Moditium <span aria-hidden>→</span>
          </SceneLink>
        </Reveal>
      </section>

      <Section title="Certifications">
        <ul>
          {profile.certifications.map((c) => (
            <Reveal key={c.name} as="li" className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1 border-t border-rule py-5">
              <span className="font-display text-[1.4rem] leading-tight text-ink">{c.name}</span>
              <span className="text-[15px] text-muted">{c.issuer}</span>
            </Reveal>
          ))}
        </ul>
      </Section>

      <Section title="Outside of work">
        <ul className="grid gap-x-[clamp(2rem,5vw,5rem)] md:grid-cols-2">
          {/* Keyed on org *and* period — two of these share an organiser. */}
          {profile.volunteer.map((v) => (
            <Reveal key={`${v.org}-${v.period}`} as="li" className="border-t border-rule py-6">
              <p className="flex items-baseline justify-between gap-6">
                <span className="font-display text-[1.4rem] leading-tight text-ink">{v.org}</span>
                <span className="shrink-0 text-[14px] text-muted">{v.period}</span>
              </p>
              <p className="mt-1 text-[15px] text-moss">{v.role}</p>
              <p className="mt-2 max-w-[56ch] text-[15px] leading-relaxed text-body">{v.desc}</p>
            </Reveal>
          ))}
        </ul>
      </Section>

      <Section title="Written elsewhere">
        <ul className="grid gap-x-[clamp(2rem,5vw,5rem)] md:grid-cols-2">
          {profile.posts.map((post) => (
            <Reveal key={post.url} as="li" className="border-t border-rule">
              <a href={post.url} target="_blank" rel="noopener noreferrer" className="group block py-6">
                <span className="block text-[14px] text-muted">
                  {post.org}, {post.date}. {post.reactions} reactions
                  {"comments" in post ? `, ${post.comments} comments` : ""}
                </span>
                <span className="mt-2 block text-balance font-display text-[clamp(1.5rem,2.2vw,1.95rem)] leading-tight text-ink">
                  {post.title}
                </span>
                <span className="mt-3 block max-w-[56ch] text-[15px] leading-relaxed text-body">{post.excerpt}</span>
                <span className="mt-4 inline-block text-[15px] text-ink">
                  <span className="nav-link">Read on LinkedIn</span> <span aria-hidden>↗</span>
                </span>
              </a>
            </Reveal>
          ))}
        </ul>
      </Section>
    </PageShell>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-[clamp(5rem,12vw,9rem)]">
      <Reveal>
        <h2 className="mb-8 font-display text-[clamp(2.2rem,4.6vw,3.9rem)] leading-[0.98] text-ink">{title}</h2>
      </Reveal>
      {children}
    </section>
  );
}

function Fact({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div>
      <dt className="label">{label}</dt>
      <dd className="mt-1.5 font-display text-[clamp(1.25rem,1.8vw,1.6rem)] leading-tight text-ink">{value}</dd>
      <dd className="mt-1 text-[14px] text-muted">{sub}</dd>
    </div>
  );
}
