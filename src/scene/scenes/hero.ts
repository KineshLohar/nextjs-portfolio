import { DirectionalLight, FrontSide, Group, MathUtils, Mesh, type MeshPhysicalMaterial, PerspectiveCamera, Scene } from "three";

import { loadModel, releaseModel, removeInside, rig, smoothCorners, smoothNormals } from "../assets";
import type { Studio, Volt } from "../studio";
import type { Box, Input, Shape, StageScene } from "../types";

const { clamp, damp, degToRad, lerp } = MathUtils;

/** When the opening move is over, in seconds. */
const OPENED = 2.2;
/** Half the height of K27's eye. */
const LID = 0.36;

/** From 0 to 1 between two times: starts softly, ends very softly. */
function ease(time: number, from: number, to: number) {
  const t = clamp((time - from) / (to - from), 0, 1);
  return t * t * t * (t * (t * 6 - 15) + 10);
}
/** The same, but quick at the start. */
const arrive = (time: number, from: number, to: number) => 1 - (1 - clamp((time - from) / (to - from), 0, 1)) ** 4;

const coreParts = ["core_0_rods", "core_1_infra", "core_2_data", "core_3_intelligence", "core_4_api", "core_5_interface"] as const;
const k27Parts = ["k27_body", "k27_eye", "k27_vane_l", "k27_vane_r", "k27_thruster", "k27_fin"] as const;

/** Heights of the layers in the closed model, and how much further apart they are when it is open. */
const REST = [0, 0.5, 1, 1.5, 2];
const APART = 0.42;
const RODS = 1.76;

type Pose = { at: [number, number, number]; turn: [number, number, number]; size: number };
/** The camera, the two machines, and the part of the camera's picture that the still shows. */
type Shot = {
  eye: [number, number, number];
  look: [number, number, number];
  frame: { width: number; height: number };
  cut: Box;
  core: Pose;
  k27: Pose;
  /** How far K27 lies below its place before it wakes up. */
  sleep: number;
};

export const shots: Record<Shape, Shot> = {
  wide: {
    eye: [0.15, 3.2, 13.6],
    look: [-0.35, 0.05, 0],
    frame: { width: 1600, height: 900 },
    cut: { left: 520, top: 155, width: 1000, height: 650 },
    core: { at: [2.35, -1.72, -1], turn: [0, 33, 0], size: 0.86 },
    k27: { at: [-0.35, 0.25, 2.6], turn: [4, 17, 7], size: 0.86 },
    sleep: 0.5,
  },
  tall: {
    eye: [0.15, 3.2, 13.6],
    look: [-0.35, 0.05, 0],
    frame: { width: 1600, height: 900 },
    cut: { left: 806, top: 142, width: 744, height: 690 },
    core: { at: [2.35, -1.72, -1], turn: [0, 33, 0], size: 0.86 },
    k27: { at: [0.98, -0.92, 2.6], turn: [4, 8, 7], size: 0.72 },
    sleep: 0.12,
  },
};

export async function loadHero(studio: Studio): Promise<StageScene> {
  const { suffix } = studio.level;
  const [coreModel, k27Model] = await Promise.all([loadModel(`core${suffix}`), loadModel(`k27${suffix}`)]);
  const { shared } = studio;

  const scene = new Scene();
  const camera = new PerspectiveCamera(23, 16 / 9, 0.1, 60);

  const key = new DirectionalLight("#fff", 0.5);
  key.position.set(-5, 6.5, 6);
  key.castShadow = studio.level.shadow;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 2;
  Object.assign(key.shadow.camera, { left: -4.5, right: 4.5, top: 4.5, bottom: -4.5, near: 1, far: 20 });
  scene.add(key);

  const core = new Group();
  const k27 = new Group();
  core.add(coreModel);
  k27.add(k27Model);
  scene.add(core, k27);

  const layers = rig(coreModel, coreParts);
  const body = rig(k27Model, k27Parts, { k27_eye: [-0.13, 0.05, 0.77], k27_vane_l: [-1.05, -0.06, -0.05], k27_vane_r: [1.05, -0.06, -0.05] });
  const stack = coreParts.slice(1).map((name) => layers[name]);

  smoothCorners(layers);
  smoothNormals(k27Model);
  // The white shell goes on under the dark caps, and would shine through the openings for the vanes.
  removeInside(k27Model, "ceramic_white", 0.9);
  const eyeRest = body.k27_eye.position.clone();

  // Materials: one volt light per part, so that each can be switched on by itself.
  const lights = new Map<string, Volt>();
  const screens: { material: MeshPhysicalMaterial; layer: number; strength: number }[] = [];
  const glass = studio.glass();
  for (const [name, part] of [...Object.entries(layers), ...Object.entries(body)]) {
    part.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      object.castShadow = object.receiveShadow = studio.level.shadow;
      const material = object.material as MeshPhysicalMaterial;
      if (material.name === "lime_light") {
        const light = studio.volt();
        object.material = light.material;
        object.castShadow = false;
        lights.set(name, light);
      } else if (material.name === "clear_glass") {
        object.material = glass;
        object.castShadow = false;
      } else {
        studio.withStudioLight(material);
        // Otherwise the inside of the shell shows through the openings for the vanes.
        if (material.name === "ceramic_white") material.side = FrontSide;
        for (const map of [material.map, material.normalMap, material.roughnessMap, material.emissiveMap]) if (map) map.anisotropy = 16;
        if (material.name === "board") screens.push({ material, layer: 2, strength: 4 });
        if (material.name === "interface") screens.push({ material, layer: 4, strength: 3 });
      }
    });
  }

  let shape: Shape = "wide";
  let time = 0;
  /** Where K27 looks: the eye is quick, the body follows. */
  const eye = { x: 0, y: 0 };
  const head = { x: 0, y: 0 };
  let rush = 0;
  let vane = 0;
  let last = { height: 0, turn: 0 };
  let blinkAt = OPENED + 1.5;
  let touch = { x: 0, y: 0, at: -100 };

  /** The Core closed, open, or on its way. */
  function moveCore(now: number, progress: number) {
    const gaps = [0, 1, 2, 3].map((i) => arrive(now, 0.7 + 0.17 * i, 1.65 + 0.17 * i));
    const open = gaps.reduce((sum, gap) => sum + gap) / 4;
    const { layerY, layerGlow, studioLevel, coreInverse, coreSeen } = shared;
    let height = 0;
    stack.forEach((layer, i) => {
      if (i) height += gaps[i - 1] * APART;
      layer.position.y = height;
      layerY.value[i] = REST[i] + height;
      layerGlow.value[i] = i ? ease(now, 0.75 + 0.17 * i, 1.2 + 0.17 * i) : ease(now, 0.1, 0.6);
    });
    layers.core_0_rods.scale.y = lerp(1, RODS, open);
    coreParts.slice(1).forEach((name, i) => {
      const light = lights.get(name);
      if (light) light.uniforms.power.value = i ? layerGlow.value[i] : 1;
    });
    const base = lights.get("core_1_infra")!.uniforms;
    base.run.value = ease(now, 0.1, 1.15);
    for (const { material, layer, strength } of screens) material.emissiveIntensity = strength * layerGlow.value[layer];
    studioLevel.value = lerp(0.2, 1, ease(now, 0.2, 1.7));
    key.intensity = 0.5 * studioLevel.value;

    const { at, turn, size } = shots[shape].core;
    core.position.set(...at);
    core.rotation.y = degToRad(turn[1] + 12 * progress);
    core.scale.setScalar(size);
    core.updateMatrixWorld(true);
    coreInverse.value.copy(core.matrixWorld).invert();
    coreSeen.value = 1;
    base.toPart.value.copy(coreInverse.value);
  }

  function moveK27(now: number, seconds: number, { pointer, progress, speed }: Input) {
    const { at, turn, size } = shots[shape].k27;
    const awake = arrive(now, 1.35, OPENED);
    // It starts to move by itself only after it has arrived, so the first live picture is the same as the still.
    const alive = ease(now, OPENED, OPENED + 1.5);

    const touched = now - touch.at;
    const wander = { x: Math.sin(now * 0.43) * 0.3 + Math.sin(now * 0.19) * 0.25, y: Math.sin(now * 0.31) * 0.16 };
    const goal = touched < 2 ? touch : (pointer ?? wander);
    eye.x = damp(eye.x, goal.x * alive, 9, seconds);
    eye.y = damp(eye.y, goal.y * alive, 9, seconds);
    head.x = damp(head.x, goal.x * alive, 3, seconds);
    head.y = damp(head.y, goal.y * alive, 3, seconds);
    rush = damp(rush, clamp(speed, -2.5, 2.5), 6, seconds);

    const hover = (Math.sin(now * 1.35) * 0.05 + Math.sin(now * 0.77) * 0.02) * alive;
    const hop = touched < 2 ? 0.26 * Math.sin(touched * 8) * Math.exp(-touched * 3.2) : 0;
    const height = at[1] + lerp(-shots[shape].sleep, 0, awake) + hover + hop + rush * 0.09 + progress * 0.3;
    const yaw = turn[1] + lerp(40, 0, awake) + head.x * 20;
    const pitch = turn[0] + lerp(20, 0, awake) + head.y * 11 + rush * 5 + progress * 10;
    k27.position.set(at[0], height, at[2]);
    k27.rotation.set(degToRad(pitch), degToRad(yaw), degToRad(turn[2] * lerp(0.2, 1, awake) + Math.sin(now * 0.9) * 0.9 * alive - head.x * 3));
    k27.scale.setScalar(size);

    // The eye runs ahead of the body.
    const [ahead, below] = [clamp(eye.x - head.x * 0.6, -1, 1), clamp(eye.y - head.y * 0.6, -1, 1)];
    body.k27_eye.position.x = eyeRest.x + ahead * 0.05;
    body.k27_eye.position.y = eyeRest.y - below * 0.035;
    body.k27_eye.rotation.set(degToRad(below * 7), degToRad(ahead * 9), 0);

    // The side vanes brake and steer, a little late.
    const rise = seconds ? (height - last.height) / seconds : 0;
    const swing = seconds ? (yaw - last.turn) / seconds : 0;
    last = { height, turn: yaw };
    vane = damp(vane, clamp(rise * 26, -24, 24), 7, seconds);
    const steer = clamp(swing * 0.22, -14, 14);
    const idle = Math.sin(now * 1.35 - 0.9) * 2.2 * alive;
    const folded = lerp(-16, 0, awake);
    body.k27_vane_l.rotation.x = degToRad(folded - vane + steer + idle);
    body.k27_vane_r.rotation.x = degToRad(folded - vane - steer + idle);

    if (now > blinkAt + 0.17) blinkAt = now + (Math.random() < 0.2 ? 0.12 : 2.4 + Math.random() * 3.6);
    const blink = now > blinkAt ? Math.sin((Math.PI * (now - blinkAt)) / 0.17) : 0;
    const wake = ease(now, 1.2, 1.5);
    k27.updateMatrixWorld(true);
    for (const name of k27Parts) {
      const light = lights.get(name);
      if (!light) continue;
      light.uniforms.power.value = name === "k27_eye" ? Math.min(1, wake * 4) : wake;
      if (name !== "k27_eye") continue;
      light.uniforms.lid.value = LID * wake * (1 - 0.97 * Math.max(0, blink));
      light.uniforms.toPart.value.copy(body.k27_eye.matrixWorld).invert();
    }
  }

  return {
    scene,
    camera,
    place(canvas, still, next) {
      shape = next;
      const { eye, look, frame, cut } = shots[shape];
      const zoom = still.width / cut.width;
      camera.aspect = frame.width / frame.height;
      camera.position.set(...eye);
      camera.lookAt(...look);
      camera.setViewOffset(frame.width * zoom, frame.height * zoom, cut.left * zoom - still.left, cut.top * zoom - still.top, canvas.width, canvas.height);
      camera.updateMatrixWorld();
    },
    enter(rested) {
      time = rested ? OPENED : 0;
      blinkAt = OPENED + 1.5;
    },
    update(input: Input) {
      const seconds = input.step / 1000;
      time += seconds;
      moveCore(time, input.progress);
      moveK27(time, seconds, input);
    },
    tap(x, y) {
      if (time < OPENED) return;
      touch = { x, y, at: time };
      blinkAt = time + 0.05;
    },
    leave() {
      shared.coreSeen.value = 0;
    },
    dispose() {
      glass.dispose();
      for (const { material } of lights.values()) material.dispose();
      key.dispose();
      releaseModel(`core${suffix}`);
      releaseModel(`k27${suffix}`);
    },
  };
}
