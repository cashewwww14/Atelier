import type { CaseStudy } from "@/data/projects";
import { Reveal } from "./Reveal";

const H2 = "font-display text-[clamp(2.2rem,4.6vw,3.9rem)] leading-[0.98] text-ink text-balance";

/** The longer account under a project: the situation, the numbers, the work, the plan. */
export function CaseStudySections({ study, accent }: { study: CaseStudy; accent: string }) {
  return (
    <div className="mt-[clamp(5rem,12vw,10rem)] space-y-[clamp(5rem,12vw,10rem)]">
      <section>
        <div className="grid gap-x-[clamp(2.5rem,7vw,7rem)] gap-y-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
          <Reveal>
            <h2 className={H2}>{study.headings.problem}</h2>
          </Reveal>
          <Reveal delay={0.08}>
            <p className="max-w-[58ch] text-[clamp(1.05rem,1.4vw,1.2rem)] leading-[1.65] text-body">{study.problem}</p>
          </Reveal>
        </div>

        <dl className="mt-14 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {study.figures.map((f, i) => (
            <Reveal key={f.label} delay={i * 0.07} className="flex flex-col border-t border-ink pt-5">
              <dt className="order-2 mt-3 text-[16px] leading-snug text-ink">{f.label}</dt>
              <dd className="order-1 whitespace-nowrap font-display text-[clamp(2.5rem,4vw,3.5rem)] leading-none" style={{ color: accent }}>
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
            <Reveal
              key={w.title}
              as="li"
              className="grid gap-x-[clamp(2.5rem,7vw,7rem)] gap-y-2 border-t border-rule py-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]"
            >
              <h3 className="font-display text-[clamp(1.4rem,2vw,1.8rem)] leading-tight text-ink">{w.title}</h3>
              <p className="max-w-[60ch] text-[16px] leading-relaxed text-body">{w.detail}</p>
            </Reveal>
          ))}
        </ol>
      </section>

      <section>
        <Reveal>
          <h2 className={H2}>{study.headings.phases}</h2>
        </Reveal>
        <ol className="mt-12 grid gap-y-8 lg:grid-cols-5">
          {study.phases.map((p, i) => (
            <Reveal key={p.title} as="li" delay={i * 0.08} className="relative border-l border-rule pl-6 lg:border-l-0 lg:border-t lg:pl-0 lg:pr-6 lg:pt-7">
              <span
                aria-hidden
                className="absolute -left-[5px] top-1.5 h-[9px] w-[9px] rounded-full lg:-top-[5px] lg:left-0"
                style={{ background: accent }}
              />
              <h3 className="font-display text-[1.6rem] leading-none text-ink">{p.title}</h3>
              <p className="mt-2 text-[14px] text-muted">{p.span}</p>
              <p className="mt-2 text-[15px] leading-snug text-body">{p.detail}</p>
            </Reveal>
          ))}
        </ol>
      </section>

      <section className="rounded-lg bg-ink px-[clamp(1.5rem,5vw,5rem)] py-[clamp(3rem,7vw,6rem)] text-surface">
        <Reveal>
          <h2 className="label !text-moss-soft">{study.headings.rules}</h2>
        </Reveal>
        <div className="mt-8 grid gap-x-[clamp(2.5rem,6vw,6rem)] gap-y-12 lg:grid-cols-2">
          {study.rules.map((r, i) => (
            <Reveal key={r.title} delay={i * 0.1}>
              <h3 className="text-balance font-display text-[clamp(1.9rem,3.4vw,3rem)] leading-[1.02]">{r.title}</h3>
              <p className="mt-5 max-w-[48ch] text-[16px] leading-relaxed text-shell">{r.detail}</p>
            </Reveal>
          ))}
        </div>
      </section>

      <Reveal>
        <p className="max-w-[62ch] text-[16px] leading-relaxed text-muted">{study.credit}</p>
      </Reveal>
    </div>
  );
}
