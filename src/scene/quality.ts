/** What a visitor's device gets. "still" means no live 3D at all. */
export type Quality = "high" | "medium" | "still";

export const levels = {
  high: { suffix: "", pixelRatio: 2, shadow: true, bloom: true },
  medium: { suffix: "-phone", pixelRatio: 1.5, shadow: false, bloom: false },
};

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
