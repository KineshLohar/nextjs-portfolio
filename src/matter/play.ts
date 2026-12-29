import gsap from "gsap";

import { calm } from "./device";
import { formIndex as f } from "./shapes";
import { listed, measure, S, scenes } from "./store";

const sceneOf = (id: string) => scenes.findIndex((scene) => scene.id === id);

/** Rebuilds the form of a section into another one, without scrolling. */
function rebuild(id: string, to: number) {
  const scene = sceneOf(id),
    old = S.swaps[scene],
    from = old?.to ?? scenes[scene].form;
  if (from === to) return;
  if (old) gsap.killTweensOf(old);
  S.swaps[scene] = { from, to, t: 0 };
  gsap.to(S.swaps[scene], { t: 1, duration: calm ? 0.01 : 1.9, ease: "power1.inOut" });
}

/** Lights one part of a form. 0 lights none. */
function pick(form: number, part: number) {
  S.picks[form] = part;
  gsap.fromTo(S, { kick: 1 }, { kick: 0, duration: 1.2, ease: "power2.out" });
}

export const furnish = (room: number) => rebuild("immarsify", [f.living, f.study, f.bedroom][room]);
export const ask = (question: number) => pick(f.library, question + 1);
export const openLayer = (layer: number) => pick(f.reactor, layer + 1);

let sale: gsap.core.Timeline | undefined;
/** Sends a ticket through the services, and calls back at each of the steps. */
export function buy(steps: number, onStep: (step: number) => void) {
  sale?.kill();
  sale = gsap.timeline().fromTo(S, { burst: 0 }, { burst: 1, duration: 0.5, yoyo: true, repeat: 1, repeatDelay: 1.6, ease: "power2.inOut" }, 0);
  for (let i = 1; i < steps; i++) sale.call(onStep, [i], i * 0.62);
}

export const speak = () =>
  gsap.timeline().to(S, { kick: 1, duration: 0.18, repeat: 9, yoyo: true, ease: "sine.inOut" }).to(S, { kick: 0, duration: 0.4 });

/** The gate turns into the name that is being typed. */
export const spell = (name: string) => rebuild("contact", (name && S.retext?.(name)) || f.portal);

export function launch() {
  rebuild("contact", f.portal);
  if (calm) return;
  gsap
    .timeline({ delay: 1.4 })
    .to(S, { launch: 1, duration: 1.1, ease: "power2.in" })
    .to(S, { launch: 0, duration: 1.4, ease: "power3.out" });
}

const lines = ["Hey.", "That tickles.", "Focus. Look at the work.", "I run on curiosity."];
let pokes = 0;
export function poke() {
  if (!S.active) return;
  S.say?.(lines[pokes++ % lines.length]);
  gsap.fromTo(
    S,
    { spin: 0 },
    {
      spin: Math.PI * 2,
      duration: 1.1,
      ease: "back.out(1.4)",
      onComplete: () => {
        S.spin = 0;
      },
    },
  );
}

/** The matter shakes its head once, and K27 looks at what needs the visitor. */
export function refuse(field: Element) {
  const box = field.getBoundingClientRect();
  S.gaze = { x: ((box.left + box.width / 2) / innerWidth) * 2 - 1, y: 1 - ((box.top + box.height / 2) / innerHeight) * 2 };
  gsap.timeline().to(S, { gazing: 1, duration: 0.35, ease: "power2.out" }).to(S, { gazing: 0, duration: 0.6, ease: "power2.inOut" }, 3);
  if (!calm) gsap.fromTo(S, { shake: 1 }, { shake: 0, duration: 0.7, ease: "none" });
}

/** K27's eye closes, and the screen breaks into tiles that fall away. Without a loader on the screen, the matter starts at once. */
export function openLoader(then: () => void) {
  const load = document.getElementById("load");
  if (!load || load.hidden || getComputedStyle(load).visibility === "hidden") return then();
  const part = (name: string) => load.querySelectorAll(name);
  load.style.animation = "none";
  gsap
    .timeline({ delay: 0.35, onComplete: () => { load.hidden = true; } })
    .set(part(".eye"), { animation: "none" })
    .to(part(".eye"), { scale: 1.25, duration: 0.18, ease: "power2.out" })
    .to(part(".eye"), { scale: 0, duration: 0.42, ease: "back.in(2)" })
    .to(part(".bar, p"), { opacity: 0, duration: 0.2 }, "<")
    .add(then, "-=0.1")
    .to(
      part(".tiles i"),
      {
        scale: 0,
        rotate: () => gsap.utils.random(-90, 90),
        y: () => gsap.utils.random(20, 160),
        duration: 0.75,
        ease: "power3.in",
        stagger: { amount: 0.55, from: "center", grid: "auto" },
      },
      "<",
    );
}

/** The first matter gathers into the form of the section that the visitor is at. */
export function gather() {
  if (calm || S.intro === 1) return;
  S.whole = 0;
  gsap
    .timeline()
    .to(S, { intro: 1, duration: S.film === "home" ? 4.2 : 2.6, delay: 0.25, ease: "power1.inOut" })
    .to(S, { whole: 1, duration: 1.8, ease: "power1.inOut" });
}

/** Reads the open page and brings the matter there. Says whether the page has a place for it. */
export function visit() {
  const { film } = S,
    before = S.items.join(),
    form = S.mix > 0.5 ? S.to : S.from;
  measure();
  if (!scenes.length) return false;
  const arrived = S.film !== film,
    flies = arrived && film && S.intro === 1;
  if (flies) {
    gsap.killTweensOf([S, S.hop]);
    Object.assign(S, { burst: 0, kick: 0, launch: 0, spin: 0, shake: 0, gazing: 0, shrug: 0, dragSpeed: 0, drag: 0, whole: 1, on: 1 });
  }
  if (arrived || S.items.join() !== before) dress(arrived);
  if (!flies || calm) return true;
  S.hop = { from: form, t: 0 };
  S.whole = 0;
  gsap.timeline().to(S.hop, { t: 1, duration: 1.2, ease: "power1.inOut" }).to(S, { whole: 1, duration: 1.4, ease: "power1.inOut" });
  return true;
}

/** Writes the forms that depend on what the page lists. A filtered ring is rebuilt from the old one. */
export function dress(arrived = true) {
  if (S.film === "resume") S.wall?.(S.items);
  if (S.film !== "projects" || !S.ring) return;
  const to = S.ring(S.items),
    from = arrived ? to : (S.swaps[0]?.to ?? to);
  S.swaps[0] = { from, to, t: from === to ? 1 : 0 };
  if (from !== to) gsap.to(S.swaps[0], { t: 1, duration: calm ? 0.01 : 1.5, ease: "power1.inOut" });
  show(from === to ? -1 : 0);
}

/** The angle at which panel i of the ring faces the visitor, closest to where the ring is now. */
function facing(i: number) {
  const angle = scenes[0].az - (i / S.items.length) * Math.PI * 2;
  return angle + Math.round((S.turn - angle) / (Math.PI * 2)) * Math.PI * 2;
}

/** Brings one project of the ring, or one plate of the wall, to the front. -1 lets go of it. */
export function show(i: number) {
  const ring = S.film === "projects",
    forms = ring ? [f.ringA, f.ringB] : [f.wall],
    old = S.picks[forms[0]] ?? 0;
  if (ring && i >= 0) gsap.to(S, { turn: facing(i), duration: calm ? 0 : 0.9, ease: "power3.out", overwrite: "auto" });
  if (old === i + 1) return;
  for (const form of forms) S.picks[form] = i + 1;
  S.was = old;
  gsap.fromTo(S, { on: 0 }, { on: 1, duration: calm ? 0 : 0.55, ease: "power2.out", overwrite: "auto" });
}

/** A drag turns the ring itself, and the nearest panel wins. */
export function spinRing(by: number) {
  gsap.killTweensOf(S, "turn");
  S.turn += by;
}
export function stopRing() {
  if (!S.items.length) return;
  const i = S.items.map((_, i) => Math.abs(facing(i) - S.turn)).reduce((best, far, i, all) => (far < all[best] ? i : best), 0);
  show(i);
  const name = listed()[i]?.dataset.name;
  if (name) S.say?.(`${name}.`);
}

/** The matter follows what is being read: under the pointer, in focus, or else at the middle of the screen, and further down where the page ends. */
export function follow() {
  const events = new AbortController(),
    options = { passive: true, signal: events.signal };
  let held = false,
    waiting = 0;
  const itemOf = (event: Event) => (event.target instanceof Element ? listed().indexOf(event.target.closest<HTMLElement>("[data-item]")!) : -1);
  const read = () => {
    waiting = 0;
    if (held) return;
    const half = innerHeight / 2,
      left = document.documentElement.scrollHeight - innerHeight - scrollY,
      line = half + Math.max(0, half - left);
    show(
      listed().findLastIndex((item) => {
        const { top, bottom } = item.getBoundingClientRect();
        return top <= line && bottom > 0;
      }),
    );
  };
  const point = (event: Event) => {
    const i = itemOf(event);
    held = i >= 0;
    if (held) show(i);
  };
  // Scrolling moves things under a resting pointer, so the scroll takes over again.
  document.addEventListener("pointerover", (event) => event.pointerType === "mouse" && itemOf(event) >= 0 && point(event), options);
  document.addEventListener("focusin", point, options);
  document.addEventListener(
    "scroll",
    () => {
      held = false;
      waiting ||= requestAnimationFrame(read);
    },
    options,
  );
  read();
  return () => {
    events.abort();
    cancelAnimationFrame(waiting);
  };
}

const excuses = ["That was load-bearing.", "It does that.", "I looked everywhere.", "Try the header."];
let falls = 0;
/** The 404 comes down, and tries again. K27 shrugs. */
export function collapse() {
  gsap.killTweensOf(S, "whole,shrug");
  S.say?.(excuses[falls++ % excuses.length]);
  gsap.timeline().to(S, { shrug: 1, duration: 0.3, ease: "back.out(2)" }).to(S, { shrug: 0, duration: 0.5, ease: "power2.inOut" }, 1.1);
  gsap
    .timeline()
    .to(S, { whole: 0, duration: calm ? 0 : 1, ease: "power2.in" })
    .to(S, { whole: 1, duration: calm ? 0 : 2.6, delay: 0.4, ease: "power1.inOut" });
}

/** Ends every movement at once, at its last frame. */
export function rest() {
  sale?.kill();
  gsap.killTweensOf([S, S.hop]);
  Object.assign(S, { intro: 1, burst: 0, kick: 0, launch: 0, spin: 0, gazing: 0, shake: 0, shrug: 0, whole: 1, on: 1 });
  S.hop.t = 1;
  for (const swap of Object.values(S.swaps)) {
    gsap.killTweensOf(swap);
    swap.t = 1;
  }
}
