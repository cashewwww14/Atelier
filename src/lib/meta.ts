import type { Metadata } from "next";
import { profile } from "@/data/profile";

/** About what a search result has room for. */
const ROOM = 190;

/** The start of a text: whole sentences where they fill the space, otherwise as far as a whole word. */
function opening(text: string) {
  if (text.length <= ROOM) return text;
  const start = text.slice(0, ROOM);
  const sentences = start.match(/^.*[.!?](?=\s)/)?.[0] ?? "";
  return sentences.length > ROOM * 0.6 ? sentences : `${start.slice(0, start.lastIndexOf(" ")).replace(/[,;:]$/, "")}…`;
}

/** Taken from the running site by `scripts/photograph-world.mjs card`. */
const CARD = {
  url: "/world/card.jpg",
  width: 1200,
  height: 630,
  alt: "The name Ahmad Zaky Ash Shidqi over a small world cut from paper: a carved tower, a workshop with a grass roof, a marble head on a pile of books and a wooden gate by a stream, with Zaky sitting on a pile of books among them.",
};

/**
 * What a page is called in a tab, in a search result, and on the card people
 * see when somebody passes it on.
 */
export function pageMeta(path: string, title: string, text: string): Metadata {
  const description = opening(text);
  return {
    title,
    description,
    alternates: { canonical: path },
    // A page's own `openGraph` replaces the layout's instead of adding to it, so all of it is here.
    openGraph: { title, description, url: path, images: CARD, siteName: `${profile.shortName}’s atelier`, type: "website", locale: "en_GB" },
  };
}
