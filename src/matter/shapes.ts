// Every form the matter can take. Each form is a list of blocks: position, size, rotation, tone and group.
// Tones: 0 graphite, 1 ceramic, 2 volt light, 3 titanium, 4 white light. Groups let the shader move or light parts on their own.
// The worker loads this file, or the page itself in an older Safari. See forge.ts.
import { toHalfFloat } from "three/src/extras/DataUtils.js";

import { dust, seats, type Drawn } from "./names";

type Vec = [number, number, number];
type Quat = [number, number, number, number];
type Block = { p: Vec; s: Vec; tone: number; group: number; q: Quat; key: number };
/** Adds the blocks of a form. `k` is the share of the full 16,384 blocks that this device draws, and `N` their number. */
type Build = (out: Block[], k: number, N: number) => void;
type Tone = number | ((i: number, j: number, l: number) => number);

const TAU = Math.PI * 2;
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const between = (a: number, b: number) => a + (b - a) * rnd();
const quat = (rx: number, ry: number, rz: number): Quat => {
  const [a, b, c] = [rx / 2, ry / 2, rz / 2],
    [s1, s2, s3] = [a, b, c].map(Math.sin),
    [c1, c2, c3] = [a, b, c].map(Math.cos);
  return [s1 * c2 * c3 + c1 * s2 * s3, c1 * s2 * c3 - s1 * c2 * s3, c1 * c2 * s3 + s1 * s2 * c3, c1 * c2 * c3 - s1 * s2 * s3];
};
const add = (out: Block[], p: Vec, s: Vec | number, tone = 0, group = 0, q: Quat = [0, 0, 0, 1]) => {
  out.push({ p, s: Array.isArray(s) ? s : [s, s, s], tone, group, q, key: 0 });
};

/** Covers the faces of a box with blocks, so furniture and walls look assembled. */
function box(out: Block[], k: number, [x, y, z]: Vec, [w, h, d]: Vec, step: number, tone: Tone, group = 0, gap = 0.9) {
  step /= Math.cbrt(k) ** 1.4;
  const n = [w, h, d].map((v) => Math.max(1, Math.round(v / step))),
    size = [w / n[0], h / n[1], d / n[2]];
  for (let i = 0; i < n[0]; i++)
    for (let j = 0; j < n[1]; j++)
      for (let l = 0; l < n[2]; l++) {
        if (i && j && l && i < n[0] - 1 && j < n[1] - 1 && l < n[2] - 1) continue;
        add(
          out,
          [x - w / 2 + (i + 0.5) * size[0], y - h / 2 + (j + 0.5) * size[1], z - d / 2 + (l + 0.5) * size[2]],
          size.map((v) => v * gap) as Vec,
          typeof tone === "function" ? tone(i, j, l) : tone,
          group,
        );
      }
}

const sea: Build = (out, k, N) => {
  const n = Math.floor(Math.sqrt(N)),
    w = 44 / n;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++)
      add(out, [(i - n / 2) * w, -2.6, (j - n / 2) * w - 6], [w * 0.88, w * 1.6, w * 0.88], rnd() < 0.012 ? 2 : rnd() < 0.12 ? 3 : 0);
};

/** Phones draw fewer blocks. */
const isSmall = (k: number) => k < 0.7;

/** The wide headline letters. */
export const headline = "750 expanded 200px Anek, sans-serif";
/** A place to draw on, in the worker or, in an older Safari, in the page. */
const canvas = (width: number, height: number) =>
  "OffscreenCanvas" in self ? new OffscreenCanvas(width, height) : (Object.assign(document.createElement("canvas"), { width, height }) as unknown as OffscreenCanvas);

/** Any text, as thousands of standing bars. */
function textForm(lines: string[], { width = 11, max = 4.6 } = {}): Build {
  return (out, k, N) => {
    const c = canvas(1, 1),
      g = c.getContext("2d", { willReadFrequently: true })!;
    const put = () => {
      g.font = headline;
      g.textBaseline = "alphabetic";
    };
    put();
    const w = Math.max(...lines.map((l) => g.measureText(l).width), 60),
      h = lines.length * 158;
    c.width = Math.ceil(w) + 8;
    c.height = h + 12;
    put();
    g.fillStyle = "#fff";
    lines.forEach((l, i) => g.fillText(l, 4, 146 + i * 158));
    const px = g.getImageData(0, 0, c.width, c.height).data,
      on = (x: number, y: number) => px[((y | 0) * c.width + (x | 0)) * 4 + 3] > 120;
    let lo = 1.2,
      hi = 40;
    for (let t = 0; t < 12; t++) {
      const step = (lo + hi) / 2;
      let count = 0;
      for (let y = step / 2; y < c.height; y += step) for (let x = step / 2; x < c.width; x += step) if (on(x, y)) count++;
      if (count > N * 0.93) lo = step;
      else hi = step;
    }
    const u = Math.min(width / c.width, max / c.height),
      s = hi * u;
    for (let y = hi / 2; y < c.height; y += hi)
      for (let x = hi / 2; x < c.width; x += hi)
        if (on(x, y)) {
          const edge = !(
            on(Math.min(x + hi, c.width - 1), y) &&
            on(Math.max(x - hi, 0), y) &&
            on(x, Math.min(y + hi, c.height - 1)) &&
            on(x, Math.max(y - hi, 0))
          );
          const depth = 0.42 + rnd() ** 5 * 0.4;
          add(out, [(x - c.width / 2) * u, (c.height / 2 - y) * u, depth / 2 - 0.25], [s * 0.9, s * 0.9, depth], rnd() < 0.014 ? 2 : edge ? 3 : 1);
        }
  };
}

/** A city: towers of floors, with traffic (group 1) that never stops. */
const city: Build = (out, k) => {
  const cells = isSmall(k) ? 11 : 15,
    w = 1.32;
  for (let i = 0; i < cells; i++)
    for (let j = 0; j < cells; j++) {
      const x = (i - (cells - 1) / 2) * w,
        z = (j - (cells - 1) / 2) * w,
        d = Math.hypot(x, z);
      if (d > cells * w * 0.53) continue;
      const tall = 0.5 + 6.4 * Math.exp((-d * d) / 17) * between(0.45, 1.1) + rnd() * 1.1,
        a = between(0.5, 0.86),
        b = between(0.5, 0.86),
        floors = Math.max(3, Math.round(tall / 0.165)),
        lit = Math.floor(rnd() * floors),
        twist = rnd() < 0.16 ? 0.05 : 0;
      for (let f = 0; f < floors; f++) {
        const t = f / floors,
          taper = rnd() < 0.02 ? 1 : 1 - t * t * 0.32,
          y = -3 + f * 0.165,
          tone = f === lit ? (rnd() < 0.1 ? 2 : 4) : f % 6 === 0 ? 3 : 0;
        add(out, [x, y, z], [a * taper, 0.125, b * taper], tone, 0, quat(0, f * twist, 0));
        if (rnd() < 0.62 * k)
          add(
            out,
            [x + (rnd() < 0.5 ? -1 : 1) * a * taper * 0.5, y + 0.02, z + between(-0.4, 0.4) * b * taper],
            [0.03, 0.05, between(0.05, 0.16)],
            rnd() < 0.05 ? 2 : rnd() < 0.3 ? 4 : 0,
          );
        if (rnd() < 0.62 * k)
          add(
            out,
            [x + between(-0.4, 0.4) * a * taper, y + 0.02, z + b * taper * 0.5],
            [between(0.05, 0.16), 0.05, 0.03],
            rnd() < 0.05 ? 2 : rnd() < 0.3 ? 4 : 0,
          );
      }
    }
  for (let i = 0; i < 2300 * k; i++) {
    const lane = (Math.floor(rnd() * (cells + 1)) - cells / 2) * w + between(-0.12, 0.12),
      high = rnd() < 0.3,
      y = high ? between(-0.5, 4.2) : -2.96;
    add(out, [between(-11, 11), y, lane], [between(0.1, 0.42), 0.03, 0.03], rnd() < 0.35 ? 2 : 4, rnd() < 0.5 ? 1 : 2);
  }
};

const roomShell: Build = (out, k) => {
  for (let i = 0; i < 14; i++)
    for (let j = 0; j < 9; j++)
      add(
        out,
        [-3 + ((i + 0.5) * 6) / 14, -2.75, -2.4 + ((j + 0.5) * 4.8) / 9],
        [(6 / 14) * 0.95, 0.12, (4.8 / 9) * 0.95],
        (i + j) % 5 === 0 ? 3 : 0,
      );
  box(out, k, [0, 0.1, -2.5], [6, 5.6, 0.1], 0.21, (i, j) => ((i + j * 3) % 17 === 0 ? 3 : 1));
  box(out, k, [-3.05, 0.1, -0.6], [0.1, 5.6, 3.7], 0.24, (i, j, l) => ((l + j * 3) % 13 === 0 ? 3 : 1));
  for (let i = 0; i < 700 * k; i++) {
    // the phone that holds the room
    const t = i / (700 * k),
      a = t * TAU,
      e = 0.24,
      cx = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** e * 3.45,
      cy = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** e * 3.35;
    add(out, [cx, cy + 0.05, 2.5], [0.13, 0.13, i % 2 ? 0.34 : 0.2], i % 18 === 0 ? 2 : 3);
  }
  for (let i = 0; i < 260 * k; i++) add(out, [between(-1.2, 1.2), between(-0.02, 0.03) + 1.6, -2.38], [0.05, between(0.02, 0.06), 0.05], 2);
};
const lamp = (out: Block[], k: number, x: number, z: number) => {
  box(out, k, [x, -1, z], [0.07, 3.4, 0.07], 0.09, 3);
  for (let i = 0; i < 420 * k; i++) {
    const u = Math.acos(1 - (2 * (i + 0.5)) / (420 * k)),
      v = i * 2.39996;
    add(out, [x + Math.sin(u) * Math.cos(v) * 0.42, 0.85 + Math.cos(u) * 0.42, z + Math.sin(u) * Math.sin(v) * 0.42], 0.065, 4, 0, quat(u, v, 0));
  }
};
const living: Build = (out, k, N) => {
  roomShell(out, k, N);
  box(out, k, [0.35, -2.2, -1.35], [3.3, 0.62, 1.25], 0.15, 1);
  box(out, k, [0.35, -1.55, -1.9], [3.3, 1.0, 0.36], 0.15, 1);
  box(out, k, [-1.45, -1.9, -1.35], [0.36, 0.95, 1.25], 0.15, 3);
  box(out, k, [2.15, -1.9, -1.35], [0.36, 0.95, 1.25], 0.15, 3);
  box(out, k, [-0.4, -1.55, -1.5], [0.75, 0.6, 0.25], 0.12, 2);
  box(out, k, [0.4, -2.15, 0.75], [1.7, 0.1, 0.95], 0.11, 3);
  for (const x of [-0.3, 1.1]) box(out, k, [x, -2.45, 0.75], [0.1, 0.5, 0.7], 0.12, 0);
  lamp(out, k, -2.3, -1.6);
};
const study: Build = (out, k, N) => {
  roomShell(out, k, N);
  box(out, k, [0.5, -1.35, -1.5], [3.5, 0.13, 1.4], 0.13, 3);
  for (const x of [-1.1, 2.1]) box(out, k, [x, -2.05, -1.5], [0.14, 1.3, 1.2], 0.14, 0);
  box(out, k, [0.4, -0.35, -1.85], [2.2, 1.25, 0.1], 0.1, (i, j) => (j % 3 === 1 && i % 7 < 5 ? 4 : 0));
  box(out, k, [0.4, -1.15, -1.8], [0.3, 0.35, 0.2], 0.1, 3);
  box(out, k, [0.4, -1.24, -1.1], [1.3, 0.06, 0.4], 0.075, 1);
  box(out, k, [0.6, -2.0, 0.15], [1.0, 0.18, 0.95], 0.12, 1);
  box(out, k, [0.6, -1.35, 0.62], [1.0, 1.1, 0.16], 0.12, 1);
  box(out, k, [0.6, -2.4, 0.15], [0.16, 0.6, 0.16], 0.1, 3);
  for (let s = 0; s < 3; s++) {
    box(out, k, [1.9, 0.9 + s * 0.75, -2.25], [1.7, 0.07, 0.4], 0.1, 3);
    for (let b = 0; b < 11; b++)
      box(out, k, [1.2 + b * 0.14, 1.17 + s * 0.75, -2.25], [0.1, between(0.32, 0.5), 0.28], 0.11, b % 9 === 2 ? 2 : b % 2);
  }
  lamp(out, k, -2.3, -1.6);
};
const bedroom: Build = (out, k, N) => {
  roomShell(out, k, N);
  box(out, k, [0.6, -2.4, -0.7], [3.0, 0.45, 3.3], 0.17, 0);
  box(out, k, [0.6, -2.0, -0.65], [2.85, 0.4, 3.15], 0.16, 1);
  box(out, k, [0.6, -1.3, -2.25], [3.2, 1.9, 0.25], 0.16, 3);
  for (const x of [-0.1, 1.3]) box(out, k, [x, -1.65, -1.75], [1.1, 0.3, 0.6], 0.11, 1);
  box(out, k, [0.6, -1.76, 0.25], [2.95, 0.1, 1.3], 0.12, (i) => (i % 8 === 0 ? 2 : 3));
  box(out, k, [-1.5, -2.3, -1.9], [0.75, 0.75, 0.7], 0.14, 3);
  lamp(out, k, -2.4, -1.7);
};

/**
 * Services joined by streams. Stream blocks (groups 1 to 3) flow along x; the shader bends them to their service.
 * Every seat has a ticket (groups from 10), floors in the tickets service (from 20) and a part of the Kafka disc (from 30).
 */
const flow: Build = (out, k) => {
  for (let i = 0; i < 1500 * k; i++) {
    const a = i * 2.39996,
      r = 1.15 + 0.16 * Math.sin(i * 7.1),
      t = i % 3;
    add(out, [-6 + (t - 1) * 0.28, Math.cos(a) * r, Math.sin(a) * r], [0.2, 0.1, 0.17], t === 1 ? (i % 4 ? 0 : 2) : 3, 0, quat(a, 0, 0));
  }
  [-3.4, 0, 3.4].forEach((z, n) => {
    for (let f = 0; f < 15; f++) {
      const y = -1.5 + f * 0.21;
      const seat = n === 2 && f > 0 && f <= seats * 2 ? 20 + ((f - 1) >> 1) : 0;
      box(out, k, [0, y, z], [1.5, 0.15, 1.5], 0.25, seat ? 0 : f === 7 ? 2 : f % 5 === 0 ? 3 : n === 1 ? 1 : 0, seat);
    }
  });
  for (let i = 0; i < 1900 * k; i++) {
    const t = i / (1900 * k),
      a = i * 2.39996,
      r = 1.9 * Math.sqrt(t);
    add(out, [6.2 - r * r * 0.22, Math.cos(a) * r, Math.sin(a) * r], [0.07, 0.1, 0.1], t > 0.93 ? 2 : i % 6 ? 1 : 3, 30 + Math.floor(((a % TAU) / TAU) * seats));
  }
  for (let i = 0; i < seats; i++) {
    const step = 0.105 / Math.sqrt(k),
      columns = Math.round(1.7 / step),
      rows = Math.round(0.95 / step);
    for (let c = 0; c < columns; c++)
      for (let r = 0; r < rows; r++) {
        const x = ((c + 0.5) / columns - 0.5) * 1.7,
          y = ((r + 0.5) / rows - 0.5) * 0.95;
        // a ticket has a bite in both of its long sides
        if (Math.hypot(x - 0.36, Math.abs(y) - 0.475) < 0.13) continue;
        add(out, [x, y, 0], [(1.7 / columns) * 0.9, (0.95 / rows) * 0.9, 0.07], 1, 10 + i);
      }
  }
  for (let i = 0; i < 4000 * k; i++) {
    const lane = i % 3,
      a = rnd() * TAU,
      r = 0.32 * Math.sqrt(rnd());
    add(
      out,
      [between(-5.7, 5.7), Math.cos(a) * r, Math.sin(a) * r],
      [between(0.1, 0.3), 0.05, 0.05],
      rnd() < 0.13 ? 2 : rnd() < 0.55 ? 1 : 3,
      lane + 1,
    );
  }
};

/** Which question a line of the first page answers. */
const answerOf: Record<number, number> = { 4: 1, 5: 1, 11: 2, 12: 2, 18: 3, 19: 3 };

/** Pages of text. Groups 1 to 3 are the lines that answer a question. */
const library: Build = (out, k) => {
  const pages = isSmall(k) ? 5 : 8;
  for (let p = 0; p < pages; p++) {
    const z = -p * 0.85,
      tilt = p * 0.05,
      lines = 25;
    for (let l = 0; l < lines; l++) {
      let x = -2.5;
      const y = 3 - l * 0.25,
        end = l % 6 === 5 ? between(-0.6, 1) : between(1.9, 2.5),
        answer = p === 0 ? (answerOf[l] ?? 0) : 0;
      while (x < end) {
        const w = between(0.12, 0.46);
        const n = p === 0 ? 4 : 1;
        for (let c = 0; c < n; c++)
          for (let r = 0; r < (p === 0 ? 2 : 1); r++)
            add(
              out,
              [x + ((c + 0.5) * w) / n + p * 0.42, y + tilt + (r - 0.5) * 0.062 * (p === 0 ? 1 : 0), z],
              [(w / n) * 0.94, p === 0 ? 0.055 : 0.11, 0.07],
              l === 0 ? 3 : p === 0 ? 1 : p % 2 ? 0 : 3,
              answer,
            );
        x += w + 0.075;
      }
    }
    for (let i = 0; i < 300 * k; i++) {
      const t = (i / (300 * k)) * 4,
        s = Math.floor(t),
        f = (t - s) * 2 - 1,
        edge = [
          [f * 2.85, 3.4],
          [2.85, f * 3.4],
          [f * 2.85, -3.4],
          [-2.85, f * 3.4],
        ][s];
      add(out, [edge[0] + p * 0.42, edge[1] + tilt, z], [s % 2 ? 0.045 : 0.09, s % 2 ? 0.1 : 0.045, 0.1], p === 0 && i % 13 === 0 ? 2 : 3);
    }
  }
};

/** An eye that watches the pointer, with a ring that listens (group 2). */
const eye: Build = (out, k) => {
  const rings = Math.round(27 * Math.sqrt(k));
  for (let r = 0; r < rings; r++) {
    const t = r / rings,
      R = 0.85 + t * 1.55,
      n = (Math.round(96 + 90 * t) * Math.sqrt(k)) | 0;
    for (let i = 0; i < n; i++) {
      const a = ((i + (r % 2) * 0.5) / n) * TAU,
        fibre = Math.sin(a * 23) * 0.5 + Math.sin(a * 41 + r) * 0.5;
      add(
        out,
        [Math.cos(a) * R, Math.sin(a) * R, 0.55 - t * 0.55 + fibre * 0.1],
        [(1.55 / rings) * 1.1, ((TAU * R) / n) * 0.72, 0.2 + 0.18 * Math.abs(fibre)],
        fibre > 0.86 ? 2 : fibre > 0 ? 3 : r > rings - 4 ? 0 : 1,
        1,
        quat(0, 0, a),
      );
    }
  }
  for (let i = 0; i < 5200 * k; i++) {
    const u = Math.acos(1 - (1.0 * (i + 0.5)) / (5200 * k)),
      a = i * 2.39996;
    if (Math.sin(u) * 3.6 < 2.5) continue;
    add(
      out,
      [Math.cos(a) * Math.sin(u) * 3.6, Math.sin(a) * Math.sin(u) * 3.6, Math.cos(u) * 3.6 - 2.6],
      [0.1, 0.1, 0.16],
      i % 19 === 0 ? 3 : 1,
      1,
      quat(-Math.sin(a) * u, Math.cos(a) * u, 0),
    );
  }
  for (let i = 0; i < 720 * k; i++) {
    const a = (i / (720 * k)) * TAU;
    for (const R of [4.35]) add(out, [Math.cos(a) * R, Math.sin(a) * R, -1.1], [0.5, 0.022, 0.05], i % 4 ? 3 : 2, 2, quat(0, 0, a));
  }
};

/** Five rings around a core: the five layers of a product (groups 1 to 5). */
const reactor: Build = (out, k) => {
  for (let i = 0; i < 2100 * k; i++) {
    const u = Math.acos(1 - (2 * (i + 0.5)) / (2100 * k)),
      v = i * 2.39996,
      r = 0.95;
    add(
      out,
      [Math.sin(u) * Math.cos(v) * r, Math.cos(u) * r, Math.sin(u) * Math.sin(v) * r],
      [0.055, 0.055, i % 5 ? 0.12 : 0.34],
      i % 5 ? 0 : i % 15 ? 4 : 2,
      6,
      quat(0, Math.atan2(Math.sin(u) * Math.cos(v), Math.sin(u) * Math.sin(v)), 0),
    );
  }
  for (let g = 1; g <= 5; g++) {
    const R = 1.15 + g * 0.62,
      n = Math.round((150 + g * 62) * Math.sqrt(k));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU,
        notch = i % 12 < 2;
      for (let r = 0; r < 4; r++)
        for (const y of [-0.12, 0.12]) {
          if (notch && r > 1) continue;
          add(
            out,
            [Math.cos(a) * (R + r * 0.105), y * (g % 2 ? 1 : 1.5), Math.sin(a) * (R + r * 0.105)],
            [0.095, g % 2 ? 0.2 : 0.3, ((TAU * R) / n) * 0.84],
            r === 3 && i % 18 === 0 ? 2 : (r + g) % 3 === 0 ? 1 : r === 0 ? 3 : 0,
            g,
            quat(0, -a, 0),
          );
        }
    }
  }
};

/** Time as a double helix. */
const helix: Build = (out, k) => {
  for (let i = 0; i < 9200 * k; i++) {
    const t = i / (9200 * k),
      a = t * TAU * 4.2 + (i % 2) * Math.PI,
      y = 7 - t * 14,
      j = rnd() * TAU,
      r = 0.26 * Math.sqrt(rnd());
    add(
      out,
      [Math.cos(a) * 2.2 + Math.cos(j) * r, y + Math.sin(j) * r, Math.sin(a) * 2.2 + Math.sin(j * 1.7) * r],
      [0.12, 0.1, between(0.12, 0.34)],
      rnd() < 0.02 ? 2 : i % 2 ? 1 : 0,
      0,
      quat(0, -a, 0),
    );
  }
  for (let s = 0; s < 58; s++) {
    const a = (s / 58) * TAU * 4.2,
      y = 7 - (s / 58) * 14;
    for (let i = 0; i < 40 * k; i++) {
      const f = (i / (40 * k)) * 2 - 1;
      add(out, [Math.cos(a) * 2.1 * f, y, Math.sin(a) * 2.1 * f], [0.09, 0.05, 0.09], s % 7 === 0 ? 2 : 3, 0, quat(0, -a, 0));
    }
  }
};

/** A gate. Matter spirals through it (group 1). */
const portal: Build = (out, k) => {
  for (let i = 0; i < 6400 * k; i++) {
    const a = rnd() * TAU,
      l = i % 4,
      R = 2.75 + l * 0.2;
    add(
      out,
      [Math.cos(a) * R, Math.sin(a) * R, between(-0.45, 0.45) * (1 - l * 0.17)],
      [0.17, 0.12, between(0.1, 0.3)],
      l === 0 ? (rnd() < 0.28 ? 2 : 3) : l === 3 ? 3 : rnd() < 0.3 ? 1 : 0,
      2 + (l % 2),
      quat(0, 0, a),
    );
  }
  for (let i = 0; i < 5600 * k; i++) {
    const a = rnd() * TAU,
      z = between(-24, 5),
      R = 0.5 + 2.1 * Math.sqrt(rnd());
    add(out, [Math.cos(a) * R, Math.sin(a) * R, z], [0.035, 0.035, between(0.2, 0.9)], rnd() < 0.16 ? 2 : rnd() < 0.4 ? 4 : 3, 1);
  }
};

/** Reads a value from points along a curve, each as [position, value]. */
const curve = (points: [number, number][]) => (t: number) => {
  const i = Math.max(
      1,
      points.findIndex(([at]) => at >= t),
    ),
    [a, from] = points[i - 1],
    [b, to] = points[i],
    m = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return from + (to - from) * m * m * (3 - 2 * m);
};
const times = ([ax, ay, az, aw]: Quat, [bx, by, bz, bw]: Quat): Quat => [
  aw * bx + ax * bw + ay * bz - az * by,
  aw * by - ax * bz + ay * bw + az * bx,
  aw * bz + ax * by - ay * bx + az * bw,
  aw * bw - ax * bx - ay * by - az * bz,
];
/** Builds a part around the origin, then turns it and puts it in its place. */
function place(out: Block[], [x, y, z]: Vec, q: Quat, part: (out: Block[]) => void) {
  const from = out.length;
  part(out);
  for (const b of out.slice(from)) {
    const [px, py, pz] = times(times(q, [...b.p, 0]), [-q[0], -q[1], -q[2], q[3]]);
    b.p = [px + x, py + y, pz + z];
    b.q = times(q, b.q);
  }
}

/** The pieces of something that is not built yet: a low heap on the ground, and a few that still float. */
const loose: Build = (out, k) => {
  for (let i = 0; i < 11500 * k; i++) {
    const a = rnd() * TAU,
      r = 5.4 * rnd() ** 0.62,
      x = Math.cos(a) * r,
      z = Math.sin(a) * r * 0.8,
      heap = 1.9 * Math.exp((-r * r) / 3.4) * rnd() ** 0.8;
    add(
      out,
      [x, -2.94 + heap + rnd() * 0.06, z],
      [between(0.09, 0.26), between(0.06, 0.12), between(0.07, 0.17)],
      rnd() < 0.012 ? 2 : rnd() < 0.2 ? 1 : rnd() < 0.35 ? 3 : 0,
      0,
      quat(between(-0.5, 0.5) * (heap > 0.15 ? 2.4 : 0.2), rnd() * TAU, between(-0.4, 0.4) * (heap > 0.15 ? 2 : 0.2)),
    );
  }
  for (let i = 0; i < 520 * k; i++) {
    const a = rnd() * TAU,
      r = 0.8 + 3.6 * Math.sqrt(rnd());
    add(out, [Math.cos(a) * r, -1.6 + 4.4 * rnd() ** 1.5, Math.sin(a) * r * 0.7], between(0.05, 0.17), rnd() < 0.04 ? 2 : rnd() < 0.4 ? 1 : 3, 1, quat(rnd() * 6, rnd() * 6, 0));
  }
};

/** A board with columns. The cards of groups 1 to 3 move on to the next column. */
const board: Build = (out, k) => {
  const column = 1.95,
    card = (g: number, col: number, y: number, mark: number, tall = 0.74) => {
      const x = (col - 1.5) * column;
      box(out, k, [x, y, 0.34], [1.62, tall, 0.17], 0.088, (_, j) => (j === 0 ? 3 : 1), g, 0.92);
      for (const [row, end] of [
        [0.16, 0.5],
        [0, 0.28],
      ])
        for (let i = 0; i < 12; i++) if (-0.66 + i * 0.1 < end) add(out, [x - 0.66 + i * 0.1, y + row, 0.47], [0.088, 0.06, 0.09], 0, g);
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * TAU;
        add(out, [x + 0.58 + Math.cos(a) * 0.09, y - tall / 2 + 0.17 + Math.sin(a) * 0.09, 0.47], [0.06, 0.06, 0.1], mark, g);
      }
    };
  box(out, k, [0, 0, 0], [8.3, 6.1, 0.12], 0.17, (i, j) => ((i * 5 + j * 3) % 23 === 0 ? 3 : 0));
  for (let c = 0; c < 4; c++) {
    const x = (c - 1.5) * column;
    box(out, k, [x, 2.62, 0.22], [1.62, 0.2, 0.16], 0.1, c === 3 ? 2 : 4);
    for (const side of [-1, 1]) box(out, k, [x + side * 0.9, -0.15, 0.13], [0.05, 5.2, 0.12], 0.13, 3);
  }
  for (const side of [-1, 1]) box(out, k, [side * 4.25, 0, 0.1], [0.16, 6.4, 0.42], 0.12, 3);
  for (const side of [-1, 1]) box(out, k, [0, side * 3.18, 0.1], [8.6, 0.16, 0.42], 0.12, 3);
  [
    [2.05, 1.13, 0.21, -1.63],
    [2.05, 0.21],
    [2.05, 1.13, -0.71],
    [2.05, 1.13, 0.21, -0.71, -1.63],
  ].forEach((cards, c) => cards.forEach((y, i) => card(0, c, y, (c + i) % 3 === 0 ? 4 : 3)));
  card(1, 0, -0.71, 2);
  card(2, 1, 1.13, 2);
  card(3, 2, 0.21, 2);
};

/** K27's face. The eye is group 1 and follows the pointer, and group 2 is the light it floats on. */
const face: Build = (out, k) => {
  const W = 3.1,
    H = 2.45,
    D = 1.75,
    share = Math.sqrt(k),
    inside = (x: number, y: number, w: number, h: number, power = 4) => Math.abs(x / w) ** power + Math.abs(y / h) ** power;
  // the shell, one ring behind the other
  const rings = Math.round(24 * share);
  for (let r = 0; r < rings; r++) {
    const z = D - 0.12 - (r / rings) * (D * 1.75),
      size = (1 - Math.abs(z / (D * 1.12)) ** 4) ** 0.25,
      n = Math.round(190 * share);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU,
        round = (Math.abs(Math.cos(a)) ** 4 + Math.abs(Math.sin(a)) ** 4) ** -0.25,
        seam = r === Math.round(rings * 0.45);
      if (seam && i % 9 === 0) continue;
      add(
        out,
        [Math.cos(a) * round * W * size, Math.sin(a) * round * H * size, z],
        [0.15, 0.1 / share, 0.115 / share],
        seam ? 2 : r > rings * 0.45 ? 0 : i % 31 === 0 ? 3 : 1,
        0,
        quat(0, 0, a),
      );
    }
  }
  // the front: a light frame around a dark screen
  const step = 0.098 / share;
  for (let x = -W; x < W; x += step)
    for (let y = -H; y < H; y += step) {
      const edge = inside(x, y, W * 0.98, H * 0.98);
      if (edge > 0.93) continue;
      const screen = inside(x, y, W * 0.84, H * 0.8) < 1,
        z = D * (1 - edge) ** 0.25;
      add(out, [x, y, screen ? D * 0.86 : z], [step * 0.9, step * 0.9, screen ? 0.1 : 0.24], screen ? 0 : rnd() < 0.03 ? 3 : 1);
    }
  const light = (x: number, y: number, size = 0.098) => add(out, [x, y, D * 0.86 + 0.13], [size, size, 0.17], 2, 1);
  for (let x = -1.2; x < 1.2; x += step * 0.95)
    for (let y = -1.2; y < 1.2; y += step * 0.95) {
      const r = Math.hypot(x, y);
      if (r < 0.36 || (r > 0.82 && r < 1.12)) light(x - 0.55, y, step * 0.88);
    }
  for (let x = 1.1; x < 1.75; x += step) for (let y = 0.12; y < 0.32; y += step) light(x, y, step * 0.88);
  for (let i = 0; i < 40; i++) {
    const a = Math.PI + (i / 39) * Math.PI;
    for (const r of [0.34, 0.44]) light(1.42 + Math.cos(a) * r, -0.28 + Math.sin(a) * r, 0.085);
  }
  // the vanes, the antenna and the light below
  for (const side of [-1, 1])
    for (let i = 0; i < 26; i++)
      for (let j = 0; j < 9; j++) {
        const a = (i / 25 - 0.5) * 1.9,
          x = 3.02 + Math.cos(a) * 0.5;
        add(out, [side * x, Math.sin(a) * 1.75 + 0.05, 0.7 - j * 0.17], [0.13, 0.15, 0.15], j === 0 ? 3 : i % 8 === 0 ? 3 : 0, 0, quat(0, 0, side * a * 0.6));
      }
  box(out, k, [1.7, 2.95, 0], [0.13, 1.1, 0.13], 0.07, 3);
  box(out, k, [1.7, 3.5, 0], [0.24, 0.24, 0.24], 0.08, 2);
  for (let i = 0; i < 900 * k; i++) {
    const a = i * 2.39996,
      r = 0.75 + (i % 6) * 0.12;
    add(out, [Math.cos(a) * r, -2.72 - (i % 6) * 0.05, Math.sin(a) * r * 0.8], [0.09, 0.05, 0.12], i % 6 > 3 ? 2 : 3, 2, quat(0, -a, 0));
  }
};

/** A plain running shoe: a stacked sole, a knitted upper and laces. */
const shoe: Build = (out, k) => {
  const share = Math.sqrt(k),
    X = (t: number) => -3.9 + 7.8 * t,
    ground = curve([[0, 0.5], [0.12, 0.1], [0.3, 0], [0.68, 0], [0.86, 0.22], [1, 0.85]]),
    deck = curve([[0, 1.28], [0.2, 1.12], [0.55, 0.86], [0.85, 0.78], [1, 1.02]]),
    half = curve([[0, 0.55], [0.07, 0.95], [0.22, 1.08], [0.42, 0.94], [0.68, 1.28], [0.84, 1.26], [0.94, 1.02], [0.985, 0.66], [1, 0.4]]),
    height = curve([[0, 1.75], [0.05, 2.25], [0.2, 1.72], [0.36, 2.15], [0.44, 2.05], [0.62, 1.3], [0.8, 0.92], [0.92, 0.72], [0.98, 0.42], [1, 0.16]]);
  const floor = -2.95;
  // the sole, in layers, a little wider than the shoe
  const slices = Math.round(104 * share),
    layers = 9;
  for (let i = 0; i <= slices; i++) {
    const t = i / slices,
      low = ground(t),
      high = deck(t);
    for (let l = 0; l < layers; l++) {
      const v = l / (layers - 1),
        y = low + (high - low) * v,
        w = half(t) * (1.14 - 0.1 * Math.sin(v * Math.PI)) + 0.04;
      if (l === 0 && i % 5 > 2) continue; // the tread
      const across = l === 0 || l === layers - 1 ? Math.round(9 * share) : 1;
      for (const side of [-1, 1])
        for (let c = 0; c < across; c++)
          add(
            out,
            [X(t), floor + y, side * w * (1 - c / across)],
            [(7.8 / slices) * 0.9, ((high - low) / layers) * 0.86, across > 1 ? (w / across) * 0.9 : 0.26],
            l === 0 ? 0 : l === 3 ? (t < 0.34 ? 2 : 3) : l < 3 ? 3 : 1,
          );
    }
  }
  // the upper, one hoop of blocks after another
  const hoops = Math.round(86 * share),
    around = Math.round(62 * share);
  for (let i = 0; i <= hoops; i++) {
    const t = i / hoops,
      open = t > 0.045 && t < 0.4,
      H = height(t),
      w = half(t);
    for (let j = 0; j <= around; j++) {
      const a = (j / around) * Math.PI,
        up = open ? Math.min(1, Math.abs(j / around - 0.5) * -2 + 1) : Math.sin(a) ** 0.62;
      const side = open ? Math.sign(j / around - 0.5) || 1 : 0,
        y = deck(t) + up * H,
        z = open ? side * w * (1 - 0.3 * up * up) : -Math.cos(a) * Math.abs(Math.cos(a)) ** -0.25 * w * (1 - 0.12 * up);
      const laced = t >= 0.4 && t < 0.7 && Math.abs(a - Math.PI / 2) < 0.52;
      if (laced && Math.abs(a - Math.PI / 2) < 0.4 && i % 4 < 3) continue;
      const rim = open && up > 0.95,
        stripe = !open && t < 0.94 && (i + Math.round(up * 14)) % 11 === 0,
        toe = t > 0.9;
      add(
        out,
        [X(t), floor + y, z],
        [(7.8 / hoops) * 0.88, open ? (H / around) * 1.75 : 0.12, 0.1],
        rim ? 2 : laced ? 3 : toe && up < 0.62 ? 0 : t < 0.12 ? 3 : stripe ? 3 : up < 0.12 ? 0 : 1,
        0,
        open ? undefined : quat(-(a - Math.PI / 2) * -0.9, 0, 0),
      );
    }
  }
  // the tongue and the laces
  for (let i = 0; i < 26 * share; i++)
    for (let j = 0; j < 9; j++) {
      const t = 0.36 + (i / (26 * share)) * 0.3;
      add(out, [X(t), floor + deck(t) + height(t) * 0.94 + (t < 0.4 ? 0.22 : 0), (j / 8 - 0.5) * 0.78], [0.1, 0.09, 0.085], 0);
    }
  for (let l = 0; l < 7; l++) {
    const t = 0.415 + l * 0.041;
    for (const cross of [-1, 1])
      for (let i = 0; i < 22 * share; i++) {
        const v = i / (22 * share - 1),
          z = (v - 0.5) * 1.12,
          at = t + (v - 0.5) * 0.045 * cross;
        add(out, [X(at), floor + deck(at) + height(at) + 0.1 - z * z * 0.3, z], [0.085, 0.07, 0.06], cross > 0 ? 2 : 4);
      }
  }
};

/** Speech bubbles, joined by a voice (group 1). The dots of group 2 are still typing. */
const bubbles: Build = (out, k) => {
  const share = Math.sqrt(k),
    step = 0.105 / share;
  const bubble = (cx: number, cy: number, z: number, w: number, h: number, tail: number, tone: number, lines: number) => {
    const r = 0.62;
    const within = (x: number, y: number) => {
      const dx = Math.max(Math.abs(x) - w / 2 + r, 0),
        dy = Math.max(Math.abs(y) - h / 2 + r, 0);
      const body = Math.hypot(dx, dy) - r,
        down = -h / 2 - y;
      const tip = down > -0.1 && down < 0.75 && x * tail > w / 2 - 1.35 + down * 0.75 && x * tail < w / 2 - 0.45 + down * 0.1 ? -0.05 : 1;
      return Math.min(body, tip);
    };
    for (let x = -w / 2; x <= w / 2; x += step)
      for (let y = -h / 2 - 0.8; y <= h / 2; y += step) {
        const d = within(x, y);
        if (d > 0) continue;
        const edge = d > -0.11 || within(x, y - step) > 0;
        const row = Math.floor((h / 2 - 0.42 - y) / 0.34),
          into = (h / 2 - 0.42 - y) / 0.34 - row,
          text = lines > 0 && row >= 0 && row < lines && into < 0.5 && x > -w / 2 + 0.45 && x < w / 2 - 0.5 - (row % 3 === 2 ? 1.1 : row % 2 ? 0.35 : 0);
        add(out, [cx + x, cy + y, z + (edge ? 0.1 : text ? 0.1 : 0)], [step * 0.9, step * 0.9, edge ? 0.46 : text ? 0.3 : 0.2], text ? (tone === 1 ? 0 : 4) : edge ? 3 : tone);
      }
  };
  bubble(-1.75, 1.75, -0.5, 4.3, 2.3, -1, 1, 4);
  bubble(1.95, -1.35, 0.7, 3.9, 1.75, 1, 0, 0);
  bubble(3.15, 2.35, -1.7, 2.0, 1.15, 1, 0, 1);
  for (let d = 0; d < 3; d++)
    for (let i = 0; i < 150 * k; i++) {
      const u = Math.acos(1 - (2 * (i + 0.5)) / (150 * k)),
        a = i * 2.39996,
        r = 0.27;
      add(out, [1.05 + d * 0.88 + Math.sin(u) * Math.cos(a) * r, -1.35 + Math.cos(u) * r, 1.0 + Math.sin(u) * Math.sin(a) * r], 0.075, 2, 2);
    }
  const bars = Math.round(120 * share);
  for (let row = 0; row < 5; row++)
    for (let i = 0; i < bars; i++) {
      const t = i / (bars - 1);
      add(out, [-4.7 + t * 9.4, 0.18 - (t - 0.5) * 0.5, 0.1 + (row - 2) * 0.17], [0.05, 0.12, 0.12], row === 2 ? 2 : row % 2 ? 1 : 3, 1);
    }
};

/** A tall glass with ice, a straw and a slice of lime. The blocks of group 1 rise through it. */
const glass: Build = (out, k) => {
  const share = Math.sqrt(k),
    R = (y: number) => 1.42 + (y + 2.9) * 0.085,
    low = -2.9,
    high = 2.5;
  const staves = Math.round(66 * share),
    rows = Math.round(34 * share);
  for (let i = 0; i < staves; i++)
    for (let j = 0; j < rows; j++) {
      const a = (i / staves) * TAU,
        v = j / (rows - 1),
        y = low + (high - low) * v,
        rim = j > rows - 3;
      if (!rim && j > 3 && i % 3) continue; // open enough to look inside
      add(out, [Math.cos(a) * R(y), y, Math.sin(a) * R(y)], [0.05, ((high - low) / rows) * 0.86, rim ? 0.15 : 0.07], rim ? 1 : j < 4 ? 0 : 3, 0, quat(0, -a, 0));
    }
  for (let l = 0; l < 4; l++)
    for (let i = 0; i < 360 * k; i++) {
      const a = i * 2.39996,
        r = R(low) * Math.sqrt((i + 0.5) / (360 * k));
      add(out, [Math.cos(a) * r, low + l * 0.12, Math.sin(a) * r], [0.13, 0.1, 0.13], i % 7 ? 3 : 1, 0, quat(0, -a, 0));
    }
  const ice: [Vec, number, number][] = [
    [[-0.62, 1.7, 0.45], 0.5, 0.2],
    [[0.62, 1.35, 0.35], -0.35, 0.5],
    [[-0.25, 0.55, -0.5], 0.8, -0.3],
    [[0.45, 0.1, 0.55], 0.2, 0.9],
    [[-0.6, -0.5, 0.4], -0.6, 0.3],
    [[0.35, -1.25, -0.2], 0.4, -0.5],
  ];
  for (const [at, x, z] of ice) place(out, at, quat(x, x * 2, z), (part) => box(part, k, [0, 0, 0], [1.02, 1.02, 1.02], 0.125, (i, j) => ((i + j) % 9 === 0 ? 3 : 1)));
  for (let i = 0; i < 1300 * k; i++) {
    const a = rnd() * TAU,
      r = 1.32 * Math.sqrt(rnd());
    add(out, [Math.cos(a) * r, between(-2.35, 2.1), Math.sin(a) * r], between(0.03, 0.095), rnd() < 0.1 ? 2 : rnd() < 0.2 ? 4 : 3, 1, quat(rnd() * 6, rnd() * 6, 0));
  }
  // the straw
  place(out, [0.35, 1.5, -0.35], quat(0.1, 0, -0.24), (part) => {
    for (let i = 0; i < 620 * k; i++) {
      const v = i / (620 * k),
        a = i * 0.7854;
      add(part, [Math.cos(a) * 0.13, -2.6 + v * 5.4, Math.sin(a) * 0.13], [0.09, 0.075, 0.09], Math.floor(v * 24) % 3 === 0 ? 0 : 1, 0, quat(0, -a, 0));
    }
  });
  // the slice of lime on the rim
  place(out, [1.7, 2.45, 0.5], quat(0, 0.35, 0.16), (part) => {
    for (let r = 0; r < 11; r++) {
      const radius = 0.12 + r * 0.088,
        n = Math.max(6, Math.round(((TAU * radius) / 0.092) * share));
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU,
          gap = Math.abs((((a / TAU) * 8) % 1) - 0.5) > 0.42;
        if (r < 9 && gap) continue;
        add(part, [Math.cos(a) * radius, Math.sin(a) * radius, 0], [0.078, 0.082, r > 8 ? 0.24 : 0.16], r === 10 ? 2 : r === 9 ? 1 : r % 3 ? 1 : 2, 0, quat(0, 0, a));
      }
    }
  });
  // mint
  for (let l = 0; l < 7; l++)
    place(out, [-0.75 + (l % 3) * 0.28, 2.55 + (l % 2) * 0.2, 0.1 + (l % 4) * 0.2], quat(0.5 - l * 0.12, l * 0.9, 0.5 - (l % 3) * 0.55), (part) => {
      for (let i = 0; i < 15; i++)
        for (let j = -3; j <= 3; j++) {
          const v = i / 14;
          if (Math.abs(j) / 3 > Math.sin(v * Math.PI) ** 0.7) continue;
          add(part, [j * 0.085, v * 1.15, Math.abs(j) * 0.03], [0.078, 0.074, 0.04], j === 0 ? 3 : 0);
        }
    });
};

type Pen = OffscreenCanvasRenderingContext2D;
const [light, spark, metal] = ["#f00", "#0f0", "#00f"];
const fill = (g: Pen, colour: string, x: number, y: number, w: number, h: number, r = 0) => {
  g.fillStyle = colour;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
};
const line = (g: Pen, colour: string, width: number, ...points: number[]) => {
  g.strokeStyle = colour;
  g.lineWidth = width;
  g.beginPath();
  for (let i = 0; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
  g.stroke();
};
const ring = (g: Pen, colour: string, width: number, x: number, y: number, r: number, from = 0, to = TAU) => {
  g.strokeStyle = colour;
  g.lineWidth = width;
  g.beginPath();
  g.arc(x, y, r, from, to);
  g.stroke();
};

/** What is on each panel of the ring, on a sheet of 180 by 124. A project without a drawing gets the last one. */
const drawings: Record<string, (g: Pen) => void> = {
  immarsify(g) {
    fill(g, light, 46, 36, 88, 40, 10);
    fill(g, metal, 30, 54, 24, 42, 8);
    fill(g, metal, 126, 54, 24, 42, 8);
    fill(g, light, 56, 72, 68, 18, 3);
    fill(g, spark, 66, 50, 20, 20, 3);
    fill(g, metal, 40, 98, 10, 9);
    fill(g, metal, 130, 98, 10, 9);
  },
  eventflow(g) {
    line(g, spark, 7, 34, 62, 76, 62, 92, 28, 124, 28);
    line(g, spark, 7, 76, 62, 124, 62);
    line(g, spark, 7, 76, 62, 92, 96, 124, 96);
    fill(g, light, 18, 44, 36, 36, 5);
    for (const y of [16, 50, 84]) fill(g, y === 50 ? light : metal, 122, y, 40, 25, 4);
  },
  "ai-pdf-chatbot"(g) {
    fill(g, light, 54, 14, 72, 96, 4);
    g.clearRect(106, 12, 22, 20);
    fill(g, metal, 106, 14, 20, 18);
    for (const [y, w] of [[30, 38], [44, 52], [72, 52], [86, 34]]) g.clearRect(64, y, w, 6);
    fill(g, spark, 48, 55, 84, 11);
  },
  "ai-interview-analysis"(g) {
    g.fillStyle = light;
    g.beginPath();
    g.moveTo(18, 62);
    g.quadraticCurveTo(90, -14, 162, 62);
    g.quadraticCurveTo(90, 138, 18, 62);
    g.fill();
    g.save();
    g.globalCompositeOperation = "destination-out";
    ring(g, light, 26, 90, 62, 16);
    g.restore();
    ring(g, spark, 8, 90, 62, 25);
    fill(g, spark, 82, 54, 16, 16, 8);
  },
  "project-management"(g) {
    [3, 2, 1].forEach((n, c) => {
      fill(g, metal, 18 + c * 50, 14, 44, 8);
      for (let i = 0; i < n; i++) fill(g, c === 1 && i === 1 ? spark : light, 18 + c * 50, 30 + i * 28, 44, 21, 3);
    });
  },
  portfolio(g) {
    g.lineJoin = "round";
    g.strokeStyle = light;
    g.lineWidth = 11;
    g.strokeRect(32, 20, 116, 84);
    ring(g, spark, 9, 76, 62, 19);
    fill(g, spark, 71, 57, 10, 10);
    fill(g, spark, 112, 50, 18, 7);
    ring(g, spark, 6, 121, 70, 8, 0, Math.PI);
  },
  "nike-storefront"(g) {
    g.fillStyle = light;
    g.beginPath();
    g.moveTo(24, 30);
    g.quadraticCurveTo(46, 46, 72, 26);
    g.quadraticCurveTo(98, 62, 146, 66);
    g.quadraticCurveTo(162, 72, 160, 84);
    g.lineTo(24, 84);
    g.fill();
    fill(g, metal, 20, 88, 144, 13, 6);
    for (let i = 0; i < 4; i++) line(g, spark, 6, 74 + i * 14, 50 + i * 6, 86 + i * 14, 34 + i * 7);
  },
  "discord-clone"(g) {
    fill(g, light, 18, 18, 88, 50, 14);
    line(g, light, 12, 36, 64, 32, 80);
    fill(g, metal, 80, 54, 84, 46, 14);
    line(g, metal, 12, 146, 96, 152, 112);
    for (const x of [98, 118, 138]) fill(g, spark, x, 71, 11, 11, 5);
  },
  "mojito-landing-page"(g) {
    line(g, light, 8, 60, 30, 70, 110, 110, 110, 120, 30);
    fill(g, metal, 72, 52, 18, 18, 2);
    fill(g, light, 92, 64, 16, 16, 2);
    fill(g, metal, 76, 82, 14, 14, 2);
    ring(g, spark, 8, 124, 30, 16);
    line(g, metal, 7, 90, 50, 76, 8);
  },
  other(g) {
    fill(g, light, 60, 32, 60, 60, 8);
    fill(g, spark, 80, 52, 20, 20);
  },
};

/** A ring of panels, one for each project. The panel of project i is group i + 1. */
const ringForm = (projects: string[]): Build => (out, k) => {
  const n = projects.length,
    w = 2.75,
    h = 1.9,
    R = n < 2 ? 0 : Math.max(2.4, (n * (w + 0.32)) / TAU),
    cols = Math.round(Math.sqrt((Math.min(15000, 1700 * n) * k * (w / h)) / n) / 2) * 2,
    rows = Math.round((cols * h) / w),
    cell = w / cols;
  projects.forEach((slug, i) => {
    const a = (i / n) * TAU,
      g = canvas(180, 124).getContext("2d", { willReadFrequently: true })!;
    (drawings[slug] ?? drawings.other)(g);
    const art = g.getImageData(0, 0, 180, 124).data;
    for (let x = 0; x < cols; x++)
      for (let y = 0; y < rows; y++) {
        const edge = x < 1 || y < 1 || x >= cols - 1 || y >= rows - 1,
          at = (Math.floor(((y + 0.5) / rows) * 124) * 180 + Math.floor(((x + 0.5) / cols) * 180)) * 4,
          drawn = !edge && art[at + 3] > 128,
          across = (x + 0.5) * cell - w / 2,
          deep = edge ? 0.3 : drawn ? 0.34 : 0.12,
          z = R + (edge ? 0.02 : drawn ? 0.1 : 0);
        add(
          out,
          [Math.cos(a) * across + Math.sin(a) * z, h / 2 - (y + 0.5) * cell, -Math.sin(a) * across + Math.cos(a) * z],
          [cell * 0.9, cell * 0.9, deep],
          edge ? 3 : !drawn ? 0 : art[at] > 128 ? 1 : art[at + 1] > 128 ? 2 : 3,
          i + 1,
          quat(0, a, 0),
        );
      }
  });
  if (n > 1)
    for (const y of [-1.45, 1.45])
      for (let i = 0; i < 420 * k; i++) {
        const a = (i / (420 * k)) * TAU;
        add(out, [Math.sin(a) * R, y, Math.cos(a) * R], [((TAU * R) / (420 * k)) * 0.8, i % 6 ? 0.06 : 0.16, 0.12], i % 6 ? 3 : 0, 0, quat(0, a, 0));
      }
};

/** A wall of plates, one for each degree and certificate. Plate i is group i + 1. */
const wallForm = (plates: string[]): Build => (out, k) => {
  const across = plates.length > 8 ? 3 : 2,
    down = Math.ceil(plates.length / across),
    w = 5.9 / across,
    h = Math.min(1.5, 6.1 / down),
    cols = Math.round(Math.sqrt(((12500 * k) / plates.length) * (w / h))),
    cell = (w - 0.16) / cols,
    rows = Math.round((h - 0.16) / cell);
  plates.forEach((kind, i) => {
    const cx = ((i % across) - (across - 1) / 2) * w,
      cy = ((down - 1) / 2 - Math.floor(i / across)) * h,
      degree = kind === "degree",
      seal = degree ? 0.24 : 0.18;
    for (let x = 0; x < cols; x++)
      for (let y = 0; y < rows; y++) {
        const px = (x + 0.5) * cell - (w - 0.16) / 2,
          py = (rows / 2 - y - 0.5) * cell,
          u = (x + 0.5) / cols,
          v = (y + 0.5) / rows,
          edge = !x || !y || x === cols - 1 || y === rows - 1,
          far = Math.hypot(px - w * 0.28, py + h * 0.14),
          stamp = far < seal && (far > seal * 0.62 || far < seal * 0.3),
          title = v > 0.2 && v < 0.36 && u > 0.12 && u < (degree ? 0.82 : 0.7),
          line = v > 0.5 && v < 0.6 && u > 0.12 && u < 0.52 && x % 4 !== 3,
          small = v > 0.7 && v < 0.79 && u > 0.12 && u < 0.4 && x % 3 !== 2;
        add(
          out,
          [cx + px, cy + py, edge || title || stamp ? 0.05 : 0],
          [cell * 0.9, cell * 0.9, stamp ? 0.3 : edge || title ? 0.26 : 0.15],
          stamp ? (kind === "test" ? 4 : degree ? 2 : 3) : edge ? 3 : title || line || small ? (degree ? 0 : 1) : degree ? 1 : 0,
          i + 1,
        );
      }
  });
  // the rails that hold them
  for (let c = 0; c <= across; c++) box(out, k, [(c - across / 2) * w, 0, -0.3], [0.09, down * h + 0.5, 0.14], 0.12, 3);
  for (let r = 0; r <= down; r++) box(out, k, [0, (r - down / 2) * h, -0.42], [across * w + 0.4, 0.07, 0.1], 0.14, 0);
};

/** What is left of 404 when it has come down. */
const rubble: Build = (out, k) => {
  for (let i = 0; i < 15000 * k; i++) {
    const x = between(-1, 1) * between(0.4, 1) * 5.6,
      z = (rnd() + rnd() - 1) * 2.4,
      high = 1.15 * Math.exp(-(x * x) / 14 - (z * z) / 1.6) * rnd() ** 0.7;
    add(out, [x, -2.94 + high, z], [0.075, 0.075, between(0.2, 0.5)], rnd() < 0.014 ? 2 : rnd() < 0.3 ? 3 : 1, 0, quat(between(-0.6, 0.6), rnd() * TAU, between(-0.5, 0.5)));
  }
};

export const forms: Record<Drawn, Build> = {
  sea,
  name: (out, k, N) => textForm(["Kinesh", "Lohar"], isSmall(k) ? { width: 7 } : {})(out, k, N),
  city,
  living,
  study,
  bedroom,
  flow,
  library,
  eye,
  reactor,
  helix,
  portal,
  loose,
  board,
  face,
  shoe,
  bubbles,
  glass,
  digits: (out, k, N) => textForm(["404"], { width: isSmall(k) ? 7 : 8.4, max: 4.2 })(out, k, N),
  rubble,
};
/** The forms that depend on what the page lists or a visitor types. */
export const listForms: Record<"text" | "ring" | "wall", (items: string[]) => Build> = {
  text: (lines) => (out, k, N) => textForm(lines, { width: isSmall(k) ? 6.4 : 8.6, max: 2.6 })(out, k, N),
  ring: ringForm,
  wall: wallForm,
};

/** Writes one form as the three layers that it has in the shared texture. */
export function writeForm(side: number, index: number, build: Build) {
  const N = side * side,
    data = new Uint16Array(N * 4 * 3),
    k = N / 16384,
    out: Block[] = [];
  seed = 11 + index * 97;
  build(out, k, N);
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  out.length = Math.min(out.length, N);
  while (out.length < N) {
    const a = rnd() * TAU,
      r = between(9, 20);
    add(out, [Math.cos(a) * r, between(-6, 8), Math.sin(a) * r - 4], between(0.015, 0.05), 3, dust, quat(a, r, 0));
    if (rnd() < 0.96) out[out.length - 1].s = [0, 0, 0];
  }
  // Neighbours stay neighbours, so matter travels in flocks instead of static.
  out.forEach((b) => (b.key = b.p[0] + b.p[1] * 0.35 + rnd() * 2.2));
  out.sort((a, b) => a.key - b.key);
  const layer = N * 4;
  out.forEach((b, i) => {
    const o = i * 4;
    [...b.p, b.group].forEach((v, c) => (data[o + c] = toHalfFloat(v)));
    [...b.s, b.tone].forEach((v, c) => (data[o + layer + c] = toHalfFloat(v)));
    b.q.forEach((v, c) => (data[o + layer * 2 + c] = toHalfFloat(v)));
  });
  return data;
}
