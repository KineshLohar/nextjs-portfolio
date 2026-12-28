"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

import type { Director } from "@/scene/director";
import type { Model } from "@/scene/model";

type Hints = Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };

/** Visitors who asked for less, or whose device has little to give, keep the still pictures. */
function wantsStills() {
  const { connection, deviceMemory = 8 } = navigator as Hints;
  return (
    matchMedia("(prefers-reduced-motion: reduce), (prefers-reduced-data: reduce)").matches ||
    connection?.saveData === true ||
    deviceMemory <= 2
  );
}

/** Calls back once the page has loaded and painted, and the browser has nothing better to do. */
function whenIdle(run: () => void) {
  let cancel = () => {};
  const wait = () => {
    if ("requestIdleCallback" in window) {
      const id = requestIdleCallback(run, { timeout: 5000 });
      cancel = () => cancelIdleCallback(id);
    } else {
      const id = setTimeout(run, 300);
      cancel = () => clearTimeout(id);
    }
  };
  if (document.readyState === "complete") wait();
  else window.addEventListener("load", wait, { once: true });
  return () => {
    window.removeEventListener("load", wait);
    cancel();
  };
}

function loadModel() {
  const worker = new Worker(new URL("../../scene/model.worker.ts", import.meta.url), { type: "module" });
  return new Promise<Model>((resolve, reject) => {
    worker.onmessage = (event: MessageEvent<Model>) => resolve(event.data);
    worker.onerror = reject;
  }).finally(() => worker.terminate());
}

/** The one canvas behind every public page. Three.js loads only when a page has a view of the building. */
export function SceneCanvas() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const director = useRef<Director>(null);
  const pathname = usePathname();

  useEffect(() => {
    if (director.current) {
      director.current.refresh();
      return;
    }
    if (wantsStills() || !document.querySelector("[data-stop]")) return;

    let left = false;
    const cancel = whenIdle(async () => {
      try {
        const [{ Director }, model] = await Promise.all([import("@/scene/director"), loadModel()]);
        if (left || !canvas.current) return;
        director.current = new Director(canvas.current, model);
      } catch {
        // No WebGL, or the download failed. The stills are already there.
      }
    });
    return () => {
      left = true;
      cancel();
    };
  }, [pathname]);

  useEffect(
    () => () => {
      director.current?.dispose();
      director.current = null;
    },
    []
  );

  return (
    <canvas
      ref={canvas}
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-10 h-lvh w-full opacity-0 transition-opacity duration-700 lg:-z-10 print:hidden"
    />
  );
}
