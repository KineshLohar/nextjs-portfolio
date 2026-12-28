import type { PerspectiveCamera, Scene } from "three";

import type { Studio } from "./studio";

export type Box = { left: number; top: number; width: number; height: number };
/** How the scene is composed. */
export type Shape = {
  /** A phone. The hero is taller there. */
  phone: boolean;
  /** The scene is beside the text. Otherwise it is above it. */
  beside: boolean;
};
export type Point = { x: number; y: number };

export type Input = {
  /** Milliseconds since the last frame. */
  step: number;
  /**
   * Where the visitor is in the story. A whole number means that the text with this number is being read.
   * Everything between two numbers is the way from one to the next.
   */
  place: number;
  /** How far the visitor has read the current text, from 0 to 1. */
  read: number;
  /** Where the pointer is on the canvas, in pixels, or null. */
  pointer: Point | null;
  /** Scroll speed in screens per second. */
  speed: number;
};

/** Every scene has the same shape. The function that loads it returns this. */
export type StageScene = {
  scene: Scene;
  camera: PerspectiveCamera;
  /** `still` is the place of the still picture on the canvas. The first view lines up with it. */
  fit(canvas: { width: number; height: number }, still: Box, shape: Shape): void;
  /** Plays the opening move. With `rested`, it goes straight to the end. */
  enter(rested?: boolean): void;
  update(input: Input): void;
  /** The visitor touched the scene here, in pixels. */
  tap(at: Point): void;
  leave(): void;
  dispose(): void;
};

/** Loads a scene for the texts of a page, in their order. */
export type LoadScene = (studio: Studio, beats: HTMLElement[]) => Promise<StageScene>;

/** What the contact form tells the scene. `field` is the id of the first wrong field. */
export type ContactNews = { status: "sent" } | { status: "error"; field: string };
export const CONTACT_NEWS = "contact-news";
