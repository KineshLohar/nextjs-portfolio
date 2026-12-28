import { CapsuleGeometry, DirectionalLight, type Group, Mesh, PerspectiveCamera, PointLight, Scene, Vector3 } from "three";

import { arrive, clamp, damp, degToRad, ease, lerp, mix, type Vec } from "../ease";
import { type CoreState, loadCore } from "../parts/core";
import { loadCartridges } from "../parts/cartridge";
import { type K27State, loadK27 } from "../parts/k27";
import { type ProjectObject, projectObjects } from "../parts/objects";
import { createRail } from "../parts/rail";
import type { Studio } from "../studio";
import { type Box, CONTACT_NEWS, type ContactNews, type Input, type Point, type Shape, type StageScene } from "../types";

/** When the opening move is over, in seconds. */
const OPENED = 2.2;

/** The camera never moves: the machines do, so they always stand in the same light. */
const FRAME = { width: 1600, height: 900 };
const EYE: Vec = [0.15, 3.2, 13.6];
const LOOK: Vec = [-0.35, 0.05, 0];

type Kind = "hero" | "about" | "project" | "skills" | "experience" | "contact";
/** Which part of the camera's picture is shown, and where on the canvas. The box is in shares of the canvas. */
type View = { cut: Box; box: Box | null };
/** How a picture is composed while its text is being read. */
type Rest = { view: View; core: CoreState; k27: K27State; level: number };

const box = (left: number, top: number, width: number, height: number): Box => ({ left, top, width, height });
const right = box(0.42, 0.1, 0.55, 0.8);
const left = box(0.03, 0.14, 0.48, 0.78);
const whole = box(0.03, 0.03, 0.94, 0.92);

const all = (value: number, count = 5) => Array<number>(count).fill(value);
/** The part of the picture in the still of the hero, also for the script that draws it. */
export const heroCuts = { wide: box(520, 155, 1000, 650), tall: box(806, 142, 744, 690) };

const heroK27: Record<"wide" | "tall", { at: Vec; turn: Vec; size: number; sleep: number }> = {
  wide: { at: [-0.35, 0.25, 2.6], turn: [4, 17, 7], size: 0.86, sleep: 0.5 },
  tall: { at: [0.98, -0.92, 2.6], turn: [4, 8, 7], size: 0.72, sleep: 0.12 },
};
const HERO_CORE: Vec = [2.35, -1.72, -1];
/** Where K27 is while the rail moves past it. */
const railHome: Vec = [-0.1, -0.15, 2.4];
const RAIL_SIZE = 0.86;
/** How bright each layer is when it is open. The screens need more light than the glass. */
const LIT = [1, 1.1, 1.6, 1, 2.4];

const awake = { awake: 1, eye: 1, alive: 1, open: 0 };

/** Where K27 looks to see the text: beside the scene, or below it. */
const towardsText = (beside: boolean, side: -1 | 1): Point => (beside ? { x: side * 0.9, y: 0.05 } : { x: side * 0.25, y: 0.75 });

function compose(kind: Kind, { phone, beside }: Shape): Rest {
  const hero = phone ? "tall" : "wide";
  switch (kind) {
    case "hero":
      return {
        view: { cut: heroCuts[hero], box: null },
        core: { at: HERO_CORE, turn: 33, size: 0.86, gaps: all(1, 4), glow: all(1), slide: all(0), run: 1, rods: 1 },
        k27: { ...heroK27[hero], ...awake, look: null },
        level: 1,
      };
    case "about":
      return {
        view: { cut: beside ? box(410, 60, 800, 780) : box(400, 40, 880, 800), box: beside ? right : whole },
        core: {
          at: [1.55, -1.75, -5],
          turn: 40,
          size: 0.86,
          gaps: all(0, 4),
          glow: [1, 0, 0, 0, 0],
          slide: all(0),
          run: 1,
          rods: 1,
        },
        k27: { at: [-0.3, 0.12, 3.1], turn: [3, -14, 5], size: 1.12, ...awake, look: towardsText(beside, -1) },
        level: 1,
      };
    case "project":
      return {
        view: { cut: beside ? box(420, 30, 840, 860) : box(370, 10, 960, 900), box: beside ? right : whole },
        core: { at: [2.3, -1.3, -6], turn: 33, size: 0.86, gaps: all(0.9, 4), glow: all(0.55), slide: all(0), run: 1, rods: 1 },
        k27: { at: [-1.95, 1.72, 0.6], turn: [10, 30, 5], size: 0.46, ...awake, look: { x: 0.45, y: 0.4 } },
        level: 1,
      };
    case "skills":
      return {
        view: { cut: beside ? box(440, 150, 690, 715) : box(425, 130, 715, 740), box: beside ? left : whole },
        core: {
          at: [-0.35, -2.05, -0.2],
          turn: 33,
          size: 0.68,
          gaps: all(1.85, 4),
          glow: all(0.1),
          slide: all(0),
          run: 1,
          rods: 0,
        },
        k27: { at: [-2.1, 1.6, 0.9], turn: [6, 34, 4], size: 0.36, ...awake, look: { x: 0.5, y: 0.2 } },
        level: 0.85,
      };
    case "experience":
      return {
        view: { cut: beside ? box(420, 60, 780, 780) : box(310, 40, 900, 820), box: beside ? right : whole },
        core: { at: [0, 0, 0], turn: 33, size: 0.62, gaps: all(0, 4), glow: [1, 0, 0, 0, 0], slide: all(0), run: 1, rods: 1 },
        k27: { at: railHome, turn: [3, -12, 3], size: 0.86, ...awake, look: towardsText(beside, -1) },
        level: 1,
      };
    case "contact":
      return {
        view: { cut: box(380, 20, 880, 820), box: beside ? left : whole },
        core: {
          at: [0.35, -1.35, 0],
          turn: 33,
          size: 0.92,
          gaps: all(0, 4),
          glow: [1, 0, 0, 0, 0],
          slide: all(0),
          run: 1,
          rods: 1,
        },
        k27: { at: [-1.15, 0.72, 2.3], turn: [4, 16, 5], size: 0.72, ...awake, look: towardsText(beside, 1) },
        level: 1,
      };
  }
}

const mixList = (a: number[], b: number[], t: number) => a.map((value, i) => lerp(value, b[i], t));
function mixRest(a: Rest, b: Rest, t: number): Rest {
  return {
    view: a.view,
    level: lerp(a.level, b.level, t),
    core: {
      at: mix(a.core.at, b.core.at, t),
      turn: lerp(a.core.turn, b.core.turn, t),
      size: lerp(a.core.size, b.core.size, t),
      gaps: mixList(a.core.gaps, b.core.gaps, t),
      glow: mixList(a.core.glow, b.core.glow, t),
      slide: mixList(a.core.slide, b.core.slide, t),
      run: lerp(a.core.run, b.core.run, t),
      rods: lerp(a.core.rods, b.core.rods, t),
    },
    k27: {
      ...a.k27,
      at: mix(a.k27.at, b.k27.at, t),
      turn: mix(a.k27.turn, b.k27.turn, t),
      size: lerp(a.k27.size, b.k27.size, t),
      look: t < 0.5 ? a.k27.look : b.k27.look,
    },
  };
}

/** The homepage: one story from the hero to the contact form. Everything but the ambient motion depends only on the scroll position. */
export async function loadStory(studio: Studio, beats: HTMLElement[]): Promise<StageScene> {
  const kinds = beats.map((beat) => beat.dataset.beat as Kind);
  const projects = beats.filter((beat) => beat.dataset.beat === "project");
  const firstProject = kinds.indexOf("project");
  const firstEntry = kinds.indexOf("experience");
  const skills = kinds.indexOf("skills");
  const contact = kinds.indexOf("contact");
  const [core, k27] = await Promise.all([loadCore(studio), loadK27(studio)]);

  const scene = new Scene();
  const camera = new PerspectiveCamera(23, FRAME.width / FRAME.height, 0.05, 60);
  camera.position.set(...EYE);
  camera.lookAt(...LOOK);
  camera.updateMatrixWorld();

  const key = new DirectionalLight("#fff", 0.5);
  key.position.set(-5, 6.5, 6);
  key.castShadow = studio.level.shadow;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 2;
  Object.assign(key.shadow.camera, { left: -4.5, right: 4.5, top: 4.5, bottom: -4.5, near: 1, far: 20 });
  // The lamp in the room of Immarsify. It is always there, because three.js builds all materials again when a scene gets a new light.
  const lamp = new PointLight("#ffe2bd", 0, 5, 1.6);
  scene.add(key, lamp, core.group, k27.group);

  const entries = kinds.filter((kind) => kind === "experience").length;
  const rail = createRail(studio, Math.max(1, entries));
  rail.group.visible = false;
  scene.add(rail.group);

  const capsuleShape = new CapsuleGeometry(0.09, 0.2, 8, 24).rotateZ(Math.PI / 2);
  const capsuleLight = studio.volt();
  const capsule = new Mesh(capsuleShape, capsuleLight.material);
  capsule.visible = false;
  scene.add(capsule);

  let gone = false;
  // The cartridges and the objects load when the visitor comes near them.
  let cartridges: Awaited<ReturnType<typeof loadCartridges>> | null = null;
  let cartridgesWanted = false;
  const objects: (ProjectObject | "loading" | null)[] = projects.map(() => null);
  /** Gets new things ready to draw, so that the picture does not stop when they first appear. */
  async function prepare(groups: Group[]) {
    for (const group of groups) {
      group.visible = true;
      await studio.renderer.compileAsync(group, camera, scene);
      group.visible = false;
      scene.add(group);
    }
  }
  async function wantCartridges() {
    if (cartridgesWanted) return;
    cartridgesWanted = true;
    const loaded = await loadCartridges(
      studio,
      projects.map(({ dataset }) => ({ picture: dataset.pictureSrc ?? null, title: dataset.title ?? "" })),
    ).catch(() => null);
    if (gone) return loaded?.dispose();
    if (!loaded) return;
    await prepare(loaded.groups);
    cartridges = loaded;
  }
  async function wantObject(i: number) {
    const plan = projectObjects[projects[i]?.dataset.slug ?? ""];
    if (!plan || objects[i]) return;
    objects[i] = "loading";
    // Without its object, the cartridge simply stays closed.
    const object = await plan.load(studio, lamp).catch(() => null);
    if (!object) return;
    if (gone) return object.dispose();
    await prepare([object.group]);
    objects[i] = object;
  }

  let shape: Shape = { phone: false, beside: true };
  let canvas = { width: 1, height: 1 };
  let still: Box = box(0, 0, 1, 1);
  let rests = kinds.map((kind) => compose(kind, shape));
  let time = 0;
  const look = { x: 0, y: 0 };
  /** Which layer of the Core is open, from the bottom, and how far each has come out. */
  const layer = all(0);
  let sentAt = -100;
  let glance: { at: number; to: Point } | null = null;

  const events = new AbortController();
  document.addEventListener(
    CONTACT_NEWS,
    (event) => {
      const news = (event as CustomEvent<ContactNews>).detail;
      if (news.status === "sent") sentAt = time;
      else {
        const field = document.getElementById(news.field)?.getBoundingClientRect();
        if (!field) return;
        const to = {
          x: field.left + field.width / 2 > innerWidth / 2 ? 1 : -0.2,
          y: clamp((field.top + field.height / 2) / innerHeight - 0.4, -0.4, 1),
        };
        glance = { at: time, to };
      }
    },
    { signal: events.signal },
  );
  const details = [...document.querySelectorAll<HTMLDetailsElement>("#skills details")];

  /** Shows the cut of the camera's picture in its box on the canvas. */
  function aim(a: View, b: View, t: number) {
    const place = ({ cut, box }: View) => {
      const target = box
        ? {
            left: box.left * canvas.width,
            top: box.top * canvas.height,
            width: box.width * canvas.width,
            height: box.height * canvas.height,
          }
        : still;
      // The same as "object-fit: contain".
      const zoom = Math.min(target.width / cut.width, target.height / cut.height);
      return {
        zoom,
        left: target.left + (target.width - cut.width * zoom) / 2 - cut.left * zoom,
        top: target.top + (target.height - cut.height * zoom) / 2 - cut.top * zoom,
      };
    };
    const [from, to] = [place(a), place(b)];
    const zoom = lerp(from.zoom, to.zoom, t);
    camera.setViewOffset(
      FRAME.width * zoom,
      FRAME.height * zoom,
      -lerp(from.left, to.left, t),
      -lerp(from.top, to.top, t),
      canvas.width,
      canvas.height,
    );
  }

  const middle = new Vector3();
  /** The direction from K27 to a place on the canvas, from -1 to 1. */
  function fromK27({ x, y }: Point): Point {
    middle.copy(k27.group.position).project(camera);
    const limit = (n: number) => clamp(n, -1, 1);
    return {
      x: limit((x - (middle.x * 0.5 + 0.5) * canvas.width) / (innerWidth / 2)),
      y: limit((y - (0.5 - middle.y * 0.5) * canvas.height) / (innerHeight / 2)),
    };
  }

  /** The opening move of the hero, on top of its resting picture. */
  function opening(rest: Rest) {
    if (time >= OPENED) return ease(time, OPENED, OPENED + 1.5);
    const gaps = [0, 1, 2, 3].map((i) => arrive(time, 0.7 + 0.17 * i, 1.65 + 0.17 * i));
    rest.core = {
      ...rest.core,
      gaps,
      glow: [0, 1, 2, 3, 4].map((i) => (i ? ease(time, 0.75 + 0.17 * i, 1.2 + 0.17 * i) : ease(time, 0.1, 0.6))),
      run: ease(time, 0.1, 1.15),
    };
    rest.level = lerp(0.2, 1, ease(time, 0.2, 1.7));
    const up = arrive(time, 1.35, OPENED);
    const { at, turn, sleep } = heroK27[shape.phone ? "tall" : "wide"];
    rest.k27 = {
      ...rest.k27,
      at: [at[0], at[1] - sleep * (1 - up), at[2]],
      turn: [turn[0] + 20 * (1 - up), turn[1] + 40 * (1 - up), turn[2] * lerp(0.2, 1, up)],
      awake: up,
      eye: ease(time, 1.2, 1.5),
    };
    return 0;
  }

  const ray = new Vector3();
  const eyePoint = new Vector3(...EYE);
  /** K27 flies up to the camera, the camera goes through its eye, and K27 comes back over the shoulder of the visitor. */
  function flyThrough(from: K27State, to: K27State, t: number): K27State {
    if (t >= 0.6) {
      const back = ease(t, 0.6, 1);
      const start: Vec = [to.at[0] + 2.2, to.at[1] + 3.4, to.at[2] + 4];
      return { ...to, at: mix(start, to.at, back), turn: mix([30, -60, -25], to.turn, back) };
    }
    // The ray through the middle of the canvas: whatever flies along it stays there and only grows.
    ray.set(0, 0, 0.5).applyMatrix4(camera.projectionMatrixInverse).applyMatrix4(camera.matrixWorld).sub(eyePoint).normalize();
    const facing: Vec = [(Math.asin(ray.y) * 180) / Math.PI, (Math.atan2(-ray.x, -ray.z) * 180) / Math.PI, 0];
    const far = new Vector3(...from.at).distanceTo(eyePoint);
    // Halving the distance again and again looks like an even speed.
    const distance = far * (0.3 / far) ** ease(t, -0.08, 0.68);
    const near = ray.clone().multiplyScalar(distance).add(eyePoint);
    const join = ease(t, 0, 0.34);
    const turn = mix(from.turn, facing, join);
    return {
      ...from,
      at: mix(from.at, k27.withEyeAt(near, turn, from.size), join),
      turn,
      alive: from.alive * (1 - ease(t, 0, 0.25)),
      open: ease(t, 0.2, 0.5),
    };
  }

  /** The way of a cartridge: out of the Core, up to the visitor, and down again when it opens. */
  function moveCartridge(i: number, out: number, open: number, state: CoreState) {
    const group = cartridges?.groups[i];
    if (!group || !cartridges) return;
    group.visible = out > 0.002;
    if (!group.visible) return;
    const gap = i % 4;
    const slot: Vec = [state.at[0], state.at[1] + core.gapHeight(state, gap) * state.size, state.at[2]];
    const outside: Vec = [slot[0] - 3.1, slot[1], slot[2] + 1.6];
    const front: Vec = [-0.35, 0.12, 2.6];
    const base: Vec = [-0.35, -1.42, 2.2];
    const [pull, raise] = [ease(out, 0, 0.5), ease(out, 0.32, 1)];
    const at = mix(mix(mix(slot, outside, pull), front, raise), base, open);
    group.position.set(...at);
    group.rotation.set(
      degToRad(lerp(lerp(-90, -4, raise), -66, open)),
      degToRad(lerp(lerp(33, 14, raise), 0, open)),
      degToRad(0),
    );
    group.scale.setScalar(lerp(lerp(0.6, 0.98, raise), 0.86, open));
    cartridges.light(i, ease(out, 0.45, 0.85));
  }

  function moveProjects(place: number, read: number, state: CoreState) {
    if (firstProject < 0) return;
    if (place > firstProject - 1.5) wantCartridges();
    projects.forEach((_, i) => {
      const away = place - (firstProject + i);
      const near = Math.abs(away);
      if (near < 1.2) {
        wantObject(i);
        cartridges?.show(i);
      }
      const object = objects[i];
      const ready = object && object !== "loading" ? object : null;
      const out =
        1 - (away > 0 ? (i < projects.length - 1 ? ease(near, 0.26, 0.76) : ease(near, 0.16, 0.48)) : ease(near, 0.12, 0.66));
      // It opens as its text reaches the middle, and closes again on the way to the next one.
      const open = ready ? (away < 0 ? 0 : 1 - ease(near, 0.02, 0.26)) * ease(read, 0.02, 0.36) : 0;
      moveCartridge(i, out, open, state);
      if (!ready) return;
      const plan = projectObjects[projects[i].dataset.slug!];
      ready.group.visible = open > 0.01;
      if (!ready.group.visible) return;
      const grown = ease(open, 0.15, 1);
      ready.group.position.set(-0.35, lerp(lerp(0.2, -1.3, open), plan.lift, grown), 2.3);
      ready.group.scale.setScalar(plan.size * lerp(0.05, 1, grown));
      ready.update(time, open, look);
    });
  }

  /** The message becomes a capsule, K27 carries it to the Core, and the Core takes it in. */
  function deliver(rest: Rest, passed: number) {
    capsule.visible = passed > 0 && passed < 2.75;
    if (passed <= 0 || passed > 5) return;
    const { at, size, turn } = rest.core;
    const top: Vec = [at[0], at[1] + (2.2 + 0.5) * size, at[2]];
    const start: Vec = shape.beside ? [5.5, 0.4, 2.4] : [0.6, -3.4, 3];
    const hold: Vec = [rest.k27.at[0] + 0.75, rest.k27.at[1] - 0.55, rest.k27.at[2] + 0.5];
    const above: Vec = [top[0] - 0.1, top[1] + 0.8, top[2] + 0.2];
    const [fetch, carry, drop, home] = [
      arrive(passed, 0, 0.9),
      ease(passed, 0.85, 1.9),
      ease(passed, 1.9, 2.5),
      ease(passed, 2.7, 3.8),
    ];
    const k27At = mix(mix(rest.k27.at, [above[0], above[1] + 0.35, above[2]], carry), rest.k27.at, home);
    rest.k27 = {
      ...rest.k27,
      at: k27At,
      turn: mix(rest.k27.turn, [22, 20, 0], carry * (1 - home)),
      look: passed < 0.85 ? towardsText(shape.beside, 1) : passed < 2.7 ? { x: 0.1, y: 0.8 } : { x: 0, y: 0 },
    };
    const carried: Vec = [k27At[0] + lerp(0.75, 0.1, carry), k27At[1] - 0.55 * size, k27At[2] + 0.5];
    const inside: Vec = [at[0], at[1] + 1.95 * size, at[2]];
    capsule.position.set(...mix(mix(mix(start, hold, fetch), carried, ease(passed, 0.8, 1)), inside, drop));
    capsule.rotation.set(0, degToRad(turn), degToRad(lerp(0, 90, drop)));
    capsule.scale.setScalar(lerp(1, 0.6, drop));
    const lid = ease(passed, 1.4, 1.95) * (1 - ease(passed, 2.45, 2.85));
    const pulse = ease(passed, 2.75, 2.95) * (1 - ease(passed, 3.1, 4.4));
    rest.core = {
      ...rest.core,
      gaps: [pulse * 0.25, pulse * 0.25, pulse * 0.25, lid * 1.3 + pulse * 0.25],
      glow: [1, pulse, pulse, pulse, Math.max(lid * 0.6, pulse)],
    };
  }

  return {
    scene,
    camera,
    fit(size, place, next) {
      canvas = size;
      still = place;
      shape = next;
      rests = kinds.map((kind) => compose(kind, shape));
    },
    enter(rested) {
      time = rested ? OPENED : 0;
    },
    update({ step, place, read, pointer, speed }: Input) {
      const seconds = step / 1000;
      time += seconds;
      const from = clamp(Math.floor(place), 0, rests.length - 1);
      const to = Math.min(from + 1, rests.length - 1);
      const t = clamp(place - from, 0, 1);
      const [a, b] = [rests[from], rests[to]];
      // A scene that changes sides is out of the way before the next text comes.
      const smooth = shape.beside && a.view.box !== b.view.box && a.view.box ? ease(t, 0, 0.72) : ease(t, 0, 1);
      const isFlight = kinds[from] === "hero" && kinds[to] === "about";
      aim(a.view, b.view, isFlight ? ease(t, 0.1, 0.62) : smooth);
      camera.updateMatrixWorld();

      const dock = clamp(place - firstEntry, 0, Math.max(0, entries - 1));
      const eased = Math.floor(dock) + ease(dock % 1, 0, 1);
      const end = rail.end(eased, new Vector3(...railHome), RAIL_SIZE);
      for (const i of [from, to]) if (kinds[i] === "experience") rests[i].core.at = [end.x, end.y - 1.1, end.z];

      const now = mixRest(a, b, smooth);
      if (isFlight) {
        const start = { ...a };
        const alive = opening(start);
        if (t === 0 || time < OPENED) {
          Object.assign(now, { core: start.core, level: start.level, k27: { ...start.k27, alive } });
        } else now.k27 = flyThrough({ ...a.k27, alive }, b.k27, t);
      }

      // Without a pointer, the scroll position turns the objects.
      const seen = pointer && fromK27(pointer);
      look.x = damp(look.x, seen ? seen.x : (read - 0.5) * 1.4, 4, seconds);
      look.y = damp(look.y, seen ? seen.y : 0, 4, seconds);

      // The layer that is open in the list comes forward, and its light comes on.
      const onSkills = skills < 0 ? 0 : 1 - ease(Math.abs(place - skills), 0.05, 0.6);
      const chosen = details.findIndex((item) => item.open);
      layer.forEach((value, i) => {
        // The list starts with the top layer.
        layer[i] = damp(value, chosen >= 0 && i === 4 - chosen ? 1 : 0, 5, seconds);
        now.core.slide[i] = Math.max(now.core.slide[i], onSkills * layer[i] * 1.8);
        now.core.glow[i] = Math.max(now.core.glow[i], onSkills * layer[i] * LIT[i]);
      });

      // K27 flies to the open layer.
      const out = layer.reduce((sum, value) => sum + value, 0);
      if (onSkills && out > 0.01) {
        const height = layer.reduce((sum, value, i) => sum + value * (now.core.at[1] + 0.35 + 0.8 * i), 0) / out;
        now.k27.at = [now.k27.at[0], lerp(now.k27.at[1], height, onSkills * Math.min(1, out)), now.k27.at[2]];
      }

      // Along the rail K27 looks where it goes, and at each dock it turns to the text.
      const onRail =
        firstEntry < 0
          ? 0
          : ease(place, firstEntry - 0.75, firstEntry) * (1 - ease(place, firstEntry + entries - 1, firstEntry + entries - 0.6));
      const between = 0.5 - 0.5 * Math.cos(dock * Math.PI * 2);
      if (onRail > 0) {
        now.k27.turn = [now.k27.turn[0], now.k27.turn[1] + between * -120, now.k27.turn[2] + between * -14];
        rail.update(eased, onRail, new Vector3(...now.k27.at), RAIL_SIZE);
      } else rail.group.visible = false;

      let busy = false;
      if (contact >= 0 && place > contact - 0.5) {
        deliver(now, time - sentAt);
        if (glance && time - glance.at < 3) now.k27.look = glance.to;
        // The form matters more here than the pointer.
        busy = time - sentAt < 5 || (glance !== null && time - glance.at < 3);
      } else capsule.visible = false;

      studio.shared.studioLevel.value = now.level;
      key.intensity = 0.5 * now.level;
      core.update(now.core);
      lamp.intensity = 0;
      moveProjects(place, read, now.core);
      // Between the texts K27 follows its way, not the pointer.
      k27.update(time, seconds, now.k27, (t > 0.02 && t < 0.98) || busy ? null : seen, speed);
    },
    tap(at) {
      if (time >= OPENED) k27.poke(fromK27(at), time);
    },
    leave() {
      studio.shared.coreSeen.value = 0;
    },
    dispose() {
      gone = true;
      events.abort();
      core.dispose();
      k27.dispose();
      rail.dispose();
      cartridges?.dispose();
      for (const object of objects) if (object && object !== "loading") object.dispose();
      capsuleShape.dispose();
      capsuleLight.material.dispose();
      key.dispose();
    },
  };
}
