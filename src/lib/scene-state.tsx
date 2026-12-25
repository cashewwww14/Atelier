"use client";

import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { objectForPath } from "@/data/hub";
import { useReducedMotion } from "@/lib/env";
import { input } from "@/lib/stage";

/**
 * Shared state between the persistent 3D world and the pages drawn around it.
 *
 * The canvas lives in the root layout so navigation never unmounts it. That is
 * what lets the camera leave the hub, keep moving while the next page loads,
 * and settle in that page's opening: one journey, not two animations that
 * happen to look alike.
 */
interface SceneState {
  /** Object owning the current route, or null on the hub. */
  focused: string | null;
  /**
   * Where the visitor is headed, between the click and the route change: the id
   * of a place, or "hub". The camera sets off while the page is still clearing.
   */
  leaving: string | null;
  /** True while the current page is clearing out, whatever comes next. */
  exiting: boolean;
  /** Leave for another route: an object if it has one, a plain fade if not. */
  go: (href: string) => void;
  /** Warm a route while the pointer is on its object, before any click. */
  prefetch: (href: string) => void;
  /** True on the hub, where the labels and name belong. */
  onHub: boolean;
  /**
   * False until the visitor walks through the opening arch.
   *
   * The click itself is the user gesture browsers demand before any audio may
   * play with sound, which is why the opening is a door rather than a timer.
   */
  entered: boolean;
  /** Open the door. Idempotent; the first call is the one that counts. */
  enterSite: () => void;
  /** False where the world cannot be drawn, so pages show pictures of it. */
  webgl: boolean;
  /** Stop drawing it: the machine cannot keep up, or the context is gone. */
  giveUp: () => void;
}

/** Fired on `window` when the curtain is opened, so the player can start. */
export const ENTER_EVENT = "atelier:enter";

/** Long enough for the camera to be well on its way, short enough not to wait for. */
export const EXIT_MS = 680;
/** Going back out needs less of a run-up: there is nothing to line up with. */
const OUT_MS = 420;
/** A page change with no journey in it only has to clear the text. */
const FADE_MS = 300;

const Context = createContext<SceneState | null>(null);

/** Someone counting their megabytes: the pictures are a fiftieth of the world. */
const savesData = () => Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);

let webglSupport: boolean | null = null;
function hasWebGL() {
  if (webglSupport === null && savesData()) webglSupport = false;
  if (webglSupport === null) {
    try {
      // Drawn by the processor instead of a graphics card, it would crawl.
      webglSupport = Boolean(document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true }));
    } catch {
      webglSupport = false;
    }
  }
  return webglSupport;
}
const noSubscription = () => () => {};

export function SceneProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const reduced = useReducedMotion();
  const [leaving, setLeaving] = useState<string | null>(null);
  const [exiting, setExiting] = useState(false);
  const exitTimer = useRef<number | null>(null);
  // Anyone landing straight on a section never sees the door, so there is
  // nothing to open — treat them as already inside.
  const [entered, setEntered] = useState(() => pathname !== "/");
  const supported = useSyncExternalStore(noSubscription, hasWebGL, () => true);
  const [gaveUp, setGaveUp] = useState(false);
  const webgl = supported && !gaveUp;
  const giveUp = useCallback(() => setGaveUp(true), []);

  const enterSite = useCallback(() => {
    setEntered(true);
    window.dispatchEvent(new Event(ENTER_EVENT));
  }, []);

  const go = useCallback(
    (href: string) => {
      const path = href.split(/[?#]/)[0];
      if (path === pathname) return;
      if (exitTimer.current) window.clearTimeout(exitTimer.current);
      if (reduced) {
        router.push(href);
        return;
      }
      const target = path === "/" ? "hub" : objectForPath(path);
      const travels = target !== null && target !== objectForPath(pathname);
      setExiting(true);
      setLeaving(travels ? target : null);
      router.prefetch(href);
      exitTimer.current = window.setTimeout(() => router.push(href), !travels ? FADE_MS : target === "hub" ? OUT_MS : EXIT_MS);
    },
    [pathname, reduced, router],
  );

  // `leaving` is cleared *here*, not on the exit timer, and the difference is
  // the whole transition. `router.push` resolves asynchronously: clearing on
  // the timer opened a window where nothing was leaving and the pathname had
  // not changed yet, so every object fell back to its hub pose and the one
  // just clicked flew home again before its section appeared.
  useEffect(() => {
    input.hovered = null;
    input.dragYaw = 0;
    input.dragVelocity = 0;
    // The router is the external system this effect synchronises against, and
    // a route landing is an event from it.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLeaving(null);
    setExiting(false);
    // A pending exit belongs to the page that was just left — the browser's
    // back button can land somewhere else before it fires.
    return () => {
      if (exitTimer.current) window.clearTimeout(exitTimer.current);
    };
  }, [pathname]);

  useEffect(() => {
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      input.x = (e.clientX / window.innerWidth) * 2 - 1;
      input.y = 1 - (e.clientY / window.innerHeight) * 2;
      input.px = e.clientX;
      input.py = e.clientY;
      input.over = true;
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);

  const prefetch = useCallback((href: string) => router.prefetch(href), [router]);

  const value = useMemo<SceneState>(
    () => ({
      focused: objectForPath(pathname),
      leaving,
      exiting,
      go,
      prefetch,
      onHub: pathname === "/",
      entered,
      enterSite,
      webgl,
      giveUp,
    }),
    [pathname, leaving, exiting, go, prefetch, entered, enterSite, webgl, giveUp],
  );

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useScene() {
  const ctx = useContext(Context);
  if (!ctx) throw new Error("useScene must be used inside SceneProvider");
  return ctx;
}
