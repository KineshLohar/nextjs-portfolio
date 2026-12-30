import { useFrame, useThree } from "@react-three/fiber";
import { Bloom, EffectComposer, ToneMapping, Vignette } from "@react-three/postprocessing";
import { BloomEffect, ToneMappingMode } from "postprocessing";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

import { leap, type Shown } from "./between";
import { calm, quality } from "./device";
import { loaded } from "./loading";
import { fly, poke } from "./play";
import { formIndex } from "./names";
import { S, scenes, type Scene } from "./store";
import { rehearse, warm } from "./warm";

const mix = THREE.MathUtils.lerp;
const ease = (t: number) => t * t * (3 - 2 * t);

/** Linear values that the tone mapping turns into #141416. */
const ground = [0.0334, 0.0334, 0.0352] as const;

const panels: [position: [number, number, number], width: number, height: number, light: number, colour: string][] = [
  [[-6, 7, 6], 6, 3, 11, "#fff"],
  [[8, 4, -2], 2, 7, 20, "#fff"],
  [[-4, 5, -6], 8, 1.6, 15, "#fff"],
  [[2, -1, 9], 8, 1.4, 2.6, "#fff"],
  [[-9, 0, -1], 1, 6, 5, "#fff"],
  [[6, -2, -6], 0.6, 5, 4, "#D4FF3F"],
];

/** Large soft panels on black, baked once. This is what gives the metal its edges. */
export async function bakeStudio(gl: THREE.WebGLRenderer, scene: THREE.Scene, after: Promise<void>) {
  const room = new THREE.Scene();
  room.background = new THREE.Color("#060607");
  const lights = panels.map(([p, w, h, i, c]) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide }),
    );
    m.position.set(...p);
    m.lookAt(0, 0, 0);
    room.add(m);
    return m;
  });
  const bake = new THREE.PMREMGenerator(gl),
    fill = () => bake.fromScene(room, 0.02, 0.1, 60);
  await Promise.all([rehearse(gl, () => fill().dispose()), after]);
  const target = fill();
  scene.environment = target.texture;
  bake.dispose();
  lights.forEach((m) => {
    m.geometry.dispose();
    m.material.dispose();
  });
  return () => {
    scene.environment = null;
    target.dispose();
  };
}

export function Studio({ level }: { level: number }) {
  const get = useThree((s) => s.get);
  useEffect(() => {
    get().gl.shadowMap.autoUpdate = level < 1;
  }, [get, level]); // same program, so nothing recompiles
  return (
    <>
      <color attach="background" args={[...ground]} />
      <fog attach="fog" args={[new THREE.Color(...ground), quality.small ? 27 : 17, quality.small ? 62 : 46]} />
      <directionalLight
        position={[-7, 11, 9]}
        intensity={2.1}
        castShadow={quality.shadows}
        shadow-intensity={level < 1 ? 1 : 0}
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0006}
        shadow-normalBias={0.03}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={10}
        shadow-camera-bottom={-8}
        shadow-camera-far={40}
      />
    </>
  );
}

type Tuned = { compiled: boolean; level: number; setLevel: (level: number) => void; setDpr: (dpr: number) => void; onSettled: () => void };
/**
 * Finds a quality level this device can hold, before the intro starts, so nothing resizes mid-scroll.
 * Afterwards it may still drop shadows or the reflection, which never resizes the canvas. Phones have neither.
 */
export function Tuner({ compiled, level, setLevel, setDpr, onSettled }: Tuned) {
  const run = useRef({ n: 0, sum: 0, skip: 3, start: 0, done: false, late: false, scroll: 0, still: 0 });
  useFrame((_, dt) => {
    const r = run.current;
    r.still = scrollY === r.scroll ? r.still + 1 : 0;
    r.scroll = scrollY;
    if (!compiled || document.hidden || r.skip-- > 0) return;
    if (r.late && r.still > 12) {
      setLevel(level + 1);
      setDpr(Math.min(window.devicePixelRatio, quality.dpr[level + 1]));
      Object.assign(r, { late: false, skip: 60, n: 0, sum: 0 });
      return;
    }
    if (r.done && dt > 0.25) {
      r.n = r.sum = 0;
      return;
    } // nothing was drawn for a while, which says nothing about speed
    r.start ||= performance.now();
    r.n++;
    r.sum += dt;
    // Before the intro a few frames are enough, and fewer still where each one takes long.
    if (r.done ? r.n < 90 : r.n < 8 && r.sum < 0.3) return;
    const slow = r.sum / r.n;
    r.n = r.sum = 0;
    if (!r.done) {
      if (slow > 1 / quality.fps && level < 4 && performance.now() - r.start < 1200) {
        const next = Math.min(4, level + (slow > 1 / 40 ? 2 : 1));
        setLevel(next);
        setDpr(Math.min(window.devicePixelRatio, quality.dpr[next]));
        r.skip = 2;
      } else {
        r.done = true;
        r.skip = 60;
        loaded("tuned");
        onSettled();
      }
    } else if (quality.small) {
      // A phone that gets warm gets slow. It draws less, but only while the page stands still.
      r.late ||= slow > 1 / 42 && level < 2;
    } else if (slow > 1 / 46 && level < 2) {
      setLevel(level + 1);
      r.skip = 60;
    }
  });
  return null;
}

/** Turns scroll into matter: which two forms, how far between them, and where the camera is. */
export function Director() {
  const view = useRef({ look: new THREE.Vector3(), next: new THREE.Vector3(), shift: new THREE.Vector2() });
  // Where the camera was when the flight began.
  const before = useRef({ hop: S.hop, at: new THREE.Vector3(), look: new THREE.Vector3(), shift: new THREE.Vector2() });
  const last = useRef<Shown>(undefined),
    pace = useRef(1),
    glide = useRef({ y: 0, scroll: 0, film: "" });
  useFrame(({ camera, size }, dt) => {
    if (!scenes.length) return;
    const { look, next, shift } = view.current,
      was = before.current;
    dt = Math.min(dt, 0.05);
    S.clock += dt;
    pace.current += (Number(!S.paused) - pace.current) * Math.min(1, dt * 5);
    if (!calm) S.time += dt * pace.current;
    // A finger scrolls in jerks, and a swipe is fast. On phones the blocks glide after it. A jump to another place is no swipe.
    const at = glide.current,
      { scrollY } = window;
    if (!quality.small || calm || at.film !== S.film || Math.abs(scrollY - at.scroll) > innerHeight) at.y = scrollY;
    else at.y += (scrollY - at.y) * (1 - Math.exp(-dt * 16));
    at.scroll = scrollY;
    at.film = S.film;
    const y = at.y + 1;
    let i = 0;
    while (i < S.tops.length - 1 && y >= S.tops[i + 1][0]) i++;
    const [top, height] = S.tops[i] ?? [0, 1],
      t = Math.min(1, Math.max(0, (y - top) / height));
    S.index = i;
    S.local = t;
    const a = scenes[Math.min(i, scenes.length - 1)],
      b = scenes[Math.min(i + 1, scenes.length - 1)],
      // Phones show no pause on the homepage: almost all of the way through a section changes the form.
      start = !quality.small ? 0.46 : S.film === "home" ? 0.13 : 0.42,
      far = scenes.length > 1 ? Math.min(1, Math.max(0, (t - start) / (0.98 - start))) : 0,
      go = calm ? Math.round(far) : far;
    // In a case study, a chosen form is the form of the whole page.
    const pieces = a.from ?? formIndex.loose,
      whole = S.swaps[scenes.length - 1]?.to ?? a.form;
    S.building = false;
    if (S.intro < 1 && go === 0) {
      S.from = 0;
      S.to = a.built === undefined ? (S.swaps[i]?.to ?? a.form) : a.built < 1 ? pieces : whole;
      S.mix = S.intro;
    } else if (a.built !== undefined && !(S.swaps[i]?.t < 1 && go === 0)) {
      const ready = mix(a.built, b.built ?? a.built, ease(go));
      S.from = pieces;
      S.to = whole;
      S.mix = ready === 1 ? 1 : ready * S.whole;
      if (S.film === "lost") S.mix += Math.sin(S.time * 0.9) * 0.07 * S.whole;
      S.building = true;
    } else if (S.swaps[i] && go === 0) {
      S.from = S.swaps[i].from;
      S.to = S.swaps[i].to;
      S.mix = S.swaps[i].t;
    } else {
      S.from = S.swaps[i]?.to ?? a.form;
      S.to = S.swaps[i + 1]?.to ?? b.form;
      S.mix = a === b ? 0 : go;
    }
    // A form that is still being built is the sea until it is ready.
    if (!S.made.has(S.from)) S.from = formIndex.sea;
    if (!S.made.has(S.to)) S.to = formIndex.sea;
    // Whatever makes the goal jump, such as an anchor, find in page or a scroll during a rebuild, the blocks fly there.
    if (last.current && S.hop === was.hop && S.hop.t > 0.1 && leap(last.current, S) > 0.25) fly();
    last.current = { from: S.from, to: S.to, mix: S.mix };
    if (S.hop !== was.hop) {
      was.hop = S.hop;
      was.at.copy(camera.position);
      was.look.copy(look);
      was.shift.copy(shift);
    }
    const m = ease(go),
      portrait = size.width < 820,
      wave = Math.sin(S.time * 0.13) * 0.09;
    S.drag += S.dragSpeed;
    S.dragSpeed *= 0.94;
    if (!S.pointer.down) S.drag *= 0.985;
    if (S.film === "projects" && !calm && !S.pointer.down && !S.picks[formIndex.ringA]) S.turn += dt * pace.current * 0.07;
    const drift = (v: number) => (calm ? 0 : (v - 0.2) * 0.28),
      hold = mix(drift(t), drift(0), m); // ends exactly where the next section begins
    const turnOf = (s: Scene) => (portrait ? (s.azPhone ?? s.az) : s.az),
      az = mix(turnOf(a), turnOf(b), m) + S.drag + wave + hold + S.pointer.x * 0.07 * (portrait || calm ? 0 : 1),
      el = Math.min(1.2, Math.max(-0.12, mix(a.el, b.el, m) + S.pointer.y * (calm ? 0 : -0.045)));
    const wide = Math.max(1, 1.62 / (size.width / size.height)),
      reach = (s: Scene) => s.dist * (portrait ? s.far : Math.min(wide, 1.35));
    let dist = mix(reach(a), reach(b), m) * (1 - 0.16 * Math.sin(go * Math.PI));
    if (S.intro < 1) dist *= 1 + (1 - ease(S.intro)) * 0.22;
    const travel = (s: Scene, v: number) => (s.id === "experience" ? 2.6 - ease(calm ? 0.5 : Math.min(v / 0.6, 1)) * 4.6 : 0);
    look.set(...a.target).lerp(next.set(...b.target), m);
    look.y += mix(travel(a, t), a === b ? travel(a, t) : travel(b, 0), m);
    camera.position.set(
      look.x + Math.sin(az) * Math.cos(el) * dist,
      look.y + Math.sin(el) * dist,
      look.z + Math.cos(az) * Math.cos(el) * dist,
    );
    const sa = portrait ? a.phone : a.shift,
      sb = portrait ? b.phone : b.shift;
    shift.set(mix(sa[0], sb[0], m), mix(sa[1], sb[1], m));
    if (S.hop.t < 1) {
      // Sideways it leaves early, so that it does not fly behind the new text.
      const soon = 1 - (1 - S.hop.t) ** 3,
        there = S.hop.unwind ? soon : ease(S.hop.t);
      camera.position.lerpVectors(was.at, camera.position, there);
      look.lerpVectors(was.look, look, there);
      shift.lerpVectors(was.shift, shift, soon);
    }
    camera.lookAt(look);
    if (S.launch > 0) camera.position.z -= S.launch * S.launch * 9;
    (camera as THREE.PerspectiveCamera).setViewOffset(
      size.width,
      size.height,
      -shift.x * size.width,
      -shift.y * size.height,
      size.width,
      size.height,
    );
    S.look.x += (S.pointer.x - S.look.x) * 0.09;
    S.look.y += (S.pointer.y - S.look.y) * 0.09;
  }, -2);
  return null;
}

/** K27's own meshes, each on a pivot, so that its parts can move. */
function prepare(model: THREE.Group) {
  const parts: Record<string, THREE.Group> = {},
    base = model.getObjectByName("k27_body")!.parent!;
  model.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.castShadow = true;
    if (o.material.name === "lime_light") {
      o.material.dispose();
      o.material = new THREE.MeshBasicMaterial({ color: new THREE.Color("#D4FF3F").multiplyScalar(1.7) });
    }
  });
  [...base.children].forEach((o) => {
    const pivot = new THREE.Group();
    base.add(pivot);
    pivot.add(o);
    parts[o.name] = pivot;
  });
  return parts;
}

function release(model: THREE.Object3D) {
  model.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.geometry.dispose();
    for (const value of Object.values(o.material)) if (value instanceof THREE.Texture) value.dispose();
    o.material.dispose();
  });
}

/** K27, the guide. It hovers beside each form, watches the pointer and leads the way. */
export function Guide({ lit, onReady }: { lit: boolean; onReady: () => void }) {
  const get = useThree((s) => s.get);
  const [model, setModel] = useState<THREE.Group>(),
    [robot, setRobot] = useState<THREE.Group>(),
    root = useRef<THREE.Group>(null),
    inner = useRef<THREE.Group>(null),
    last = useRef("");
  const parts = useRef<ReturnType<typeof prepare>>(null);
  const move = useRef({ at: new THREE.Vector3(-14, 6, 4), goal: new THREE.Vector3(), speed: new THREE.Vector3(), v: new THREE.Vector3() });

  useEffect(() => {
    let off = false,
      own: THREE.Group | undefined;
    new GLTFLoader()
      .setMeshoptDecoder(MeshoptDecoder)
      .loadAsync("/k27.glb")
      .then(({ scene }) => {
        if (off) return release(scene);
        own = scene;
        parts.current = prepare(scene);
        setModel(scene);
      })
      .catch(() => !off && onReady()); // the matter also works without its guide
    return () => {
      off = true;
      if (own) release(own);
    };
  }, [onReady]);

  // Its material needs the light, or it would compile twice.
  useEffect(() => {
    if (!model || !lit) return;
    let off = false;
    const { gl, camera, scene } = get();
    warm(gl, model, camera, scene)
      .then(() => !off && setRobot(model))
      .catch(() => {})
      .finally(() => !off && onReady());
    return () => {
      off = true;
    };
  }, [model, lit, get, onReady]);

  useFrame(({ camera, size }, dt) => {
    if (!parts.current || !root.current || !inner.current || !scenes.length) return;
    const { at, goal, speed, v } = move.current;
    dt = Math.min(dt, 0.05);
    const portrait = size.width < 820,
      a = scenes[Math.min(S.index, scenes.length - 1)],
      b = scenes[Math.min(S.index + 1, scenes.length - 1)],
      lead = ease(Math.min(1, Math.max(0, (S.local - 0.42) / 0.36)));
    const pa = portrait ? a.botPhone : a.bot,
      pb = portrait ? b.botPhone : b.bot;
    // positions are relative to the camera, so K27 never leaves the frame
    goal.set(...pa).lerp(v.set(...pb), lead);
    goal.applyAxisAngle(THREE.Object3D.DEFAULT_UP, Math.atan2(camera.position.x, camera.position.z));
    if (S.intro < 0.45) goal.set(0, 9, 3);
    // K27 darts to where the project will be, and moves aside when the matter has caught up.
    const darting = S.hop.lead && S.hop.t < 0.55;
    if (darting) goal.copy(camera.position).multiplyScalar(0.4);
    goal.y += Math.sin(S.time * 1.4) * 0.12;
    const climb = (s: Scene) => (s.id === "experience" ? 0.9 : 0);
    goal.y += camera.position.y * mix(climb(a), climb(b), lead);
    speed.addScaledVector(v.copy(goal).sub(at), dt * (darting ? 90 : 26)).multiplyScalar(Math.exp(-dt * (darting ? 12 : 6.2)));
    at.addScaledVector(speed, dt);
    if (calm) at.copy(goal);
    Object.assign(S.guide, { x: at.x, y: at.y, z: at.z });
    root.current.position.copy(at);
    root.current.scale.setScalar(portrait ? 0.72 : 0.56);
    root.current.quaternion.copy(camera.quaternion);
    v.copy(at).project(camera);
    const x = (v.x * 0.5 + 0.5) * size.width,
      y = (-v.y * 0.5 + 0.5) * size.height;
    const turn = (from: number, to: number, own: number) => mix(own, THREE.MathUtils.clamp((to - from) * 1.6, -1.3, 1.3), S.gazing);
    inner.current.rotation.set(
      -turn(v.y, S.gaze.y, S.look.y) * 0.45 + speed.y * -0.03,
      turn(v.x, S.gaze.x, S.look.x) * 0.75 + speed.x * 0.05 + S.spin,
      speed.x * -0.05 + Math.sin(S.time * 0.9) * 0.04 + S.shrug * 0.22,
    );
    const { k27_eye: eye, k27_vane_l: left, k27_vane_r: right } = parts.current,
      flap = speed.y * 0.06 + Math.sin(S.time * 2) * 0.05;
    eye.scale.set(1, Math.sin(S.time * 0.9) > 0.995 ? 0.1 : 1, 1);
    left.position.x = -0.05 - Math.abs(speed.x) * 0.02;
    left.rotation.x = flap;
    right.rotation.x = -flap;
    left.position.y = right.position.y = S.shrug * 0.32;
    const now = lead > 0.6 ? Math.min(S.index + 1, scenes.length - 1) : S.index;
    const place = `${S.film} ${now}`;
    if (S.intro > 0.9 && S.hop.t > 0.6 && place !== last.current) {
      last.current = place;
      S.say?.(scenes[Math.min(now, scenes.length - 1)].says);
    }
    const bubble = document.getElementById("bubble");
    if (bubble) {
      const w = S.bubble;
      bubble.style.transform = `translate(${Math.min(size.width - w - 14, Math.max(14, x - (portrait ? w + 30 : x > size.width * 0.5 ? w + 60 : -62)))}px, ${Math.max(78, y - 20)}px)`;
    }
  });

  if (!robot) return null;
  return (
    <group ref={root}>
      <group
        ref={inner}
        onClick={(e) => {
          e.stopPropagation();
          poke();
        }}
      >
        <primitive object={robot} />
      </group>
    </group>
  );
}

/** The glow is soft, so on phones half the size is enough for it. It costs more there than all of the blocks. */
function halve(bloom: BloomEffect | null) {
  if (!bloom || Object.hasOwn(bloom, "setSize")) return;
  bloom.setSize = (width, height) => BloomEffect.prototype.setSize.call(bloom, width / 2, height / 2);
}

/** The tone mapping always runs, so colours stay the same at every quality level. */
export const Finish = ({ level }: { level: number }) => (
  <EffectComposer multisampling={quality.small || level > 1 ? 0 : 4} stencilBuffer={false}>
    <>{level < 4 && <Bloom mipmapBlur luminanceThreshold={1.1} luminanceSmoothing={0.2} {...(quality.small && { ref: halve, levels: 7 })} intensity={0.34} radius={0.6} />}</>
    <ToneMapping mode={ToneMappingMode.NEUTRAL} />
    <Vignette offset={0.25} darkness={0.55} />
  </EffectComposer>
);
