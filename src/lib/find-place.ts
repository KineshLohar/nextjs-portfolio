/** Somewhere the command bar can lead to. The name counts more than the words, and the words more than the details. */
export type Place = { href: string; name: string; words?: string; details?: string };

// These say nothing about the place, unless there is nothing else to go by.
const filler = new Set(
  "a about an and any are at by can do does for from go has have he her him his i in is it its k27 kinesh let me my of on open or please see show take tell that the their them they this to want was we what where which who with you your".split(" "),
);

/** For example "Next.js projects" becomes ["nextj", "project"]. Both sides lose their last s, so plurals match. */
export const wordsOf = (text: string) => [
  ...new Set(
    text
      .toLowerCase()
      .replace(/\.(?=\w)/g, "")
      .split(/[^a-z0-9+#]+/)
      .filter(Boolean)
      .map((word) => (word.length > 3 ? word.replace(/s$/, "") : word)),
  ),
];
const useful = (words: string[]) => words.filter((word) => !filler.has(word));

const alike = (a: string, b: string) => {
  if (a === b) return 1;
  return Math.min(a.length, b.length) >= 4 && (a.startsWith(b) || b.startsWith(a)) ? 0.7 : 0;
};

/** The place that fits the request best. The first one wins a draw. */
export function findPlace<P extends Place>(request: string, places: P[]): P | undefined {
  const all = wordsOf(request),
    asked = useful(all).length ? useful(all) : all;
  let best: P | undefined,
    most = 0;
  for (const place of places) {
    const name = wordsOf(place.name);
    const parts = [
      [4, name],
      [3, wordsOf(place.words ?? "")],
      [1, useful(wordsOf(place.details ?? ""))],
    ] as const;
    // "Projects" is a better answer to "projects" than "Project management app".
    let score = name.filter((word) => asked.some((other) => alike(word, other))).length / name.length;
    for (const word of asked) score += Math.max(0, ...parts.flatMap(([weight, words]) => words.map((other) => weight * alike(word, other))));
    if (score > most) [best, most] = [place, score];
  }
  return best;
}
