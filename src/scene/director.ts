import { addTask, wake } from "./loop";
import { levels, steps } from "./quality";
import { loadHero, shots } from "./scenes/hero";
import { createStudio, type Studio } from "./studio";
import type { Input, StageScene } from "./types";

/** Below this many frames a second the picture gets lighter. Phones that save battery run at 30. */
const ENOUGH = { high: 50, medium: 26 };
/** How long one measurement takes, in milliseconds. */
const MEASURE = 1500;

const inSight = (element: Element) => element.getClientRects().length > 0;
const findSlot = () => [...document.querySelectorAll<HTMLElement>("[data-scene]")].find(inSight);

/** Connects the page to the scene: its place, the scroll position, the pointer, and how much this device can do. */
export class Director {
  private slot: HTMLElement | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private studio: Studio | null = null;
  private stage: StageScene | null = null;
  private events = new AbortController();
  private sizes = new ResizeObserver(() => this.place());
  private phone = matchMedia("(max-width: 39.99rem)");
  private pointer: Input["pointer"] = null;
  private last = 0;
  private scrolled = scrollY;
  /** Where in the list of steps this device is. */
  private step: number;
  private suffix: string;
  private slow = { time: 0, frames: 0, rounds: 0 };
  private removeTask: () => void;

  /** Calls `giveUp` when this device cannot show live scenes after all. */
  constructor(
    level: keyof typeof levels,
    private giveUp: () => void
  ) {
    this.step = steps.findIndex((step) => step.level === level);
    // A lighter picture on the way down keeps the models that are already there.
    this.suffix = levels[level].suffix;
    const { signal } = this.events;
    addEventListener("scroll", () => this.wake(), { passive: true, signal });
    document.addEventListener("visibilitychange", () => this.wake(), { signal });
    matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", ({ matches }) => matches && giveUp(), { signal });
    if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
      addEventListener("pointermove", (event) => (this.pointer = this.towards(event)), { passive: true, signal });
      document.documentElement.addEventListener("pointerleave", () => (this.pointer = null), { signal });
    }
    this.removeTask = addTask(this.tick);
    this.refresh();
  }

  /** Looks at the page again, after a new page has opened. */
  refresh() {
    const slot = findSlot() ?? null;
    if (slot !== this.slot) {
      this.close();
      this.slot = slot;
      if (slot) this.open(slot, false);
    }
    this.wake();
  }

  dispose() {
    this.events.abort();
    this.removeTask();
    this.close();
    this.slot = null;
  }

  private async open(slot: HTMLElement, rested: boolean) {
    const canvas = document.createElement("canvas");
    canvas.className = "scene-canvas";
    let studio: Studio | null = null;
    let stage: StageScene | null = null;
    // Another page or another level may take over while the models load.
    const stale = () => this.slot !== slot || this.canvas !== canvas;
    this.canvas = canvas;
    try {
      studio = createStudio(canvas, { ...levels[steps[this.step].level], suffix: this.suffix });
      stage = await loadHero(studio);
      if (!stale()) {
        this.studio = studio;
        this.stage = stage;
        this.place();
        // Whoever has scrolled past the start does not need to see it.
        stage.enter(rested || scrollY > innerHeight / 3);
        stage.update({ step: 0, progress: 0, pointer: null, speed: 0 });
        await studio.renderer.compileAsync(stage.scene, stage.camera);
      }
      if (stale()) {
        stage.dispose();
        studio.dispose();
        return;
      }
      studio.render(stage.scene, stage.camera);
      this.clear(slot);
      slot.append(canvas);
      this.place();
      this.sizes.observe(slot);
      canvas.addEventListener("click", (event) => {
        const { x, y } = this.towards(event);
        stage?.tap(x, y);
      });
      canvas.addEventListener("webglcontextlost", () => this.canvas === canvas && this.giveUp());
      this.slow = { time: -MEASURE, frames: 0, rounds: 0 };
      this.last = 0;
      this.wake();
    } catch {
      // No WebGL, or a model could not be loaded.
      if (stale()) return;
      stage?.dispose();
      studio?.dispose();
      this.giveUp();
    }
  }

  private clear(slot: HTMLElement) {
    for (const canvas of slot.querySelectorAll(".scene-canvas")) canvas.remove();
  }

  /** Stops the scene. With `freeze`, its last picture stays until the next scene is ready. */
  private close(freeze = false) {
    this.sizes.disconnect();
    if (this.slot && !freeze) this.clear(this.slot);
    this.stage?.leave();
    this.stage?.dispose();
    this.studio?.dispose();
    this.stage = this.studio = this.canvas = null;
  }

  /** Lines the live picture up with the still below it. */
  private place() {
    const { slot, canvas, studio, stage } = this;
    if (!slot || !canvas || !studio || !stage || !inSight(slot)) return;
    const shape = this.phone.matches ? "tall" : "wide";
    const { cut } = shots[shape];
    const box = slot.getBoundingClientRect();
    // Before the canvas is on the page, its size is that of the slot.
    const area = canvas.isConnected ? canvas.getBoundingClientRect() : box;
    // The same as "object-fit: contain".
    const zoom = Math.min(box.width / cut.width, box.height / cut.height);
    const [width, height] = [cut.width * zoom, cut.height * zoom];
    const still = { left: box.left - area.left + (box.width - width) / 2, top: box.top - area.top + (box.height - height) / 2, width, height };
    studio.setSize(area.width, area.height, Math.min(devicePixelRatio, steps[this.step].ratio));
    stage.place(area, still, shape);
    if (canvas.isConnected) {
      stage.update({ ...this.input(0), step: 0 });
      studio.render(stage.scene, stage.camera);
    }
  }

  /** Where something on the screen is, seen from the middle of the scene: from -1 to 1. */
  private towards({ clientX, clientY }: MouseEvent) {
    const box = this.slot?.getBoundingClientRect();
    if (!box) return { x: 0, y: 0 };
    const limit = (n: number) => Math.max(-1, Math.min(1, n));
    return { x: limit((clientX - box.left - box.width * 0.35) / (innerWidth / 2)), y: limit((clientY - box.top - box.height / 2) / (innerHeight / 2)) };
  }

  private input(step: number): Input {
    const box = this.slot!.getBoundingClientRect();
    const speed = step ? ((scrollY - this.scrolled) / innerHeight / step) * 1000 : 0;
    this.scrolled = scrollY;
    return { step, progress: Math.max(0, Math.min(1, -box.top / box.height)), pointer: this.pointer, speed };
  }

  private wake() {
    if (document.hidden) this.last = 0;
    else wake();
  }

  /** Draws while the scene is on the screen. */
  private tick = (now: number) => {
    const { slot, canvas, studio, stage } = this;
    if (!slot || !studio || !stage || !canvas?.isConnected || document.hidden) return false;
    const { top, bottom } = canvas.getBoundingClientRect();
    if (!inSight(slot) || bottom < 0 || top > innerHeight) {
      this.last = 0;
      return false;
    }
    const passed = this.last ? now - this.last : 0;
    this.last = now;
    stage.update(this.input(passed ? Math.min(passed, 100) : 16));
    studio.render(stage.scene, stage.camera);
    this.measure(passed);
    return true;
  };

  /** Makes the picture lighter if two measurements in a row are too slow. */
  private measure(passed: number) {
    const { slow, slot } = this;
    // A long pause is another tab or a busy page, not a slow picture.
    if (!passed || passed > 250) return;
    slow.time += passed;
    if (slow.time <= 0) return;
    slow.frames++;
    if (slow.time < MEASURE) return;
    const rate = (slow.frames * 1000) / slow.time;
    this.slow = { time: 0, frames: 0, rounds: rate < ENOUGH[steps[this.step].level] ? slow.rounds + 1 : 0 };
    if (this.slow.rounds < 2) return;
    this.slow = { time: -MEASURE / 3, frames: 0, rounds: 0 };
    const { level, ratio } = steps[this.step];
    // Skip the steps that would change nothing on this screen.
    const next = steps.findIndex((step, i) => i > this.step && (step.level !== level || Math.min(step.ratio, devicePixelRatio) < Math.min(ratio, devicePixelRatio)));
    if (next < 0) return this.giveUp();
    this.step = next;
    if (steps[next].level === level) return this.place();
    this.close(true);
    if (slot) this.open(slot, true);
  }
}
