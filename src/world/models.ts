import type { ModelKey } from "./layout";

/** Where each model is served from. Made by `scripts/optimize-assets.sh`. */
export const MODEL_FILES: Record<ModelKey, string> = {
  totem: "/models/tiang-totem.glb",
  cabin: "/models/kabin-bengkel.glb",
  bench: "/models/meja-kerja.glb",
  bust: "/models/patung-setengah.glb",
  gate: "/models/gapura.glb",
  well: "/models/sumur-batu.glb",
  bridge: "/models/jembatan.glb",
  fence: "/models/pagar-kayu.glb",
  rune: "/models/batu-rune.glb",
  signpost: "/models/tiang-penunjuk.glb",
  tools: "/models/dinding-perkakas.glb",
  harebell: "/models/harebell.glb",
  daisy: "/models/daisy.glb",
  cornflower: "/models/cornflower.glb",
  buttercup: "/models/buttercup.glb",
  forgetmenot: "/models/forget-me-not.glb",
};

export const DOOR_FILE = "/models/gerbang-ranting.glb";
export const FIGURE_FILE = "/figure.webp";

/** What the world cannot do without, and so is fetched first. */
export const ESSENTIAL: ModelKey[] = ["totem", "cabin", "bench", "bust", "gate"];

/** What the opening screen counts: the models, the figure, the door, and the rehearsal at the end. */
export const EXPECTED = Object.keys(MODEL_FILES).length + 3;
