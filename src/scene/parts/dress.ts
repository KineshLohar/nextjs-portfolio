import { FrontSide, Mesh, MeshBasicMaterial, type MeshPhysicalMaterial, type Object3D } from "three";

import type { Own, Studio, Volt } from "../studio";

/** The compressor merged small materials. These are the ones that are something special. */
const merged: Record<string, string> = { PaletteMaterial001: "lime_light" };

/**
 * Gives the parts of a model the materials of the studio. Every part gets a volt light of its own,
 * so that each can be switched on by itself.
 */
export function dress(studio: Studio, parts: Record<string, Object3D>, special?: Own) {
  const lights = new Map<string, Volt>();
  const own: { dispose(): void }[] = [];
  const clear = studio.clear();
  own.push(clear.material);

  for (const [name, part] of Object.entries(parts)) {
    part.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      object.castShadow = object.receiveShadow = studio.level.shadow;
      const material = object.material as MeshPhysicalMaterial;
      const kind = merged[material.name] ?? material.name;
      if (kind === "lime_light") {
        const light = lights.get(name) ?? studio.volt();
        lights.set(name, light);
        own.push(light.material);
        object.material = light.material;
        object.castShadow = false;
      } else if (kind === "clear_glass") {
        object.material = clear.material;
        object.castShadow = object.receiveShadow = false;
      } else if (!(material instanceof MeshBasicMaterial)) {
        studio.withStudioLight(material, special);
        // Otherwise the inside of K27's shell shows through the openings for the vanes.
        if (kind === "ceramic_white" && special?.opening) material.side = FrontSide;
        for (const map of [material.map, material.normalMap, material.roughnessMap, material.emissiveMap])
          if (map) map.anisotropy = 16;
      }
    });
  }
  return { lights, clear, dispose: () => own.forEach((material) => material.dispose()) };
}
