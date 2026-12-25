import { projects } from "./projects";

export interface HubPlace {
  /** Named for the route. The same id in `src/world/layout.ts` is where it stands. */
  id: "about" | "work" | "craft" | "contact";
  /** Where clicking it goes. */
  href: string;
  label: string;
  /** What it is on the map. */
  place: string;
  /** What is found there. */
  caption: string;
}

const NUMBERS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];

/** Counted, so adding a project can never leave the headline wrong. */
export const WORK_TITLE = `${NUMBERS[projects.length] ?? projects.length} things off the bench`;

/**
 * The four places in the world are the navigation, in the order the path
 * reaches them.
 *
 * Each stands for the section it opens. The observatory, a carved tower told in
 * tiers, for a history and the direction it points in. The workshop for what
 * has been built there. The library, a marble head on a pile of books, for what
 * is known. And the gateway, the gate you pass through to visit someone, for
 * getting in touch.
 */
export const HUB: HubPlace[] = [
  { id: "about", href: "/about", label: "About", place: "The Observatory", caption: "Who works here" },
  { id: "work", href: "/work", label: "Work", place: "The Workshop", caption: WORK_TITLE },
  { id: "craft", href: "/craft", label: "Craft", place: "The Library", caption: "What he works with" },
  { id: "contact", href: "/contact", label: "Contact", place: "The Gateway", caption: "The way to reach him" },
];

export const hubPlace = (id: string) => HUB.find((h) => h.id === id);

/** Which place a given route belongs to, or null on the hub. */
export function objectForPath(pathname: string) {
  // The sheet you are handed at the gate.
  if (pathname === "/resume") return "contact";
  return HUB.find((h) => pathname === h.href || pathname.startsWith(`${h.href}/`))?.id ?? null;
}

/** The section that follows, wrapping round. Its place waits at the page's end. */
export function sectionAfter(id: string) {
  const i = HUB.findIndex((h) => h.id === id);
  return HUB[(i + 1) % HUB.length];
}
