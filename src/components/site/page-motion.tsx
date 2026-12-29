"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";

import { whenIdle } from "@/lib/when-idle";
import { whenScrolled } from "@/lib/when-scrolled";

const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Smooth wheel scrolling with a mouse or trackpad, and headlines that stretch as they arrive. */
function useScroll(pathname: string) {
  const scroll = useRef<typeof import("@/matter/scroll")>(null);

  useEffect(() => {
    let left = false;
    let stop = () => {};
    const cancel = whenIdle(async () => {
      scroll.current = await import("@/matter/scroll");
      if (left) return;
      stop = scroll.current.smoothWheel();
      scroll.current.stretch(false);
    });
    return () => {
      left = true;
      cancel();
      stop();
      scroll.current?.stopStretch();
    };
  }, []);

  useLayoutEffect(() => {
    scroll.current?.stopWheel();
    scroll.current?.stretch(true);
  }, [pathname]);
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

const pictures = (slug: string) =>
  [...document.querySelectorAll<HTMLElement>(`[data-picture="${slug}"]`)].filter((picture) => picture.getClientRects().length > 0);

const visiblePicture = (slug: string) =>
  pictures(slug).find((picture) => {
    const { top, bottom } = picture.getBoundingClientRect();
    return bottom > 0 && top < innerHeight;
  });

/**
 * After a link, React makes the project picture grow.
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
    if (!from) return;
    const grow = (picture?: HTMLElement) => {
      if (!picture) return;
      const to = picture.getBoundingClientRect();
      const moved = `translate(${from.box.left - to.left}px, ${from.box.top - to.top}px) scale(${from.box.width / to.width}, ${from.box.height / to.height})`;
      return picture.animate(
        [
          { transformOrigin: "0 0", transform: moved, zIndex: 20 },
          { transformOrigin: "0 0", transform: "none", zIndex: 20 },
        ],
        { duration: 600, easing: "cubic-bezier(0.3, 0, 0.1, 1)" }
      );
    };
    // The browser puts the scroll position back a moment later. Until then the picture stays where it was.
    const early = grow(pictures(from.slug)[0]);
    return whenScrolled(() => {
      early?.cancel();
      grow(visiblePicture(from.slug));
    });
  }, [pathname]);
}

export function PageMotion() {
  const pathname = usePathname();
  useScroll(pathname);
  useNoWaiting();
  usePageChange(pathname);
  return null;
}
