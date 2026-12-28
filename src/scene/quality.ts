/** What a visitor's device gets. "still" means no live 3D at all. */
export type Quality = "high" | "medium" | "still";

export const levels = {
  high: { suffix: "", shadow: true, bloom: true },
  medium: { suffix: "-phone", shadow: false, bloom: false },
};

/** From the best picture to the lightest: with or without glow, and the most pixels for each pixel of the page. None of this needs a new scene. */
export const steps = [
  { glow: true, ratio: 2 },
  { glow: true, ratio: 1.5 },
  { glow: true, ratio: 1.2 },
  { glow: false, ratio: 1.5 },
  { glow: false, ratio: 1.2 },
  { glow: false, ratio: 0.8 },
];

type Hints = Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };

/** A first guess from what the browser tells. The director steps down if the real frame rate is low. */
export function pickQuality(): Quality {
  const { connection, deviceMemory = 8, hardwareConcurrency = 8 } = navigator as Hints;
  if (
    matchMedia("(prefers-reduced-motion: reduce), (prefers-reduced-data: reduce)").matches ||
    connection?.saveData ||
    deviceMemory <= 2
  )
    return "still";
  const desktop = matchMedia("(min-width: 64rem) and (hover: hover) and (pointer: fine)").matches;
  return desktop && deviceMemory >= 8 && hardwareConcurrency >= 8 ? "high" : "medium";
}
