import type { Metadata } from "next";
import { PageShell } from "@/components/PageShell";
import { Reveal } from "@/components/ui/Reveal";
import { PropStage } from "@/components/ui/Stage";
import { profile } from "@/data/profile";

export const metadata: Metadata = {
  title: `Craft — ${profile.name}`,
  description: "The tools that actually get picked up, and how often.",
};

/**
 * Type size from how often a tool is used. Squared, because the weights sit
 * between 0.55 and 1 and a straight scale makes everything look the same.
 */
const sizeFor = (weight: number) => {
  const t = ((weight - 0.5) / 0.5) ** 2;
  return `clamp(${(1.2 + t * 1.1).toFixed(2)}rem, ${(1.3 + t * 3.1).toFixed(2)}vw, ${(1.35 + t * 2.55).toFixed(2)}rem)`;
};

export default function CraftPage() {
  return (
    <PageShell
      object="craft"
      title="What he works with"
      lede="The bigger the name, the more often that tool actually comes off the wall. It says nothing about how good it looks on a CV."
    >
      <PropStage
        name="tools"
        model="/models/dinding-perkakas.glb"
        poster="/posters/dinding-perkakas.webp"
        pitch={0.02}
        turn={0.55}
        hung
        className="mx-auto h-[clamp(11rem,40vw,34rem)] w-full max-w-[68rem]"
      />

      <div className="mt-[clamp(4rem,10vw,8rem)]">
        {profile.stack.map((group) => (
          <section
            key={group.group}
            className="grid gap-x-[clamp(2rem,5vw,5rem)] gap-y-6 border-t border-rule py-[clamp(2rem,4vw,3.5rem)] md:grid-cols-[minmax(0,14rem)_minmax(0,1fr)]"
          >
            <Reveal>
              <h2 className="label md:pt-2">{group.group}</h2>
            </Reveal>
            <ul className="flex flex-wrap items-baseline gap-x-[clamp(1.75rem,3.4vw,3.25rem)] gap-y-7">
              {[...group.items]
                .sort((a, b) => b.weight - a.weight)
                .map((item, i) => (
                  <Reveal key={item.name} as="li" delay={i * 0.05}>
                    <span className="block font-display leading-[1.05] text-ink" style={{ fontSize: sizeFor(item.weight) }}>
                      {item.name}
                    </span>
                    <span className="mt-1.5 block text-[14px] text-muted">{item.note}</span>
                  </Reveal>
                ))}
            </ul>
          </section>
        ))}
      </div>
    </PageShell>
  );
}
