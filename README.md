# Atelier

An interactive portfolio. Four objects stand on a workshop floor with a small
figure sitting among them, and picking one up is how you get around. Past the
front page there is a plain menu too.

```bash
npm run dev -- --port 3210    # port 3000 is taken by Grafana on this machine
npm run build
npm run typecheck
npm run lint
```

## Rules the build holds to

**The page decides where the 3D goes.** A DOM element registers itself as a
*stage* (`src/lib/stage.ts`, `src/components/ui/Stage.tsx`). The canvas reads
that element's rectangle every frame and stands the model inside it. Layout is
therefore ordinary CSS, and a model cannot drift onto the text beside it.

**The 3D never restarts.** One canvas is mounted in the root layout. Picking
something up carries that same object to its place on the next page; going back
returns it to the floor. Phases live in `src/lib/scene-state.tsx`, movement in
`src/components/canvas/WorkshopObject.tsx`.

**One destination, one page.** Totem is About, workbench is Work, bust is Craft,
gate is Contact. Each page ends with the next object, ready to be picked up.
Order and models are in `src/data/hub.ts`.

**It works without the 3D.** No WebGL means still pictures from `public/posters`
in the same stages. `prefers-reduced-motion` drops the flights and reveals.

| Route | What's there |
|---|---|
| `/` | The arch, then the workshop: four objects and the figure |
| `/about` | History, education, the registered copyright |
| `/work` | Eight projects |
| `/work/[id]` | One project, with its interface running; HERO adds a case study |
| `/craft` | The stack |
| `/contact` | Links |

The arch opens **once per visit**, not once per mount: its flag is module scope
in `Preloader.tsx`, because returning to the hub remounts it.

**The mockups run — they are not pictures.** Built from HTML, SVG, Web Audio,
WebGL and a real recommender. Every button works; every figure inside them is
invented sample data. HERO's regulations are made up as well: its repository
puts OJK's internal documents under NDA, so none of them belong here.

## Moditium plays real music

The recommender is the genuine article. It runs against **428 real tracks**
lifted from the same 114,000-row feature set the original was built on
(`cashewwww14/Spotify → dataset.csv`), stratified across the energy × valence
plane by `scripts/build-catalogue.mjs` so every mood stays reachable. Rules
narrow the field, CBR scores `0.7 × cosine + 0.3 × euclidean` over nine
weighted features, and a ranker adjusts the order. Push valence to 0.95 and the
results really do turn into *September* and *Pumped Up Kicks*.

### Real audio, with no account and no key

Every shipped track plays a genuine 30-second Apple preview with its real cover
art. This needs **no Apple Developer membership, no token, no sign-in** — the
iTunes Search endpoint is public, and it serves the same catalogue Apple Music
does.

`scripts/enrich-catalogue.mjs` resolves the whole catalogue against it ahead of
time, stores the preview and artwork URLs, and **drops any track it cannot match
confidently**. So the shipped list is playable end to end, artwork appears
instantly, and no lookup happens while someone is using the page.

Matching is stricter than search relevance, deliberately. Asking for
"Yonaguni" by Bad Bunny returns *NUEVAYoL* — right artist, wrong song — and a
title-only search turns up four different covers. So a candidate whose **title**
does not match is rejected outright however well the artist agrees, karaoke and
tribute pressings are penalised, and anything below 0.62 confidence is dropped
rather than shipped wrong. That single rule is the difference between a player
that works and one that plays the wrong song.

```bash
node scripts/build-catalogue.mjs <dataset.csv>   # pick 428 across the mood space
node scripts/enrich-catalogue.mjs                # match each to a real recording
```

**The enrichment run is slow on purpose and is meant to be repeated.** iTunes
Search rate-limits hard, and once tripped it returns 403 to everything for a
while — a first attempt at ~4 requests/second got the whole run blocked and
produced nothing. So it now waits 3.2s between lookups, sits out a 403 for 90s,
writes to disk every 10 tracks, and **resumes**: re-running only looks up what
is still missing. Expect roughly half an hour, and just run it again if it
stops early.

Nothing breaks while it is incomplete. A track without a baked preview is
resolved through `/api/preview` the moment it is played, and falls back to the
synthesiser if even that fails.

### The player in the corner

`NowPlaying.tsx` plays one whole song, set in `src/data/music.ts`, through a
YouTube embed driven by the IFrame Player API. The video stays visible because
YouTube's terms forbid hiding it. Browsers refuse sound before a gesture, so it
starts at the first click. It lives in the root layout, so it keeps playing
across pages.

The Web Audio synthesiser is still there as the backstop: it plays the "hear
your mood" button, which has no recording by definition, and covers the case
where a preview URL fails. It builds sound from the same nine features — tempo
sets the clock, valence picks major or minor, energy opens the filter,
danceability decides how busy the rhythm is, acousticness swaps the timbre.

### The other six

- **Floor Socket 3D** is genuinely raw WebGL — hand-written matrices and a Phong
  fragment shader, no Three.js, exactly like the original. The light sliders
  move a real object.
- **MoMent** has four working tabs: scan a receipt, edit the result, save it, and
  the balance moves; split a bill and it totals per person.
- **e-Disiplin**, **CV Analyzer**, **Network KPI** and **News Portal** all filter,
  sort, select and change state.

## Colour

The palette is taken from the models, not invented beside them.

```bash
node scripts/sample-palette.mjs    # clusters the source textures in OKLab
node scripts/derive-palette.mjs    # lifts those hues to a light surface + checks contrast
```

The source textures are dark because they carry baked shadow — the oak that
reads `#7a6d5c` in the texture map is the same oak that reads `#f2ece4` as a
page. So hue and chroma are kept and only lightness is re-stepped, then every
pairing that carries text is checked: ink 15.2:1, body 11.7:1, muted 5.1:1
against the surface, every accent above 7:1.

## Assets

Source models live outside the repo, in
`/Users/ahmadzaky/Documents/Projects/Assets 3d/` (~700 MB). Almost all of that
weight is 4096×4096 PNG textures.

```bash
./scripts/optimize-assets.sh                        # 4K textures down to web size
node scripts/cutout-figure.mjs <render.png>         # flood-fills the backdrop away
```

The cutout flood-fills inward from the border rather than thresholding on
brightness — a threshold would also punch through the pale clock face and the
light page edges of the books.

Pass names to redo only some: `./scripts/optimize-assets.sh tiang-totem`.

## Learned the hard way

- Objects are fitted to **both sides** of their stage. The workbench is twice as
  wide as it is tall, and matching heights made it swallow its neighbours.
- Never call `WEBGL_lose_context.loseContext()` in a React cleanup — the second
  mount gets a dead context and the canvas stays blank.
