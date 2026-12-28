import type { PerspectiveCamera, Scene } from "three";

export type Box = { left: number; top: number; width: number; height: number };
export type Shape = "wide" | "tall";

export type Input = {
  /** Milliseconds since the last frame. */
  step: number;
  /** How far the page has scrolled past the scene, from 0 to 1. */
  progress: number;
  /** Where to look, from -1 to 1 in both directions, or null. */
  pointer: { x: number; y: number } | null;
  /** Scroll speed in screens per second. */
  speed: number;
};

/** Every scene has the same shape. The function that loads it returns this. */
export type StageScene = {
  scene: Scene;
  camera: PerspectiveCamera;
  /** Lines the picture up with the still: `still` is its place on the canvas. */
  place(canvas: { width: number; height: number }, still: Box, shape: Shape): void;
  /** Plays the opening move. With `rested`, it goes straight to the end. */
  enter(rested?: boolean): void;
  update(input: Input): void;
  /** The visitor touched the scene. */
  tap(x: number, y: number): void;
  leave(): void;
  dispose(): void;
};
