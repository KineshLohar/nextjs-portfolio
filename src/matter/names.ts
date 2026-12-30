// What the page has to know about the forms. How they are built is in shapes.ts, which the worker loads (see forge.ts).

/** These depend on what the page lists or a visitor types. There are two texts and two rings, so that one can become the next. */
export const written = ["textA", "textB", "ringA", "ringB", "wall"] as const;
export const drawn = ["sea", "name", "city", "living", "study", "bedroom", "flow", "library", "eye", "reactor", "helix", "portal", "loose", "board", "face", "shoe", "bubbles", "glass", "digits", "rubble"] as const;
export type Drawn = (typeof drawn)[number];
export type FormName = Drawn | (typeof written)[number];

export const names: readonly FormName[] = [...drawn, ...written];
export const formIndex = Object.fromEntries(names.map((name, i) => [name, i])) as Record<FormName, number>;

/** The group of the blocks that a form does not need. They float far around it. */
export const dust = 99;

/** The seats of the event in EventFlow. Each has a ticket, a part of the tickets service and a place in Kafka. */
export const seats = 6;

/** How the blocks of a form move, if they do. Forms that move alike share one small program. */
export const motions = ["still", "sea", "text", "city", "flow", "library", "eye", "reactor", "helix", "portal", "loose", "ring", "wall", "board", "face", "bubbles", "glass"] as const;
type Motion = (typeof motions)[number];
const motionOf: Partial<Record<FormName, Motion>> = { name: "text", textA: "text", textB: "text", digits: "text", ringA: "ring", ringB: "ring" };
export const movesLike = (name: string) => motions.indexOf(motionOf[name as FormName] ?? (motions.includes(name as Motion) ? (name as Motion) : "still"));
