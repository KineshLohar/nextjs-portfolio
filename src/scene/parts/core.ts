import { Group, Mesh, type MeshPhysicalMaterial } from "three";

import { loadModel, releaseModel, rig, smoothCorners } from "../assets";
import { degToRad, type Vec } from "../ease";
import type { Studio } from "../studio";
import { dress } from "./dress";

const parts = ["core_0_rods", "core_1_infra", "core_2_data", "core_3_intelligence", "core_4_api", "core_5_interface"] as const;

/** Heights of the layers in the closed model, and how much further apart they are in the approved picture. */
const REST = [0, 0.5, 1, 1.5, 2];
const APART = 0.42;

export type CoreState = {
  at: Vec;
  turn: number;
  size: number;
  /** The four gaps, from the bottom: 0 is closed, 1 is as open as in the hero. */
  gaps: number[];
  /** The volt light of the five layers, from the bottom. */
  glow: number[];
  /** How far each layer has come out, like a drawer. */
  slide: number[];
  /** How far the line of light has run around the base. */
  run: number;
  /** The rods pull back into the base when this goes to 0. */
  rods: number;
};

export async function loadCore(studio: Studio) {
  const name = `core${studio.level.suffix}`;
  const model = await loadModel(name);
  const { shared } = studio;
  const group = new Group();
  group.add(model);

  const layers = rig(model, parts);
  const stack = parts.slice(1).map((part) => layers[part]);
  smoothCorners(layers);
  const { lights, dispose } = dress(studio, layers);

  const screens: { material: MeshPhysicalMaterial; layer: number; strength: number }[] = [];
  const glass = studio.glass();
  model.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    if (object.material.name === "clear") object.material = glass;
    if (object.material.name === "board") screens.push({ material: object.material, layer: 2, strength: 4 });
    if (object.material.name === "interface") screens.push({ material: object.material, layer: 4, strength: 3 });
  });

  return {
    group,
    /** The height of a gap above the ground of the Core, in its own space. */
    gapHeight: (state: CoreState, gap: number) =>
      REST[gap] + 0.27 + state.gaps.slice(0, gap).reduce((sum, open) => sum + open, 0) * APART + (state.gaps[gap] * APART) / 2,
    update({ at, turn, size, gaps, glow, slide, run, rods }: CoreState) {
      const { layerY, layerGlow, layerShift, coreInverse, coreSeen } = shared;
      group.position.set(...at);
      group.rotation.y = degToRad(turn);
      group.scale.setScalar(size);

      let height = 0;
      stack.forEach((layer, i) => {
        if (i) height += gaps[i - 1] * APART;
        layer.position.set(0, height, slide[i]);
        layerY.value[i] = REST[i] + height;
        layerShift.value[i].set(0, slide[i]);
        layerGlow.value[i] = glow[i];
        const light = lights.get(parts[i + 1]);
        if (light) light.uniforms.power.value = Math.min(1, glow[i]);
      });
      layers.core_0_rods.scale.y = Math.max(0.001, ((2.2 + height) / 2.2) * rods);
      layers.core_0_rods.visible = rods > 0.01;
      for (const { material, layer, strength } of screens) material.emissiveIntensity = strength * glow[layer];

      group.updateMatrixWorld(true);
      coreInverse.value.copy(group.matrixWorld).invert();
      coreSeen.value = 1;
      const base = lights.get("core_1_infra")!.uniforms;
      base.run.value = run;
      base.toPart.value.copy(coreInverse.value);
    },
    dispose() {
      glass.dispose();
      dispose();
      releaseModel(name);
    },
  };
}
