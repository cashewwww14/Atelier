import type { Metadata } from "next";
import { SceneLink } from "@/components/ui/SceneLink";
import { SplitText } from "@/components/ui/SplitText";
import { PropStage } from "@/components/ui/Stage";

export const metadata: Metadata = { title: "Off the path" };

export default function NotFound() {
  return (
    <main id="page" tabIndex={-1} className="pointer-events-auto relative z-10 grid min-h-[100svh] items-center gap-x-10 px-[var(--shell-pad)] pb-24 pt-20 outline-none lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <PropStage name="signpost" className="mx-auto h-[44svh] w-full max-w-[34rem] lg:order-2 lg:h-[72svh] lg:max-w-none" />
      <div>
        <h1 className="font-display text-[clamp(3.1rem,8.2vw,7.4rem)] leading-[0.92] text-ink">
          <SplitText text="Off the path" />
        </h1>
        <p className="rise mt-6 max-w-[42ch] text-[1.15rem] leading-relaxed text-body">
          There is no page at this address. The atelier is this way.
        </p>
        <div className="rise mt-8">
          <SceneLink href="/" className="button-solid">
            Back to the atelier
          </SceneLink>
        </div>
      </div>
    </main>
  );
}
