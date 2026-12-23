import { projects } from "./projects";

export interface HubObject {
  id: string;
  model: string;
  /** Still image of the model, for browsers without WebGL. */
  poster: string;
  /** Where clicking it goes. */
  href: string;
  label: string;
  caption: string;
  /** Resting turn and pitch, so the four objects do not read as a rigid row. */
  yaw: number;
  pitch: number;
}

const NUMBERS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];

/** Counted, so adding a project can never leave the headline wrong. */
export const WORK_TITLE = `${NUMBERS[projects.length] ?? projects.length} things off the bench`;

/**
 * These four objects are the navigation, in the order they stand.
 *
 * Each one stands for the section it opens: the carved totem for a history told
 * in tiers, the workbench for what has been made on it, the bust for the craft,
 * and the gapura — the gate you pass through to visit someone — for contact.
 *
 * Where they stand is the page's business; see `src/lib/stage.ts`. Ids are
 * named for the route, not the model, so a model can be swapped freely.
 */
export const HUB: HubObject[] = [
  {
    id: "about",
    model: "/models/tiang-totem.glb",
    poster: "/posters/tiang-totem.webp",
    href: "/about",
    label: "About",
    caption: "Who works here",
    yaw: 0.5,
    pitch: 0.1,
  },
  {
    id: "work",
    model: "/models/meja-kerja.glb",
    poster: "/posters/meja-kerja.webp",
    href: "/work",
    label: "Work",
    caption: WORK_TITLE,
    yaw: 0.42,
    pitch: 0.16,
  },
  {
    id: "craft",
    model: "/models/patung-setengah.glb",
    poster: "/posters/patung-setengah.webp",
    href: "/craft",
    label: "Craft",
    caption: "What he works with",
    yaw: -0.5,
    pitch: 0.05,
  },
  {
    id: "contact",
    model: "/models/gapura.glb",
    poster: "/posters/gapura.webp",
    href: "/contact",
    label: "Contact",
    caption: "The way to reach him",
    yaw: -0.46,
    pitch: 0.1,
  },
];

export const hubObject = (id: string) => HUB.find((h) => h.id === id);

/** Which object owns a given route, or null on the hub. */
export function objectForPath(pathname: string) {
  return HUB.find((h) => pathname === h.href || pathname.startsWith(`${h.href}/`))?.id ?? null;
}

/** The section that follows, wrapping round. Its object waits at the page's end. */
export function sectionAfter(id: string) {
  const i = HUB.findIndex((h) => h.id === id);
  return HUB[(i + 1) % HUB.length];
}
