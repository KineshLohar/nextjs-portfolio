import { MathUtils } from "three";

export const { clamp, damp, degToRad, lerp } = MathUtils;

/** From 0 to 1 between two values: starts softly, ends very softly. */
export function ease(value: number, from: number, to: number) {
  const t = clamp((value - from) / (to - from), 0, 1);
  return t * t * t * (t * (t * 6 - 15) + 10);
}

/** The same, but quick at the start. */
export const arrive = (value: number, from: number, to: number) => 1 - (1 - clamp((value - from) / (to - from), 0, 1)) ** 4;

export type Vec = [number, number, number];
export const mix = (a: Vec, b: Vec, t: number): Vec => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
