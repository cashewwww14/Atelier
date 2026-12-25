import type { ReactNode } from "react";
import { Journey } from "@/components/Journey";
import { PageShell } from "@/components/PageShell";
import { Reveal } from "@/components/ui/Reveal";
import { SceneLink } from "@/components/ui/SceneLink";
import { PropStage } from "@/components/ui/Stage";
import { profile } from "@/data/profile";
import { pageMeta } from "@/lib/meta";

export const metadata = pageMeta("/about", `About — ${profile.name}`, profile.intro.join(" "));

const { education, publication } = profile;

const FACTS = [
  { label: "Studying", value: education.degree, sub: `${education.school}, ${education.period}` },
  { label: "GPA", value: education.gpa },
  { label: "Based in", value: profile.location, sub: "Open to remote" },
];

export default function AboutPage() {
  const [shape, days] = profile.intro;
  return (
    <PageShell object="about" title="Who works here" lede={shape}>
      <section className="grid items-end gap-x-[clamp(2.5rem,7vw,7rem)] gap-y-12 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <Reveal>
          <h2 className="sr-only">What he does</h2>
          <p className="text-pretty font-display text-[clamp(1.75rem,3.3vw,2.9rem)] leading-[1.2] text-ink">{days}</p>
        </Reveal>
        <Reveal delay={0.08}>
          <dl>
            {FACTS.map((fact) => (
              <div key={fact.label} className="grid grid-cols-[6.5rem_minmax(0,1fr)] items-baseline gap-x-4 border-t border-rule py-4">
                <dt className="label">{fact.label}</dt>
                <dd>
                  <span className="block font-display text-[1.4rem] leading-tight text-ink">{fact.value}</span>
                  {fact.sub && <span className="mt-1 block text-[14px] leading-snug text-muted">{fact.sub}</span>}
                </dd>
              </div>
            ))}
          </dl>
        </Reveal>
      </section>

      <Section title="The path so far" note="Newest first, back to where it started.">
        <Journey />
      </Section>

      <section className="mt-[clamp(3.5rem,14vw,11rem)] grid gap-x-[clamp(2rem,5vw,5rem)] gap-y-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
        <PropStage name="rune" className="mx-auto h-[clamp(15rem,38svh,24rem)] w-full max-w-[32rem] lg:h-[clamp(17rem,52vh,31rem)]" />
        <div>
          <Reveal>
            <p className="label">Set in stone</p>
            <h2 className="mt-3 text-balance font-display text-[clamp(2.2rem,4.6vw,3.9rem)] leading-[0.98] text-ink">{publication.title}</h2>
            <p className="mt-6 max-w-[54ch] text-pretty text-[16px] leading-relaxed text-body">
              {publication.detail} Issued by the {publication.issuer}, {publication.year}.
            </p>
            <SceneLink href="/work/moditium" className="ink-link mt-6 inline-block text-[15px]">
              Try Moditium <span aria-hidden>→</span>
            </SceneLink>
          </Reveal>
          <Reveal>
            <h3 className="label mt-14">Certificates</h3>
            <ul className="mt-3">
              {profile.certifications.map((c) => (
                <li key={c.name} className="border-t border-rule py-4">
                  <span className="block font-display text-[1.35rem] leading-tight text-ink">{c.name}</span>
                  <span className="mt-1 block text-[14px] text-muted">{c.issuer}</span>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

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
              <p className="mt-2 max-w-[56ch] text-pretty text-[15px] leading-relaxed text-body">{v.desc}</p>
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
                <span className="mt-3 block max-w-[56ch] text-pretty text-[15px] leading-relaxed text-body">{post.excerpt}</span>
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

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="mt-[clamp(6rem,14vw,11rem)]">
      <Reveal className="mb-[clamp(2rem,4vw,3.5rem)]">
        <h2 className="font-display text-[clamp(2.4rem,5vw,4.4rem)] leading-[0.98] text-ink">{title}</h2>
        {note && <p className="label mt-3">{note}</p>}
      </Reveal>
      {children}
    </section>
  );
}
