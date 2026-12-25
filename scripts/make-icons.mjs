#!/usr/bin/env node
/**
 * The icon in the sizes that cannot be an SVG: the one a phone puts on its home
 * screen, and the .ico that older browsers and link previews still ask for.
 *
 *   node scripts/make-icons.mjs
 *
 * Reads src/app/icon.svg; writes src/app/apple-icon.png and src/app/favicon.ico.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import sharp from "sharp";

const APP = resolve(import.meta.dirname, "../src/app");
const svg = readFileSync(join(APP, "icon.svg"));
const draw = (size) => sharp(svg, { density: (72 * size) / 64 }).resize(size, size).png({ compressionLevel: 9 }).toBuffer();

// Phones round the corners themselves and show no transparency.
await sharp({ create: { width: 180, height: 180, channels: 3, background: "#f3eee4" } })
  .composite([{ input: await draw(132), top: 24, left: 24 }])
  .png({ compressionLevel: 9 })
  .toFile(join(APP, "apple-icon.png"));

const sizes = [16, 32, 48];
const images = await Promise.all(sizes.map(draw));
const head = Buffer.alloc(6 + 16 * sizes.length);
head.writeUInt16LE(1, 2);
head.writeUInt16LE(sizes.length, 4);
let offset = head.length;
images.forEach((image, i) => {
  const at = 6 + 16 * i;
  head.writeUInt8(sizes[i], at);
  head.writeUInt8(sizes[i], at + 1);
  head.writeUInt16LE(1, at + 4);
  head.writeUInt16LE(32, at + 6);
  head.writeUInt32LE(image.length, at + 8);
  head.writeUInt32LE(offset, at + 12);
  offset += image.length;
});
writeFileSync(join(APP, "favicon.ico"), Buffer.concat([head, ...images]));
