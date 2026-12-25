import { TextureLoader, type Object3D, type Texture } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { PLACES, type PlaceId } from "./layout";
import { DOOR_FILE, ESSENTIAL, FIGURE_FILE, MODEL_FILES } from "./models";

/* Files are fetched once per visit, however often the world is rebuilt. */
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const files = new Map<string, Promise<Object3D>>();
let figure: Promise<Texture> | null = null;

/** Whoever waits for it hears that it went wrong. Until somebody does, it is nobody's error. */
const quietly = <T,>(file: Promise<T>) => {
  file.catch(() => {});
  return file;
};

/** Asks for it the first time, or not until `after`, and has it from then on. */
export function fetchModel(file: string, after?: Promise<unknown>) {
  let model = files.get(file);
  if (!model) files.set(file, (model = quietly(Promise.resolve(after).then(() => loader.loadAsync(file)).then((gltf) => gltf.scene))));
  return model;
}

export const fetchFigure = () => (figure ??= quietly(new TextureLoader().loadAsync(FIGURE_FILE)));

/**
 * Sends for all of it, one lot after another: the door, which is all there is
 * to look at while the rest comes, then what the visitor will see first, on the
 * map or at the place they came in at, and then everything else.
 */
export function sendFor(place: string | null, withDoor: boolean) {
  void fetchFigure();
  const own = place ? PLACES[place as PlaceId].pieces.map((piece) => piece.model) : [];
  const first = own.length ? own : ESSENTIAL;
  let before: Promise<unknown> | undefined;
  for (const lot of [withDoor ? [DOOR_FILE] : [], first.map((key) => MODEL_FILES[key]), Object.values(MODEL_FILES)]) {
    const after = before;
    before = Promise.allSettled(lot.map((file) => fetchModel(file, after)));
  }
}
