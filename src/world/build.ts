import {
  AdditiveBlending,
  AmbientLight,
  Box3,
  CanvasTexture,
  DirectionalLight,
  DoubleSide,
  Fog,
  FrontSide,
  Group,
  InstancedMesh,
  LineSegments,
  LinearMipmapLinearFilter,
  Mesh,
  MeshBasicMaterial,
  NoColorSpace,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Sprite,
  SpriteMaterial,
  Vector3,
  type Material,
  type MeshStandardMaterial,
  type Object3D,
  type Texture,
} from "three";
import { makeRandom } from "@/lib/random";
import { BOOKS, FIGURE_AT_TOWER, FLOWERS, HEARTS, hubView, LOW, OPEN_BOOK, PLACES, ROOTS, TELESCOPE, type Grove, type ModelKey, type PlaceId, type WorldLayout } from "./layout";
import {
  armillary,
  bookPile,
  brass,
  grassShape,
  lantern,
  openBook,
  painted,
  pennant,
  plantOut,
  postBox,
  telescope,
  timber,
  treeShapes,
  type Planting,
} from "./makers";
import { makeWorldUniforms, paintGround, paperDepthMaterial, paperMaterial, shownAt, type GroundMarks } from "./paper";
import { makeHeight, paced, SHEET, sliceLand, smoothPath, Survey } from "./terrain";
import { distanceOf, project, type View, type Window } from "./view";

/** What stands in a place, in this layout. */
const piecesOf = (layout: WorldLayout, id: string) => PLACES[id as PlaceId].pieces.filter((p) => !(layout.tall && p.wide));

/** From the page up to the hilltops, one colour per sheet. */
const RAMP = [
  "#ede5d3", "#e2dabf", "#d3ceaa", "#c2c394", "#b1b782", "#a4ac76", "#9aa36f", "#939c6c", "#8f976b", "#8c936b",
  "#8a906c", "#898e6d", "#888d6f", "#888c71", "#888c73", "#898c76", "#8a8d79", "#8c8e7c", "#8e907f",
];
const LEAF = ["#8b9a6b", "#97a277", "#7f8d62", "#a3a87e", "#8a9270", "#b0ad83"];
const BLADE = ["#8f9a5f", "#a3a86d", "#7f8b55", "#b3ae78"];

/** Anything solid that stands on the land and goes down with it. */
interface Thing {
  node: Object3D;
  x: number;
  z: number;
  /** Height of the ground there when it is fully risen, and how far above it. */
  ground: number;
  lift: number;
  scale: number;
  /** 0 to 1, from when it is first allowed to be seen: what arrives late comes up, and is not suddenly there. */
  grown: number;
  /** Whose it is. Put away when the view is of somewhere else. */
  owner?: PlaceId;
  /** Close to the glass: there only while the glass is the whole window, and tall enough to have a corner to spare. */
  near?: boolean;
  /** Overrides that: how much of it stands, given what the view is of and what it is leaving. */
  presence?: (home: string, guests: number, before: { place: string; left: number } | null) => number;
}

interface Swaying {
  node: Object3D;
  x: number;
  z: number;
  yaw: number;
  phase: number;
  bend: number;
}

export interface Detail {
  /** Grid pitch of the land. */
  step: number;
  /** Share of the grass that is planted. */
  grass: number;
  /** Strength of the map lines, which are always one device pixel wide. */
  line: number;
  /** How many flags to plant along the walk. */
  stops: number;
}

const HEADS_UP = 0.52;

export class World {
  readonly scene = new Scene();
  readonly uniforms = makeWorldUniforms();
  readonly light = new DirectionalLight("#fff0d8", 2.7);
  /** Goes up whenever something new could cast a shadow. */
  revision = 0;
  /** What the graphics card has never drawn, in the order it is wanted. It stays hidden until it has: see `Director.rehearse`. */
  readonly unseen = new Set<Object3D>();
  /** Where the walk has got to, 0 to 1. */
  readonly walkAt;

  private readonly fog = new Fog("#f9f6f1", 18, 30);
  private readonly things: Thing[] = [];
  private readonly swaying: Swaying[] = [];
  private readonly figures: { mesh: Mesh; material: ShaderMaterial }[] = [];
  /** The land as it was meant, and as it was cut. */
  private readonly height;
  private readonly ground;
  private readonly root = new Group();
  /** The land, the page it lies on and what grows there: without these there is nothing to stand anything on. */
  private readonly paper: Object3D[] = [];
  private readonly disposables: { dispose(): void }[] = [];
  /** 0..1 for each place: how much it is being pointed at. */
  private readonly attention = new Map<string, number>();
  private readonly moving: ((attention: (id: PlaceId) => number, dt: number, t: number) => void)[] = [];
  private readonly brush = { x: 0, z: 0, strength: 0 };

  constructor(
    readonly layout: WorldLayout,
    detail: Detail,
  ) {
    const { scene, uniforms } = this;
    scene.add(this.root);
    scene.fog = this.fog;

    /* ---- the land ---- */

    const bumps = [...layout.country];
    for (const [id, place] of Object.entries(PLACES)) {
      const { x, z, s } = layout.places[id as PlaceId];
      for (const b of place.bumps) bumps.push({ ...b, x: b.x * s + x, z: b.z * s + z, rx: b.rx * s, rz: b.rz * s });
    }
    const spec = { bounds: layout.bounds, step: detail.step, seed: layout.seed, bumps, stream: layout.stream };
    this.height = makeHeight(spec);
    this.ground = new Survey(spec, this.height);
    const { sheets, contours } = sliceLand(this.ground);

    const stream = { path: smoothPath(layout.stream.path), width: layout.stream.width };
    const paint = paintGround({
      bounds: layout.bounds,
      trails: layout.trails.map((t) => smoothPath(t)),
      stream,
      feet: this.feet(),
    });
    this.disposables.push(paint.texture);

    const land = this.keep(new Mesh(sheets, paperMaterial("LAND", uniforms, { ramp: RAMP, paint })));
    land.customDepthMaterial = paperDepthMaterial("LAND", uniforms);
    land.castShadow = land.receiveShadow = true;
    land.renderOrder = 2;

    const { x0, x1, z0, z1 } = layout.bounds;
    const sheet = new PlaneGeometry(x1 - x0, z1 - z0, 66, 50).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
    const page = this.keep(new Mesh(sheet, paperMaterial("PAGE", uniforms, { paint })));
    page.receiveShadow = true;
    page.renderOrder = 0;

    const map = new LineSegments(contours, paperMaterial("LINES", uniforms, { line: detail.line }));
    map.renderOrder = 1;
    map.frustumCulled = false;
    this.lay(map);
    this.disposables.push(contours, map.material as Material);

    /* ---- what grows on it ---- */

    const plant = paperMaterial("PLANT", uniforms);
    const blade = paperMaterial("PLANT", uniforms);
    blade.side = DoubleSide;
    const depth = paperDepthMaterial("PLANT", uniforms);
    this.disposables.push(plant, blade, depth);
    for (const [kind, plants] of this.scatterTrees()) {
      this.keep(plantOut(treeShapes[kind](), plant, depth, plants));
    }
    const grass = this.scatterGrass(detail.grass);
    if (grass.length) this.keep(plantOut(grassShape(), blade, depth, grass));

    /* ---- light ---- */

    // The key is low on the left, so every shadow on the page falls one way.
    this.light.castShadow = true;
    scene.add(this.light, this.light.target, new AmbientLight("#fff6e8", 0.75));
    const fill = new DirectionalLight("#dfe8ee", 0.5);
    fill.position.set(6, 3, 5);
    scene.add(fill);

    HEARTS.forEach(([id, dx, dz], i) => {
      const { x, z, s } = layout.places[id];
      uniforms.uHearts.value[i].set(x + dx * s, z + dz * s);
    });
    this.walkAt = paced(smoothPath(layout.walk));
    this.furnish(detail.stops);
  }

  /* ------------------------------------------------------------------ */
  /* Putting things in it                                                */
  /* ------------------------------------------------------------------ */

  private lay(sheet: Object3D) {
    this.root.add(sheet);
    this.paper.push(sheet);
    this.unseen.add(sheet);
  }

  /** Whether the land can be shown yet. */
  get laid() {
    return !this.paper.some((sheet) => this.unseen.has(sheet));
  }

  private keep<T extends Mesh>(mesh: T): T {
    // The shader moves these, so their bounding spheres say nothing useful.
    mesh.frustumCulled = false;
    this.lay(mesh);
    this.disposables.push(mesh.geometry, mesh.material as Material);
    if (mesh.customDepthMaterial) this.disposables.push(mesh.customDepthMaterial);
    return mesh;
  }

  groundAt(x: number, z: number) {
    return this.ground.stand(x, z);
  }

  /** The same ground before it was cut into steps, for a camera to glide over. */
  slopeAt(x: number, z: number) {
    return this.height(x, z) * SHEET;
  }

  private stand(node: Object3D, x: number, z: number, options: Partial<Pick<Thing, "lift" | "scale" | "owner" | "near" | "presence">> & { yaw?: number } = {}) {
    node.rotation.y = options.yaw ?? node.rotation.y;
    const thing: Thing = {
      node,
      x,
      z,
      ground: this.groundAt(x, z),
      lift: options.lift ?? 0,
      scale: options.scale ?? 1,
      grown: 0,
      owner: options.owner,
      near: options.near,
      presence: options.presence,
    };
    this.things.push(thing);
    this.root.add(node);
    this.unseen.add(node);
    return thing;
  }

  /** These have been drawn once, so from now on they may be looked at. */
  admit(few: readonly Object3D[]) {
    for (const node of few) this.unseen.delete(node);
    this.revision++;
  }

  /**
   * Shows these and nothing else, down to the last part of each, wherever the
   * camera happens to be looking. Returns how to put everything back.
   */
  single(few: readonly Object3D[]) {
    const was: [node: Object3D, visible: boolean, culled: boolean][] = [];
    const set = (node: Object3D, visible: boolean, culled: boolean) => {
      was.push([node, node.visible, node.frustumCulled]);
      node.visible = visible;
      node.frustumCulled = culled;
    };
    for (const node of this.root.children) set(node, few.includes(node), node.frustumCulled);
    for (const node of few) node.traverse((part) => set(part, true, false));
    return () => {
      for (const [node, visible, culled] of was.reverse()) {
        node.visible = visible;
        node.frustumCulled = culled;
      }
    };
  }

  /** Soft dark under everything that will stand here, painted before it arrives. */
  private feet(): GroundMarks["feet"] {
    const { layout } = this;
    const feet: GroundMarks["feet"] = [];
    for (const id of Object.keys(PLACES)) {
      if (id === "tools") continue;
      const { x, z, s } = layout.places[id as PlaceId];
      for (const p of piecesOf(layout, id)) {
        const flower = FLOWERS.has(p.model);
        const r = p.size * s * (flower ? 0.2 : p.model === "totem" ? 0.26 : p.model === "gate" ? 0.5 : 0.6);
        feet.push({ x: x + p.x * s, z: z + p.z * s, rx: r, rz: p.model === "gate" ? 0.22 * s : r * 0.72, turn: p.yaw, depth: flower ? 0.5 : 0.8 });
      }
    }
    const { x, z, s } = layout.places.craft;
    for (const b of [...BOOKS, OPEN_BOOK]) feet.push({ x: x + b.x * s, z: z + b.z * s, rx: b.width * s * 0.9, rz: b.width * s * 0.8, depth: 0.8 });
    return feet;
  }

  private scatterTrees() {
    const { layout } = this;
    const rand = makeRandom(layout.seed + 7);
    const byKind = new Map<keyof typeof treeShapes, Planting[]>();
    const groves: Grove[] = [...layout.groves];
    for (const [id, place] of Object.entries(PLACES)) {
      const { x, z, s } = layout.places[id as PlaceId];
      for (const g of place.groves ?? []) if (!(layout.tall && g.wide)) groves.push({ ...g, x: g.x * s + x, z: g.z * s + z, r: [g.r[0] * s, g.r[1] * s], size: [g.size[0] * s, g.size[1] * s] });
    }
    for (const g of groves) {
      const planted: [number, number][] = [];
      // Kept apart from one another: a wood, not a pile.
      for (let tries = 0; planted.length < g.n && tries < g.n * 14; tries++) {
        const a = rand() * Math.PI * 2;
        const d = Math.sqrt(rand());
        const x = g.x + Math.cos(a) * d * g.r[0];
        const z = g.z + Math.sin(a) * d * g.r[1];
        const size = g.size[0] + rand() * (g.size[1] - g.size[0]);
        if (this.height(x, z) < 1 || planted.some(([px, pz]) => Math.hypot(px - x, pz - z) < size * 0.27)) continue;
        planted.push([x, z]);
        const kind = g.kinds[Math.floor(rand() * g.kinds.length)];
        const list = byKind.get(kind) ?? [];
        list.push({ x, y: this.groundAt(x, z), z, size, yaw: rand() * 6.28, tint: LEAF[Math.floor(rand() * LEAF.length)], bend: 0.025 });
        byKind.set(kind, list);
      }
    }
    return byKind;
  }

  /** Grass comes in patches: round the feet of things, and here and there between. */
  private scatterGrass(share: number) {
    const { layout } = this;
    const rand = makeRandom(layout.seed + 13);
    const patches: { x: number; z: number; r: number; n: number }[] = [];
    for (const id of Object.keys(PLACES)) {
      if (id === "tools") continue;
      const { x, z, s } = layout.places[id as PlaceId];
      for (const p of piecesOf(layout, id)) {
        for (let k = 0; k < 3; k++) {
          const a = rand() * Math.PI * 2;
          const r = p.size * s * (FLOWERS.has(p.model) ? 0.16 : 0.56);
          patches.push({ x: x + p.x * s + Math.cos(a) * r, z: z + p.z * s + Math.sin(a) * r * 0.8, r: 0.16, n: 6 });
        }
      }
    }
    const { x: fx, z: fz } = layout.places.figure;
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2;
      patches.push({ x: fx + Math.cos(a) * layout.figure.height * 0.3, z: fz - 0.1 + Math.sin(a) * layout.figure.height * 0.13, r: 0.14, n: 7 });
    }
    for (const [x, z] of layout.tufts ?? []) patches.push({ x, z, r: 0.15, n: 7 });
    const { x0, x1, z0, z1 } = layout.bounds;
    for (let k = 0; k < 110; k++) {
      const x = x0 + rand() * (x1 - x0);
      const z = z0 + rand() * (z1 - z0);
      if (this.height(x, z) >= 1.4) patches.push({ x, z, r: 0.1 + rand() * 0.22, n: 3 + Math.floor(rand() * 9) });
    }
    // Nothing grows up through a floor or an open book.
    const solid = this.feet().filter((f) => f.rz > 0.2);
    const covered = (x: number, z: number) => solid.some((f) => Math.hypot((x - f.x) / f.rx, (z - f.z) / f.rz) < 0.72);
    const plants: Planting[] = [];
    for (const patch of patches) {
      const tint = BLADE[Math.floor(rand() * BLADE.length)];
      for (let i = 0; i < patch.n * share; i++) {
        const a = rand() * Math.PI * 2;
        const d = Math.sqrt(rand()) * patch.r;
        const x = patch.x + Math.cos(a) * d;
        const z = patch.z + Math.sin(a) * d;
        if (this.height(x, z) < 1.1 || covered(x, z)) continue;
        plants.push({ x, y: this.groundAt(x, z), z, size: 0.07 + rand() * 0.1, yaw: rand() * 6.28, tint, bend: 0.07 });
      }
    }
    return plants;
  }

  /** The made things, which need no download: they are there from the first frame. */
  private furnish(stops: number) {
    const { layout } = this;
    const metal = brass();
    const wood = timber("#5f4630");
    const cloth = painted();
    this.disposables.push(metal, wood, cloth);

    /** Stands something in a place, at the size that place has here. */
    const put = (owner: PlaceId, node: Object3D, dx: number, dz: number, options: { lift?: number; scale?: number; yaw?: number } = {}) => {
      const { x, z, s } = layout.places[owner];
      this.stand(node, x + dx * s, z + dz * s, { ...options, owner, lift: (options.lift ?? 0) * s, scale: (options.scale ?? 1) * s });
    };

    // Observatory: the sky on top of the tower, and something to look at it with.
    const sky = armillary(metal);
    put("about", sky.root, 0, 0, { lift: PLACES.about.pieces[0].size - 0.01, scale: 0.8, yaw: 0.3 });
    const scope = telescope(metal, wood);
    put("about", scope.root, TELESCOPE.x, TELESCOPE.z, { scale: 0.95, yaw: TELESCOPE.yaw });
    let turned = 0;
    this.moving.push((attention, dt, t) => {
      const h = attention("about");
      turned += dt * (0.12 + h * 1.3);
      sky.spin.rotation.y = turned;
      scope.tube.rotation.x = -0.42 - h * 0.34 + Math.sin(t * 0.23) * 0.03;
      scope.tube.rotation.y = Math.sin(t * 0.17) * 0.1 + h * 0.22;
    });

    // Workshop: a lamp by the door, and the light it throws.
    const lamp = lantern(metal);
    put("work", lamp.root, 0.86, 0.86, { lift: 0.62, scale: 1.15 });
    const glow = new Sprite(new SpriteMaterial({ map: spot(), color: "#ffb65c", blending: AdditiveBlending, transparent: true, opacity: 0, depthWrite: false }));
    this.disposables.push(glow.material);
    put("work", glow, 0.42, 0.95, { lift: 0.5, scale: 1.7 });
    this.moving.push((attention, _dt, t) => {
      const h = attention("work");
      const flicker = 0.94 + Math.sin(t * 7.3) * 0.03 + Math.sin(t * 12.1) * 0.03;
      lamp.glow.emissiveIntensity = (0.5 + h * 2.4) * flicker;
      glow.material.opacity = (0.1 + h * 0.62) * flicker;
    });

    // Library: what the bust stands on, and what is lying about around it.
    for (const pile of BOOKS) {
      const { geometry } = bookPile(pile.count, pile.width, pile.seed);
      const mesh = new Mesh(geometry, cloth);
      mesh.castShadow = mesh.receiveShadow = true;
      this.disposables.push(geometry);
      put("craft", mesh, pile.x, pile.z);
    }
    const open = openBook(OPEN_BOOK.width, cloth);
    this.disposables.push(...open.geometries);
    put("craft", open.root, OPEN_BOOK.x, OPEN_BOOK.z, { yaw: OPEN_BOOK.yaw });
    let page = 0;
    this.moving.push((attention, dt) => {
      // Leafs through itself while someone is looking, and finishes the page it is on.
      const h = attention("craft");
      if (h > 0.05 || page > 0) page += dt * 0.75;
      if (page >= 1) page = h > 0.05 ? 0.0001 : 0;
      open.turn(page);
    });

    // Gateway: somewhere to leave a message.
    const box = postBox();
    this.disposables.push(...box.materials);
    put("contact", box.root, -0.72, 1.05, { yaw: 0.35, scale: 1.08 });
    this.moving.push((attention) => {
      box.flag.rotation.x = (1 - attention("contact")) * 1.5;
    });

    // Along the walk: a flag for every stop, that stands up as it is come to.
    const dyed = timber("#a1482f");
    dyed.side = DoubleSide;
    this.disposables.push(dyed);
    for (let i = 0; i < stops; i++) {
      const t = i / Math.max(1, stops - 1);
      const [x, z] = this.walkAt(t);
      const [ax, az] = this.walkAt(t - 0.01);
      const [bx, bz] = this.walkAt(t + 0.01);
      const along = Math.hypot(bx - ax, bz - az) || 1;
      // Beside the path, on whichever side is further from the lens.
      const side = bx - ax > 0 ? 0.2 : -0.2;
      const fx = x + ((bz - az) / along) * side;
      const fz = z - ((bx - ax) / along) * side;
      const { root, flag } = pennant(wood, dyed);
      const focus = this.uniforms.uFocus.value;
      this.stand(root, fx, fz, {
        yaw: 0.35,
        presence: (home) => (home === "walk" ? Math.max(0, Math.min(1, (1.9 - Math.hypot(focus.x - fx, focus.y - fz)) / 0.9)) : 0),
      });
      this.moving.push((_attention, _dt, time) => {
        flag.rotation.y = Math.sin(time * 1.1 + i * 2.1) * 0.22 + Math.sin(time * 2.7 + i) * 0.07;
      });
    }
  }

  /** Puts a loaded model everywhere the layout asks for it. */
  addModel(key: ModelKey, source: Object3D) {
    const flower = FLOWERS.has(key);
    source.traverse((child) => {
      const mesh = child as Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = mesh.receiveShadow = true;
      const material = mesh.material as MeshStandardMaterial;
      // Petals and leaves are single sheets. Everything else is solid.
      material.side = flower ? DoubleSide : FrontSide;
      material.dithering = true;
    });
    const box = new Box3().setFromObject(source);
    const extent = box.getSize(new Vector3());
    const middle = box.getCenter(new Vector3());
    const longest = Math.max(extent.x, extent.y, extent.z) || 1;

    const put = (x: number, z: number, piece: { size: number; yaw?: number; lift?: number }, near: boolean, owner?: PlaceId) => {
      const copy = source.clone(true);
      const s = piece.size / longest;
      copy.scale.multiplyScalar(s);
      copy.position.set(-middle.x * s, -(box.min.y + extent.y * (ROOTS[key] ?? 0)) * s, -middle.z * s);
      const node = new Group();
      node.add(copy);
      if (near) copy.traverse((c) => (c.castShadow = false));
      this.stand(node, x, z, {
        yaw: piece.yaw ?? 0,
        lift: piece.lift,
        owner,
        near,
        presence: near || !owner ? (_, guests) => guests : undefined,
      });
      if (flower) {
        this.swaying.push({ node, x, z, yaw: piece.yaw ?? 0, phase: this.swaying.length * 1.7, bend: near ? 0.6 : 1 });
      }
      return node;
    };

    for (const id of Object.keys(PLACES)) {
      const { x, z, s } = this.layout.places[id as PlaceId];
      for (const piece of piecesOf(this.layout, id)) {
        if (piece.model !== key) continue;
        const node = put(x + piece.x * s, z + piece.z * s, { ...piece, size: piece.size * s, lift: (piece.lift ?? 0) * s }, false, id as PlaceId);
        if (key === "bust") {
          // Turns to whoever is looking.
          let looking = 0;
          this.moving.push((attention, dt) => {
            looking += (attention("craft") * (0.55 + this.pointerX * 0.35) - looking) * (1 - Math.exp(-3 * dt));
            node.rotation.y = (piece.yaw ?? 0) + looking;
          });
        }
      }
    }
    for (const piece of this.layout.loose) {
      if (piece.model === key) put(piece.x, piece.z, piece, piece.near ?? false);
    }
  }

  /** The only one who is not a model: a drawing, standing up like a card on a stage. */
  addFigure(texture: Texture) {
    texture.colorSpace = NoColorSpace;
    texture.anisotropy = 8;
    texture.minFilter = LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    texture.needsUpdate = true;
    const image = texture.image as { width: number; height: number };
    const put = (x: number, z: number, h: number, presence: Thing["presence"]) => {
      const w = h * (image.width / image.height);
      const geometry = new PlaneGeometry(w, h, 10, 24).translate(0, h / 2, 0);
      const material = figureMaterial(texture, this.uniforms, w, h);
      const mesh = new Mesh(geometry, material);
      mesh.castShadow = true;
      mesh.renderOrder = 3;
      mesh.frustumCulled = false;
      const depth = new ShaderMaterial({
        uniforms: { uMap: { value: texture } },
        vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: "uniform sampler2D uMap; varying vec2 vUv; void main() { if (texture2D(uMap, vUv).a < 0.5) discard; gl_FragColor = vec4(1.0); }",
        side: DoubleSide,
      });
      mesh.customDepthMaterial = depth;
      this.disposables.push(geometry, material, depth);
      this.figures.push({ mesh, material });
      // What he sits on is part of the drawing, so its shade has to be laid by hand.
      const shade = new Mesh(new PlaneGeometry(w * 1.5, h * 0.42).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map: spot(), color: "#7d6c53", transparent: true, opacity: 0.62, depthWrite: false, toneMapped: false }));
      shade.position.set(0.02, 0.022, -h * 0.045);
      shade.renderOrder = 2.5;
      const node = new Group();
      node.add(shade, mesh);
      this.disposables.push(shade.geometry, shade.material as Material);
      this.stand(node, x, z, { lift: -0.015, presence });
    };
    const { figure, about } = this.layout.places;
    put(figure.x, figure.z, this.layout.figure.height, (_, guests) => guests);
    // On his own page he is at the foot of the tower.
    const seat = FIGURE_AT_TOWER;
    put(about.x + seat.x * about.s, about.z + seat.z * about.s, seat.height * about.s, (home, guests, before) =>
      (home === "about" ? 1 : before?.place === "about" ? before.left : 0) * (1 - guests),
    );
  }

  /* ------------------------------------------------------------------ */
  /* Every frame                                                         */
  /* ------------------------------------------------------------------ */

  private pointerX = 0;

  /** Moves everything that moves by itself. Once a frame, however many views there are. */
  animate(dt: number, t: number, hovered: string | null, pointer: { x: number; ground: [number, number] | null }, calm: boolean) {
    this.pointerX = pointer.x;
    const u = this.uniforms;
    u.uTime.value = calm ? 0 : t;

    for (const id of Object.keys(PLACES)) {
      const was = this.attention.get(id) ?? 0;
      this.attention.set(id, was + ((hovered === id ? 1 : 0) - was) * (1 - Math.exp(-5 * dt)));
    }
    let brightest = 0;
    for (const [id, amount] of this.attention) {
      if (amount <= brightest) continue;
      brightest = amount;
      const { x, z } = this.layout.places[id as PlaceId];
      u.uSpot.value.set(x, z + 0.6, 3, amount);
    }
    u.uSpot.value.w = brightest;

    const brush = this.brush;
    const want = pointer.ground && !calm ? 1 : 0;
    brush.strength += (want - brush.strength) * (1 - Math.exp(-4 * dt));
    if (pointer.ground) {
      const k = 1 - Math.exp(-9 * dt);
      brush.x += (pointer.ground[0] - brush.x) * k;
      brush.z += (pointer.ground[1] - brush.z) * k;
    }
    u.uBrush.value.set(brush.x, brush.z, brush.strength);

    const attention = (id: PlaceId) => this.attention.get(id) ?? 0;
    for (const move of this.moving) move(attention, calm ? 0 : dt, calm ? 0 : t);
    for (const thing of this.things) if (!this.unseen.has(thing.node)) thing.grown = calm ? 1 : Math.min(1, thing.grown + dt / 0.7);
    if (calm) return;

    for (const s of this.swaying) {
      const dx = s.x - brush.x;
      const push = Math.exp(-(dx * dx + (s.z - brush.z) ** 2) * 1.6) * brush.strength;
      s.node.rotation.set(
        0,
        s.yaw,
        (Math.sin(t * 0.9 + s.phase) * 0.035 + Math.sin(t * 2.1 + s.phase) * 0.012 - Math.sign(dx || 1) * push * 0.3) * s.bend,
      );
    }
    for (const { material } of this.figures) {
      material.uniforms.uBreath.value = Math.sin(t * 1.15);
      const nod = material.uniforms.uNod;
      nod.value += (Math.sin(t * 0.41) * 0.012 + pointer.x * -0.022 - nod.value) * (1 - Math.exp(-2.4 * dt));
    }
  }

  /**
   * Sets the world up to be seen one particular way. Cheap; called once per
   * view per frame. `before` is the place a travelling camera is coming from.
   */
  dress(home: string, before: { place: string; left: number } | null, view: View, win: Window) {
    const u = this.uniforms;
    u.uFocus.value.set(view.fx, view.fz, view.inner, view.outer);
    u.uFocusWide.value = view.wide;
    u.uRise.value = view.rise;
    u.uGuests.value = Math.max(0, Math.min(1, Math.max(view.guests, before?.left ?? 0)));
    u.uHome.value = HEARTS.findIndex(([id]) => id === home);
    if (home === "hub") u.uRiseFrom.value.set(0, 2.4, 11);
    else u.uRiseFrom.value.set(view.fx, view.fz, view.outer);
    const d = distanceOf(view, win);
    const [near, far] = this.layout.camera.haze;
    u.uHaze.value.set(d + near, d + far);
    this.fog.near = d + near;
    this.fog.far = d + far;

    const guests = Math.max(0, Math.min(1, view.guests));
    const corner = guests > 0 ? cornerOf(this.layout, win) : 0;
    for (const thing of this.things) {
      let here = 1;
      if (thing.presence) here = thing.presence(home, guests, before);
      else if (thing.owner !== home) here = thing.owner === before?.place ? Math.max(guests, before?.left ?? 0) : guests;
      if (thing.near && win.height <= LOW) here = 0;
      const { land, size } = shownAt(u, thing.x, thing.z);
      const k = size * here * here * (3 - 2 * here) * (1 - (1 - thing.grown) ** 3);
      thing.node.visible = k > 0.06;
      if (!thing.node.visible) continue;
      // What stands on something else comes down with it.
      thing.node.position.set(thing.x + (thing.near ? corner : 0), thing.ground * land + thing.lift * k, thing.z);
      thing.node.scale.setScalar(thing.scale * k);
    }
    for (const { mesh } of this.figures) {
      // Always turned to the camera, and leaning back a little for one high above.
      mesh.rotation.set(-Math.max(0, view.elevation - 0.3) * 0.8, view.azimuth, 0, "YXZ");
    }
  }

  /**
   * Takes all of it off the graphics card. The models are shared with whatever
   * world comes next, and are simply sent there again when it draws them.
   */
  dispose() {
    this.scene.traverse((node) => {
      const { geometry, material } = node as Mesh;
      geometry?.dispose();
      for (const m of [material].flat()) m?.dispose();
      if (node instanceof InstancedMesh) node.dispose();
    });
    for (const d of this.disposables) d.dispose();
    this.light.dispose();
  }
}

/** How far the flowers by the glass move over, to stand clear of the first of the names. */
function cornerOf(layout: WorldLayout, win: Window) {
  const near = layout.loose.filter((piece) => piece.near);
  if (!near.length) return 0;
  const view = hubView(layout, win);
  const petals = Math.max(...near.map((piece) => piece.x)) + 0.25;
  const [edge] = project(view, win, petals, 0, near[0].z);
  const [next] = project(view, win, petals + 1, 0, near[0].z);
  const [name] = project(view, win, layout.places.about.x, 0, layout.places.about.z);
  return Math.min(0, name - 60 - edge) / (next - edge);
}

/** One soft round spot, for light thrown into the air. */
let spotTexture: CanvasTexture | null = null;
function spot() {
  if (spotTexture) return spotTexture;
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, "rgba(255,255,255,0.9)");
  g.addColorStop(0.3, "rgba(255,255,255,0.35)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  spotTexture = new CanvasTexture(canvas);
  return spotTexture;
}

/**
 * He breathes, and his head follows you a little.
 *
 * The drawing is on a fine grid, and only the vertices above the collar turn,
 * about the neck, with the laptop riding on top. His colours are printed as
 * drawn, with no light on them but the haze.
 */
function figureMaterial(map: Texture, world: World["uniforms"], w: number, h: number) {
  return new ShaderMaterial({
    uniforms: {
      uMap: { value: map },
      uBreath: { value: 0 },
      uNod: { value: 0 },
      uHaze: world.uHaze,
      uPage: world.uPage,
    },
    vertexShader: /* glsl */ `
      uniform float uBreath;
      uniform float uNod;
      varying vec2 vUv;
      varying float vDepth;
      void main() {
        vUv = uv;
        vec3 p = position;
        float chest = smoothstep(0.34, 0.44, uv.y) * (1.0 - smoothstep(0.5, 0.56, uv.y));
        p.x += (p.x - ${(w * 0.03).toFixed(4)}) * chest * uBreath * 0.012;
        float above = smoothstep(0.38, 0.56, uv.y);
        p.y += above * uBreath * ${(h * 0.0022).toFixed(5)};
        float head = smoothstep(${(HEADS_UP - 0.015).toFixed(3)}, ${(HEADS_UP + 0.06).toFixed(3)}, uv.y);
        vec2 neck = vec2(${(w * 0.04).toFixed(4)}, ${(h * HEADS_UP).toFixed(4)});
        float a = uNod * head;
        vec2 q = p.xy - neck;
        p.xy = neck + vec2(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a));
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vDepth = -mv.z;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform vec2 uHaze;
      uniform vec3 uPage;
      varying vec2 vUv;
      varying float vDepth;
      void main() {
        vec4 c = texture2D(uMap, vUv);
        if (c.a < 0.04) discard;
        gl_FragColor = vec4(mix(c.rgb, uPage, smoothstep(uHaze.x, uHaze.y, vDepth)), c.a);
      }
    `,
    transparent: true,
  });
}
