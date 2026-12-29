// Every form the matter can take. Each form is a list of blocks: position, size, rotation, tone and group.
// Tones: 0 graphite, 1 ceramic, 2 volt light, 3 titanium, 4 white light. Groups let the shader move or light parts on their own.
import { small } from "./device";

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

/** The wide headline letters, as a canvas needs them. next/font gives the font its own family name. */
export const headline = () => `750 200px ${getComputedStyle(document.documentElement).getPropertyValue("--font-anek")}, sans-serif`;

/** Any text, as thousands of standing bars. */
export function textForm(lines: string[], { width = 11, max = 4.6 } = {}): Build {
  return (out, k, N) => {
    const c = document.createElement("canvas"),
      g = c.getContext("2d", { willReadFrequently: true })!;
    const put = () => {
      g.font = headline();
      g.fontStretch = "expanded";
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
  const cells = k < 0.7 ? 11 : 15,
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

/** Services joined by streams. Stream blocks (groups 1 to 3) flow along x; the shader bends them to their service. */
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
      box(out, k, [0, y, z], [1.5, 0.15, 1.5], 0.25, f === 7 ? 2 : f % 5 === 0 ? 3 : n === 1 ? 1 : 0);
    }
  });
  for (let i = 0; i < 1900 * k; i++) {
    const t = i / (1900 * k),
      a = i * 2.39996,
      r = 1.9 * Math.sqrt(t);
    add(out, [6.2 - r * r * 0.22, Math.cos(a) * r, Math.sin(a) * r], [0.07, 0.1, 0.1], t > 0.93 ? 2 : i % 6 ? 1 : 3);
  }
  for (let i = 0; i < 4600 * k; i++) {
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
  const pages = k < 0.7 ? 5 : 8;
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

export const forms = {
  sea,
  name: textForm(["Kinesh", "Lohar"], small ? { width: 7 } : {}),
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
  textA: textForm(["Hello"]),
  textB: textForm(["Hello"]),
};
export const formIndex = Object.fromEntries(Object.keys(forms).map((name, i) => [name, i])) as Record<keyof typeof forms, number>;

/** Writes one form into its three layers of the shared texture. */
export function writeForm(data: Uint16Array, side: number, index: number, build: Build, toHalf: (value: number) => number) {
  const N = side * side,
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
    add(out, [Math.cos(a) * r, between(-6, 8), Math.sin(a) * r - 4], between(0.015, 0.05), 3, 9, quat(a, r, 0));
    if (rnd() < 0.96) out[out.length - 1].s = [0, 0, 0];
  }
  // Neighbours stay neighbours, so matter travels in flocks instead of static.
  out.forEach((b) => (b.key = b.p[0] + b.p[1] * 0.35 + rnd() * 2.2));
  out.sort((a, b) => a.key - b.key);
  const layer = N * 4,
    at = index * 3 * layer;
  out.forEach((b, i) => {
    const o = at + i * 4;
    [...b.p, b.group].forEach((v, c) => (data[o + c] = toHalf(v)));
    [...b.s, b.tone].forEach((v, c) => (data[o + layer + c] = toHalf(v)));
    b.q.forEach((v, c) => (data[o + layer * 2 + c] = toHalf(v)));
  });
}
