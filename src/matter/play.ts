import gsap from "gsap";

import { calm } from "./device";
import { formIndex as f } from "./shapes";
import { S, scenes } from "./store";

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
  if (!calm && S.intro < 1) gsap.to(S, { intro: 1, duration: 4.2, delay: 0.25, ease: "power1.inOut" });
}

/** Ends every movement at once, at its last frame. */
export function rest() {
  sale?.kill();
  gsap.killTweensOf(S);
  Object.assign(S, { intro: 1, burst: 0, kick: 0, launch: 0, spin: 0, gazing: 0, shake: 0 });
  for (const swap of Object.values(S.swaps)) {
    gsap.killTweensOf(swap);
    swap.t = 1;
  }
}
