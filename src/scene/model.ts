/*
 * The building as points, in metres. The street is at y 0 and z 9 and beyond, the roof is at y 18,
 * and the sea lies behind. Everything is generated here: there is no model file.
 */

/** What a point is made of. This picks its colour. */
const STRUCTURE = 0;
const LAMP = 1;
const DOOR = 2;
const SEA = 3;

/** The part of the building a point belongs to. The camera shows and hides whole parts. */
export const zones = ["outside", "livingRoom", "gallery", "stairs", "horizon"] as const;
const [OUTSIDE, LIVING, GALLERY, STAIRS, HORIZON] = zones.keys();

/** Lights that can be dimmed: 0 is always on, then lamps, four doorways, five floors, dawn and the street door. */
export const light = { living: 1, door: 2, floor: 6, dawn: 11, entrance: 12, count: 13 };

export const FLOOR = 3.6;
export const ROOF = 5 * FLOOR;
export const GALLERY_FLOOR = 2 * FLOOR;
/** Doorways along the corridor, on the right and left in turn. */
export const doorways = [-9, -3, 3, 9].map((x, i) => ({ x, side: i % 2 ? -1 : 1 }));
/** The stairwell: one landing every quarter turn, counted from the ground. */
export const stairwell = { x: 0, z: 4.4, inner: 1.25, outer: 3.3, rise: 1.8, landings: 7 };
export const landingAngle = (k: number) => -Math.PI / 2 + (k * Math.PI) / 2;

type Vec = readonly [number, number, number];

export type Model = ReturnType<typeof buildModel>;

export function buildModel() {
  // A fixed seed, so the still images match the live scene.
  let seed = 2027;
  const random = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const between = (a: number, b: number) => a + random() * (b - a);

  const position: number[] = [];
  const normal: number[] = [];
  const info: number[] = [];

  let kind = STRUCTURE;
  let zone = OUTSIDE;
  let lit = 0;
  let shade = 1;
  let size = 1;
  /** Sets how the next points look. */
  const pen = (next: { kind?: number; zone?: number; lit?: number; shade?: number; size?: number }) => {
    ({ kind = kind, zone = zone, lit = 0, shade = 1, size = 1 } = next);
  };

  const none: Vec = [0, 0, 0];
  const dot = (x: number, y: number, z: number, n: Vec = none) => {
    position.push(x, y, z);
    normal.push(n[0] * 127, n[1] * 127, n[2] * 127, shade * 127);
    info.push(kind, lit, zone, size * 50);
  };

  const line = (a: Vec, b: Vec, gap: number, n?: Vec) => {
    const count = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / gap));
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      dot(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, n);
    }
  };
  /** A flat surface from a corner and two sides, in uneven rows like a laser scan. */
  const surface = (o: Vec, u: Vec, v: Vec, gap: number, n?: Vec) => {
    const rows = Math.max(1, Math.round(Math.hypot(...v) / (gap * 1.25)));
    const columns = Math.max(1, Math.round((Math.hypot(...u) / gap) * 1.25));
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < columns; c++) {
        const s = (c + random()) / columns;
        const t = (r + 0.5 + between(-0.12, 0.12)) / rows;
        dot(o[0] + u[0] * s + v[0] * t, o[1] + u[1] * s + v[1] * t, o[2] + u[2] * s + v[2] * t, n);
      }
    }
  };
  const ring = (x: number, y: number, z: number, r: number, gap: number, from = 0, to = Math.PI * 2, outward = 0) => {
    const count = Math.max(1, Math.round((Math.abs(to - from) * r) / gap));
    for (let i = 0; i <= count; i++) {
      const a = from + ((to - from) * i) / count;
      const c = Math.cos(a);
      const s = Math.sin(a);
      dot(x + r * c, y, z + r * s, outward ? [c * outward, 0, s * outward] : none);
    }
  };
  /** A circle or arc that stands upright. It faces along z, or along x. */
  const arch = (x: number, y: number, z: number, r: number, gap: number, from = 0, to = Math.PI * 2, n?: Vec, alongX = false) => {
    const count = Math.max(1, Math.round((Math.abs(to - from) * r) / gap));
    for (let i = 0; i <= count; i++) {
      const a = from + ((to - from) * i) / count;
      const c = r * Math.cos(a);
      dot(alongX ? x : x + c, y + r * Math.sin(a), alongX ? z + c : z, n);
    }
  };
  const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, gap: number) => {
    for (const y of [y0, y1]) {
      line([x0, y, z1], [x1, y, z1], gap, [0, 0, 1]);
      line([x0, y, z0], [x1, y, z0], gap, [0, 0, -1]);
      line([x0, y, z0], [x0, y, z1], gap, [-1, 0, 0]);
      line([x1, y, z0], [x1, y, z1], gap, [1, 0, 0]);
    }
    for (const x of [x0, x1]) {
      for (const z of [z0, z1]) {
        line([x, y0, z], [x, y1, z], gap, [x === x0 ? -0.7 : 0.7, 0, z === z0 ? -0.7 : 0.7]);
      }
    }
  };
  const globe = (x: number, y: number, z: number, r: number, count: number) => {
    for (let i = 0; i < count; i++) {
      const v = 1 - (2 * (i + 0.5)) / count;
      const a = i * 2.39996;
      const h = Math.sqrt(1 - v * v);
      dot(x + r * h * Math.cos(a), y + r * v, z + r * h * Math.sin(a));
    }
  };

  const sides = [-1, 1];

  // ---------------------------------------------------------------- Outside

  /** Follows the front and both sides of the building, with its round corners. */
  const outline = (y: number, out: number, gap: number, from = 2.6) => {
    for (const s of sides) {
      line([s * from, y, 7 + out], [s * 9, y, 7 + out], gap, [0, 0, 1]);
      ring(s * 9, y, 3, 4 + out, gap, s > 0 ? 0 : Math.PI, Math.PI / 2, 1);
      line([s * (13 + out), y, 3], [s * (13 + out), y, -7], gap * 1.6, [s, 0, 0]);
    }
  };

  for (let f = 0; f < 5; f++) {
    const y = ROOF - FLOOR * (f + 1);
    const floorLight = light.floor + f;
    const weight = 0.62 + 0.38 * (y / ROOF);

    // Thin ledges that shade the windows run all the way round.
    pen({ shade: weight });
    outline(y + 2.95, 0.95, 0.16);
    pen({ shade: weight * 0.75 });
    outline(y + 2.78, 0.95, 0.22);
    outline(y + 3.0, 0.05, 0.3);

    // Walls: under and between the windows.
    pen({ shade: weight * 0.42, size: 0.8 });
    for (const s of sides) {
      surface([s * 2.6, y, 7], [s * 6.4, 0, 0], [0, 0.95, 0], 0.34, [0, 0, 1]);
      surface([s * 13, y, -7], [0, 0, 10], [0, FLOOR, 0], 0.55, [s, 0, 0]);
    }

    for (const s of sides) {
      // Some rooms are bright and some are nearly dark.
      const corner = between(0.35, 1);
      const front = between(0.4, 1);
      if (f < 4) {
        // Round corner balconies with three bands and a rail.
        pen({ shade: weight });
        for (const [height, gap] of [[0.02, 0.13], [0.32, 0.24], [0.6, 0.24], [1.02, 0.12]]) {
          ring(s * 9, y + height, 3, 5.35, gap, s > 0 ? -0.12 : Math.PI + 0.12, Math.PI / 2, 1);
          line([s * 9, y + height, 8.35], [s * 7.1, y + height, 8.35], gap, [0, 0, 1]);
          line([s * 7.1, y + height, 8.35], [s * 7.1, y + height, 7], gap, [-s, 0, 0]);
        }
        pen({ shade: weight * 0.55 });
        for (let i = 0; i <= 18; i++) {
          const a = (i / 18) * (Math.PI / 2);
          const c = Math.cos(a) * s;
          line([s * 9 + 5.35 * c, y + 0.05, 3 + 5.35 * Math.sin(a)], [s * 9 + 5.35 * c, y + 1, 3 + 5.35 * Math.sin(a)], 0.24, [c, 0, Math.sin(a)]);
        }
      }

      // Curved corner window behind the balcony.
      pen({ kind: LAMP, lit: floorLight, shade: 0.75 * corner });
      for (let i = 0; i <= 6; i++) {
        const a = (i / 6) * (Math.PI / 2);
        const n: Vec = [s * Math.cos(a), 0, Math.sin(a)];
        line([s * 9 + 4 * n[0], y + 0.5, 3 + 4 * n[2]], [s * 9 + 4 * n[0], y + 2.6, 3 + 4 * n[2]], 0.17, n);
      }
      for (const height of [0.5, 1.9, 2.6]) ring(s * 9, y + height, 3, 4, 0.17, s > 0 ? 0 : Math.PI, Math.PI / 2, 1);
      pen({ lit: floorLight, shade: 0.7 * corner });
      for (let i = 0; i < 95; i++) {
        const a = random() * (Math.PI / 2);
        const n: Vec = [s * Math.cos(a), 0, Math.sin(a)];
        dot(s * 9 + 3.9 * n[0], y + between(0.55, 2.55), 3 + 3.9 * n[2], n);
      }

      // Front window with panes.
      pen({ lit: floorLight, shade: 0.95 * front });
      for (const x of [4.9, 6.1, 7.3, 8.5]) line([s * x, y + 0.95, 7.05], [s * x, y + 2.6, 7.05], 0.15, [0, 0, 1]);
      for (const height of [0.95, 2.05, 2.6]) line([s * 4.9, y + height, 7.05], [s * 8.5, y + height, 7.05], 0.15, [0, 0, 1]);
      pen({ lit: floorLight, shade: 0.8 * front });
      surface([s * 4.95, y + 1, 6.9], [s * 3.5, 0, 0], [0, 1.55, 0], 0.22, [0, 0, 1]);

      // Porthole window beside the tower.
      pen({ lit: floorLight, shade: 0.8 });
      arch(s * 3.75, y + 1.85, 7.05, 0.52, 0.13, 0, Math.PI * 2, [0, 0, 1]);
      pen({ kind: STRUCTURE, shade: weight });
      arch(s * 3.75, y + 1.85, 7.1, 0.68, 0.14, 0, Math.PI * 2, [0, 0, 1]);

      // Side windows.
      pen({ kind: LAMP, lit: floorLight, shade: 0.7 * corner });
      for (const z of [-5, -1.6]) {
        for (const height of [1, 2.6]) line([s * 13.02, y + height, z], [s * 13.02, y + height, z + 2.2], 0.2, [s, 0, 0]);
        for (const d of [0, 1.1, 2.2]) line([s * 13.02, y + 1, z + d], [s * 13.02, y + 2.6, z + d], 0.2, [s, 0, 0]);
      }
      pen({ kind: STRUCTURE });
    }
  }

  // Stepped parapet, rising towards the tower.
  pen({ shade: 1 });
  outline(ROOF, 0.05, 0.16);
  outline(ROOF + 0.95, 0.05, 0.13);
  pen({ shade: 0.6 });
  outline(ROOF + 0.5, 0.05, 0.28);
  for (const s of sides) {
    pen({ shade: 1 });
    for (const [from, to, top] of [[2.6, 4.2, 2.1], [4.2, 5.8, 1.5]]) {
      line([s * from, ROOF + top, 7.05], [s * to, ROOF + top, 7.05], 0.13, [0, 0, 1]);
      line([s * to, ROOF + 0.95, 7.05], [s * to, ROOF + top, 7.05], 0.13, [0, 0, 1]);
      line([s * from, ROOF + top, 6.6], [s * to, ROOF + top, 6.6], 0.18);
    }
    pen({ shade: 0.5, size: 0.8 });
    surface([s * 2.6, ROOF, 7.05], [s * 3.2, 0, 0], [0, 1.4, 0], 0.26, [0, 0, 1]);
  }
  line([-13, ROOF + 0.95, -7], [13, ROOF + 0.95, -7], 0.26);
  pen({ shade: 0.34, size: 0.8 });
  surface([-12.6, ROOF, -6.8], [25.2, 0, 0], [0, 0, 13], 0.5, [0, 1, 0]);

  // Tower with fins, the tall stair window and a stepped crown.
  const steps = [
    { half: 2.6, back: 4.8, from: 0, to: 21.4 },
    { half: 2.05, back: 5.3, from: 21.4, to: 22.9 },
    { half: 1.5, back: 5.8, from: 22.9, to: 24.2 },
    { half: 0.95, back: 6.3, from: 24.2, to: 25.3 },
    { half: 0.45, back: 6.8, from: 25.3, to: 26.2 },
  ];
  for (const { half, back, from, to } of steps) {
    const front = 13.8 - back;
    pen({ shade: 1 });
    box(-half, Math.max(from, 4.4), back, half, to, front, 0.14);
    pen({ shade: 0.7 });
    line([-half, to - 0.22, front], [half, to - 0.22, front], 0.16, [0, 0, 1]);
    pen({ shade: 0.42, size: 0.8 });
    const height = to - Math.max(from, 4.4);
    surface([-half, to - height, front], [2 * half, 0, 0], [0, height, 0], 0.3, [0, 0, 1]);
    for (const s of sides) surface([s * half, to - height, back], [0, 0, front - back], [0, height, 0], 0.34, [s, 0, 0]);
  }
  pen({ shade: 0.95 });
  for (const s of sides) {
    for (const [x, top] of [[2.15, 22.2], [1.72, 23.4]]) {
      line([s * x, 4.6, 9.5], [s * x, top, 9.5], 0.13, [0, 0, 1]);
      line([s * x, top, 9.5], [s * x, top, 9], 0.13, [0, 1, 0]);
    }
    for (const [x, top] of [[0.95, 25], [0.5, 25.9]]) line([s * x, 21.6, 8.7], [s * x, top, 8.2], 0.17, [0, 0, 1]);
  }
  line([0, 26.2, 6.9], [0, 29.6, 6.9], 0.12);
  pen({ kind: LAMP, shade: 0.7 });
  for (const s of sides) line([s * 1.2, 4.9, 9.05], [s * 1.2, 19, 9.05], 0.13, [0, 0, 1]);
  for (let y = 4.9; y <= 19.1; y += 0.94) line([-1.2, y, 9.05], [1.2, y, 9.05], 0.16, [0, 0, 1]);
  pen({ shade: 0.55 });
  surface([-1.15, 4.9, 8.8], [2.3, 0, 0], [0, 14.1, 0], 0.24, [0, 0, 1]);
  pen({ shade: 1, size: 1.1 });
  arch(0, 19.35, 9.05, 0.32, 0.1, 0, Math.PI, [0, 0, 1]);
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * Math.PI;
    const long = i % 2 ? 1.05 : 1.5;
    line([0.45 * Math.cos(a), 19.35 + 0.45 * Math.sin(a), 9.06], [long * Math.cos(a), 19.35 + long * Math.sin(a), 9.06], 0.12, [0, 0, 1]);
  }
  pen({ shade: 1, size: 1.7 });
  globe(0, 29.8, 6.9, 0.17, 26);

  // Roof terrace: water tank, pergola, strings of lights, plants and two chairs.
  pen({ kind: STRUCTURE, shade: 0.85 });
  for (const height of [19.1, 20, 20.9, 21.8]) ring(-8.6, height, -2.6, 1.7, 0.17, 0, Math.PI * 2, 1);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    line([-8.6 + 1.7 * Math.cos(a), 19.1, -2.6 + 1.7 * Math.sin(a)], [-8.6 + 1.7 * Math.cos(a), 21.8, -2.6 + 1.7 * Math.sin(a)], 0.26, [Math.cos(a), 0, Math.sin(a)]);
    if (i % 4 === 2) line([-8.6 + 1.5 * Math.cos(a), ROOF, -2.6 + 1.5 * Math.sin(a)], [-8.6 + 1.5 * Math.cos(a), 19.1, -2.6 + 1.5 * Math.sin(a)], 0.14);
    line([-8.6 + 1.7 * Math.cos(a), 21.8, -2.6 + 1.7 * Math.sin(a)], [-8.6, 22.35, -2.6], 0.3);
  }
  pen({ shade: 0.9 });
  for (const x of [6, 11]) for (const z of [-3.4, 1.2]) line([x, ROOF, z], [x, 20.7, z], 0.13);
  for (const z of [-3.4, 1.2]) line([5.6, 20.7, z], [11.4, 20.7, z], 0.13);
  for (let x = 5.8; x < 11.4; x += 0.6) line([x, 20.85, -3.8], [x, 20.85, 1.6], 0.2);
  pen({ kind: LAMP, shade: 1, size: 1.8 });
  const string = (a: Vec, b: Vec, sag: number, count: number) => {
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      globe(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t, 0.06, 3);
    }
  };
  string([-2.6, 21.3, 6], [-8.6, 22.3, -1], 0.9, 13);
  string([2.6, 21.3, 6], [6, 20.7, 1.2], 0.6, 10);
  string([6, 20.7, 1.2], [11, 20.7, 1.2], 0.45, 9);
  string([-8.6, 22, -1], [-12.6, 19, 3], 0.4, 9);
  for (const [x, z] of [[4.6, 4.6], [-5, 5], [11.8, 4], [-11.4, 0]]) {
    pen({ kind: STRUCTURE, shade: 0.8 });
    ring(x, ROOF + 0.5, z, 0.32, 0.12);
    ring(x, ROOF + 0.05, z, 0.24, 0.12);
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7;
      const reach = between(0.4, 0.8);
      for (let t = 0; t <= 1; t += 0.14) dot(x + Math.cos(a) * reach * t, ROOF + 0.5 + 1.1 * t - 0.55 * t * t, z + Math.sin(a) * reach * t);
    }
  }
  pen({ shade: 0.8 });
  for (const x of [7.4, 9.2]) {
    box(x, ROOF + 0.35, -1.4, x + 0.8, ROOF + 0.45, -0.1, 0.13);
    surface([x, ROOF + 0.45, -1.4], [0.8, 0, 0], [0, 0.8, -0.5], 0.14);
  }

  // Street door, its canopy and steps.
  pen({ shade: 1 });
  for (const y of [4.05, 4.4]) {
    line([-3.4, y, 11.4], [3.4, y, 11.4], 0.12, [0, 0, 1]);
    for (const s of sides) {
      ring(s * 3.4, y, 10.6, 0.8, 0.12, s > 0 ? 0 : Math.PI, Math.PI / 2, 1);
      line([s * 4.2, y, 10.6], [s * 4.2, y, 7], 0.15, [s, 0, 0]);
    }
  }
  pen({ shade: 0.6, size: 0.9 });
  surface([-3.4, 4.05, 11.4], [6.8, 0, 0], [0, 0.35, 0], 0.15, [0, 0, 1]);
  for (const s of sides) {
    pen({ shade: 0.8 });
    for (const x of [1.75, 2.1, 2.6]) line([s * x, 0.45, 9], [s * x, 4.05, 9], 0.13, [0, 0, 1]);
    pen({ shade: 0.45 });
    surface([s * 2.6, 0, 7], [s * 6.4, 0, 0], [0, 1, 0], 0.3, [0, 0, 1]);
  }
  [[2.6, 9.9, 0.45], [3, 10.4, 0.3], [3.4, 10.9, 0.15]].forEach(([half, z, y]) => {
    pen({ shade: 0.9 });
    line([-half, y, z], [half, y, z], 0.12);
    line([-half, y - 0.15, z], [half, y - 0.15, z], 0.2);
  });
  pen({ kind: DOOR, lit: light.entrance, shade: 0.95, size: 1.1 });
  for (const [half, spring] of [[1.2, 2.35], [1.36, 2.35], [1.55, 2.35]]) {
    for (const s of sides) line([s * half, 0.45, 9.05], [s * half, spring, 9.05], 0.1, [0, 0, 1]);
    arch(0, spring, 9.05, half, 0.1, 0, Math.PI, [0, 0, 1]);
  }
  line([-1.2, 2.35, 9.05], [1.2, 2.35, 9.05], 0.09, [0, 0, 1]);
  line([0, 0.45, 9.05], [0, 2.35, 9.05], 0.09, [0, 0, 1]);
  for (let i = 1; i < 8; i++) {
    const a = (i / 8) * Math.PI;
    line([0.25 * Math.cos(a), 2.35 + 0.25 * Math.sin(a), 9.05], [1.15 * Math.cos(a), 2.35 + 1.15 * Math.sin(a), 9.05], 0.09, [0, 0, 1]);
  }
  for (const s of sides) {
    for (const [x0, x1, y0, y1] of [[0.2, 1, 0.7, 1.25], [0.2, 1, 1.45, 2.15]]) {
      for (const y of [y0, y1]) line([s * x0, y, 9.05], [s * x1, y, 9.05], 0.09, [0, 0, 1]);
      for (const x of [x0, x1]) line([s * x, y0, 9.05], [s * x, y1, 9.05], 0.09, [0, 0, 1]);
    }
  }
  pen({ lit: light.entrance, shade: 0.4 });
  surface([-1.15, 0.5, 8.95], [2.3, 0, 0], [0, 1.85, 0], 0.13, [0, 0, 1]);
  for (let i = 0; i < 420; i++) {
    const t = Math.sqrt(random());
    dot(between(-1, 1) * (1.2 + 3.4 * t), 0.02, 10.9 + 8 * t, [0, 1, 0]);
  }
  pen({ kind: LAMP, lit: light.entrance, shade: 1, size: 1.3 });
  for (const s of sides) globe(s * 2.35, 2.9, 9.35, 0.2, 40);

  // Pavement, street and two palms.
  pen({ kind: STRUCTURE, shade: 0.5 });
  for (const [z, gap] of [[12.6, 0.22], [12.9, 0.3], [23, 0.35]]) line([-24, 0, z], [24, 0, z], gap);
  pen({ shade: 0.24, size: 0.8 });
  surface([-24, 0, 9.4], [48, 0, 0], [0, 0, 20], 0.85, [0, 1, 0]);
  for (const [px, pz, height, lean] of [[-9.6, 12, 8.4, 0.9], [10.4, 12, 7.2, -0.8]]) {
    pen({ shade: 0.7 });
    for (let t = 0; t <= 1; t += 0.012) {
      const a = t * 90;
      const r = 0.2 - 0.07 * t;
      dot(px + lean * t * t + r * Math.cos(a), height * t, pz + r * Math.sin(a));
    }
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2 + 0.2;
      const reach = between(2.3, 3.1);
      const lift = between(0.7, 1.5);
      for (let t = 0.03; t <= 1; t += 0.035) {
        const x = px + lean + Math.cos(a) * reach * t;
        const z = pz + Math.sin(a) * reach * t;
        const y = height + lift * 2.4 * t - (lift + 1.6) * 1.7 * t * t;
        pen({ shade: 0.85 });
        dot(x, y, z);
        const leaf = 0.55 * Math.sin(Math.PI * Math.min(1, t + 0.12));
        pen({ shade: 0.55, size: 0.8 });
        for (const s of sides) dot(x - Math.sin(a) * leaf * s, y - 0.75 * leaf, z + Math.cos(a) * leaf * s);
      }
    }
  }

  // ---------------------------------------------------------------- Sea and skyline

  pen({ kind: SEA, zone: HORIZON, shade: 0.7 });
  for (let i = 0; i < 3600; i++) {
    // Even steps on screen, so the water does not turn solid far away.
    const depth = 1 / between(1 / 230, 1 / 30);
    const x = between(-1.25, 1.25) * (depth + 30);
    const swell = Math.sin(depth * 0.55 + x * 0.05) + Math.sin(depth * 0.21 - x * 0.09);
    pen({ shade: 0.35 + 0.3 * random() + (swell > 1 ? 0.35 : 0), size: 1.4 });
    dot(x, 0, 6 - depth);
  }
  pen({ kind: STRUCTURE });
  for (let x = -235; x < 235; ) {
    const width = between(5, 13);
    const height = 5 + 24 * random() ** 2.2 + 8 * Math.exp(-(((x + 70) / 50) ** 2));
    const z = -196 + 0.0016 * x * x;
    pen({ kind: STRUCTURE, shade: 0.55, size: 3 });
    line([x, 0, z], [x, height, z], 0.95);
    line([x, height, z], [x + width, height, z], 0.95);
    line([x + width, 0, z], [x + width, height, z], 0.95);
    pen({ kind: LAMP, shade: 0.7, size: 3.4 });
    for (let i = 0; i < (width * height) / 13; i++) dot(x + 1 + Math.floor(random() * (width - 1)), 1.5 + Math.floor((random() * (height - 2)) / 1.6) * 1.6, z);
    x += width + between(-1, 5);
  }
  // The Queen's Necklace: street lamps along the bay.
  pen({ kind: LAMP, shade: 1, size: 5 });
  for (let i = 0; i < 110; i++) {
    const a = -0.35 + (i / 110) * (Math.PI + 0.1);
    dot(-20 + 150 * Math.cos(a), 1.6, -45 - 125 * Math.sin(a));
  }
  // First light: a low band of haze that only shows at the street door.
  for (let i = 0; i < 6000; i++) {
    const h = random() ** 2.6;
    pen({ kind: DOOR, lit: light.dawn, shade: 0.95 * (1 - h) + 0.05, size: 9 });
    dot(between(-130, 150), 1 + 62 * h, -215);
  }

  // ---------------------------------------------------------------- Living room, on the top floor

  const L = ROOF - FLOOR;
  pen({ kind: STRUCTURE, zone: LIVING, shade: 0.3, size: 0.8 });
  surface([-12.9, L, -1.6], [9.8, 0, 0], [0, 0, 8.4], 0.3);
  surface([-3.1, L, -1.6], [0, 0, 8.6], [0, 3.4, 0], 0.4);
  surface([-12.9, L, -1.6], [9.8, 0, 0], [0, 3.4, 0], 0.4);
  // Rounded cornice, three steps deep.
  for (const [inset, height, tone] of [[0, 3.1, 0.7], [0.35, 3.25, 0.85], [0.7, 3.4, 1]]) {
    pen({ shade: tone });
    ring(-9, L + height, 3, 3.9 - inset, 0.12, Math.PI, Math.PI / 2);
    line([-9, L + height, 6.9 - inset], [-3.1 - inset, L + height, 6.9 - inset], 0.12);
    line([-12.9 + inset, L + height, 3], [-12.9 + inset, L + height, -1.6 + inset], 0.12);
    line([-12.9 + inset, L + height, -1.6 + inset], [-3.1 - inset, L + height, -1.6 + inset], 0.12);
  }
  pen({ shade: 0.85 });
  for (const height of [0.02, 0.75, 1.75, 2.65]) {
    ring(-9, L + height, 3, 3.9, 0.11, Math.PI, Math.PI / 2);
    line([-9, L + height, 6.9], [-3.1, L + height, 6.9], 0.12);
    line([-12.9, L + height, 3], [-12.9, L + height, -1.6], 0.14);
  }
  for (let i = 0; i <= 7; i++) {
    const a = Math.PI - (i / 7) * (Math.PI / 2);
    line([-9 + 3.9 * Math.cos(a), L + 0.75, 3 + 3.9 * Math.sin(a)], [-9 + 3.9 * Math.cos(a), L + 2.65, 3 + 3.9 * Math.sin(a)], 0.11);
  }
  for (const x of [-7.8, -6.6, -5.4]) line([x, L + 0.75, 6.9], [x, L + 2.65, 6.9], 0.11);
  pen({ kind: LAMP, lit: light.living, shade: 0.8 });
  for (const r of [0.38, 0.48]) arch(-4.2, L + 1.75, 6.88, r, 0.08);
  // The city beyond the glass.
  pen({ kind: SEA, shade: 0.5, size: 0.8 });
  for (let i = 0; i < 420; i++) {
    const a = between(Math.PI / 2, Math.PI);
    const r = between(8, 26);
    dot(-9 + r * Math.cos(a), L - between(0, 1.2) * (r / 9), 3 + r * Math.sin(a));
  }
  // Round rug, coffee table and vase.
  pen({ kind: DOOR, lit: light.living, shade: 0.6 });
  for (const r of [2.3, 2.15, 1.5, 0.8]) ring(-8.4, L + 0.02, 2.7, r, 0.11);
  pen({ kind: STRUCTURE, shade: 1 });
  for (const [y, r] of [[0.42, 0.78], [0.36, 0.78], [0.05, 0.4]]) ring(-8.4, L + y, 2.7, r, 0.08);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    line([-8.4 + 0.4 * Math.cos(a), L + 0.05, 2.7 + 0.4 * Math.sin(a)], [-8.4 + 0.4 * Math.cos(a), L + 0.36, 2.7 + 0.4 * Math.sin(a)], 0.09);
  }
  for (let i = 0; i < 90; i++) {
    const t = i / 90;
    const r = 0.06 + 0.1 * Math.sin(Math.PI * t * 1.15);
    dot(-8.5 + r * Math.cos(i * 2.4), L + 0.42 + 0.42 * t, 2.7 + r * Math.sin(i * 2.4));
  }
  // Sofa and armchair, with round arms.
  const seat = (x: number, z: number, width: number, facing: number) => {
    const c = Math.cos(facing);
    const s = Math.sin(facing);
    const at = (across: number, y: number, depth: number): Vec => [x + across * c + depth * s, L + y, z - across * s + depth * c];
    const half = width / 2;
    pen({ shade: 1 });
    for (const y of [0.12, 0.44]) line(at(-half, y, 0.45), at(half, y, 0.45), 0.08);
    for (const y of [0.44, 0.86]) line(at(-half, y, -0.42), at(half, y, -0.42), 0.08);
    for (const arm of [-half, half]) {
      for (const inset of [0, 0.2]) {
        for (let i = 0; i <= 14; i++) {
          const a = (i / 14) * Math.PI;
          dot(...at(arm - Math.sign(arm) * inset, 0.42 + 0.2 * Math.sin(a), 0.02 + 0.45 * Math.cos(a)));
        }
        line(at(arm - Math.sign(arm) * inset, 0.05, 0.47), at(arm - Math.sign(arm) * inset, 0.42, 0.47), 0.08);
      }
    }
    for (let i = 1; i < Math.round(width / 0.75); i++) {
      const across = -half + (width * i) / Math.round(width / 0.75);
      line(at(across, 0.44, 0.45), at(across, 0.44, -0.4), 0.09);
      line(at(across, 0.44, -0.4), at(across, 0.86, -0.42), 0.09);
    }
    pen({ shade: 0.5 });
    for (let i = 0; i < width * 170; i++) {
      const across = between(-half, half);
      dot(...(random() < 0.5 ? at(across, 0.45, between(-0.4, 0.45)) : at(across, between(0.44, 0.86), -0.42)));
    }
  };
  seat(-8.4, 5.05, 2.7, Math.PI);
  seat(-11.2, 2.4, 1.05, Math.PI / 2);
  seat(-6, 1.6, 1.05, -Math.PI / 2 - 0.35);
  // Floor lamp, two hanging lamps and the light they give.
  const lamps: [number, number, number, number][] = [[-8.4, 2.35, 2.7, 0.3], [-5.1, 2.5, 4.6, 0.2], [-11.7, 1.75, 4.3, 0.26]];
  for (const [x, y, z, r] of lamps) {
    pen({ kind: STRUCTURE, shade: 0.9 });
    if (y > 2) line([x, L + y + r, z], [x, L + 3.4, z], 0.07);
    else line([x, L + 0.02, z], [x, L + y - r, z], 0.06);
    pen({ kind: LAMP, lit: light.living, shade: 1, size: 1.25 });
    globe(x, L + y, z, r, 170);
    pen({ lit: light.living, shade: 0.3, size: 0.9 });
    for (let i = 0; i < 260; i++) {
      const t = random();
      const a = random() * Math.PI * 2;
      const spread = 0.12 + 1.7 * t * Math.sqrt(random());
      dot(x + spread * Math.cos(a), L + (y - r) * (1 - t) + 0.02, z + spread * Math.sin(a));
    }
  }
  // Ceiling fan.
  pen({ kind: STRUCTURE, shade: 0.95 });
  line([-6.6, L + 3.4, 1.4], [-6.6, L + 2.95, 1.4], 0.06);
  ring(-6.6, L + 2.93, 1.4, 0.16, 0.05);
  for (let i = 0; i < 3; i++) {
    const a = 0.5 + (i * Math.PI * 2) / 3;
    for (const s of [-0.07, 0.07]) {
      line([-6.6 + 0.16 * Math.cos(a) - s * Math.sin(a), L + 2.92, 1.4 + 0.16 * Math.sin(a) + s * Math.cos(a)], [-6.6 + 1.05 * Math.cos(a) - 1.4 * s * Math.sin(a), L + 2.92, 1.4 + 1.05 * Math.sin(a) + 1.4 * s * Math.cos(a)], 0.07);
    }
  }
  // Tall plant beside the window.
  pen({ shade: 0.85 });
  for (const [y, r] of [[0.03, 0.2], [0.45, 0.28]]) ring(-9.9, L + y, 5.9, r, 0.08);
  for (let i = 0; i < 12; i++) {
    const a = i * 0.55;
    const reach = between(0.4, 0.85);
    const lift = between(1.1, 1.8);
    for (let t = 0; t <= 1; t += 0.05) dot(-9.9 + Math.cos(a) * reach * t, L + 0.45 + lift * (1.5 * t - 0.75 * t * t), 5.9 + Math.sin(a) * reach * t);
  }

  // ---------------------------------------------------------------- Gallery corridor, on the third floor

  const G = GALLERY_FLOOR;
  const wall = 1.8;
  pen({ kind: STRUCTURE, zone: GALLERY, shade: 0.3, size: 0.8 });
  surface([-17, G, -wall], [32, 0, 0], [0, 0, 2 * wall], 0.27);
  for (const s of sides) {
    pen({ shade: 0.32, size: 0.8 });
    surface([-17, G, s * wall], [32, 0, 0], [0, 3.3, 0], 0.36);
    for (const [height, tone] of [[0.03, 0.8], [0.22, 0.5], [2.95, 0.6], [3.1, 0.8], [3.3, 1]]) {
      pen({ shade: tone });
      line([-17, G + height, s * (wall - (height > 3 ? (height - 3) * 0.7 : 0))], [15, G + height, s * (wall - (height > 3 ? (height - 3) * 0.7 : 0))], 0.13);
    }
  }
  pen({ shade: 0.55 });
  for (const z of [-0.75, -0.68, 0.68, 0.75]) line([-17, G + 0.02, z], [15, G + 0.02, z], 0.14);
  for (const [i, { x, side }] of doorways.entries()) {
    const z = side * (wall - 0.03);
    pen({ kind: DOOR, lit: light.door + i, shade: 1, size: 1.15 });
    for (const [half, gap] of [[0.95, 0.055], [1.1, 0.075], [1.28, 0.095]]) {
      for (const s of sides) line([x + s * half, G + 0.02, z], [x + s * half, G + 1.75, z], gap);
      arch(x, G + 1.75, z, half, gap, 0, Math.PI);
    }
    line([x - 0.95, G + 1.75, z], [x + 0.95, G + 1.75, z], 0.06);
    for (let r = 1; r < 8; r++) {
      const a = (r / 8) * Math.PI;
      line([x + 0.22 * Math.cos(a), G + 1.75 + 0.22 * Math.sin(a), z], [x + 0.92 * Math.cos(a), G + 1.75 + 0.92 * Math.sin(a), z], 0.065);
    }
    arch(x, G + 1.75, z, 0.22, 0.06, 0, Math.PI);
    // The lit room behind the doorway, and its light on the corridor floor.
    pen({ kind: LAMP, lit: light.door + i, shade: 0.6, size: 0.95 });
    for (let p = 0; p < 720; p++) {
      const y = 1.72 * random();
      dot(x + between(-0.92, 0.92), G + y, z + side * between(0.05, 0.5));
    }
    pen({ kind: DOOR, lit: light.door + i, shade: 0.55 });
    for (let p = 0; p < 420; p++) {
      const t = random();
      dot(x + between(-1, 1) * (0.95 + 0.7 * t), G + 0.03, z - side * 3.4 * t);
    }
    // A framed picture on the wall between two doorways.
    pen({ kind: STRUCTURE, shade: 0.75 });
    for (const inset of [0, 0.09]) {
      const [x0, x1, y0, y1] = [x + 2.3 + inset, x + 3.7 - inset, 1.05 + inset, 2.15 - inset];
      for (const y of [y0, y1]) line([x0, G + y, z], [x1, G + y, z], 0.08);
      for (const px of [x0, x1]) line([px, G + y0, z], [px, G + y1, z], 0.08);
    }
    // A hanging lamp in front of each doorway.
    pen({ shade: 0.8 });
    line([x - 1.6, G + 3.3, 0], [x - 1.6, G + 2.85, 0], 0.07);
    pen({ kind: LAMP, shade: 0.8, size: 1.1 });
    globe(x - 1.6, G + 2.7, 0, 0.16, 60);
  }
  pen({ kind: STRUCTURE, shade: 0.7 });
  for (const r of [0.75, 0.9]) arch(15, G + 1.75, 0, r, 0.09, 0, Math.PI * 2, none, true);
  line([15, G, -wall], [15, G + 3.3, -wall], 0.13);
  line([15, G, wall], [15, G + 3.3, wall], 0.13);

  // ---------------------------------------------------------------- Stairwell

  const { x: cx, z: cz, inner, outer, rise, landings } = stairwell;
  pen({ kind: STRUCTURE, zone: STAIRS });
  const around = (r: number, a: number, y: number): Vec => [cx + r * Math.cos(a), y, cz + r * Math.sin(a)];
  for (let k = 0; k < landings; k++) {
    const middle = landingAngle(k);
    const y = k * rise;
    const flat = 0.42;
    // The landing.
    pen({ shade: 1 });
    ring(cx, y, cz, inner, 0.07, middle - flat, middle + flat);
    ring(cx, y, cz, outer, 0.1, middle - flat, middle + flat);
    pen({ shade: 0.5 });
    for (let i = 0; i < 240; i++) dot(...around(between(inner, outer), middle + between(-flat, flat), y));
    // Ten steps up to the next one.
    const stepAngle = (Math.PI / 2 - 2 * flat) / 10;
    for (let i = 0; i <= 10; i++) {
      const a = middle + flat + i * stepAngle;
      const top = y + (rise * Math.min(10, i + 1)) / 10;
      pen({ shade: 0.95 });
      line(around(inner, a, top), around(outer, a, top), 0.09);
      pen({ shade: 0.45 });
      line(around(inner, a, top - rise / 10), around(outer, a, top - rise / 10), 0.16);
      pen({ shade: 0.7 });
      if (i < 10) ring(cx, top, cz, inner, 0.05, a, a + stepAngle);
    }
    // Bands on the wall that climb with the steps, and thin ribs between them.
    for (let i = 0; i < 52; i++) {
      const a = middle - flat + (i / 52) * (Math.PI / 2);
      const height = y + rise * Math.min(1, Math.max(0, (a - middle - flat) / (Math.PI / 2 - 2 * flat)));
      for (const [above, tone] of [[0.12, 0.55], [1.02, 1], [1.14, 0.7], [2.9, 0.8], [3.05, 0.5]]) {
        pen({ shade: tone });
        dot(...around(outer - 0.03, a, height + above));
      }
      if (i % 4 === 0) {
        pen({ shade: 0.38 });
        line(around(outer, a, height + 0.12), around(outer, a, height + 1), 0.12);
      }
    }
    // Handrail and balusters.
    for (let i = 0; i < 46; i++) {
      const a = middle - flat + (i / 46) * (Math.PI / 2);
      const height = y + rise * Math.min(1, Math.max(0, (a - middle - flat) / (Math.PI / 2 - 2 * flat)));
      pen({ shade: 1 });
      dot(...around(inner, a, height + 0.95));
      dot(...around(inner, a + 0.017, height + 0.95));
      if (i % 3 === 0) {
        pen({ shade: 0.6 });
        line(around(inner, a, height + 0.1), around(inner, a, height + 0.9), 0.13);
      }
    }
    // Round wall, a window and a lamp at every landing. Portholes and tall arched windows take turns.
    pen({ shade: 0.3, size: 0.8 });
    for (let i = 0; i < 260; i++) dot(...around(outer, middle + between(-Math.PI / 4, Math.PI / 4), y + between(0, rise)));
    const across: Vec = [-Math.sin(middle), 0, Math.cos(middle)];
    const tallWindow = k % 2 === 1;
    const centre = around(outer - 0.06, middle, y + (tallWindow ? 2.05 : 1.75));
    const pane = (sideways: number, up: number) => dot(centre[0] + across[0] * sideways, centre[1] + up, centre[2] + across[2] * sideways);
    for (const [r, tone, material] of [[0.42, 1, LAMP], [0.53, 0.9, STRUCTURE], [0.6, 0.6, STRUCTURE]]) {
      pen({ kind: material, shade: tone });
      for (let i = 0; i < 44; i++) {
        const a = (i / 44) * Math.PI * (tallWindow ? 1 : 2);
        pane(r * Math.cos(a), r * Math.sin(a));
      }
      if (tallWindow) {
        for (let h = 0; h < 0.9; h += 0.05) for (const s of sides) pane(s * r, -h);
        for (let w = -r; w < r; w += 0.05) pane(w, -0.9 - (r - 0.42));
      }
    }
    pen({ kind: LAMP, shade: 0.8 });
    if (tallWindow) {
      for (let i = 1; i < 6; i++) for (let r = 0.1; r < 0.42; r += 0.055) pane(r * Math.cos((i * Math.PI) / 6), r * Math.sin((i * Math.PI) / 6));
      for (const h of [0, 0.45]) for (let w = -0.42; w < 0.42; w += 0.05) pane(w, -h);
      for (let h = 0; h < 0.9; h += 0.05) pane(0, -h);
    }
    pen({ shade: 0.5 });
    for (let i = 0; i < 110; i++) {
      const r = 0.4 * Math.sqrt(random());
      const a = random() * Math.PI * 2;
      if (tallWindow) pane(between(-0.4, 0.4), between(-0.88, 0));
      else pane(r * Math.cos(a), r * Math.sin(a));
    }
    pen({ shade: 1, size: 1.2 });
    globe(...around(outer - 0.3, middle + 0.4, y + 2.2), 0.13, 46);
    pen({ kind: STRUCTURE });
  }

  // Grouped by zone, and shuffled inside each zone with the bright outlines mostly first. Drawing only
  // the first part of a zone then gives a thinner room that keeps its shape, instead of half a room.
  const count = position.length / 3;
  const members: number[][] = zones.map(() => []);
  for (let i = 0; i < count; i++) members[info[i * 4 + 2]].push(i);
  const turn = Float32Array.from({ length: count }, (_, i) => random() / (normal[i * 4 + 3] / 127) ** 1.5);
  for (const list of members) list.sort((a, b) => turn[a] - turn[b]);
  const order = members.flat();
  const positions = new Float32Array(count * 3);
  const normals = new Int8Array(count * 4);
  const infos = new Uint8Array(count * 4);
  order.forEach((from, to) => {
    for (let i = 0; i < 3; i++) positions[to * 3 + i] = position[from * 3 + i];
    for (let i = 0; i < 4; i++) {
      normals[to * 4 + i] = normal[from * 4 + i];
      infos[to * 4 + i] = info[from * 4 + i];
    }
  });
  return { positions, normals, infos, sizes: members.map((list) => list.length) };
}
