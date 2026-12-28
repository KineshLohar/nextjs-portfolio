import { addTask, wake } from "./loop";
import { levels, steps } from "./quality";
import { clamp, damp } from "./ease";
import { loadStory } from "./scenes/story";
import { createStudio, type Studio } from "./studio";
import type { Input, LoadScene, Point, StageScene } from "./types";

const scenes: Record<string, LoadScene> = { story: loadStory };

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
  private wide = matchMedia("(min-width: 64rem)");
  private pointer: MouseEvent | null = null;
  /** The texts of the page, and the scroll positions between which each is being read. */
  private beats: HTMLElement[] = [];
  private stops: [number, number][] = [];
  private at: number | null = null;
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
    private giveUp: () => void,
  ) {
    this.step = steps.findIndex((step) => step.level === level);
    // A lighter picture on the way down keeps the models that are already there.
    this.suffix = levels[level].suffix;
    const { signal } = this.events;
    addEventListener("scroll", () => this.wake(), { passive: true, signal });
    document.addEventListener("visibilitychange", () => this.wake(), { signal });
    matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", ({ matches }) => matches && giveUp(), { signal });
    if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
      addEventListener("pointermove", (event) => (this.pointer = event), { passive: true, signal });
      document.documentElement.addEventListener("pointerleave", () => (this.pointer = null), { signal });
    }
    // The texts lie over the scene, so the page itself listens for touches of the scene.
    document.addEventListener(
      "click",
      (event) => {
        const { target } = event;
        if (
          !(target instanceof Element) ||
          !this.slot?.parentElement?.contains(target) ||
          target.closest("a, button, input, textarea, label, summary")
        )
          return;
        const { height } = this.slot.getBoundingClientRect();
        const at = this.onCanvas(event);
        if (at.y > 0 && at.y < height) this.stage?.tap(at);
      },
      { signal },
    );
    // On a very low screen the page shows stills.
    matchMedia("(min-height: 30rem)").addEventListener("change", () => this.refresh(), { signal });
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
      this.beats = [...document.querySelectorAll<HTMLElement>("[data-beat]")];
      stage = await scenes[slot.dataset.scene!](studio, this.beats);
      if (!stale()) {
        this.studio = studio;
        this.stage = stage;
        this.place();
        // Whoever has scrolled past the start does not need to see it.
        stage.enter(rested || scrollY > innerHeight / 3);
        stage.update(this.input(0));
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
      // The texts move when a font arrives, a layer opens or an error appears.
      this.sizes.observe(slot.parentElement!);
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
    this.at = null;
  }

  /** Lines the live picture up with the still, and finds the texts. */
  private place() {
    const { slot, canvas, studio, stage } = this;
    if (!slot || !canvas || !studio || !stage || !inSight(slot)) return;
    const beside = this.wide.matches;
    // Where the slot is before it sticks to the top of the screen.
    slot.style.position = "relative";
    const area = slot.getBoundingClientRect();
    slot.style.position = "";
    const still = document.querySelector("[data-fit]")!.getBoundingClientRect();
    studio.setSize(area.width, area.height, Math.min(devicePixelRatio, steps[this.step].ratio));
    stage.fit(
      area,
      { left: still.left - area.left, top: still.top - area.top, width: still.width, height: still.height },
      { phone: this.phone.matches, beside },
    );

    // A text is read in the part of the screen that the scene leaves free.
    const top = beside ? 0 : area.height;
    const free = innerHeight - top;
    const end = document.documentElement.scrollHeight - innerHeight;
    let last = 0;
    this.stops = this.beats.map((beat, i) => {
      // The first text leaves before anything passes over it. On phones, its picture first scrolls up to its place.
      if (!i) return [0, (last = beside ? free * 0.2 : area.top + scrollY)];
      const box = beat.getBoundingClientRect();
      const first = box.top + scrollY - top;
      const centre = first + box.height / 2 - free / 2;
      const from = Math.min(centre, first - free * 0.15) - free * 0.2;
      const to = Math.max(centre, first + box.height - free * 0.85) + free * 0.2;
      const stop: [number, number] = [clamp(from, last + 1, Math.max(last + 1, end - 1)), 0];
      stop[1] = last = clamp(to, stop[0], Math.max(stop[0], end));
      return stop;
    });
    if (canvas.isConnected) {
      stage.update(this.input(0));
      studio.render(stage.scene, stage.camera);
    }
  }

  /** Where the visitor is on one long line: every text takes one step, and every way to the next one too. */
  private reading() {
    const { stops } = this;
    const next = stops.findIndex(([from]) => from > scrollY);
    const now = next < 0 ? stops.length - 1 : Math.max(0, next - 1);
    const [from, to] = stops[now];
    if (scrollY <= to || next < 0) return now * 2 + (to > from ? clamp((scrollY - from) / (to - from), 0, 1) : 0);
    return now * 2 + 1 + (scrollY - to) / (stops[next][0] - to);
  }

  private onCanvas({ clientX, clientY }: MouseEvent): Point {
    const box = this.slot!.getBoundingClientRect();
    return { x: clientX - box.left, y: clientY - box.top };
  }

  private input(step: number): Input {
    const speed = step ? ((scrollY - this.scrolled) / innerHeight / step) * 1000 : 0;
    this.scrolled = scrollY;
    const goal = this.reading();
    // Takes the edge off a jump, but does not play the whole story for it.
    const near = step > 0 && this.at !== null && Math.abs(goal - this.at) < 3;
    this.at = near ? damp(this.at!, goal, 14, step / 1000) : goal;
    if (Math.abs(this.at - goal) < 0.0005) this.at = goal;
    const text = Math.floor(this.at / 2);
    const rest = this.at - text * 2;
    return {
      step,
      place: text + Math.max(0, rest - 1),
      read: Math.min(1, rest),
      pointer: this.pointer && this.onCanvas(this.pointer),
      speed,
    };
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
    const next = steps.findIndex(
      (step, i) =>
        i > this.step && (step.level !== level || Math.min(step.ratio, devicePixelRatio) < Math.min(ratio, devicePixelRatio)),
    );
    if (next < 0) return this.giveUp();
    this.step = next;
    if (steps[next].level === level) return this.place();
    this.close(true);
    if (slot) this.open(slot, true);
  }
}
