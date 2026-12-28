import {
  BoxGeometry,
  CapsuleGeometry,
  CatmullRomCurve3,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshPhysicalMaterial,
  Object3D,
  type PointLight,
  Quaternion,
  Vector3,
} from "three";

import { loadModel, releaseModel, rig } from "../assets";
import { clamp, degToRad, ease, lerp } from "../ease";
import type { Studio } from "../studio";
import { dress } from "./dress";

/** An object that stands for one project. */
export type ProjectObject = {
  group: Group;
  /** `open` goes from 0 (still in the cartridge) to 1 (fully there). `look` is where the visitor looks from. */
  update(now: number, open: number, look: { x: number; y: number }): void;
  dispose(): void;
};

/** The large sides of these objects would turn green next to the Core. */
const noVolt = { rim: { value: 0 }, coreSeen: { value: 0 } };

const hide = (part: Object3D) => part.traverse((object) => (object.visible = false));

/** Immarsify: a phone-sized frame with a furnished room behind it. */
async function loadPortal(studio: Studio, lamp: PointLight): Promise<ProjectObject> {
  const model = await loadModel("portal");
  const parts = rig(model, ["portal_frame", "portal_room", "portal_furniture", "portal_lamp"]);
  const { lights, dispose } = dress(studio, parts, noVolt);
  const bulbs: MeshPhysicalMaterial[] = [];
  parts.portal_lamp.traverse((object) => {
    if (object instanceof Mesh && object.material.name === "PaletteMaterial004") bulbs.push(object.material);
  });
  const group = new Group();
  group.add(model);
  return {
    group,
    update(now, open, look) {
      const on = ease(open, 0.55, 0.9);
      lamp.intensity = on * 5;
      for (const bulb of bulbs) bulb.emissiveIntensity = on * 4;
      for (const { uniforms } of lights.values()) uniforms.power.value = ease(open, 0.2, 0.6);
      // The room turns against the look, so it feels deeper than its frame.
      group.rotation.set(
        degToRad(look.y * 7 + Math.sin(now * 0.5) * 0.8),
        degToRad(-15 + look.x * 16 + Math.sin(now * 0.37) * 2.5),
        0,
      );
      group.updateMatrixWorld();
      group.localToWorld(lamp.position.set(0.3, 0.5, -0.9));
    },
    dispose() {
      dispose();
      releaseModel("portal");
    },
  };
}

/** The ways through the EventFlow model, from design/3d/build.py with Y and Z turned. */
const services = [1.15, 0, -1.15];
const waysIn = services.map((y) => [
  new Vector3(-1.35, 0.05, -y * 0.18),
  new Vector3(-0.9, 0.17, -y * 0.55),
  new Vector3(-0.4, 0.05, -y),
]);
const waysOut = [
  [new Vector3(0.4, 0.05, 1.15), new Vector3(1, 0.21, 0.75), new Vector3(1.4, 0.05, 0.2)],
  [new Vector3(0.4, 0.05, 0), new Vector3(0.9, 0.19, 0), new Vector3(1.35, 0.05, 0)],
];
/** Which service each way in leads to, and the two services that send notifications. */
const names = ["flow_auth", "flow_events", "flow_tickets"] as const;

/** EventFlow: capsules travel from the gateway to the services, and on to the notifications. */
async function loadFlow(studio: Studio): Promise<ProjectObject> {
  const model = await loadModel("flow");
  const parts = rig(model, ["flow_gateway", ...names, "flow_notify", "flow_tubes", "flow_capsules", "flow_base"]);
  const { lights, dispose } = dress(studio, parts);
  // The model has its capsules in one piece, so they cannot travel. These can.
  hide(parts.flow_capsules);
  const curves = [...waysIn, ...waysOut].map((points) => new CatmullRomCurve3(points));
  const shape = new CapsuleGeometry(0.055, 0.09, 6, 16).rotateZ(Math.PI / 2);
  const volt = studio.volt();
  const capsules = new InstancedMesh(shape, volt.material, 5);
  capsules.frustumCulled = false;
  const group = new Group();
  const tilt = new Group();
  tilt.add(model, capsules);
  group.add(tilt);

  const [matrix, turn, size, x] = [new Matrix4(), new Quaternion(), new Vector3(), new Vector3(1, 0, 0)];
  /** The glow of a block just after a capsule has arrived. */
  const after = (phase: number, arrival: number) => {
    const passed = (phase - arrival + 1) % 1;
    return 0.12 + 0.88 * Math.exp(-passed * 7) * Math.min(1, passed * 40);
  };
  return {
    group,
    update(now, open, look) {
      const live = ease(open, 0.5, 1);
      // One round takes three seconds. The services get theirs one after another.
      const phase = (now / 3) % 1;
      curves.forEach((curve, i) => {
        const start = i < 3 ? 0.04 + i * 0.09 : 0.5 + (i - 3) * 0.1;
        const t = (phase - start) / 0.26;
        const there = t > 0 && t < 1 ? live * Math.min(1, t * 8, (1 - t) * 8) : 0;
        const way = clamp(t, 0, 1);
        turn.setFromUnitVectors(x, curve.getTangent(way));
        capsules.setMatrixAt(i, matrix.compose(curve.getPoint(way), turn, size.setScalar(Math.max(there, 0.0001))));
      });
      capsules.instanceMatrix.needsUpdate = true;
      const glow = (part: string, power: number) => {
        const light = lights.get(part);
        if (light) light.uniforms.power.value = power * live;
      };
      glow("flow_gateway", after(phase, 0));
      names.forEach((name, i) => glow(name, after(phase, 0.3 + i * 0.09)));
      glow("flow_notify", Math.max(after(phase, 0.76), after(phase, 0.86)));
      tilt.rotation.x = degToRad(24 + look.y * 6);
      group.rotation.y = degToRad(-24 + look.x * 12 + Math.sin(now * 0.3) * 3);
    },
    dispose() {
      shape.dispose();
      volt.material.dispose();
      capsules.dispose();
      dispose();
      releaseModel("flow");
    },
  };
}

const CUBES = 40;
const LIT = 5;

/** AI PDF Chatbot: the pages fan out and shed small cubes. A few light up and come back as the marked answer. */
async function loadPdf(studio: Studio): Promise<ProjectObject> {
  const model = await loadModel("pdf");
  const sheets = [1, 2, 3, 4, 5, 6].map((n) => `pdf_sheet_${n}`);
  const parts = rig(model, [...sheets, "pdf_cubes", "pdf_cubes_lit"]);
  const { lights, clear, dispose } = dress(studio, parts);
  // As with the capsules: the model has all cubes in one piece.
  hide(parts.pdf_cubes);
  hide(parts.pdf_cubes_lit);
  const shape = new BoxGeometry(0.12, 0.12, 0.12);
  const volt = studio.volt();
  const plain = new InstancedMesh(shape, clear.material, CUBES);
  const lit = new InstancedMesh(shape, volt.material, LIT);
  plain.frustumCulled = lit.frustumCulled = false;
  const group = new Group();
  const middle = new Group();
  middle.position.set(-0.35, 0, 0.3);
  middle.add(model, plain, lit);
  group.add(middle);

  // The same places on every visit.
  const random = (i: number, k: number) => (Math.abs(Math.sin(i * 127.1 + k * 311.7)) * 43758.5453) % 1;
  const spots = Array.from({ length: CUBES + LIT }, (_, i) => {
    const far = random(i, 1) ** 0.7;
    return {
      from: new Vector3(-0.5 + random(i, 2) * 0.5, (random(i, 3) - 0.5) * 1.9, -random(i, 4) * 1.1),
      to: new Vector3(0.55 + far * 1.75, (random(i, 5) - 0.5) * 2.1 * (1 - far * 0.35), (random(i, 6) - 0.5) * 1.3),
      size: 1.1 - far * 0.55,
      delay: random(i, 7) * 0.45,
    };
  });
  const answer = new Vector3(-0.86, 0.06, 0.1);
  const [matrix, turn, size, at, axis] = [
    new Matrix4(),
    new Quaternion(),
    new Vector3(),
    new Vector3(),
    new Vector3(0.4, 1, 0.3).normalize(),
  ];
  return {
    group,
    update(now, open, look) {
      sheets.forEach((name, i) => {
        parts[name].rotation.y = degToRad(ease(open, 0.15, 0.75) * i * -5);
        parts[name].position.x = ease(open, 0.15, 0.75) * i * 0.05;
      });
      // One question and its answer take five seconds.
      const phase = (now / 5) % 1;
      const back = ease(phase, 0.35, 0.72);
      spots.forEach(({ from, to, size: large, delay }, i) => {
        const out = ease(open, 0.3 + delay * 0.6, 0.72 + delay * 0.6);
        at.lerpVectors(from, to, out);
        at.y += Math.sin(now * 0.8 + i) * 0.04 * out;
        let scale = large * out;
        const isLit = i >= CUBES;
        if (isLit) {
          at.lerp(answer, back);
          at.z += Math.sin(back * Math.PI) * 0.5;
          scale *= lerp(1.1, 0.35, back) * (1 - ease(phase, 0.7, 0.76)) + ease(phase, 0.93, 1) * 1.1;
          if (phase > 0.85) at.copy(to);
        }
        turn.setFromAxisAngle(axis, now * 0.35 + i);
        matrix.compose(at, turn, size.setScalar(Math.max(scale, 0.0001)));
        if (isLit) lit.setMatrixAt(i - CUBES, matrix);
        else plain.setMatrixAt(i, matrix);
      });
      plain.instanceMatrix.needsUpdate = lit.instanceMatrix.needsUpdate = true;
      const mark = lights.get("pdf_sheet_1");
      if (mark)
        mark.uniforms.power.value =
          ease(open, 0.5, 0.9) * (0.15 + 0.85 * Math.max(ease(phase, 0.66, 0.76), 1 - ease(phase, 0.02, 0.22)));
      clear.uniforms.strength.value = 0.6;
      group.rotation.set(degToRad(look.y * 6), degToRad(20 + look.x * 12 + Math.sin(now * 0.3) * 2), 0);
    },
    dispose() {
      shape.dispose();
      volt.material.dispose();
      plain.dispose();
      lit.dispose();
      dispose();
      releaseModel("pdf");
    },
  };
}

/** AI-Powered Interview Analysis: a lens that turns, opens and listens. */
async function loadLens(studio: Studio): Promise<ProjectObject> {
  const model = await loadModel("lens");
  const parts = rig(model, ["lens_barrel", "lens_ring_a", "lens_ring_b", "lens_ring_c", "lens_iris", "lens_wave", "lens_glass"]);
  const { lights, dispose } = dress(studio, parts, noVolt);
  const voice = lights.get("lens_wave");
  const group = new Group();
  group.add(model);
  return {
    group,
    update(now, open, look) {
      const turn = ease(open, 0.1, 1);
      parts.lens_ring_a.rotation.z = turn * 1.4 + now * 0.12;
      parts.lens_ring_b.rotation.z = -turn * 2 - now * 0.2;
      parts.lens_ring_c.rotation.z = turn * 1.1 + now * 0.16;
      parts.lens_iris.rotation.z = turn * 1.2;
      // The blades leave the middle free when they grow outwards.
      const wide = ease(open, 0.4, 0.95);
      parts.lens_iris.scale.set(lerp(0.72, 1.32, wide), lerp(0.72, 1.32, wide), 1);
      if (voice) {
        voice.uniforms.wave.value = ease(open, 0.5, 1);
        voice.uniforms.time.value = now;
      }
      group.rotation.set(degToRad(look.y * 8), degToRad(-20 + look.x * 16 + Math.sin(now * 0.4) * 3), 0);
      group.updateMatrixWorld(true);
      if (voice) voice.uniforms.toPart.value.copy(parts.lens_wave.matrixWorld).invert();
    },
    dispose() {
      dispose();
      releaseModel("lens");
    },
  };
}

/** The object of each project, by its slug, and how large it is next to its cartridge. */
export const projectObjects: Record<
  string,
  { load: (studio: Studio, lamp: PointLight) => Promise<ProjectObject>; size: number; rise: number }
> = {
  immarsify: { load: loadPortal, size: 0.66, rise: 0.52 },
  eventflow: { load: loadFlow, size: 0.66, rise: 0.3 },
  "ai-pdf-chatbot": { load: loadPdf, size: 0.86, rise: 0.45 },
  "ai-interview-analysis": { load: loadLens, size: 0.66, rise: 0.5 },
};
