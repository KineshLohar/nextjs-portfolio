import { Group, Matrix4, Vector3 } from "three";

import { loadModel, releaseModel, removeInside, rig, smoothNormals } from "../assets";
import { clamp, damp, degToRad, ease, lerp, type Vec } from "../ease";
import type { Studio } from "../studio";
import { dress } from "./dress";

const parts = ["k27_body", "k27_eye", "k27_vane_l", "k27_vane_r", "k27_thruster", "k27_fin"] as const;
const EYE: Vec = [-0.13, 0.05, 0.77];
/** Half the height of the eye, and the radius of the hole when the camera flies through it. */
const LID = 0.36;
const HOLE = 0.19;

type Point = { x: number; y: number };
export type K27State = {
  at: Vec;
  /** Down, to the side, and tilted, in degrees. */
  turn: Vec;
  size: number;
  /** From asleep (0) to awake (1). */
  awake: number;
  /** The light of the eye. */
  eye: number;
  /** How much it moves by itself: hovering, looking around, following. */
  alive: number;
  /** How far its eye has opened for the camera. */
  open: number;
  /** Where it looks when there is no pointer. */
  look: Point | null;
};

export async function loadK27(studio: Studio) {
  const name = `k27${studio.level.suffix}`;
  const model = await loadModel(name);
  const group = new Group();
  group.add(model);
  const body = rig(model, parts, { k27_eye: EYE, k27_vane_l: [-1.05, -0.06, -0.05], k27_vane_r: [1.05, -0.06, -0.05] });
  smoothNormals(model);
  // The white shell goes on under the dark caps, and would shine through the openings for the vanes.
  removeInside(model, "ceramic_white", 0.9);
  const opening = { toEye: { value: new Matrix4() }, opening: { value: 0 }, lightsMoved: { value: new Vector3() } };
  const { lights, dispose } = dress(studio, body, opening);
  const rest = body.k27_eye.position.clone();

  /** Where K27 looks: the eye is quick, the body follows. */
  const eye = { x: 0, y: 0 };
  const head = { x: 0, y: 0 };
  let rush = 0;
  let vane = 0;
  let last = { height: 0, turn: 0 };
  let blinkAt = 3.7;
  let touch = { x: 0, y: 0, at: -100 };

  return {
    group,
    /** Looks at a point, with a small jump. */
    poke({ x, y }: Point, now: number) {
      touch = { x, y, at: now };
      blinkAt = now + 0.05;
    },
    update(now: number, seconds: number, state: K27State, pointer: Point | null, speed: number) {
      const { at, turn, size, awake, alive } = state;
      const touched = now - touch.at;
      const wander = { x: Math.sin(now * 0.43) * 0.3 + Math.sin(now * 0.19) * 0.25, y: Math.sin(now * 0.31) * 0.16 };
      const look = state.look ? { x: state.look.x + wander.x * 0.25, y: state.look.y + wander.y * 0.25 } : wander;
      const goal = touched < 2 ? touch : (pointer ?? look);
      eye.x = damp(eye.x, goal.x * alive, 9, seconds);
      eye.y = damp(eye.y, goal.y * alive, 9, seconds);
      head.x = damp(head.x, goal.x * alive, 3, seconds);
      head.y = damp(head.y, goal.y * alive, 3, seconds);
      rush = damp(rush, clamp(speed, -2.5, 2.5) * alive, 6, seconds);

      const hover = (Math.sin(now * 1.35) * 0.05 + Math.sin(now * 0.77) * 0.02) * alive;
      const hop = touched < 2 ? 0.26 * Math.sin(touched * 8) * Math.exp(-touched * 3.2) : 0;
      const height = at[1] + (hover + hop + rush * 0.09) * (size / 0.86);
      const yaw = turn[1] + head.x * 20;
      group.position.set(at[0], height, at[2]);
      group.rotation.set(
        degToRad(turn[0] + head.y * 11 + rush * 5),
        degToRad(yaw),
        degToRad(turn[2] + Math.sin(now * 0.9) * 0.9 * alive - head.x * 3),
      );
      group.scale.setScalar(size);
      // On its way to the camera, K27 takes its light along.
      opening.lightsMoved.value.set(at[0] + 0.3, at[1] - 0.2, at[2] - 3).multiplyScalar(clamp((at[2] - 3) / 2, 0, 1));

      // The eye runs ahead of the body.
      const [ahead, below] = [clamp(eye.x - head.x * 0.6, -1, 1), clamp(eye.y - head.y * 0.6, -1, 1)];
      body.k27_eye.position.x = rest.x + ahead * 0.05;
      body.k27_eye.position.y = rest.y - below * 0.035;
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
      const blink = now > blinkAt && !state.open ? Math.sin((Math.PI * (now - blinkAt)) / 0.17) : 0;
      group.updateMatrixWorld(true);
      opening.toEye.value.copy(body.k27_eye.matrixWorld).invert();
      opening.opening.value = HOLE * state.open;
      for (const [part, { uniforms }] of lights) {
        uniforms.power.value = part === "k27_eye" ? Math.min(1, state.eye * 4) : state.eye;
        if (part !== "k27_eye") continue;
        uniforms.lid.value = LID * state.eye * (1 - 0.97 * Math.max(0, blink));
        uniforms.toPart.value.copy(opening.toEye.value);
        uniforms.inner.value = HOLE * state.open;
        // Close up, only a thin part of the ring keeps its light, or it would flood the page.
        uniforms.outer.value = state.open
          ? lerp(lerp(0.34, 0.2, Math.min(1, state.open * 2.2)), HOLE + 0.005, ease(state.open, 0.45, 0.9))
          : 100;
      }
    },
    /** Where the group has to be for the eye to be at a point, turned like this. */
    withEyeAt(point: Vector3, turn: Vec, size: number): Vec {
      const eye = new Vector3(...EYE).multiplyScalar(size);
      eye.applyEuler(group.rotation.clone().set(degToRad(turn[0]), degToRad(turn[1]), degToRad(turn[2])));
      return point.clone().sub(eye).toArray();
    },
    dispose() {
      dispose();
      releaseModel(name);
    },
  };
}
