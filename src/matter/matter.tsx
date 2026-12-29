"use client";

import { Canvas, useThree } from "@react-three/fiber";
import gsap from "gsap";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import * as THREE from "three";

import { able, calm, quality } from "./device";
import { loaded, skipLoader } from "./loading";
import { collapse, gather, openLoader, rest, spinRing, stopRing, visit } from "./play";
import { Director, Finish, Guide, Studio, Tuner } from "./stage";
import { openPage, S, scenes } from "./store";
import { Swarm } from "./swarm";
import { Switches } from "./switches";

/** The pointer pushes the blocks, a drag turns the form, and a click sends a wave through it. */
function Pointer() {
  const get = useThree((s) => s.get);
  useEffect(() => {
    if (process.env.NODE_ENV === "development") Object.assign(window, { matter: { S, scenes, get } });

    const events = new AbortController(),
      { signal } = events,
      { pointer } = S;
    const point = (e: PointerEvent) => {
      if (S.film === "login") return;
      if (pointer.down && pointer.lastX !== null) {
        if (S.film === "projects") spinRing((e.clientX - pointer.lastX) * 0.006);
        else S.dragSpeed = (pointer.lastX - e.clientX) * 0.0016;
      }
      pointer.lastX = e.clientX;
      pointer.x = (e.clientX / innerWidth) * 2 - 1;
      pointer.y = 1 - (e.clientY / innerHeight) * 2;
      pointer.active = 1;
    };
    const down = (e: PointerEvent) => {
      point(e);
      if (!S.active || S.film === "login" || (e.target instanceof Element && e.target.closest("a, button, input, textarea, label, .sheet"))) return;
      pointer.down = 1;
      // The ring and the 404 answer in their own way. A wave as well would paint them green.
      if (S.film === "projects") return;
      if (S.film === "lost") return collapse();
      // The wave starts where the click meets the plane through the middle of the form.
      const { camera } = get(),
        away = new THREE.Vector3(pointer.x, pointer.y, 0.5).unproject(camera).sub(camera.position).normalize();
      const ahead = camera.getWorldDirection(new THREE.Vector3());
      const { x, y, z } = away.multiplyScalar(-camera.position.dot(ahead) / away.dot(ahead)).add(camera.position);
      Object.assign(S.shock, { at: S.clock, x, y, z });
    };
    const up = (e: PointerEvent) => {
      if (pointer.down && S.film === "projects") stopRing();
      pointer.down = 0;
      pointer.lastX = null;
      if (e.pointerType === "touch") pointer.active = 0;
    };
    addEventListener("pointermove", point, { passive: true, signal });
    addEventListener("pointerdown", down, { signal });
    addEventListener("pointerup", up, { signal });
    addEventListener("pointercancel", up, { signal });
    document.addEventListener("pointerleave", () => (pointer.active = 0), { signal });
    return () => events.abort();
  }, [get]);
  return null;
}

/** On phones the menu and long texts lie over the whole canvas. */
function covered() {
  if (innerWidth > 820) return false;
  if (document.getElementById("menu")?.matches(":popover-open")) return true;
  return [...(openPage()?.querySelectorAll(".sheet") ?? [])].some((sheet) => {
    const { top, bottom } = sheet.getBoundingClientRect();
    return top <= 0 && bottom >= innerHeight;
  });
}

/** Draws a frame only while something moves and somebody can see it. */
function Pulse() {
  const advance = useThree((s) => s.advance);
  useEffect(() => {
    const events = new AbortController();
    let until = 0;
    // What a visitor does still moves the camera and K27 for a moment.
    for (const type of ["pointermove", "pointerdown", "scroll", "resize", "keydown", "click"])
      addEventListener(type, () => (until = performance.now() + 2500), { passive: true, signal: events.signal });
    const tick = () => {
      if (!S.active) return;
      const starting = !document.documentElement.classList.contains("live"),
        moving = starting || !(calm || S.paused) || performance.now() < until || gsap.isTweening(S) || S.hop.t < 1 || S.swaps[S.index]?.t < 1;
      if (moving && (starting || !covered())) advance(performance.now() / 1000);
    };
    gsap.ticker.add(tick);
    return () => {
      events.abort();
      gsap.ticker.remove(tick);
    };
  }, [advance]);
  return null;
}

/** What K27 says. */
function Bubble() {
  const [line, setLine] = useState({ text: "" });
  const span = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    S.say = (text) => setLine({ text });
    return () => {
      S.say = undefined;
    };
  }, []);
  useEffect(() => {
    if (!line.text) return;
    S.bubble = span.current!.offsetWidth;
    const show = gsap
      .timeline()
      .fromTo(span.current, { opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1, duration: 0.45, ease: "back.out(2)" })
      .to(span.current, { opacity: 0, duration: 0.4 }, 5);
    return () => {
      show.kill();
    };
  }, [line]);
  return (
    <div id="bubble">
      <span ref={span}>{line.text}</span>
    </div>
  );
}

/** The one canvas of the site. It stays while pages change, and brings the matter to each of them. */
export default function Matter() {
  const pathname = usePathname(),
    [active, setActive] = useState(false);
  const [level, setLevel] = useState(0),
    [dpr, setDpr] = useState<number | [number, number]>(quality.dpr);
  const [lit, setLit] = useState(false),
    [built, setBuilt] = useState(false),
    [guided, setGuided] = useState(false),
    [settled, setSettled] = useState(false),
    [lost, setLost] = useState(false);
  const onLit = useCallback(() => setLit(true), []),
    onBuilt = useCallback(() => setBuilt(true), []),
    onGuided = useCallback(() => {
      loaded("guide");
      setGuided(true);
    }, []),
    onSettled = useCallback(() => setSettled(true), []),
    onFail = useCallback(() => setLost(true), []);
  // The first frame waits for every program that still compiles, so nothing is drawn before all of them are there.
  const compiled = built && guided;

  useLayoutEffect(() => {
    const look = () => {
      const open = visit();
      S.active = open;
      setActive(open);
    };
    look();
    addEventListener("resize", look);
    // Also hears of a page that arrives late, and of a list that is filtered.
    const watch = new ResizeObserver(look);
    watch.observe(document.body);
    return () => {
      S.active = false;
      removeEventListener("resize", look);
      watch.disconnect();
    };
  }, [pathname]);

  useEffect(() => {
    if (able && !lost) return;
    skipLoader();
    // the pages close the room that they keep for the matter
    document.documentElement.classList.add("plain");
  }, [lost]);

  useEffect(() => {
    if (!settled || lost || !active) return;
    let left = false;
    openLoader(() => {
      if (left) return;
      // from here on, the matter shows the name instead of the heading
      document.documentElement.classList.add("live");
      gather();
    });
    return () => {
      left = true;
      document.documentElement.classList.remove("live");
      rest();
    };
  }, [settled, lost, active]);

  if (!able || lost) return null;
  return (
    <>
      <div className="matter" aria-hidden="true" hidden={!active}>
        <div className="stage">
          <Canvas
            // three.js replaces the default of React Three Fiber with this, and then compiles every program again
            shadows={quality.shadows && "percentage"}
            dpr={dpr}
            frameloop="never" // Pulse draws the frames
            gl={{ antialias: false, powerPreference: "high-performance", stencil: false }}
            camera={{ fov: 34, near: 0.1, far: 90, position: [0, 0, 14] }}
            eventSource={document.body}
            eventPrefix="client"
            onCreated={({ gl }) => gl.domElement.addEventListener("webglcontextlost", () => setLost(true), { once: true })}
          >
            <Studio level={level} />
            <Tuner compiled={compiled} level={level} setLevel={setLevel} setDpr={setDpr} onSettled={onSettled} />
            {compiled && <Pulse />}
            <Director />
            <Pointer />
            <Swarm level={level} settled={settled} onLit={onLit} onBuilt={onBuilt} onFail={onFail} />
            <Guide lit={lit} onReady={onGuided} />
            <Finish level={level} />
          </Canvas>
        </div>
        <Bubble />
      </div>
      {settled && active && <Switches besideAsk={pathname === "/"} />}
    </>
  );
}
