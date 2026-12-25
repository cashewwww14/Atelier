import { PageShell } from "@/components/PageShell";
import { Several, Shelf } from "@/components/Shelf";
import { Reveal } from "@/components/ui/Reveal";
import { PropStage } from "@/components/ui/Stage";
import { INDEX } from "@/data/craft";
import { profile } from "@/data/profile";
import { pageMeta } from "@/lib/meta";

export const metadata = pageMeta(
  "/craft",
  `Craft — ${profile.name}`,
  `The languages, frameworks and tools ${profile.name} works with, how often each one gets picked up, and which project used it.`,
);

export default function CraftPage() {
  return (
    <PageShell
      object="craft"
      title="What he works with"
      lede="The thicker the book, the more often it actually gets opened. It says nothing about how good it looks on a CV."
    >
      <Shelf />

      <section className="mt-[clamp(6rem,14vw,11rem)]">
        <PropStage name="tools" model="tools" className="mx-auto h-[clamp(11rem,38vw,31rem)] w-full max-w-[64rem]" />
        <Reveal className="mt-[clamp(2rem,4vw,3.5rem)]">
          <h2 className="font-display text-[clamp(2.4rem,5vw,4.4rem)] leading-[0.98] text-ink">Index</h2>
          <p className="label mt-3 text-balance">Every tool in the work, and which piece of it to find it in.</p>
        </Reveal>
        <Reveal delay={0.06}>
          <dl className="book-index mt-10">
            {INDEX.map((entry) => (
              <div key={entry.name} className="break-inside-avoid pb-3 text-[15px] leading-snug sm:text-[16px]">
                <dt className="inline text-ink">{entry.name}, </dt>
                <dd className="inline text-muted">
                  <Several of={entry.found} />
                </dd>
              </div>
            ))}
          </dl>
        </Reveal>
      </section>
    </PageShell>
  );
}
