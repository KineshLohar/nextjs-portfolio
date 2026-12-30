import gsap from "gsap";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";

import { calm } from "./device";
import { fly } from "./play";
import { openPage, S, section } from "./store";

gsap.registerPlugin(SplitText);
let lenis: Lenis | undefined;

/** Smooth wheel scrolling with a mouse or trackpad. Touch, keyboard, links and find in page stay native. */
export function smoothWheel() {
  if (calm || !matchMedia("(hover: hover) and (pointer: fine)").matches) return () => {};

  const scroll: Lenis = new Lenis({
      lerp: 0.09,
      allowNestedScroll: true,
      // A hard flick on a touchpad would play the page fast forward. The less the target may lead, the lower the top speed:
      // this is about two screens a second. Never 0, because Lenis then leaves the event to the browser.
      virtualScroll: (wheel) => {
        const way = Math.sign(wheel.deltaY),
          room = innerHeight * 0.35 - (scroll.targetScroll - scroll.animatedScroll) * way;
        wheel.deltaY = way * Math.max(1, Math.min(Math.abs(wheel.deltaY), room));
        return true;
      },
    }),
    events = new AbortController();
  const tick = (time: number) => scroll.raf(time * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
  lenis = scroll;
  // Anything else that moves the page takes over from the wheel at once.
  for (const type of ["click", "keydown", "popstate"]) addEventListener(type, stopWheel, { capture: true, signal: events.signal });

  return () => {
    events.abort();
    gsap.ticker.remove(tick);
    scroll.destroy();
    lenis = undefined;
  };
}

export const stopWheel = () => lenis?.reset();

const onScreen = (element: Element) => {
  const { top, bottom } = element.getBoundingClientRect();
  return bottom > 0 && top < innerHeight;
};
let trips = 0;
/**
 * Moves to a section of the homepage, just past the point where its form is complete.
 * The page scrolls to a neighbour. Everything further away would rush past, so there the blocks fly, and the text fades over.
 */
export async function go(id: string) {
  const target = section(id);
  if (!target) return;
  const box = target.getBoundingClientRect(),
    top = box.top + scrollY + (id === "home" || document.documentElement.classList.contains("plain") ? 0 : box.height * 0.12);
  const mine = ++trips,
    far = Math.abs(top - scrollY) / innerHeight;
  if (calm || !document.documentElement.classList.contains("live") || far < 3) {
    target.focus({ preventScroll: true });
    if (lenis) lenis.scrollTo(top, { duration: 1 + far * 0.5, easing: gsap.parseEase("power2.inOut") });
    else scrollTo({ top, behavior: calm ? "instant" : "smooth" });
    return;
  }
  const fades = [...openPage()!.querySelectorAll(".copy")]
    .filter(onScreen)
    .map((text) => text.animate({ opacity: 0 }, { duration: 260, easing: "ease-in", fill: "forwards" }));
  await Promise.all(fades.map((fade) => fade.finished));
  if (mine === trips && target.isConnected) {
    if (S.intro === 1) fly(1.9, { lead: true });
    scrollTo({ top, behavior: "instant" });
    target.focus({ preventScroll: true });
    target
      .querySelector(".copy")
      ?.animate({ opacity: [0, 1], transform: ["translateY(28px)", "none"] }, { duration: 800, delay: 750, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)", fill: "backwards" });
  }
  for (const fade of fades) fade.cancel();
}

/** Every shape of a letter costs time. In 40 steps they look just as smooth, and all letters share them. */
const slowing = gsap.parseEase("expo.out"),
  inSteps = (t: number) => Math.round(slowing(t) * 40) / 40;
const stretched = new WeakSet<Element>();
let leave = () => {};
/** The letters of each headline on the open page stretch from narrow to wide, once, when they come on the screen. */
export function stretch(arriving: boolean) {
  leave();
  if (calm) return;
  let left = false;
  const splits = new Map<Element, SplitText>();
  const seen = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        const split = splits.get(target);
        if (!isIntersecting || !split) continue;
        seen.unobserve(target);
        stretched.add(target);
        const timing = { duration: 0.9, stagger: 0.022 };
        gsap.to(split.chars, { ...timing, fontVariationSettings: '"wdth" 125, "wght" 750', ease: inSteps });
        gsap.to(split.chars, { ...timing, opacity: 1, yPercent: 0, ease: slowing, onComplete: () => split.revert() });
      }
    },
    { rootMargin: "0px 0px -80px" },
  );
  const prepare = (title: Element) => {
    // Whole lines, so that narrow letters do not move words to another line.
    const split = SplitText.create(title, { type: "lines,words,chars", aria: "auto" });
    splits.set(title, split);
    // The title of a page can be read from the first moment.
    gsap.set(split.chars, { fontVariationSettings: '"wdth" 75, "wght" 200', opacity: Number(title.matches("h1")), yPercent: 30 });
    seen.observe(title);
  };
  // Splitting takes time, so a title further down waits until it is near. One that a jump brings here at once stays as it is.
  const near = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting, boundingClientRect: box } of entries) {
        if (!isIntersecting) continue;
        near.unobserve(target);
        if (box.top < innerHeight && box.bottom > 0) stretched.add(target);
        else prepare(target);
      }
    },
    { rootMargin: "60% 0px" },
  );
  const start = () => {
    if (left) return;
    const titles = [...(openPage()?.querySelectorAll("h1, h2") ?? [])].map((title) => ({ title, box: title.getBoundingClientRect() }));
    for (const { title, box } of titles) {
      // What somebody reads already stays as it is.
      if (!arriving && box.top < innerHeight && box.bottom > 0) stretched.add(title);
      // The blocks write the name on the homepage, so nobody sees its heading.
      if (stretched.has(title) || title.matches(".live .home h1")) continue;
      if (box.top < innerHeight * 1.6) prepare(title);
      else near.observe(title);
    }
  };
  if (document.fonts.status === "loaded") start();
  else document.fonts.ready.then(start);
  leave = () => {
    left = true;
    seen.disconnect();
    near.disconnect();
    for (const split of splits.values()) {
      gsap.killTweensOf(split.chars);
      split.revert();
    }
    leave = () => {};
  };
}
export const stopStretch = () => leave();
