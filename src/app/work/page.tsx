import { PageShell } from "@/components/PageShell";
import { WorkList } from "@/components/WorkList";
import { WORK_TITLE } from "@/data/hub";
import { profile } from "@/data/profile";
import { pageMeta } from "@/lib/meta";

const LEDE =
  "From a framework-free PHP news portal to a regulatory assistant for a national authority. Open one and its interface runs in the page: the data inside is invented, but the buttons work.";

export const metadata = pageMeta("/work", `Work — ${profile.name}`, LEDE);

export default function WorkPage() {
  return (
    <PageShell
      object="work"
      title={WORK_TITLE}
      lede={LEDE}
    >
      <WorkList />
    </PageShell>
  );
}
