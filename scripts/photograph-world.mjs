#!/usr/bin/env node
/**
 * Takes the pictures of the world that the site shows as pictures.
 *
 *   node scripts/photograph-world.mjs            all of them
 *   node scripts/photograph-world.mjs places     only the four places and the map
 *   node scripts/photograph-world.mjs lands      only the project grounds
 *   node scripts/photograph-world.mjs piles      only the books on the Craft page
 *   node scripts/photograph-world.mjs hero       only the ones whose name contains "hero"
 *   node scripts/photograph-world.mjs card       the picture a shared link shows, taken of the
 *                                                running site (SITE, or http://localhost:3210)
 *
 * It bundles the site's own scene code, opens it in a headless Chrome and saves
 * what it draws, so a change to the world only needs this run again. Chrome is
 * spoken to over its debugging socket, which Node can do by itself.
 *
 * Writes public/world/*, src/data/lands.json and src/data/shelf.json.
 */
import { spawn, execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { extname, join, resolve } from "node:path";
import sharp from "sharp";

const ROOT = resolve(import.meta.dirname, "..");
const OUT = join(ROOT, "public/world");
const MANIFEST = join(ROOT, "src/data/lands.json");
const SHELF = join(ROOT, "src/data/shelf.json");
const CHROME =
  process.env.CHROME ??
  ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium"].find(existsSync);
if (!CHROME) throw new Error("Point CHROME at a Chrome or Chromium binary.");

const PLACES = [
  { name: "hub-wide", run: 'hub("wide", 2000, 900)' },
  { name: "hub-tall", run: 'hub("tall", 900, 1200)' },
  ...["about", "work", "craft", "contact"].map((id) => ({ name: id, run: `place("${id}", 1000, 880)` })),
  { name: "walk", run: 'place("walk", 800, 880)' },
  { name: "rune", run: 'place("rune", 760, 640)' },
  { name: "tools", run: 'place("tools", 1300, 680)' },
  { name: "signpost", run: 'place("signpost", 800, 880)' },
  // The gate by itself, for the stamp on the postcard.
  { name: "stamp", run: 'place("contact", 1000, 880)', crop: { left: 262, top: 8, width: 540, height: 600 }, width: 324 },
];

const only = process.argv[2];
const work = mkdtempSync(join(tmpdir(), "atelier-studio-"));
mkdirSync(OUT, { recursive: true });

/* ---- the darkroom, bundled ---- */

execFileSync(
  "npx",
  ["--yes", "esbuild@0.25.0", join(ROOT, "scripts/photograph/studio.ts"), "--bundle", "--format=esm", `--outfile=${join(work, "studio.js")}`, `--alias:@=${join(ROOT, "src")}`, "--log-level=warning"],
  { cwd: ROOT, stdio: "inherit" },
);
writeFileSync(join(work, "index.html"), '<!doctype html><script type="module" src="/studio.js"></script>');

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".webp": "image/webp", ".glb": "model/gltf-binary" };
const server = createServer((req, res) => {
  const path = req.url === "/" ? "/index.html" : decodeURIComponent(req.url.split("?")[0]);
  const file = [join(work, path), join(ROOT, "public", path)].find(existsSync);
  if (!file) return void res.writeHead(404).end();
  res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" }).end(readFileSync(file));
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));

/* ---- the camera ---- */

const chrome = spawn(CHROME, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${join(work, "profile")}`, "--no-first-run", "--enable-gpu", ...(process.platform === "darwin" ? ["--use-angle=metal"] : []), "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
const browser = await new Promise((done, fail) => {
  let said = "";
  chrome.stderr.on("data", (chunk) => {
    said += chunk;
    const url = said.match(/ws:\/\/\S+/)?.[0];
    if (url) done(url);
  });
  chrome.once("exit", () => fail(new Error(`Chrome did not start.\n${said}`)));
});

const socket = new WebSocket(browser);
await new Promise((done) => (socket.onopen = done));
let id = 0;
const waiting = new Map();
socket.onmessage = ({ data }) => {
  const reply = JSON.parse(data);
  waiting.get(reply.id)?.(reply);
  waiting.delete(reply.id);
};
const send = (method, params = {}, sessionId) =>
  new Promise((done, fail) => {
    waiting.set(++id, (r) => (r.error ? fail(new Error(`${method}: ${r.error.message}`)) : done(r.result)));
    socket.send(JSON.stringify({ id, method, params, sessionId }));
  });

/** A page of its own for every picture, so none of them inherits another's memory. */
async function develop(expression) {
  const { targetId } = await send("Target.createTarget", { url: `http://127.0.0.1:${server.address().port}/` });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  const run = async (code) => {
    const { result, exceptionDetails } = await send("Runtime.evaluate", { expression: code, awaitPromise: true, returnByValue: true }, sessionId);
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  };
  await run("new Promise((done) => { const look = () => (window.ready ? done(true) : setTimeout(look, 30)); look(); })");
  const value = await run(expression);
  await send("Target.closeTarget", { targetId });
  return value;
}

/**
 * The front page as it is, without what is only there to be clicked. The window
 * is taller than the picture: the band it cuts off is where the names stand.
 */
async function card(site) {
  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  const run = async (expression) => (await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }, sessionId)).result.value;
  await send("Emulation.setDeviceMetricsOverride", { width: 1260, height: 780, deviceScaleFactor: 2, mobile: false }, sessionId);
  await send("Network.setBlockedURLs", { urls: ["*youtube*", "*ytimg*"] }, sessionId);
  await send("Page.navigate", { url: site }, sessionId);
  const door = "[...document.querySelectorAll('button')].find((b) => /step inside/i.test(b.textContent) && !b.disabled)";
  await run(`new Promise((done) => { const look = () => (${door} ? done(true) : setTimeout(look, 100)); look(); })`);
  await run(`(${door}).click(); const s = document.createElement("style"); s.textContent = ".hub-label, .fixed.z-50, .fixed.z-\\\\[1\\\\], nextjs-portal { display: none !important }"; document.head.append(s)`);
  await new Promise((done) => setTimeout(done, 6000));
  const clip = { x: 30, y: 0, width: 1200, height: 630, scale: 1 };
  const { data } = await send("Page.captureScreenshot", { format: "png", clip }, sessionId);
  await send("Target.closeTarget", { targetId });
  const file = join(OUT, "card.jpg");
  const { size } = await sharp(Buffer.from(data, "base64")).resize(1200, 630).jpeg({ quality: 86, mozjpeg: true, chromaSubsampling: "4:4:4" }).toFile(file);
  console.log(`card.jpg ${(size / 1024).toFixed(0)} KB`);
}

const plate = (dataUrl) => sharp(Buffer.from(dataUrl.split(",")[1], "base64"));
const share = (part, of) => Math.round((part / of) * 10000) / 100;

async function print(image, name, quality) {
  const { size, width, height } = await image.webp({ quality, alphaQuality: 82, effort: 6, smartSubsample: true }).toFile(join(OUT, `${name}.webp`));
  console.log(`${`${name}.webp`.padEnd(30)} ${`${width} × ${height}`.padEnd(13)} ${(size / 1024).toFixed(0)} KB`);
  return { width, height };
}

/** Down to the size it was asked for: the darkroom works at twice that. */
async function halve(dataUrl) {
  const image = plate(dataUrl);
  const { width } = await image.metadata();
  return image.resize({ width: Math.round(width / 2), kernel: "lanczos3" }).png().toBuffer();
}

/** Lets the ground run out before the picture does. The top is only ever sky. */
async function feather(image) {
  const { width, height } = await sharp(image).metadata();
  const side = 5;
  const mask = `<svg width="${width}" height="${height}">
    <defs>
      <linearGradient id="x"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="${side}%" stop-color="#fff"/><stop offset="${100 - side}%" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
      <linearGradient id="y" x2="0" y2="1"><stop offset="94%" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
      <mask id="m"><rect width="100%" height="100%" fill="url(#y)"/></mask>
    </defs>
    <rect width="100%" height="100%" fill="url(#x)" mask="url(#m)"/>
  </svg>`;
  return sharp(image).composite([{ input: Buffer.from(mask), blend: "dest-in" }]).png().toBuffer();
}

/** The smallest box around whatever is in a picture, or in one part of it, so that no empty paper is sent. */
async function visible(picture, within) {
  const { data, info } = await sharp(picture).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const part = within ?? { left: 0, top: 0, width: info.width, height: info.height };
  const from = { x: Math.max(0, Math.round(part.left)), y: Math.max(0, Math.round(part.top)) };
  const to = { x: Math.min(info.width, Math.round(part.left + part.width)), y: Math.min(info.height, Math.round(part.top + part.height)) };
  const box = { x0: to.x, y0: to.y, x1: from.x, y1: from.y };
  for (let y = from.y; y < to.y; y++)
    for (let x = from.x; x < to.x; x++) {
      if (data[(y * info.width + x) * 4 + 3] < 12) continue;
      box.x0 = Math.min(box.x0, x);
      box.x1 = Math.max(box.x1, x + 1);
      box.y0 = Math.min(box.y0, y);
      box.y1 = Math.max(box.y1, y + 1);
    }
  return { left: box.x0, top: box.y0, width: box.x1 - box.x0, height: box.y1 - box.y0 };
}

try {
  if (only === "card") await card(process.env.SITE ?? "http://localhost:3210");
  for (const { name, run, crop, width } of PLACES) {
    if (only && only !== "places" && !name.includes(only)) continue;
    const picture = await halve((await develop(run)).png);
    if (crop) await print(sharp(picture).extract(crop).resize({ width }), name, 80);
    // The map runs off the window it is shown in. The rest stop inside theirs.
    else await print(sharp(/^hub|tools/.test(name) ? picture : await feather(picture)), name, 80);
  }

  const manifest = existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, "utf8")) : {};
  const lands = await develop("LANDS");
  for (const name of Object.keys(manifest)) if (!lands.includes(name)) delete manifest[name];
  for (const name of lands) {
    if (only && only !== "lands" && !name.includes(only)) continue;
    const { png, front, board } = await develop(`land("${name}")`);
    const [back, fore] = await Promise.all([halve(png), halve(front)]);
    const { width, height } = await print(sharp(await feather(back)), `land-${name}`, 78);
    const strip = await visible(fore, board);
    const inFront = await print(sharp(fore).extract(strip), `land-${name}-front`, 76);
    /** In per cent of the picture, which is how the page lays them out. */
    const place = (b) => ({ left: share(b.left, width), top: share(b.top, height), width: share(b.width, width), height: share(b.height, height) });
    manifest[name] = { width, height, board: place(board), front: { ...place(strip), pixels: [inFront.width, inFront.height] } };
  }
  writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);

  const shelf = {};
  const piles = await develop("PILES");
  for (const [i, name] of piles.entries()) {
    if (only && only !== "piles") break;
    const { png, books, front } = await develop(`pile(${i})`);
    const { width, height } = await print(sharp(await feather(await halve(png))), `pile-${name}`, 78);
    /** In widths of the picture, across and down alike: the page sets everything in `cqw`. */
    const cqw = (n) => share(n, width);
    const cut = async (dataUrl, file, quality) => {
      const picture = await halve(dataUrl);
      const box = await visible(picture);
      await print(sharp(picture).extract(box), file, quality);
      return { left: cqw(box.left), top: cqw(box.top), width: cqw(box.width), height: cqw(box.height), pixels: [box.width, box.height] };
    };
    const entry = { width, height, front: await cut(front, `pile-${name}-front`, 76), books: {} };
    for (const { id, png: picture, title } of books) {
      entry.books[id] = {
        ...(await cut(picture, `book-${id}`, 80)),
        title: { x: cqw(title.x), y: cqw(title.y), width: cqw(title.width), height: cqw(title.height), slant: Math.round(title.slant * 100) / 100 },
      };
    }
    shelf[name] = entry;
  }
  if (Object.keys(shelf).length) writeFileSync(SHELF, `${JSON.stringify(shelf, null, 2)}\n`);
} finally {
  socket.close();
  chrome.removeAllListeners("exit");
  chrome.kill();
  await new Promise((done) => chrome.once("exit", done));
  server.close();
  rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
