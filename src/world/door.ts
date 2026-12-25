import { AmbientLight, Box3, DirectionalLight, Group, PerspectiveCamera, Scene, Texture, Vector3, type Material, type Mesh, type Object3D, type WebGLRenderer } from "three";
import { compiled } from "./shade";
import { FOV, type Rect, type Window } from "./view";

/** How far the camera stands from the arch. */
const DISTANCE = 12;

const smooth = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * The birch arch over the opening screen, drawn over the flat map.
 *
 * Opening it does not fade it out. It comes toward the camera and passes either
 * side, so the visitor goes through it, and what the map was a map of is
 * standing there when they come out.
 */
export class Door {
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(FOV, 1, 0.1, 40);
  private readonly root = new Group();
  private readonly extent = new Vector3();
  private readonly materials: Material[] = [];
  private lean = 0;
  private made: boolean | null = null;

  constructor(source: Object3D, environment: Texture | null) {
    // A window turned on its side gets another door, and this was still standing in the last.
    source.removeFromParent();
    const box = new Box3().setFromObject(source);
    box.getSize(this.extent);
    const middle = box.getCenter(new Vector3());
    source.position.set(source.position.x - middle.x, source.position.y - box.min.y, source.position.z - middle.z);
    source.traverse((child) => {
      const mesh = child as Mesh;
      if (!mesh.isMesh) return;
      const material = mesh.material as Material;
      // See-through from first to last, also while it is solid. Going from one to
      // the other takes another shader, and that would be made on the way through.
      material.transparent = material.forceSinglePass = true;
      this.materials.push(material);
    });
    this.root.add(source);
    this.scene.add(this.root, new AmbientLight("#fff6e8", 0.9));
    const sun = new DirectionalLight("#fff0d8", 2.7);
    sun.position.set(-7, 8.4, 6);
    this.scene.add(sun);
    this.scene.environment = environment;
    this.scene.environmentIntensity = 0.6;
    this.camera.position.z = DISTANCE;
  }

  /** Whether it can be drawn without the page having to wait for its shader. */
  ready(gl: WebGLRenderer) {
    if (this.made === null) gl.compile(this.scene, this.camera);
    return (this.made ||= compiled(gl, this.root));
  }

  /** `here` 0 to 1 as it arrives, `walk` 0 to 1 as it is walked through. */
  draw(gl: WebGLRenderer, rect: Rect, win: Window, state: { here: number; walk: number; lean: number; dt: number }) {
    const { root, extent, camera } = this;
    const unit = win.height / (2 * DISTANCE * Math.tan((FOV * Math.PI) / 360));
    const scale = Math.min(rect.width / unit / extent.x, rect.height / unit / extent.y);
    const x = (rect.left + rect.width / 2 - win.width / 2) / unit;
    const y = (win.height / 2 - rect.top - rect.height) / unit;
    const go = smooth(state.walk);
    this.lean += (state.lean - this.lean) * (1 - Math.exp(-3 * state.dt));

    root.position.set(
      mix(x, 0, go) - this.lean * 0.06,
      // Eye level drops to the middle of the opening, so the crown passes
      // overhead instead of through the lens.
      mix(y - (1 - state.here) * 0.4, -scale * extent.y * 0.46, go),
      go * (DISTANCE + 0.4),
    );
    root.scale.setScalar(scale);
    root.rotation.y = this.lean * 0.12 * (1 - go);

    const opacity = state.here * (1 - Math.max(0, (state.walk - 0.82) / 0.18));
    for (const material of this.materials) material.opacity = opacity;
    camera.aspect = win.width / win.height;
    camera.updateProjectionMatrix();
    gl.clearDepth();
    gl.render(this.scene, camera);
  }

  /** It is only ever walked through once, so its pictures go with it. */
  dispose() {
    this.root.traverse((child) => (child as Mesh).geometry?.dispose());
    for (const material of this.materials) {
      for (const value of Object.values(material)) if (value instanceof Texture) value.dispose();
      material.dispose();
    }
  }
}
