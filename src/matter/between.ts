/** The matter is always somewhere between two forms: `mix` goes from 0, the first, to 1, the second. */
export type Shown = { from: number; to: number; mix: number };
/** How far the matter would jump from one frame to the next, as a share of the way between two forms. */
export function leap(a: Shown, b: Shown) {
  if (a.from === b.from && a.to === b.to) return Math.abs(a.mix - b.mix);
  return Math.min(
    a.to === b.from ? 1 - a.mix + b.mix : 9,
    a.from === b.to ? a.mix + 1 - b.mix : 9,
    a.to === b.to ? 2 - a.mix - b.mix : 9,
    a.from === b.from ? a.mix + b.mix : 9,
  );
}

/** The share of all blocks that lie still, by how far they are between two forms. They leave and land at different times. */
export function lying({ mix, building }: { mix: number; building: boolean }) {
  const part = (from: number, to: number) => Math.min(1, Math.max(0, (mix - from) / (to - from)));
  return building ? part(0.2, 1) : 1 - part(0, 0.42) + part(0.58, 1);
}
