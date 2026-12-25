/**
 * Second pass on the figure, after `cutout-figure.mjs`.
 *
 * The flood fill only reaches backdrop connected to the border. What is shut in
 * between his staff and his leg, or inside a loop of vine, stayed behind as
 * opaque near-white. On a cream page nobody could tell; with a landscape behind
 * him it shows as paper stuck to his shoes.
 *
 * Finds pockets of pale neutral pixels large enough to be backdrop (the clock
 * face is shaded and his eyes are tiny, so neither qualifies), clears them, and
 * takes the white back out of the pixels along their edges.
 *
 * Usage: node scripts/clear-pockets.mjs [file]   # default public/figure.webp
 */
import sharp from "sharp";

const file = process.argv[2] ?? "public/figure.webp";
const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width;
const H = info.height;
const BACKDROP = [242, 242, 240];

/** The studio shadow under his feet is darker than the backdrop, so the test loosens there. */
const pale = (p) => {
  const i = p * 4;
  const hi = Math.max(data[i], data[i + 1], data[i + 2]);
  const lo = Math.min(data[i], data[i + 1], data[i + 2]);
  const floor = p >= Math.floor(H * 0.955) * W ? 150 : 196;
  return data[i + 3] >= 8 && lo > floor && hi - lo < 18;
};

const pocket = new Uint8Array(W * H);
const seen = new Uint8Array(W * H);
let cleared = 0;
for (let start = 0; start < W * H; start++) {
  if (seen[start] || !pale(start)) continue;
  const found = [start];
  seen[start] = 1;
  for (let k = 0; k < found.length; k++) {
    const p = found[k];
    const x = p % W;
    for (const n of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p - W, p + W]) {
      if (n < 0 || n >= W * H || seen[n] || !pale(n)) continue;
      seen[n] = 1;
      found.push(n);
    }
  }
  if (found.length < 60) continue;
  cleared += found.length;
  for (const p of found) pocket[p] = 1;
}

/** Steps to the nearest cleared or already transparent pixel, up to three. */
const edge = (p) => {
  const x = p % W;
  const y = (p / W) | 0;
  for (let r = 1; r <= 3; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const n = ny * W + nx;
        if (pocket[n] || data[n * 4 + 3] < 8) return r;
      }
    }
  }
  return 0;
};

const out = Buffer.from(data);
for (let p = 0; p < W * H; p++) {
  const i = p * 4;
  if (pocket[p]) {
    out[i + 3] = 0;
    continue;
  }
  if (data[i + 3] < 8 || !edge(p)) continue;
  // How much of this pixel is still backdrop, and what it looks like without it.
  const far = Math.hypot(data[i] - BACKDROP[0], data[i + 1] - BACKDROP[1], data[i + 2] - BACKDROP[2]);
  const cover = Math.min(1, far / 120);
  if (cover >= 1) continue;
  if (cover < 0.12) {
    out[i + 3] = 0;
    continue;
  }
  for (let c = 0; c < 3; c++) {
    out[i + c] = Math.max(0, Math.min(255, Math.round((data[i + c] - (1 - cover) * BACKDROP[c]) / cover)));
  }
  out[i + 3] = Math.round(data[i + 3] * cover);
}

await sharp(out, { raw: { width: W, height: H, channels: 4 } }).webp({ quality: 92, alphaQuality: 100 }).toFile(`${file}.tmp`);
const { rename } = await import("node:fs/promises");
await rename(`${file}.tmp`, file);
console.log(`${file}: cleared ${cleared} backdrop pixels`);
