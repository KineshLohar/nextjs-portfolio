import { BufferAttribute, Group, Material, Mesh, type Object3D, Texture, Vector3 } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const models = new Map<string, Promise<Group>>();

/** Loads a model from public/3d once, and keeps it until `releaseModel`. */
export function loadModel(name: string) {
  let model = models.get(name);
  if (!model) {
    model = loader.loadAsync(`/3d/${name}.glb`).then((file) => file.scene);
    models.set(name, model);
    // A failed download must not stay in the cache.
    model.catch(() => models.delete(name));
  }
  return model;
}

/** Frees the geometry, materials and textures below an object. */
export function disposeTree(root: Object3D) {
  root.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    object.geometry.dispose();
    for (const material of [object.material].flat() as Material[]) {
      for (const value of Object.values(material)) if (value instanceof Texture) value.dispose();
      material.dispose();
    }
  });
}

export async function releaseModel(name: string) {
  const model = models.get(name);
  models.delete(name);
  if (model) disposeTree(await model);
}

/**
 * Wraps every named part in a group of its own, and returns the groups by name. Animate the groups only:
 * the compressed files keep their own transforms on the parts. A part turns and scales around its centre, if one is given.
 */
export function rig<Name extends string>(model: Object3D, names: readonly Name[], centres: Partial<Record<Name, [number, number, number]>> = {}) {
  const parts = {} as Record<Name, Group>;
  for (const name of names) {
    // Child meshes have similar names, so look only at the parts themselves.
    const part = model.children[0].children.find((child) => child.name === name) ?? model.children.find((child) => child.name === name);
    if (!part) throw new Error(`${name} is missing from the model`);
    const pivot = new Group();
    const inner = new Group();
    pivot.position.copy(new Vector3(...(centres[name] ?? [0, 0, 0])));
    inner.position.copy(pivot.position).negate();
    part.parent!.add(pivot);
    pivot.add(inner);
    inner.add(part);
    parts[name] = pivot;
  }
  return parts;
}

/**
 * The web models have few segments in the round corners of the Core, which shows in the metal.
 * This turns the normals of the upright walls to the true curve. All corners have their centre near 0.9.
 */
export function smoothCorners(layers: Record<string, Object3D>) {
  const at = new Vector3();
  const normal = new Vector3();
  for (const [name, layer] of Object.entries(layers)) {
    if (name === "core_0_rods") continue;
    const outer = name === "core_1_infra" || name === "core_5_interface" ? 0.93 : 0.89;
    layer.updateWorldMatrix(true, true);
    const toLayer = layer.matrixWorld.clone().invert();
    layer.traverse((object) => {
      if (!(object instanceof Mesh) || !["titanium", "ceramic"].includes(object.material.name)) return;
      const { position, normal: old } = object.geometry.attributes;
      const matrix = toLayer.clone().multiply(object.matrixWorld);
      const next = new Float32Array(old.count * 3);
      for (let i = 0; i < old.count; i++) {
        at.fromBufferAttribute(position, i).applyMatrix4(matrix);
        normal.fromBufferAttribute(old, i).normalize();
        const reach = Math.max(Math.abs(at.x), Math.abs(at.z));
        const centre = Math.hypot(at.x, at.z) > 1.7 || reach > 1.5 ? outer : 0.87;
        const [x, z] = [Math.abs(at.x) - centre, Math.abs(at.z) - centre];
        const up = Math.abs(normal.y) < 0.45 ? normal.y * 0.75 : normal.y;
        if (reach > 1.2 && Math.abs(up) < 0.95 && x > -0.03 && z > -0.03) {
          const length = Math.hypot(Math.max(x, 0), Math.max(z, 0));
          const [nx, nz] = [(Math.max(x, 0) / length) * Math.sign(at.x), (Math.max(z, 0) / length) * Math.sign(at.z)];
          const side = Math.sign(nx * normal.x + nz * normal.z) * Math.sqrt(1 - up * up);
          normal.set(nx * side, up, nz * side);
        }
        normal.toArray(next, i * 3);
      }
      object.geometry.setAttribute("normal", new BufferAttribute(next, 3));
    });
  }
}

/**
 * The web models store normals in 8 bits, too coarse for a mirror: reflections in them get steps.
 * This works them out again from the triangles, and keeps the hard edges.
 */
export function smoothNormals(root: Object3D) {
  const [a, b, c, normal] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];
  root.traverse((object) => {
    if (!(object instanceof Mesh) || !object.geometry.index) return;
    const { index, attributes } = object.geometry;
    const { position, normal: old } = attributes;
    const place = (i: number) => `${position.getX(i)},${position.getY(i)},${position.getZ(i)}`;
    const faces = new Map<string, Vector3[]>();
    for (let i = 0; i < index.count; i += 3) {
      const corners = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
      [a, b, c].forEach((point, k) => point.fromBufferAttribute(position, corners[k]));
      // Its length is the size of the triangle, so large triangles count for more.
      const face = b.clone().sub(a).cross(c.sub(a));
      for (const corner of corners) {
        const key = place(corner);
        if (!faces.has(key)) faces.set(key, []);
        faces.get(key)!.push(face);
      }
    }
    const next = new Float32Array(old.count * 3);
    for (let i = 0; i < old.count; i++) {
      normal.fromBufferAttribute(old, i).normalize();
      const sum = new Vector3();
      for (const face of faces.get(place(i)) ?? []) if (face.dot(normal) > 0.8 * face.length()) sum.add(face);
      (sum.lengthSq() ? sum.normalize() : normal).toArray(next, i * 3);
    }
    object.geometry.setAttribute("normal", new BufferAttribute(next, 3));
  });
}

/** Takes away the triangles of a material that lie further out to either side than this. */
export function removeInside(root: Object3D, material: string, beyond: number) {
  const at = new Vector3();
  root.updateWorldMatrix(true, true);
  const toRoot = root.matrixWorld.clone().invert();
  root.traverse((object) => {
    if (!(object instanceof Mesh) || object.material.name !== material) return;
    const { index, attributes } = object.geometry;
    const matrix = toRoot.clone().multiply(object.matrixWorld);
    const hidden = (i: number) => Math.abs(at.fromBufferAttribute(attributes.position, i).applyMatrix4(matrix).x) > beyond;
    const kept: number[] = [];
    for (let i = 0; i < index.count; i += 3) {
      const corners = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
      if (!corners.every(hidden)) kept.push(...corners);
    }
    object.geometry.setIndex(kept);
  });
}
