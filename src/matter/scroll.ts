import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";

import { calm } from "./device";
import { section } from "./store";

gsap.registerPlugin(ScrollTrigger, SplitText);
let lenis: Lenis | undefined;

/** Smooth wheel scrolling with a mouse or trackpad. Touch, keyboard, links and find in page stay native. */
export function smoothWheel() {
  if (calm || !matchMedia("(hover: hover) and (pointer: fine)").matches) return () => {};

  const scroll = new Lenis({ lerp: 0.09, allowNestedScroll: true }),
    events = new AbortController();
  const tick = (time: number) => scroll.raf(time * 1000);
  scroll.on("scroll", ScrollTrigger.update);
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

/** Moves to a section of the homepage, just past the point where its form is complete. */
export function go(id: string) {
  const target = section(id);
  if (!target) return;
  const box = target.getBoundingClientRect(),
    top = box.top + scrollY + (id === "home" ? 0 : box.height * 0.12);
  target.focus({ preventScroll: true });
  if (lenis) lenis.scrollTo(top, { duration: 1.6 });
  else scrollTo({ top, behavior: calm ? "auto" : "smooth" });
}

/** Headline letters stretch from narrow to wide as a section arrives. */
export function stretch(titles: Iterable<HTMLElement>) {
  if (calm) return () => {};
  let undo = () => {},
    off = false;
  document.fonts.ready.then(() => {
    if (off) return;
    const context = gsap.context(() => {
      for (const title of titles) {
        const { chars } = SplitText.create(title, { type: "words,chars", aria: "auto" });
        gsap.fromTo(
          chars,
          { fontVariationSettings: '"wdth" 75, "wght" 200', opacity: 0, yPercent: 30 },
          {
            fontVariationSettings: '"wdth" 125, "wght" 750',
            opacity: 1,
            yPercent: 0,
            duration: 0.9,
            ease: "expo.out",
            stagger: 0.022,
            scrollTrigger: { trigger: title, start: "top 88%", toggleActions: "play none none reverse" },
          },
        );
      }
    });
    undo = () => context.revert();
  });
  return () => {
    off = true;
    undo();
  };
}
