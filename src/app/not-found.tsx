import type { Metadata } from "next";
import { SceneLink } from "@/components/ui/SceneLink";
import { SplitText } from "@/components/ui/SplitText";
import { PropStage } from "@/components/ui/Stage";

export const metadata: Metadata = { title: "Off the path" };

export default function NotFound() {
  return (
    <main className="pointer-events-auto grid min-h-[100svh] items-center gap-x-10 px-[var(--shell-pad)] pb-24 pt-20 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <PropStage
        name="signpost"
        model="/models/tiang-penunjuk.glb"
        poster="/posters/tiang-penunjuk.webp"
        yaw={-0.3}
        className="mx-auto h-[38svh] w-full max-w-[24rem] lg:order-2 lg:h-[66svh]"
      />
      <div>
        <h1 className="font-display text-[clamp(3.1rem,8.2vw,7.4rem)] leading-[0.92] text-ink">
          <SplitText text="Off the path" />
        </h1>
        <p className="rise mt-6 max-w-[42ch] text-[1.15rem] leading-relaxed text-body">
          There is no page at this address. The workshop is this way.
        </p>
        <div className="rise mt-8">
          <SceneLink href="/" className="button-solid">
            Back to the workshop
          </SceneLink>
        </div>
      </div>
    </main>
  );
}
