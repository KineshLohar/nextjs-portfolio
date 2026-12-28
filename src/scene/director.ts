import { layers } from "@/content/skills";
import { light, type Model } from "./model";
import { at, mix, type Shape, shotFor, type Shot, type Stop, wayTo } from "./shots";
import { type Rect, Stage, type View } from "./stage";

/** The most points in one picture. */
const DESKTOP_POINTS = 45_000;
const PHONE_POINTS = 15_000;
/** Below this many frames a second for two seconds, the scene gets lighter. Phones that save battery run at 30. */
const SLOW = 26;

const clamp = (n: number, low = 0, high = 1) => Math.min(high, Math.max(low, n));
const smooth = (t: number) => t * t * (3 - 2 * t);

/** One place where the camera rests, and the scroll positions between which it stays there. */
type Rest = { slot: HTMLElement; stop: Stop; index: number; count: number; from: number; to: number };

/** Follows the page: it finds the slots, works out where the camera should be, and draws only when that changes. */
export class Director {
  private stage: Stage;
  private rests: Rest[] = [];
  /** What was drawn last for each slot. On large screens there is one entry for the whole page. */
  private drawn = new Map<HTMLElement | null, number[]>();
  private wide = matchMedia("(min-width: 64rem)");
  private reduced = matchMedia("(prefers-reduced-motion: reduce)");
  private events = new AbortController();
  private sizes = new ResizeObserver(() => this.refresh());
  private frame = 0;
  private last = 0;
  private live = false;
  private settle = 0;
  private torch = { x: 0, y: 0, z: 0 };
  private pointer = { x: 0, y: 0, on: 0 };
  private lite = false;
  private moving = false;
  private painted = false;
  private slow = { time: 0, frames: 0 };

  constructor(
    private canvas: HTMLCanvasElement,
    model: Model
  ) {
    this.stage = new Stage(canvas, model);
    const { signal } = this.events;
    const wake = () => this.wake();

    addEventListener("scroll", wake, { passive: true, signal });
    addEventListener("resize", () => this.refresh(), { signal });
    document.addEventListener("visibilitychange", wake, { signal });
    // Opening a layer in the plant room. The event does not bubble.
    document.addEventListener("toggle", wake, { capture: true, signal });
    if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
      addEventListener(
        "pointermove",
        (event) => {
          this.pointer = { x: event.clientX, y: event.clientY, on: 1 };
          wake();
        },
        { passive: true, signal }
      );
    }
    this.reduced.addEventListener("change", () => this.reduced.matches && this.dispose(), { signal });
    canvas.addEventListener("webglcontextlost", () => this.dispose(), { signal });
    this.sizes.observe(document.body);

    this.stage.ready().then(() => {
      if (signal.aborted) return;
      this.live = true;
      this.refresh();
    });
  }

  /** Reads the page again, after a new page or a new size. */
  refresh() {
    if (!this.live) return;
    const { clientWidth } = document.documentElement;
    const height = this.canvas.clientHeight;
    this.stage.setSize(clientWidth, height, this.lite ? 1 : Math.min(devicePixelRatio, this.wide.matches ? 2 : 1.5));
    this.stage.setBudget((this.wide.matches ? DESKTOP_POINTS : PHONE_POINTS) / (this.lite ? 2 : 1));

    // Next.js keeps earlier pages in the document, hidden.
    const slots = [...document.querySelectorAll<HTMLElement>("[data-stop]")].filter((slot) => slot.getClientRects().length);
    this.rests = slots.flatMap((slot): Rest[] => {
      const stop = slot.dataset.stop as Stop;
      const home = slot.parentElement!;
      const landings = [...home.querySelectorAll("[data-landing]")];
      const box = home.getBoundingClientRect();
      const top = box.top + scrollY;
      const spare = box.height - innerHeight;
      const from = spare > 0 ? top : top + spare / 2;
      const to = Math.max(from, top + spare);
      if (landings.length < 2) return [{ slot, stop, index: Number(slot.dataset.index), count: 1, from, to }];

      // The camera turns while the entries are read: from the top of the section until the last one is in the middle.
      const last = landings[landings.length - 1].getBoundingClientRect();
      const end = clamp(last.top + scrollY + last.height / 2 - innerHeight / 2, from + 1, Math.max(from + 1, to));
      return landings.map((_, i) => {
        const place = from + ((end - from) * i) / (landings.length - 1);
        return { slot, stop, index: i, count: landings.length, from: place, to: i === landings.length - 1 ? to : place };
      });
    });
    if (!slots.length) {
      // This page has no view of the building.
      this.drawn.clear();
      this.show(false);
      return;
    }
    for (const key of this.drawn.keys()) if (key ? !slots.includes(key) || this.wide.matches : !this.wide.matches) this.drawn.delete(key);
    this.wake();
  }

  dispose() {
    this.events.abort();
    this.sizes.disconnect();
    cancelAnimationFrame(this.frame);
    this.show(false);
    this.live = false;
    this.stage.dispose();
  }

  private wake() {
    if (!this.live || document.hidden) this.last = 0;
    else if (!this.frame) this.frame = requestAnimationFrame(this.tick);
  }

  private tick = (now: number) => {
    this.frame = 0;
    if (document.hidden) return;
    const passed = this.last ? now - this.last : 0;
    const step = passed ? Math.min(passed, 100) : 16;
    const views = this.wide.matches ? this.onePicture(step) : this.windows(step);

    if (views.length) this.show(true);
    const outside = views.some((view) => view.shot[at.zones] > 0.9);
    const settling = this.settle < 1;
    if (settling) this.settle = scrollY > innerHeight / 2 ? 1 : Math.min(1, this.settle + step / 1500);

    const { torch, pointer } = this;
    const pull = 1 - Math.exp(-step / 90);
    const before = torch.x + torch.y + torch.z * 100;
    torch.x += (pointer.x - torch.x) * (torch.z < 0.02 ? 1 : pull);
    torch.y += (pointer.y - torch.y) * (torch.z < 0.02 ? 1 : pull);
    torch.z += ((outside ? pointer.on : 0) - torch.z) * pull;
    const torchMoves = Math.abs(torch.x + torch.y + torch.z * 100 - before) > 0.3;

    // One more empty drawing wipes the canvas when the last window has left the screen.
    if (views.length || this.painted) this.stage.draw(views, { settle: this.settle, torch });
    this.painted = views.length > 0;

    if (this.moving || settling || torchMoves) {
      this.last = now;
      if (!this.measure(passed)) return;
      this.wake();
    } else {
      this.last = 0;
    }
  };

  /** Eases what was drawn last towards what is wanted now. */
  private ease(key: HTMLElement | null, wanted: number[], step: number) {
    const drawn = this.drawn.get(key);
    if (!drawn) {
      this.drawn.set(key, wanted);
      return wanted;
    }
    const pull = 1 - Math.exp(-step / 110);
    let rest = 0;
    const next = drawn.map((value, i) => {
      rest = Math.max(rest, Math.abs(wanted[i] - value));
      return value + (wanted[i] - value) * pull;
    });
    if (rest > 0.004) this.moving = true;
    this.drawn.set(key, rest > 0.004 ? next : wanted);
    return this.drawn.get(key)!;
  }

  private shot({ slot, stop, index, count }: Rest, shape: Shape) {
    let floor = 0;
    if (stop === "plant-room") {
      const open = slot.parentElement!.querySelector("details[open]")?.id;
      floor = layers.findIndex((layer) => open === `layer-${layer.id}`);
    }
    return shotFor(stop, shape, { index, count, floor });
  }

  /** Large screens: one picture as tall as the window. It moves from side to side as the camera travels. */
  private onePicture(step: number): View[] {
    this.moving = false;
    const { rests } = this;
    if (!rests.length) return [];

    const next = rests.findIndex((rest) => rest.from > scrollY);
    const b = next < 0 ? rests.length - 1 : next;
    const a = Math.max(0, b - 1);
    const progress = next <= 0 ? 1 : clamp((scrollY - rests[a].to) / Math.max(1, rests[b].from - rests[a].to));
    const t = smooth(progress);
    const [from, to] = [rests[a], rests[b]];

    const side = (rest: Rest) => {
      const { left, width } = rest.slot.getBoundingClientRect();
      return [left, width];
    };
    // It changes sides quickly, halfway, while it is dark.
    const place = mix(side(from), side(to), smooth(clamp((progress - 0.42) / 0.16)));
    let shot: Shot;
    const way = from.stop === to.stop ? null : wayTo(to.stop);
    if (way) shot = t < 0.5 ? mix(this.shot(from, "tall"), way, smooth(t * 2)) : mix(way, this.shot(to, "tall"), smooth(t * 2 - 1));
    else shot = mix(this.shot(from, "tall"), this.shot(to, "tall"), t);
    if (side(from)[0] !== side(to)[0]) shot[at.alpha] = 1 - 0.9 * Math.exp(-(((progress - 0.5) / 0.13) ** 2));

    const [left, width, ...eased] = this.ease(null, [...place, ...shot], step);
    const height = innerHeight;
    const page = document.documentElement.clientWidth;
    const soft = width * 0.08;
    // Only the side that faces the text needs a soft edge.
    const frame: Rect = { left, top: 0, width, height };
    const area: Rect = { left: left < 8 ? -soft : left, top: -soft, width: 0, height: height + 2 * soft };
    // It also ends where its section ends, so it never lies under the text of the next one.
    if (rests.length === 1) {
      area.top = Math.max(-soft, to.slot.parentElement!.getBoundingClientRect().top);
      area.height = height + soft - area.top;
    } else if (from.slot !== to.slot) {
      if (progress < 0.5) area.height = Math.min(height + soft, from.slot.parentElement!.getBoundingClientRect().bottom) - area.top;
      else {
        area.top = Math.max(-soft, to.slot.parentElement!.getBoundingClientRect().top);
        area.height = height + soft - area.top;
      }
    }
    area.width = (left + width > page - 8 ? page + soft : left + width) - area.left;
    return [{ shot: eased, shape: "tall", frame, fit: to.slot.dataset.fit as View["fit"], area, soft }];
  }

  /** Small screens: every slot in sight is a window with its own camera. */
  private windows(step: number): View[] {
    this.moving = false;
    const views: View[] = [];
    for (const slot of new Set(this.rests.map((rest) => rest.slot))) {
      const area = slot.getBoundingClientRect();
      if (area.bottom < 0 || area.top > innerHeight) {
        this.drawn.delete(slot);
        continue;
      }
      const own = this.rests.filter((rest) => rest.slot === slot);
      const { stop } = own[0];
      const middle = (area.top + area.height / 2) / innerHeight;
      let shot: Shot;
      if (own.length > 1) {
        // Staircase: from landing to landing.
        const next = own.findIndex((rest) => rest.from > scrollY);
        const b = next < 0 ? own.length - 1 : next;
        const a = Math.max(0, b - 1);
        const t = next <= 0 ? 1 : clamp((scrollY - own[a].to) / Math.max(1, own[b].from - own[a].to));
        shot = mix(this.shot(own[a], "wide"), this.shot(own[b], "wide"), smooth(t));
      } else {
        shot = this.shot(own[0], "wide");
        // The living room is entered through the roof, while its window comes into view.
        if (stop === "living-room") shot = mix(wayTo(stop)!, shot, smooth(clamp((1.05 - middle) / 0.5)));
        // A doorway lights up as its project nears the middle of the screen.
        if (stop === "gallery") {
          const { top, bottom } = slot.parentElement!.getBoundingClientRect();
          const away = Math.max(0, top - innerHeight / 2, innerHeight / 2 - bottom) / innerHeight;
          shot[at.lights + light.door + (own[0].index % 4)] = 1 - 0.85 * smooth(clamp(away * 4));
        }
      }
      views.push({
        shot: this.ease(slot, shot, step),
        shape: "wide",
        frame: area,
        fit: slot.dataset.fit as View["fit"],
        area,
        soft: 28,
        cut: true,
      });
    }
    return views;
  }

  /** Swaps the stills for the canvas, or the other way round. */
  private show(live: boolean) {
    this.canvas.style.opacity = live ? "1" : "";
    if (live) document.documentElement.dataset.scene = "live";
    else delete document.documentElement.dataset.scene;
  }

  /** Keeps an eye on the frame rate. Returns false when the scene has given up. */
  private measure(passed: number) {
    if (!passed || passed > 500) return true;
    const { slow } = this;
    slow.time += passed;
    slow.frames++;
    if (slow.time < 2000) return true;
    const rate = (slow.frames * 1000) / slow.time;
    this.slow = { time: 0, frames: 0 };
    if (rate >= SLOW) return true;
    if (this.lite) {
      this.dispose();
      return false;
    }
    this.lite = true;
    this.refresh();
    return true;
  }
}
