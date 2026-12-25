# Atelier

An interactive portfolio, set in a small country cut out of paper. Four places
stand in it with a figure sitting among them, a path runs from one to the next,
and walking there is how you get around. Past the front page there is a plain
menu too.

```bash
npm run dev -- --port 3210    # port 3000 is taken by Grafana on this machine
npm run build
npm run typecheck
npm run lint
```

## Rules the build holds to

**The page decides where the world is seen.** A DOM element registers itself as
a *stage* (`src/lib/stage.ts`, `src/components/ui/Stage.tsx`). The scene reads
that element's rectangle every frame and aims a camera so that the place stands
inside it (`src/components/canvas/sights.ts`). Layout is therefore ordinary CSS,
and the land cannot drift onto the text beside it.

**There is one world, and it never restarts.** One canvas is mounted in the root
layout. Following a link moves the camera through the land to the next place, and
going back walks back. Phases live in `src/lib/scene-state.tsx`, the cameras in
`src/world/director.ts`.

**One destination, one page, one place.** The Observatory is About, the Workshop
is Work, the Library is Craft, the Gateway is Contact. Each page ends in sight of
the next. Names and order are in `src/data/hub.ts`; where things stand is in
`src/world/layout.ts`, once for windows wider than they are tall and once, as a
hillside, for the rest.

**It works without the 3D.** Photographs of the same world, in `public/world`,
take its place when there is no WebGL, when the browser asks to save data, and
when a machine cannot keep up even at the lowest resolution, which is for
`src/components/canvas/pace.ts` to say. With `prefers-reduced-motion` nothing
flies and nothing is held back to be revealed.

**What the site says comes from one place.** Every section and the résumé are
printed from `src/data/profile.ts` and `src/data/projects.ts`. The path on About,
the books on Craft and the index under them are counted from the same lines, so
no page can claim more than those do.

| Route | What's there |
|---|---|
| `/` | The door, then the map: four places and the figure |
| `/about` | The path so far, the registered copyright, certificates, volunteering |
| `/work` | Eight projects, each on its own ground |
| `/work/[id]` | One project, with its interface running; HERO adds a case study |
| `/craft` | The stack as piles of books, and where each tool was used |
| `/contact` | A postcard that opens in the visitor's own mail app, and links |
| `/resume` | All of it on one sheet, set for printing |

The door opens **once per visit**, not once per mount: whether it has been opened
is kept above the pages, in `scene-state.tsx`, and landing straight on a section
counts as having come in.

It stays shut until the whole world is ready: every file fetched, and everything
drawn once, out of sight (`Director.rehearse`). After twelve seconds it opens
regardless, and what is still on its way comes up where it belongs.

## The world

`src/world` is plain Three.js and knows nothing about React.

| File | What it does |
|---|---|
| `layout.ts` | Where everything stands, and how each place is framed |
| `terrain.ts` | Heights, sliced into sheets the way a contour model is cut |
| `paper.ts` | The one material: grain, cut edges, shade under each sheet, distance |
| `makers.ts` | What is made rather than loaded: trees, grass, books, the telescope |
| `build.ts` | Puts it together, and what moves in it |
| `files.ts` | Fetches the models, in the order they are wanted |
| `director.ts` | One camera per stage on screen, the walk between them, and the rehearsal behind the door |
| `signs.ts` | Where the four names go on the map, clear of everything else |
| `shade.ts` | Asks the graphics chip whether it can do soft shadows, and whether its shaders are done |

Its pictures are taken by the same code, in a headless Chrome:

```bash
node scripts/photograph-world.mjs           # all of them
node scripts/photograph-world.mjs places    # the map and the four places
node scripts/photograph-world.mjs lands     # the ground each project stands on
node scripts/photograph-world.mjs piles     # the books on Craft
node scripts/photograph-world.mjs card      # what a shared link shows; needs the site running
```

Take them again after changing the world, a model, the weights in `profile.stack`
or `scripts/photograph/lands.ts`. A new project needs an entry in `lands.ts`.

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
node scripts/clear-pockets.mjs                      # and what it could not reach
node scripts/paper-tile.mjs                         # the grain of the page
node scripts/make-icons.mjs                         # src/app/icon.svg in the other sizes
```

The cutout flood-fills inward from the border rather than thresholding on
brightness — a threshold would also punch through the pale clock face and the
light page edges of the books.

Pass names to redo only some: `./scripts/optimize-assets.sh tiang-totem`.

## Learned the hard way

- A place is framed by **both sides** of its stage. The workshop is wider than it
  is tall, and matching heights alone pushed it into the words beside it.
- Never call `WEBGL_lose_context.loseContext()` in a React cleanup — the second
  mount gets a dead context and the canvas stays blank.
- The two maps are two worlds. Turning a phone builds the other one, so whatever
  is made in `build.ts` has to be let go of in its `dispose()`.
- Downloaded is not ready. A graphics card makes a shader, takes in a texture and
  settles how to draw a thing only when it first has to, and the page stands
  still meanwhile: over a second of it, right after the door. So `World` hides
  whatever is new (`unseen`) until `Director.rehearse` has drawn it, two things a
  frame, into a single pixel. A material that switches `transparent` on or off
  halfway needs another shader, and brings the wait back.
- One long frame is not a slow machine: coming back to the tab is one as well.
  `pace.ts` goes by what most frames took. An iPhone in Low Power Mode is given
  thirty a second whatever is drawn, so pixels given up for nothing come back.
- The iPhone simulator calls the whole land shaded, without an error, when a
  shadow map is read the usual way. `shade.ts` notices and settles for plainer
  shadows. Safari on a Mac draws the soft ones.
- `LOW` in `world/layout.ts` and `roomy` in `globals.css` are one height: under
  it the player is small and shares a line with the names. Change both or none.
- `/_next/image` keeps what it has made for hours. After taking new pictures,
  `rm -rf .next/cache/images`, or the old ones are what you will be looking at.
