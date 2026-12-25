import type { CaseStudy } from "@/data/projects";
import { Flag } from "./Flag";
import { Reveal } from "./Reveal";

const H2 = "font-display text-[clamp(2.2rem,4.6vw,3.9rem)] leading-[0.98] text-ink text-balance";
const SPLIT = "grid gap-x-[clamp(2.5rem,7vw,7rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]";

/** The longer account under a project: the situation, the numbers, the work, the plan. */
export function CaseStudySections({ study, accent }: { study: CaseStudy; accent: string }) {
  return (
    <div className="mt-[clamp(5rem,11vw,9rem)] space-y-[clamp(5rem,11vw,9rem)]">
      <section>
        <div className={`${SPLIT} gap-y-6`}>
          <Reveal>
            <p className="label mb-3">The problem</p>
            <h2 className={H2}>{study.headings.problem}</h2>
          </Reveal>
          <Reveal delay={0.08}>
            <p className="max-w-[58ch] text-pretty text-[clamp(1.05rem,1.4vw,1.2rem)] leading-[1.65] text-body lg:pt-9">{study.problem}</p>
          </Reveal>
        </div>

        <dl className="mt-14 grid grid-cols-2 gap-x-[clamp(1.25rem,3vw,2rem)] gap-y-10 lg:grid-cols-4">
          {study.figures.map((f, i) => (
            <Reveal key={f.label} delay={i * 0.07} className="flex flex-col border-t border-ink pt-5">
              <dt className="order-2 mt-3 text-[16px] leading-snug text-ink">{f.label}</dt>
              <dd className="order-1 whitespace-nowrap font-display text-[clamp(2.2rem,4vw,3.5rem)] leading-none" style={{ color: accent }}>
                {f.value}
              </dd>
              <dd className="order-3 mt-1.5 text-[14px] text-muted">{f.note}</dd>
            </Reveal>
          ))}
        </dl>
      </section>

      <section>
        <Reveal>
          <h2 className={H2}>{study.headings.work}</h2>
        </Reveal>
        <ol className="mt-10">
          {study.work.map((w) => (
            <Reveal key={w.title} as="li" className={`${SPLIT} gap-y-2 border-t border-rule py-7`}>
              <h3 className="text-balance font-display text-[clamp(1.4rem,2vw,1.8rem)] leading-tight text-ink">{w.title}</h3>
              <p className="max-w-[60ch] text-pretty text-[16px] leading-relaxed text-body">{w.detail}</p>
            </Reveal>
          ))}
        </ol>
      </section>

      {/* The trail again, with a flag where every phase began. It runs down the
          page on a phone and across it everywhere else. */}
      <section>
        <Reveal>
          <h2 className={H2}>{study.headings.phases}</h2>
        </Reveal>
        <ol className="trail trail-across relative mt-12 lg:mt-16 lg:grid lg:grid-cols-5">
          {study.phases.map((p, i) => (
            <li key={p.title} className="relative pb-10 pl-[3.4rem] last:pb-0 lg:pb-0 lg:pl-0 lg:pr-6 lg:pt-[4.6rem]">
              <Flag className="absolute left-0 top-[-1.1rem] lg:top-[-0.4rem]" />
              <Reveal delay={i * 0.08}>
                <h3 className="font-display text-[1.6rem] leading-none text-ink">{p.title}</h3>
                <p className="mt-2 text-[14px] text-muted">{p.span}</p>
                <p className="mt-2 max-w-[34ch] text-pretty text-[15px] leading-snug text-body">{p.detail}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </section>

      <section>
        <Reveal>
          <h2 className="label">{study.headings.rules}</h2>
        </Reveal>
        <div className="mt-7 grid gap-x-[clamp(2rem,4vw,4rem)] gap-y-12 lg:grid-cols-2">
          {study.rules.map((r, i) => (
            <Reveal key={r.title} delay={i * 0.1} className="card-sheets p-[clamp(1.75rem,3.6vw,3.25rem)]">
              <h3 className="max-w-[14ch] text-balance font-display text-[clamp(2rem,3.4vw,3rem)] leading-[1.02] text-ink">{r.title}</h3>
              <p className="mt-5 max-w-[46ch] text-pretty text-[16px] leading-relaxed text-body">{r.detail}</p>
            </Reveal>
          ))}
        </div>
      </section>

      <Reveal>
        <p className="max-w-[62ch] text-pretty text-[16px] leading-relaxed text-muted">{study.credit}</p>
      </Reveal>
    </div>
  );
}
