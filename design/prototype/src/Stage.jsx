import { useEffect, useMemo, useRef } from "react";
import { useFrame, useLoader, useThree } from "@react-three/fiber";
import { EffectComposer, Bloom, Vignette, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import * as THREE from "three";
import { S, scenes, quality, calm } from "./store.js";

const mix = THREE.MathUtils.lerp, ease = (t) => t * t * (3 - 2 * t);

/** Linear values that the tone mapping turns into #141416. */
export const ground = [0.0334, 0.0334, 0.0352];

/** Large soft panels on black, baked once. This is what gives the metal its edges. */
export function Studio({ level }) {
  const { gl, scene } = useThree();
  useEffect(() => { gl.shadowMap.autoUpdate = level < 1; }, [gl, level]); // same program, so nothing recompiles
  useEffect(() => {
    const room = new THREE.Scene(); room.background = new THREE.Color("#060607");
    for (const [p, w, h, i, c] of [[[-6, 7, 6], 6, 3, 11, "#fff"], [[8, 4, -2], 2, 7, 20, "#fff"], [[-4, 5, -6], 8, 1.6, 15, "#fff"], [[2, -1, 9], 8, 1.4, 2.6, "#fff"], [[-9, 0, -1], 1, 6, 5, "#fff"], [[6, -2, -6], 0.6, 5, 4, "#D4FF3F"]]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); room.add(m);
    }
    const bake = new THREE.PMREMGenerator(gl), target = bake.fromScene(room, 0.02, 0.1, 60); scene.environment = target.texture; bake.dispose();
    return () => target.dispose();
  }, [gl, scene]);
  return (
    <>
      <color attach="background" args={ground} /><fog attach="fog" args={[new THREE.Color(...ground), quality.small ? 27 : 17, quality.small ? 62 : 46]} />
      <directionalLight position={[-7, 11, 9]} intensity={2.1} castShadow={quality.shadows} shadow-intensity={level < 1 ? 1 : 0} shadow-mapSize={[2048, 2048]} shadow-bias={-0.0006} shadow-normalBias={0.03} shadow-camera-left={-12} shadow-camera-right={12} shadow-camera-top={10} shadow-camera-bottom={-8} shadow-camera-far={40} />
    </>
  );
}

/**
 * Finds a quality level this device can hold, before the intro starts, so nothing resizes mid-scroll.
 * Afterwards it may still drop shadows or the reflection, which never resizes the canvas.
 */
export function Tuner({ level, setLevel, onSettled, built }) {
  const { setDpr } = useThree(), run = useRef({ n: 0, sum: 0, skip: 5, start: 0, done: false });
  useFrame((_, dt) => {
    const r = run.current; if (window.__TEST) { if (!r.done) { r.done = true; onSettled(); } return; }
    if (!built || document.hidden || r.skip-- > 0) return;
    r.start ||= performance.now(); r.n++; r.sum += dt; if (r.n < (r.done ? 90 : 9)) return;
    const slow = r.sum / r.n; r.n = r.sum = 0;
    if (!r.done) {
      if (slow > 1 / 45 && level < 4 && performance.now() - r.start < 2600) { const next = Math.min(4, level + (slow > 1 / 20 ? 2 : 1)); setLevel(next); setDpr(Math.min(window.devicePixelRatio, [1.75, 1.25, 1, 0.85, 0.75][next])); r.skip = 4; }
      else { r.done = true; r.skip = 60; onSettled(); }
    } else if (slow > 1 / 28 && level < 2) { setLevel(level + 1); r.skip = 60; }
  });
  return null;
}

/** Turns scroll into matter: which two forms, how far between them, and where the camera is. */
export function Director() {
  const { camera, size } = useThree();
  const eye = useMemo(() => ({ look: new THREE.Vector3() }), []);
  useFrame((_, dt) => {
    dt = Math.min(dt, 0.05); if (!calm) S.time += dt;
    const y = window.scrollY + 1; let i = 0; while (i < S.tops.length - 1 && y >= S.tops[i + 1][0]) i++;
    const [top, height] = S.tops[i] ?? [0, 1], t = Math.min(1, Math.max(0, (y - top) / height)); S.index = i; S.local = t;
    const a = scenes[i], b = scenes[Math.min(i + 1, scenes.length - 1)], start = quality.small ? 0.42 : 0.46, go = Math.min(1, Math.max(0, (t - start) / (0.98 - start)));
    if (S.intro < 1 && go === 0) { S.from = 0; S.to = a.form; S.mix = S.intro; }
    else if (S.swaps[i] && go === 0) { S.from = S.swaps[i].from; S.to = S.swaps[i].to; S.mix = S.swaps[i].t; }
    else { S.from = S.swaps[i]?.to ?? a.form; S.to = S.swaps[i + 1]?.to ?? b.form; S.mix = a === b ? 0 : go; }
    const m = ease(go), portrait = size.width < 820, wave = Math.sin(S.time * 0.13) * 0.09;
    S.drag += S.dragSpeed; S.dragSpeed *= 0.94; if (!S.pointer.down) S.drag *= 0.985;
    const drift = (v) => (v - 0.2) * 0.28, hold = mix(drift(t), drift(0), m), // ends exactly where the next section begins
       turnOf = (s) => (portrait ? s.azPhone ?? s.az : s.az), az = mix(turnOf(a), turnOf(b), m) + S.drag + wave + hold + S.pointer.x * 0.07 * (portrait ? 0 : 1), el = Math.min(1.2, Math.max(-0.12, mix(a.el, b.el, m) + S.pointer.y * -0.045));
    const wide = Math.max(1, 1.62 / (size.width / size.height)), reach = (s) => s.dist * (portrait ? s.far : Math.min(wide, 1.35));
    let dist = mix(reach(a), reach(b), m) * (1 - 0.16 * Math.sin(go * Math.PI)); if (S.intro < 1) dist *= 1 + (1 - ease(S.intro)) * 0.22;
    eye.look.set(...a.target).lerp(new THREE.Vector3(...b.target), m); const travel = (s, v) => (s.id === "experience" ? 2.6 - ease(Math.min(v / 0.6, 1)) * 4.6 : 0); eye.look.y += mix(travel(a, t), a === b ? travel(a, t) : travel(b, 0), m);
    camera.position.set(eye.look.x + Math.sin(az) * Math.cos(el) * dist, eye.look.y + Math.sin(el) * dist, eye.look.z + Math.cos(az) * Math.cos(el) * dist); camera.lookAt(eye.look);
    if (S.launch > 0) camera.position.z -= S.launch * S.launch * 9;
    const sa = portrait ? a.phone : a.shift, sb = portrait ? b.phone : b.shift;
    camera.setViewOffset(size.width, size.height, -mix(sa[0], sb[0], m) * size.width, -mix(sa[1], sb[1], m) * size.height, size.width, size.height);
    S.look.x += (S.pointer.x - S.look.x) * 0.09; S.look.y += (S.pointer.y - S.look.y) * 0.09;
  }, -2);
  return null;
}

/** K27, the guide. It hovers beside each form, watches the pointer and leads the way. */
export function Guide({ onSay }) {
  const { scene } = useLoader(GLTFLoader, "k27/k27.gltf"), { size, camera } = useThree(), root = useRef(), inner = useRef(), last = useRef(-1);
  const parts = useMemo(() => {
    const found = {}, base = scene.getObjectByName("k27_body").parent;
    scene.traverse((o) => { if (!o.isMesh) return; o.castShadow = true; if (o.material.name === "lime_light") o.material = new THREE.MeshBasicMaterial({ color: new THREE.Color("#D4FF3F").multiplyScalar(1.7) }); });
    [...base.children].forEach((o) => { const pivot = new THREE.Group(); base.add(pivot); pivot.add(o); found[o.name] = pivot; });
    return found;
  }, [scene]);
  const at = useMemo(() => new THREE.Vector3(-14, 6, 4), []), goal = useMemo(() => new THREE.Vector3(), []), speed = useMemo(() => new THREE.Vector3(), []), v = useMemo(() => new THREE.Vector3(), []);
  useFrame((_, dt) => {
    dt = Math.min(dt, 0.05); const portrait = size.width < 820, a = scenes[S.index], b = scenes[Math.min(S.index + 1, scenes.length - 1)], lead = ease(Math.min(1, Math.max(0, (S.local - 0.42) / 0.36)));
    const pa = portrait ? a.botPhone : a.bot, pb = portrait ? b.botPhone : b.bot;
    // positions are relative to the camera, so K27 never leaves the frame
    goal.set(...pa).lerp(v.set(...pb), lead); goal.applyAxisAngle(THREE.Object3D.DEFAULT_UP, Math.atan2(camera.position.x, camera.position.z)); if (S.intro < 0.45) goal.set(0, 9, 3);
    goal.y += Math.sin(S.time * 1.4) * 0.12; const climb = (s) => (s.id === "experience" ? 0.9 : 0); goal.y += camera.position.y * mix(climb(a), climb(b), lead);
    speed.addScaledVector(v.copy(goal).sub(at), dt * 26).multiplyScalar(Math.exp(-dt * 6.2)); at.addScaledVector(speed, dt);
    root.current.position.copy(at); root.current.scale.setScalar(portrait ? 0.72 : 0.56);
    root.current.quaternion.copy(camera.quaternion); inner.current.rotation.set(-S.look.y * 0.45 + speed.y * -0.03, S.look.x * 0.75 + speed.x * 0.05, speed.x * -0.05 + Math.sin(S.time * 0.9) * 0.04 + S.kick * Math.PI * 2 * 0);
    inner.current.rotation.y += S.spin ?? 0;
    const blink = Math.sin(S.time * 0.9) > 0.995 ? 0.1 : 1; parts.k27_eye.scale.set(1, blink, 1); parts.k27_vane_l.position.x = -0.05 - Math.abs(speed.x) * 0.02; parts.k27_vane_l.rotation.x = speed.y * 0.06 + Math.sin(S.time * 2) * 0.05; parts.k27_vane_r.rotation.x = -speed.y * 0.06 - Math.sin(S.time * 2) * 0.05;
    const now = lead > 0.6 ? Math.min(S.index + 1, scenes.length - 1) : S.index; if (S.intro > 0.9 && now !== last.current) { last.current = now; onSay(scenes[now].says); }
    v.copy(at).project(camera); S.bubble = [(v.x * 0.5 + 0.5) * size.width, (-v.y * 0.5 + 0.5) * size.height];
    const el = document.getElementById("bubble"); if (el) { const w = el.offsetWidth, x = Math.min(size.width - w - 14, Math.max(14, S.bubble[0] - (portrait ? w + 30 : S.bubble[0] > size.width * 0.72 ? w + 60 : -62))); el.style.transform = `translate(${x}px, ${Math.max(78, S.bubble[1] - 20)}px)`; }
  });
  return <group ref={root}><group ref={inner} onClick={(e) => { e.stopPropagation(); S.poke?.(); }}><primitive object={scene} /></group></group>;
}

/** The tone mapping always runs, so colours stay the same at every quality level. */
export const Finish = ({ level }) => (
  <EffectComposer multisampling={quality.small || level > 1 ? 0 : 4} stencilBuffer={false}>
    {level < 4 && <Bloom mipmapBlur luminanceThreshold={1.1} luminanceSmoothing={0.2} intensity={0.34} radius={0.6} />}
    <ToneMapping mode={ToneMappingMode.NEUTRAL} />
    <Vignette offset={0.25} darkness={0.55} />
  </EffectComposer>
);
