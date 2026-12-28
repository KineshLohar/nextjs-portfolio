import { doorways, FLOOR, GALLERY_FLOOR, landingAngle, light, ROOF, stairwell, zones } from "./model";

/** The places where the camera stops. A page asks for one with a <SceneSlot>. */
export type Stop = "terrace" | "living-room" | "gallery" | "plant-room" | "staircase" | "street-door";

/** Every shot is made for a picture of this shape, and then fitted into its slot. */
export const frames = {
  tall: { width: 960, height: 1200 },
  wide: { width: 960, height: 720 },
};
export type Shape = keyof typeof frames;

/*
 * A shot is a plain list of numbers, so moving from one to the next is a single loop:
 * camera position, point looked at, field of view, overall brightness, visible zones, lights.
 */
export const at = { position: 0, target: 3, fov: 6, alpha: 7, zones: 8, lights: 8 + zones.length };
export const shotSize = at.lights + light.count;
export type Shot = number[];

type Vec = readonly [number, number, number];

function shot(
  position: Vec,
  target: Vec,
  fov: number,
  visible: Partial<Record<(typeof zones)[number], number>>,
  lights: Record<number, number> = {}
): Shot {
  const floors = Array.from({ length: 5 }, (_, i) => lights[light.floor + i] ?? 0.9);
  return [
    ...position,
    ...target,
    fov,
    1,
    ...zones.map((zone) => visible[zone] ?? 0),
    ...Array.from({ length: light.count }, (_, i) =>
      i === 0 ? 1 : i >= light.floor && i < light.floor + 5 ? floors[i - light.floor] : (lights[i] ?? 0)
    ),
  ];
}

export const mix = (a: Shot, b: Shot, t: number): Shot => a.map((value, i) => value + (b[i] - value) * t);

/** Counts for the staircase, and the chosen layer of the plant room. */
export type Detail = { index?: number; count?: number; floor?: number };

export function shotFor(stop: Stop, shape: Shape, { index = 0, count = 1, floor = 0 }: Detail = {}): Shot {
  const tall = shape === "tall";

  switch (stop) {
    case "terrace":
      return tall
        ? shot([15.5, 25, 37], [0.9, 19.6, 0], 36, { outside: 1, horizon: 1 }, { [light.entrance]: 0.7 })
        : shot([17, 25, 33], [0.6, 20.4, 0], 30, { outside: 1, horizon: 1 }, { [light.entrance]: 0.7 });

    case "living-room":
      return shot(
        tall ? [-3.6, ROOF - FLOOR + 2.1, -1.2] : [-3.4, ROOF - FLOOR + 1.9, -0.6],
        tall ? [-8.6, ROOF - FLOOR + 1.35, 3.6] : [-8.8, ROOF - FLOOR + 1.35, 3.4],
        tall ? 57 : 50,
        { livingRoom: 1 },
        { [light.living]: 1 }
      );

    case "gallery": {
      const { x, side } = doorways[index % doorways.length];
      const lights = Object.fromEntries(doorways.map((_, i) => [light.door + i, i === index % doorways.length ? 1 : 0.12]));
      return tall
        ? shot([x - 4.3, GALLERY_FLOOR + 1.65, -side * 1.15], [x - 0.35, GALLERY_FLOOR + 1.6, side * 1.8], 48, { gallery: 1 }, lights)
        : shot([x - 0.9, GALLERY_FLOOR + 1.9, -side * 1.7], [x, GALLERY_FLOOR + 2.4, side * 1.8], 46, { gallery: 1 }, lights);
    }

    case "plant-room": {
      const lights = Object.fromEntries(Array.from({ length: 5 }, (_, i) => [light.floor + i, i === floor ? 2.4 : 0.12]));
      return tall
        ? shot([-19, 12, 47], [0, 13.8, 0], 50, { outside: 1, horizon: 0.5 }, lights)
        : shot([-17, 11, 47], [0, 14.2, 0], 41, { outside: 1, horizon: 0.5 }, lights);
    }

    case "staircase": {
      const landing = Math.min(count - 1 - index, stairwell.landings - 1);
      const angle = landingAngle(landing);
      const y = landing * stairwell.rise;
      const step = (r: number, height: number): Vec => [
        stairwell.x + r * Math.cos(angle),
        y + height,
        stairwell.z + r * Math.sin(angle),
      ];
      return shot(step(-1.05, 2.75), step(3, tall ? 0.75 : 0.95), tall ? 64 : 56, { stairs: 1 });
    }

    case "street-door":
      return tall
        ? shot([8, 1.8, 37], [5.9, 6.6, 0], 50, { outside: 1, horizon: 1 }, { [light.entrance]: 1, [light.dawn]: 1 })
        : shot([6.2, 1.8, 30], [3.7, 4.5, 0], 39, { outside: 1, horizon: 1 }, { [light.entrance]: 1, [light.dawn]: 1 });
  }
}

/** In the doorway of a project, and then inside the dark room behind it. */
export function throughDoor(index: number): [Shot, Shot] {
  const { x, side } = doorways[index % doorways.length];
  const lights = { [light.door + (index % doorways.length)]: 1 };
  const step = (depth: number) =>
    shot([x, GALLERY_FLOOR + 1.5, side * depth], [x, GALLERY_FLOOR + 1.45, side * (depth + 5)], 60, { gallery: 1 }, lights);
  const room = step(3);
  room[at.alpha] = 0;
  return [step(0.6), room];
}

/** The same view, a step further back and dark. */
export function stepBack(from: Shot): Shot {
  const back = [...from];
  for (let i = 0; i < 3; i++) back[i] += (from[i] - from[at.target + i]) * 0.2;
  back[at.alpha] = 0;
  return back;
}

/** What the camera passes on its way to a stop, so it never cuts through a wall by accident. */
export function wayTo(stop: Stop): Shot | null {
  switch (stop) {
    case "living-room": // Above the roof, about to sink through it.
      return shot([-5.6, ROOF + 4.5, 3.4], [-8, ROOF - 3, 2.2], 50, { outside: 0.8, livingRoom: 0.35, horizon: 0.4 }, { [light.living]: 0.15 });
    case "plant-room": // Out through the front of the third floor.
      return shot([-2, GALLERY_FLOOR + 3, 22], [0, GALLERY_FLOOR + 2, 0], 50, { outside: 0.8, gallery: 0.25 });
    case "staircase": // In through the tall window of the tower.
      return shot([0, 13, 13], [0, 9, 3], 55, { outside: 0.5, stairs: 0.5 });
    case "street-door": // Through the door, looking back at it.
      return shot([0, 1.7, 13.2], [0, 2.3, 4], 50, { outside: 1, stairs: 0.15, horizon: 0.5 }, { [light.entrance]: 1, [light.dawn]: 0.3 });
    default:
      return null;
  }
}
