import * as THREE from "three";

/** Compiles in the background what an object needs, in the same state that the effects chain draws with. */
export async function warm(gl: THREE.WebGLRenderer, object: THREE.Object3D, camera: THREE.Camera, scene?: THREE.Scene) {
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }),
    was = gl.getRenderTarget(),
    tone = gl.toneMapping;
  gl.toneMapping = THREE.NoToneMapping;
  gl.setRenderTarget(target);
  const compiled = gl.compileAsync(object, camera, scene);
  gl.setRenderTarget(was);
  gl.toneMapping = tone;
  await compiled;
  target.dispose();
}

/** Lets something draw without drawing: every program that it would use compiles in the background instead. */
export async function rehearse(gl: THREE.WebGLRenderer, draw: () => void) {
  const { render } = gl,
    compiling = new Map<string, Promise<unknown>>();
  gl.render = (scene, camera) => {
    const materials: number[] = [];
    scene.traverse((o) => o instanceof THREE.Mesh && materials.push(o.material.id));
    // the light alone draws the same few materials 80 times
    if (!compiling.has(materials.join())) compiling.set(materials.join(), gl.compileAsync(scene, camera));
  };
  try {
    draw();
  } finally {
    gl.render = render;
  }
  await Promise.all(compiling.values());
}
