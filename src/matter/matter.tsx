"use client";

import { Canvas, useThree } from "@react-three/fiber";
import gsap from "gsap";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import * as THREE from "three";

import { able, quality } from "./device";
import { skipLoader } from "./loading";
import { gather, openLoader, rest } from "./play";
import { Director, Finish, Guide, Studio, Tuner } from "./stage";
import { measure, S, scenes } from "./store";
import { Swarm } from "./swarm";

/** The pointer pushes the blocks, a drag turns the form, and a click sends a wave through it. */
function Pointer() {
  const get = useThree((s) => s.get);
  useEffect(() => {
    if (process.env.NODE_ENV === "development") Object.assign(window, { matter: { S, scenes, get } });

    const events = new AbortController(),
      { signal } = events,
      { pointer } = S;
    const point = (e: PointerEvent) => {
      if (pointer.down && pointer.lastX !== null) S.dragSpeed = (pointer.lastX - e.clientX) * 0.0016;
      pointer.lastX = e.clientX;
      pointer.x = (e.clientX / innerWidth) * 2 - 1;
      pointer.y = 1 - (e.clientY / innerHeight) * 2;
      pointer.active = 1;
    };
    const down = (e: PointerEvent) => {
      point(e);
      if (!S.active || (e.target instanceof Element && e.target.closest("a, button, input, textarea, label"))) return;
      pointer.down = 1;
      // The wave starts where the click meets the plane through the middle of the form.
      const { camera } = get(),
        away = new THREE.Vector3(pointer.x, pointer.y, 0.5).unproject(camera).sub(camera.position).normalize();
      const ahead = camera.getWorldDirection(new THREE.Vector3());
      const { x, y, z } = away.multiplyScalar(-camera.position.dot(ahead) / away.dot(ahead)).add(camera.position);
      Object.assign(S.shock, { at: S.time, x, y, z });
    };
    const up = (e: PointerEvent) => {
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

/** The one canvas of the site. It stays while pages change, and rests on pages without sections for it. */
export default function Matter({ active }: { active: boolean }) {
  const [level, setLevel] = useState(0),
    [dpr, setDpr] = useState<number | [number, number]>(quality.dpr);
  const [built, setBuilt] = useState(false),
    [guided, setGuided] = useState(false),
    [settled, setSettled] = useState(false),
    [lost, setLost] = useState(false);
  const onBuilt = useCallback(() => setBuilt(true), []),
    onGuided = useCallback(() => setGuided(true), []),
    onSettled = useCallback(() => setSettled(true), []),
    onFail = useCallback(() => setLost(true), []);
  const ready = guided && settled;

  useLayoutEffect(() => {
    if (!active) return;
    S.active = true;
    measure();
    addEventListener("resize", measure);
    const watch = new ResizeObserver(measure);
    watch.observe(document.body);
    return () => {
      S.active = false;
      removeEventListener("resize", measure);
      watch.disconnect();
    };
  }, [active]);

  useEffect(() => {
    if (!able || lost) skipLoader();
  }, [lost]);

  useEffect(() => {
    if (!ready || lost || !active) return;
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
  }, [ready, lost, active]);

  if (!able || lost) return null;
  return (
    <div className="matter" aria-hidden="true" hidden={!active}>
      <div className="stage">
        <Canvas
          shadows={quality.shadows}
          dpr={dpr}
          frameloop={active ? "always" : "never"}
          gl={{ antialias: false, powerPreference: "high-performance", stencil: false }}
          camera={{ fov: 34, near: 0.1, far: 90, position: [0, 0, 14] }}
          eventSource={document.body}
          eventPrefix="client"
          onCreated={({ gl }) => gl.domElement.addEventListener("webglcontextlost", () => setLost(true), { once: true })}
        >
          <Studio level={level} />
          <Tuner built={built} level={level} setLevel={setLevel} setDpr={setDpr} onSettled={onSettled} />
          <Director />
          <Pointer />
          <Swarm level={level} onBuilt={onBuilt} onFail={onFail} />
          <Guide onReady={onGuided} />
          <Finish level={level} />
        </Canvas>
      </div>
      <Bubble />
    </div>
  );
}
