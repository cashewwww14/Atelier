import type { Metadata } from "next";
import { PageShell } from "@/components/PageShell";
import { CopyEmail } from "@/components/ui/CopyEmail";
import { Magnetic } from "@/components/ui/Magnetic";
import { Reveal } from "@/components/ui/Reveal";
import { profile } from "@/data/profile";

export const metadata: Metadata = {
  title: `Contact — ${profile.name}`,
  description: "The way to reach him.",
};

const LINKS = [
  { label: "GitHub", value: profile.github.handle, href: profile.github.url },
  { label: "LinkedIn", value: profile.linkedin.handle, href: profile.linkedin.url },
];

export default function ContactPage() {
  return (
    <PageShell
      object="contact"
      title="The way to reach him"
      lede={`If there is something to build, the gate is open. ${profile.location}, and open to remote.`}
    >
      <Reveal>
        <section className="border-t border-ink pt-8">
          <h2 className="label">Email</h2>
          <a
            href={`mailto:${profile.email}`}
            className="mt-3 block break-words font-display text-[clamp(1.7rem,6.4vw,5.6rem)] leading-[1.02] text-ink transition-colors duration-300 hover:text-moss"
          >
            {profile.email}
          </a>
          <div className="mt-9 flex flex-wrap gap-3">
            <Magnetic>
              <a href={`mailto:${profile.email}`} className="button-solid">
                Write to Zaky
              </a>
            </Magnetic>
            <CopyEmail email={profile.email} />
          </div>
        </section>
      </Reveal>

      <ul className="mt-[clamp(4rem,9vw,7rem)] grid gap-x-[clamp(2rem,5vw,5rem)] sm:grid-cols-2">
        {LINKS.map((link, i) => (
          <Reveal key={link.label} delay={0.07 * i} as="li" className="border-t border-rule">
            <a href={link.href} target="_blank" rel="noreferrer noopener" className="group flex items-end justify-between gap-6 py-7">
              <span>
                <span className="label block">{link.label}</span>
                <span className="nav-link mt-1 inline-block font-display text-[clamp(1.6rem,3vw,2.5rem)] leading-tight text-ink">
                  {link.value}
                </span>
              </span>
              <span
                aria-hidden
                className="pb-1 text-[1.4rem] text-moss transition-transform duration-500 [transition-timing-function:var(--ease-out-expo)] group-hover:-translate-y-1 group-hover:translate-x-1"
              >
                ↗
              </span>
            </a>
          </Reveal>
        ))}
      </ul>
    </PageShell>
  );
}
