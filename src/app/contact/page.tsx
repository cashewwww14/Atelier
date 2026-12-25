import { PageShell } from "@/components/PageShell";
import { Postcard } from "@/components/Postcard";
import { Reveal } from "@/components/ui/Reveal";
import { SceneLink } from "@/components/ui/SceneLink";
import { profile } from "@/data/profile";
import { pageMeta } from "@/lib/meta";

export const metadata = pageMeta(
  "/contact",
  `Contact — ${profile.name}`,
  `How to reach ${profile.name}: by email, on GitHub and on LinkedIn. ${profile.location}, and open to remote.`,
);

const LINKS = [
  { label: "GitHub", value: profile.github.handle, href: profile.github.url },
  { label: "LinkedIn", value: profile.linkedin.handle, href: profile.linkedin.url },
  { label: "Résumé", value: "To read or to print", href: "/resume" },
];

export default function ContactPage() {
  return (
    <PageShell
      object="contact"
      compact
      title="The way to reach him"
      // The two halves of the address stay on one line.
      lede={`If there is something to build, the gate is open. ${profile.location.replaceAll(" ", "\u00a0")}, and open to remote.`}
    >
      <Reveal>
        <Postcard />
      </Reveal>

      <ul className="mt-[clamp(4rem,9vw,7rem)] grid gap-x-[clamp(2rem,4vw,4rem)] md:grid-cols-3">
        {LINKS.map((link, i) => {
          const outside = link.href.startsWith("http");
          const inner = (
            <>
              <span>
                <span className="label block">{link.label}</span>
                <span className="nav-link mt-1 inline-block font-display text-[clamp(1.6rem,2.5vw,2.1rem)] leading-tight text-ink">{link.value}</span>
              </span>
              <span
                aria-hidden
                className={`pb-1 text-[1.4rem] text-moss transition-transform duration-500 [transition-timing-function:var(--ease-out-expo)] group-hover:translate-x-1 ${outside ? "group-hover:-translate-y-1" : ""}`}
              >
                {outside ? "↗" : "→"}
              </span>
            </>
          );
          const className = "group flex items-end justify-between gap-6 py-7";
          return (
            <Reveal key={link.label} delay={0.07 * i} as="li" className="border-t border-rule">
              {outside ? (
                <a href={link.href} target="_blank" rel="noreferrer noopener" className={className}>
                  {inner}
                </a>
              ) : (
                <SceneLink href={link.href} className={className}>
                  {inner}
                </SceneLink>
              )}
            </Reveal>
          );
        })}
      </ul>
    </PageShell>
  );
}
