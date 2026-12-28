"use client";

import type Lenis from "lenis";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";

import { whenIdle } from "@/lib/when-idle";
import { whenScrolled } from "@/lib/when-scrolled";
import { addTask, wake } from "@/scene/loop";

const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Smooth wheel scrolling with a mouse or trackpad. Touch, keyboard, links and find in page stay native. */
function useSmoothWheel(pathname: string) {
  const lenis = useRef<Lenis>(null);

  useEffect(() => {
    if (reducedMotion() || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    const events = new AbortController();
    let removeTask = () => {};
    const cancel = whenIdle(async () => {
      const { default: Lenis } = await import("lenis");
      if (events.signal.aborted) return;

      const scroll = new Lenis({ lerp: 0.12, allowNestedScroll: true });
      lenis.current = scroll;
      let last = 0;
      let clock = 0;
      removeTask = addTask((now) => {
        // Lenis measures the time between frames. After a rest, that must not count as one long frame.
        clock += last ? Math.min(now - last, 100) : 16;
        scroll.raf(clock);
        const moving = scroll.isScrolling === "smooth";
        last = moving ? now : 0;
        return moving;
      }, true);
      scroll.on("virtual-scroll", wake);

      // Anything else that moves the page takes over from the wheel at once.
      const stop = () => scroll.reset();
      for (const type of ["click", "keydown", "popstate"]) addEventListener(type, stop, { capture: true, signal: events.signal });
    });

    return () => {
      cancel();
      events.abort();
      removeTask();
      lenis.current?.destroy();
      lenis.current = null;
    };
  }, []);

  useLayoutEffect(() => lenis.current?.reset(), [pathname]);
}

/** The visitor never waits for something that is still moving. */
function useNoWaiting() {
  useEffect(() => {
    const events = new AbortController();
    const listen = (type: "click" | "popstate", scrollBehavior: string) =>
      addEventListener(
        type,
        (event) => {
          // The header stays on the page, so its phone menu has to be told that a link was followed.
          const menu = event.target instanceof Element && event.target.closest("a")?.closest<HTMLElement>("[popover]");
          if (menu) menu.hidePopover();
          // React would keep the next page back until the picture has arrived.
          document.activeViewTransition?.skipTransition();
          // Back and Forward jump straight to the old scroll position. Only links on the page itself scroll smoothly.
          document.documentElement.style.scrollBehavior = scrollBehavior;
        },
        { capture: true, signal: events.signal }
      );
    listen("click", "");
    listen("popstate", "auto");
    return () => events.abort();
  }, []);
}

const caseStudy = (pathname: string) => pathname.match(/^\/projects\/([^/]+)$/)?.[1];

function visiblePicture(slug: string) {
  return [...document.querySelectorAll<HTMLElement>(`[data-picture="${slug}"]`)].find((picture) => {
    const { top, bottom, height } = picture.getBoundingClientRect();
    return height > 0 && bottom > 0 && top < innerHeight;
  });
}

/**
 * A new page fades in. After a link, React makes the project picture grow.
 * It does not animate the browser's Back and Forward buttons, so that scroll positions stay right.
 * There, this moves the picture from its old place to its new one, after the page has already changed.
 */
function usePageChange(pathname: string) {
  const shown = useRef(pathname);
  const before = useRef<{ slug: string; box: DOMRect }>(null);

  useEffect(() => {
    // When popstate fires, the page may have changed already. This event comes earlier, where the browser has it.
    if (!("navigation" in window)) return;
    const remember = (event: NavigateEvent) => {
      // Next.js replaces the history entry while it goes back.
      if (event.navigationType === "replace") return;
      before.current = null;
      if (event.navigationType !== "traverse") return;
      const slug = caseStudy(location.pathname) ?? caseStudy(new URL(event.destination.url).pathname);
      // Some browsers play their own animation when you swipe back.
      if (!slug || reducedMotion() || event.hasUAVisualTransition) return;
      const box = visiblePicture(slug)?.getBoundingClientRect();
      if (box) before.current = { slug, box };
    };
    navigation.addEventListener("navigate", remember);
    return () => navigation.removeEventListener("navigate", remember);
  }, []);

  useLayoutEffect(() => {
    if (shown.current === pathname) return;
    shown.current = pathname;
    const from = before.current;
    before.current = null;
    if (!from) {
      if (!reducedMotion()) document.getElementById("main")?.animate({ opacity: [0, 1] }, { duration: 250, easing: "ease-out" });
      return;
    }
    return whenScrolled(() => {
      const picture = visiblePicture(from.slug);
      if (!picture) return;
      const to = picture.getBoundingClientRect();
      const moved = `translate(${from.box.left - to.left}px, ${from.box.top - to.top}px) scale(${from.box.width / to.width}, ${from.box.height / to.height})`;
      picture.animate(
        [
          { transformOrigin: "0 0", transform: moved, zIndex: 20 },
          { transformOrigin: "0 0", transform: "none", zIndex: 20 },
        ],
        { duration: 600, easing: "cubic-bezier(0.3, 0, 0.1, 1)" }
      );
    });
  }, [pathname]);
}

export function PageMotion() {
  const pathname = usePathname();
  useSmoothWheel(pathname);
  useNoWaiting();
  usePageChange(pathname);
  return null;
}
