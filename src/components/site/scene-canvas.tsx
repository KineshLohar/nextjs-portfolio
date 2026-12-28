"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

import { whenIdle } from "@/lib/when-idle";
import { whenScrolled } from "@/lib/when-scrolled";
import type { Director } from "@/scene/director";
import { pickQuality } from "@/scene/quality";

/** Without live scenes, the page shows the finished picture instead of the first frame of the opening move. */
function showStills() {
  for (const source of document.querySelectorAll<HTMLSourceElement>("source[data-start]")) source.media = "not all";
}

/** Runs the live scenes on every public page. Three.js loads only when a page has a place for a scene. */
export function SceneCanvas() {
  const director = useRef<Director>(null);
  const still = useRef(false);
  const pathname = usePathname();

  useEffect(() => {
    if (director.current) return whenScrolled(() => director.current?.refresh());
    if (!document.querySelector("[data-scene]")) return;
    const quality = still.current ? "still" : pickQuality();
    if (quality === "still") return showStills();

    let left = false;
    const giveUp = () => {
      still.current = true;
      director.current?.dispose();
      director.current = null;
      showStills();
    };
    const cancel = whenIdle(async () => {
      try {
        const { Director } = await import("@/scene/director");
        if (!left) director.current = new Director(quality, giveUp);
      } catch {
        // The download failed.
        giveUp();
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

  return null;
}
