import { layers } from "@/content/skills";
import { whenScrolled } from "@/lib/when-scrolled";
import { addTask, wake as wakeLoop } from "./loop";
import { light, type Model } from "./model";
import { at, mix, type Shape, shotFor, type Shot, stepBack, type Stop, throughDoor, wayTo } from "./shots";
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

/** How the camera travels when the visitor opens another page. Without `to`, it ends at the view of the new page. */
type Flight = { from: View; by?: Shot; to?: View; door?: number; time: number; length: number };

/** The building behind text is only an outline. */
const FAINT = 0.16;

const mixRect = (a: Rect, b: Rect, t: number): Rect => ({
  left: a.left + (b.left - a.left) * t,
  top: a.top + (b.top - a.top) * t,
  width: a.width + (b.width - a.width) * t,
  height: a.height + (b.height - a.height) * t,
});

const caseStudy = (pathname: string) => pathname.match(/^\/projects\/([^/]+)$/)?.[1];
const inSight = (slot: Element) => slot.getClientRects().length > 0;

/** Follows the page: it finds the slots, works out where the camera should be, and draws only when that changes. */
export class Director {
  private stage: Stage;
  private rests: Rest[] = [];
  /** What was drawn last for each slot. On large screens there is one entry for the whole page. */
  private drawn = new Map<HTMLElement | null, number[]>();
  private wide = matchMedia("(min-width: 64rem)");
  private reduced = matchMedia("(prefers-reduced-motion: reduce)");
  private events = new AbortController();
  private sizes = new ResizeObserver(() => whenScrolled(() => this.refresh()));
  private removeTask = () => {};
  private last = 0;
  private live = false;
  private settle = 0;
  private torch = { x: 0, y: 0, z: 0 };
  private pointer = { x: 0, y: 0, on: 0 };
  private lite = false;
  private moving = false;
  private flight: Flight | null = null;
  /** The views of the last drawing, and all that went into it. */
  private views: View[] = [];
  private painted = "";
  private pathname = location.pathname;
  /** Which doorway belongs to which project. */
  private doors = new Map<string, number>();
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
    this.removeTask = addTask(this.tick);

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
    const slots = [...document.querySelectorAll<HTMLElement>("[data-stop]")].filter(inSight);
    const newPage = this.rests.length ? !this.rests.some((rest) => slots.includes(rest.slot)) : slots.length > 0;
    this.painted = "";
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
    for (const { slot, index } of this.rests) if (slot.dataset.project) this.doors.set(slot.dataset.project, index);
    if (newPage) this.takeOff();
    this.pathname = location.pathname;
    for (const key of this.drawn.keys()) if (key ? !slots.includes(key) || this.wide.matches : !this.wide.matches) this.drawn.delete(key);
    this.wake();
  }

  dispose() {
    this.events.abort();
    this.sizes.disconnect();
    this.removeTask();
    this.show(false);
    this.live = false;
    this.stage.dispose();
  }

  private wake() {
    if (!this.live || document.hidden) this.last = 0;
    else wakeLoop();
  }

  private tick = (now: number) => {
    if (!this.live || document.hidden) return false;
    // The page has changed, and React has not told us yet.
    if (this.rests.length && !inSight(this.rests[0].slot)) this.refresh();
    const passed = this.last ? now - this.last : 0;
    const step = passed ? Math.min(passed, 100) : 16;
    const views = this.fly(this.wide.matches ? this.onePicture(step) : this.windows(step), step);

    if (views.length) this.show(true);
    const outside = views.some(({ shot }) => shot[at.zones] > 0.9 && shot[at.alpha] > 0.9);
    const settling = this.settle < 1;
    if (settling) this.settle = scrollY > innerHeight / 2 ? 1 : Math.min(1, this.settle + step / 1500);

    const { torch, pointer } = this;
    const pull = 1 - Math.exp(-step / 90);
    const before = torch.x + torch.y + torch.z * 100;
    torch.x += (pointer.x - torch.x) * (torch.z < 0.02 ? 1 : pull);
    torch.y += (pointer.y - torch.y) * (torch.z < 0.02 ? 1 : pull);
    torch.z += ((outside ? pointer.on : 0) - torch.z) * pull;
    const torchMoves = Math.abs(torch.x + torch.y + torch.z * 100 - before) > 0.3;

    // Draw only what differs from the last drawing. An empty list wipes the canvas.
    const painting = JSON.stringify([views, this.settle, torch]);
    if (painting !== this.painted) this.stage.draw(views, { settle: this.settle, torch });
    this.painted = painting;
    this.views = views;

    const more = this.moving || settling || torchMoves || this.flight !== null;
    this.last = more ? now : 0;
    return more && this.measure(passed);
  };

  /** Plans the way from the last view of the old page to the new page. */
  private takeOff() {
    this.drawn.clear();
    const { views, rests } = this;
    const flight = { time: 0, length: 600 };
    const cameFrom = this.doors.get(caseStudy(this.pathname) ?? "");
    const goesTo = this.doors.get(caseStudy(location.pathname) ?? "");
    const page = { left: 0, top: 0, width: document.documentElement.clientWidth, height: innerHeight };
    const whole = { frame: page, area: page, soft: 28, fit: "cover", shape: this.wide.matches ? "tall" : "wide", over: true } as const;
    const middle = (slot: HTMLElement) => {
      const { top, bottom } = slot.parentElement!.getBoundingClientRect();
      return top < innerHeight / 2 && bottom > innerHeight / 2;
    };
    this.flight = null;

    if (rests.length) {
      if (cameFrom !== undefined && rests.some((rest) => rest.index === cameFrom && rest.slot.dataset.project && middle(rest.slot))) {
        const [door, room] = throughDoor(cameFrom);
        this.flight = { ...flight, from: { ...whole, shot: room }, by: door, door: cameFrom };
      } else if (this.wide.matches && views[0]) {
        this.flight = { ...flight, from: views[0] };
      } else if (this.wide.matches && this.settle === 1) {
        const [view] = this.onePicture(0);
        this.drawn.clear();
        this.flight = { ...flight, from: { ...view, shot: stepBack(view.shot) } };
      }
      return;
    }

    const doorView = views.find((view) => this.wide.matches || view.door === goesTo);
    if (goesTo !== undefined && doorView) {
      const [door, room] = throughDoor(goesTo);
      this.flight = { ...flight, from: doorView, by: door, to: { ...whole, shot: room } };
    } else if (this.wide.matches && views[0]) {
      this.flight = { ...flight, length: 350, from: views[0], to: { ...views[0], shot: stepBack(views[0].shot) } };
    }
  }

  /** Replaces the view of the page while the camera travels to it. */
  private fly(views: View[], step: number): View[] {
    const { flight } = this;
    if (!flight) return views;
    const goal = flight.to ?? views.find((view) => this.wide.matches || view.door === flight.door);
    flight.time += step;
    const t = smooth(clamp(flight.time / flight.length));
    if (t === 1 || !goal) {
      this.flight = null;
      return views;
    }
    const { from, by } = flight;
    const shot = !by ? mix(from.shot, goal.shot, t) : t < 0.5 ? mix(from.shot, by, t * 2) : mix(by, goal.shot, t * 2 - 1);
    return [
      ...views.filter((view) => view !== goal),
      {
        ...goal,
        shot,
        frame: mixRect(from.frame, goal.frame, t),
        area: mixRect(from.area, goal.area, t),
        cut: false,
        over: !this.wide.matches,
      },
    ];
  }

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
    const shot = shotFor(stop, shape, { index, count, floor });
    if (slot.dataset.faint) shot[at.alpha] = FAINT;
    return shot;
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
        door: stop === "gallery" ? own[0].index : undefined,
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
