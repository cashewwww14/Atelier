import { Hub } from "@/components/Hub";
import { profile } from "@/data/profile";
import { pageMeta } from "@/lib/meta";
import { SITE_URL } from "@/lib/site";

export const metadata = pageMeta(
  "/",
  `${profile.name} — ${profile.role}`,
  `The atelier of ${profile.name}, ${profile.role.toLowerCase()} in ${profile.location}: a small paper world to walk through, and the software that was built and used there.`,
);

/** Who the site is about, for whoever reads it without looking at it. */
const PERSON = {
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  mainEntity: {
    "@type": "Person",
    name: profile.name,
    jobTitle: profile.role,
    url: SITE_URL,
    address: { "@type": "PostalAddress", addressLocality: "Surabaya", addressCountry: "ID" },
    affiliation: { "@type": "CollegeOrUniversity", name: profile.education.school },
    knowsAbout: profile.stack.flatMap((group) => group.items.map((item) => item.name)),
    sameAs: [profile.github.url, profile.linkedin.url],
  },
};

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(PERSON).replace(/</g, "\\u003c") }} />
      <Hub />
    </>
  );
}
