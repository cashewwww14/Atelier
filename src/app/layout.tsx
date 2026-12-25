import type { Metadata, Viewport } from "next";
import { EB_Garamond, Inter, Karla } from "next/font/google";
import { SceneRoot } from "@/components/canvas/SceneRoot";
import { Foliage } from "@/components/ui/Foliage";
import { NowPlaying } from "@/components/ui/NowPlaying";
import { SiteNav } from "@/components/ui/SiteNav";
import { StageGhost } from "@/components/ui/Stage";
import { SceneProvider } from "@/lib/scene-state";
import { profile } from "@/data/profile";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

// Old-world and bookish, to sit with marble, carved wood and paper. Fraunces
// was the previous display face; its wobble read as playful rather than made.
const garamond = EB_Garamond({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-garamond",
  display: "swap",
});

// Warmer than Inter in the body, with a little grotesque character. Inter
// stays loaded because the app mockups are reconstructions and their own
// interfaces are what makes them convincing.
const karla = Karla({
  subsets: ["latin"],
  variable: "--font-karla",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  authors: [{ name: profile.name, url: profile.github.url }],
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#f9f6f1",
  colorScheme: "light",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${garamond.variable} ${inter.variable} ${karla.variable}`}>
      <body className="antialiased">
        {/* The world and the drifting leaves are mounted once and never
            unmounted. Navigation changes only the pages around them, which is
            what lets one camera leave the hub and arrive in a section.

            Pages stack themselves: what belongs behind the canvas (the name on
            the hub) stays at the bottom, everything meant to be read or
            pressed asks for `z-10`. This wrapper must not have a z-index of
            its own, or neither could reach past it. */}
        <SceneProvider>
          <Foliage />
          <SceneRoot />
          <SiteNav />
          <div className="pointer-events-none">{children}</div>
          <StageGhost />
          <NowPlaying />
        </SceneProvider>
      </body>
    </html>
  );
}
