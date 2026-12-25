import { Camera, DepthTexture, LessEqualCompare, LinearFilter, Mesh, PlaneGeometry, ShaderMaterial, WebGLRenderTarget, type Material, type Object3D, type WebGLRenderer } from "three";

/**
 * Whether the shaders `gl.compile` asked for on behalf of this have been made.
 * A browser makes them away from the page, and one that cannot says at once
 * that they are done.
 */
export function compiled(gl: WebGLRenderer, node: Object3D) {
  let done = true;
  node.traverse((part) => {
    const { material } = part as { material?: Material };
    const { currentProgram } = (material ? gl.properties.get(material) : {}) as { currentProgram?: { isReady(): boolean } };
    done &&= currentProgram?.isReady() ?? true;
  });
  return done;
}

/**
 * Whether this graphics chip can hold a depth up against a shadow map as it
 * reads one, which is how soft shadows are done.
 *
 * Nearly all can. One that cannot answers "in the shade" to everything, without
 * an error, and the whole land goes dark: Apple's iPhone simulator does that.
 * So it is asked once, about something halfway to the back of an empty map.
 */
export function canCompareDepth(gl: WebGLRenderer) {
  const depth = new DepthTexture(1, 1);
  depth.compareFunction = LessEqualCompare;
  depth.minFilter = depth.magFilter = LinearFilter;
  const empty = new WebGLRenderTarget(1, 1, { depthTexture: depth });
  const answer = new WebGLRenderTarget(1, 1);
  const question = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      uniforms: { map: { value: depth } },
      vertexShader: "void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: "uniform sampler2DShadow map; void main() { gl_FragColor = vec4(texture(map, vec3(0.5))); }",
    }),
  );
  question.frustumCulled = false;

  gl.setRenderTarget(empty);
  gl.clear();
  gl.setRenderTarget(answer);
  gl.render(question, new Camera());
  const lit = new Uint8Array(4);
  gl.readRenderTargetPixels(answer, 0, 0, 1, 1, lit);
  gl.setRenderTarget(null);

  for (const made of [question.geometry, question.material, depth, empty, answer]) made.dispose();
  return lit[0] > 127;
}
