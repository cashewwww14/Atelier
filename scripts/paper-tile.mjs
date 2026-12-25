/**
 * The grain of the page: a tile of soft fibre, drawn once.
 *
 *   node scripts/paper-tile.mjs   ->   public/paper.webp
 *
 * On average it is exactly the page's own colour. The land in the scene fades
 * out into that colour, so a tile even slightly darker would leave a pale patch
 * round every hill.
 */
import sharp from "sharp";

const SIZE = 192;
/** `--color-surface`. */
const PAGE = [0xf9, 0xf6, 0xf1];
/**
 * The shades it is printed in, in levels out of 255 above and below the page,
 * and how much of the sheet is each. Few enough to compress without loss: a
 * lossy file takes one look at grain this fine and smooths it away.
 */
const SHADES = [
  [-5, 0.09],
  [-3, 0.17],
  [-1, 0.27],
  [1, 0.24],
  [3, 0.23],
];

let seed = 20;
const rand = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 2 ** 32;
};

const wrap = (n) => ((n % SIZE) + SIZE) % SIZE;
const noise = () => Float32Array.from({ length: SIZE * SIZE }, rand);

/** Averages along one direction. The edges meet, so the tile has no seam. */
function smear(field, dx, dy, reach) {
  const out = new Float32Array(field.length);
  for (let y = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++) {
      let sum = 0;
      for (let k = -reach; k <= reach; k++) sum += field[wrap(y + dy * k) * SIZE + wrap(x + dx * k)];
      out[y * SIZE + x] = sum / (reach * 2 + 1);
    }
  return out;
}

const level = (field) => {
  const mean = field.reduce((a, b) => a + b) / field.length;
  const spread = Math.sqrt(field.reduce((a, b) => a + (b - mean) ** 2, 0) / field.length);
  return field.map((v) => (v - mean) / spread);
};

// Fibres lie both ways, more of them along the sheet than across it.
const along = level(smear(smear(noise(), 1, 0, 4), 0, 1, 1));
const across = level(smear(smear(noise(), 0, 1, 3), 1, 0, 1));
const tooth = level(smear(noise(), 1, 0, 1));

const mixed = along.map((v, i) => v * 0.55 + across[i] * 0.35 + tooth[i] * 0.4);
// Take out anything broad. Broad marks are what the eye catches repeating.
const broad = smear(smear(mixed, 1, 0, 6), 0, 1, 6);
const fibre = mixed.map((v, i) => v - broad[i]);

// Shades go by rank, so each covers exactly its share and the average is known.
const order = [...fibre.keys()].sort((a, b) => fibre[a] - fibre[b]);
const mean = SHADES.reduce((sum, [level, share]) => sum + level * share, 0);
const pixels = Buffer.alloc(SIZE * SIZE * 3);
let taken = 0;
for (const [level, share] of SHADES) {
  const upTo = taken + share * order.length;
  for (; taken < upTo && taken < order.length; taken++)
    for (let c = 0; c < 3; c++) pixels[order[taken] * 3 + c] = Math.min(255, Math.round(PAGE[c] + level - mean));
}

const { size } = await sharp(pixels, { raw: { width: SIZE, height: SIZE, channels: 3 } }).webp({ lossless: true, effort: 6 }).toFile("public/paper.webp");
const { channels } = await sharp("public/paper.webp").stats();
console.log(`public/paper.webp ${(size / 1024).toFixed(1)} KB, averaging ${channels.map((c) => c.mean.toFixed(1)).join(" ")}`);
