import { calm } from "./device";
import { formIndex as f, seats } from "./names";

type Point = [number, number, number];
export type Scene = {
  /** The section of the page with this data-scene. */
  id: string;
  form: number;
  /** How much of the form is built here, from 0 to 1. The rest still lies in the form `from`. Without it the form is just there. */
  built?: number;
  from?: number;
  az: number;
  azPhone?: number;
  el: number;
  dist: number;
  target: Point;
  shift: [number, number];
  phone: [number, number];
  /** Phones look from this much further away. */
  far: number;
  bot: Point;
  botPhone: Point;
  says: string;
};

/**
 * One entry per section: the form the matter takes, the camera, where the form sits on screen
 * (shift, as a share of the screen; the second pair is for phones) and where K27 hovers.
 */
const home: Scene[] = [
  {
    id: "home",
    form: f.name,
    az: -0.16,
    el: 0.08,
    dist: 15.2,
    target: [0, 0.1, 0],
    shift: [0.02, -0.11],
    phone: [0, -0.2],
    far: 1.78,
    bot: [4.6, -0.3, 2.5],
    botPhone: [2.2, 2.6, 1],
    says: "This is matter. Push it.",
  },
  {
    id: "about",
    form: f.city,
    az: 0.55,
    el: 0.42,
    dist: 19,
    target: [0, -0.4, 0],
    shift: [0.25, 0.04],
    phone: [0, -0.24],
    far: 1.7,
    bot: [-3.1, 2.9, 5],
    botPhone: [2.6, 2.2, 1],
    says: "Every floor is a layer he has worked on.",
  },
  {
    id: "immarsify",
    form: f.living,
    az: 0.32,
    el: 0.1,
    dist: 14.5,
    target: [0, 0, 0],
    shift: [0.22, 0],
    phone: [0, -0.28],
    far: 2.05,
    bot: [-3.5, 2.5, 3],
    botPhone: [3.2, 1.2, 1],
    says: "Change the room. I will move the furniture.",
  },
  {
    id: "eventflow",
    form: f.flow,
    az: 0.5,
    azPhone: 1.12,
    el: 0.34,
    dist: 19,
    target: [0, 0, 0],
    shift: [-0.21, 0],
    phone: [0, -0.245],
    far: 2.05,
    bot: [1.6, 3.7, 2],
    botPhone: [3.4, 1.2, 1],
    says: "Buy a ticket and watch where it goes.",
  },
  {
    id: "ai-pdf-chatbot",
    form: f.library,
    az: 0.5,
    el: 0.06,
    dist: 15.5,
    target: [0.8, 0, -1.5],
    shift: [0.23, 0],
    phone: [0, -0.26],
    far: 1.85,
    bot: [-2.9, 2.6, 2.5],
    botPhone: [3, 1.4, 1],
    says: "Ask it something. It answers from the page.",
  },
  {
    id: "ai-interview-analysis",
    form: f.eye,
    az: -0.12,
    el: 0.02,
    dist: 16,
    target: [0, 0, 0],
    shift: [-0.2, 0],
    phone: [0, -0.28],
    far: 2.05,
    bot: [4.1, 2.7, 2],
    botPhone: [3.4, 1.2, 1],
    says: "It is looking at you. Try to hide.",
  },
  {
    id: "skills",
    form: f.reactor,
    az: 0.35,
    el: 0.52,
    dist: 15.5,
    target: [0, 0, 0],
    shift: [0.21, 0],
    phone: [0, -0.3],
    far: 1.95,
    bot: [-3.0, 2.9, 2],
    botPhone: [3.2, 1.1, 1],
    says: "Five rings. Spin them, or pick one.",
  },
  {
    id: "experience",
    form: f.helix,
    az: 0.1,
    el: 0.04,
    dist: 13.5,
    target: [0, 0, 0],
    shift: [-0.2, 0],
    phone: [0.16, -0.28],
    far: 1.7,
    bot: [2.7, 2.0, 1.5],
    botPhone: [-0.6, 0.2, 1],
    says: "Time, wound tight.",
  },
  {
    id: "contact",
    form: f.portal,
    az: 0,
    el: 0,
    dist: 15.5,
    target: [0, 0, 0],
    shift: [0.22, 0],
    phone: [0, -0.28],
    far: 2.05,
    bot: [-3.0, 2.6, 2],
    botPhone: [3.4, 1.1, 1],
    says: "Type your name. I will build it.",
  },
];

/** Other pages have their text on the left, and the form on the right or, on phones, above it. */
const beside: Omit<Scene, "id" | "form"> = {
  az: 0.3,
  el: 0.12,
  dist: 16,
  target: [0, 0, 0],
  shift: [0.23, 0],
  phone: [0, -0.22],
  far: 1.6,
  bot: [-1.6, 2.9, 3],
  botPhone: [2, 2.3, 1],
  says: "",
};

/** A case study: the finished form, its pieces for the problem, half of it for the decisions, and all of it again. */
function caseStudy(slug: string, form: number, says: string, camera: Partial<Scene> = {}): Scene[] {
  const view = { ...beside, ...camera, form },
    az = view.az;
  return [
    // a little smaller and higher, because the top of the screenshot is on the screen as well
    { ...view, id: "intro", built: 1, dist: view.dist * 1.13, far: view.far / 1.13, shift: [view.shift[0], view.shift[1] - 0.065], says },
    { ...view, id: "problem", built: 0, az: az - 0.35, el: view.el + 0.14, says: "This is where it started." },
    { ...view, id: "decisions", built: 0.5, az: az + 0.12, el: view.el + 0.06, says: "One decision at a time." },
    { ...view, id: slug, built: 1, az: az - 0.08, says: "There it is." },
  ];
}
const fromHome = (id: string): Partial<Scene> => {
  const { az, azPhone, el, dist, target, far } = home.find((scene) => scene.id === id)!;
  return { az, azPhone, el, dist, target, far };
};

/** The scenes of every page, by its data-film. */
const films: Record<string, Scene[]> = {
  home,
  projects: [{ ...beside, id: "list", form: f.ringA, az: 0.12, el: 0.2, dist: 21, shift: [0.255, 0.01], far: 1.62, bot: [-3.6, 3.1, 2], says: "Spin the ring. Every panel is a project." }],
  resume: [{ ...beside, id: "list", form: f.wall, az: -0.42, el: 0.05, dist: 17, shift: [0.24, 0.03], phone: [-0.1, -0.22], far: 1.75, bot: [2.3, 3.2, 2.5], botPhone: [3.6, 1.4, 1], says: "Everything he has earned, on one wall." }],
  lost: [{ ...beside, id: "lost", form: f.digits, from: f.rubble, built: 0.68, az: -0.2, el: 0.08, dist: 15.5, far: 1.6, bot: [-1.4, 2.4, 3], says: "I looked everywhere." }],
  login: [{ ...beside, id: "login", form: f.sea, az: 0, el: 0.12, dist: 16, shift: [0, 0], phone: [0, 0], far: 1.2, bot: [0, 14, 3], botPhone: [0, 14, 3] }],
  immarsify: caseStudy("immarsify", f.living, "A room that fits in your phone.", { ...fromHome("immarsify"), dist: 15.5, bot: [-1.2, 2.5, 3] }),
  eventflow: caseStudy("eventflow", f.flow, "Three services, one stream.", { ...fromHome("eventflow"), far: 1.8 }),
  "ai-pdf-chatbot": caseStudy("ai-pdf-chatbot", f.library, "Every answer has a page.", { ...fromHome("ai-pdf-chatbot"), dist: 17.5, shift: [0.25, 0.03], bot: [-1.2, 2.9, 3] }),
  "ai-interview-analysis": caseStudy("ai-interview-analysis", f.eye, "It is looking at you.", { ...fromHome("ai-interview-analysis"), dist: 18 }),
  "project-management": caseStudy("project-management", f.board, "Watch the cards move.", { az: -0.38, dist: 18.5, shift: [0.25, 0.01], far: 1.85, bot: [2.4, 3.1, 3], botPhone: [2.3, -2.3, 1.5] }),
  portfolio: caseStudy("portfolio", f.face, "That is me, only bigger.", { az: -0.32, el: 0.05, dist: 17.5, shift: [0.25, 0.01], far: 1.65, bot: [2.3, -1.9, 3.5] }),
  "nike-storefront": caseStudy("nike-storefront", f.shoe, "Runs well.", { az: 0.55, el: 0.24, dist: 17, target: [0.4, -1.4, 0], shift: [0.24, 0.02], far: 1.7, botPhone: [2, 1, 1], bot: [1.5, 1.6, 2] }),
  "discord-clone": caseStudy("discord-clone", f.bubbles, "Somebody is typing.", { az: -0.3, el: 0.05, dist: 19.5, shift: [0.26, 0], far: 1.7, botPhone: [-2.2, -2.2, 1], bot: [-1.9, -1.8, 3] }),
  "mojito-landing-page": caseStudy("mojito-landing-page", f.glass, "On the house.", { az: 0.4, el: 0.16, dist: 17.5, target: [0.2, 0.3, 0], shift: [0.23, 0.03], far: 1.75, bot: [3.0, -0.6, 2.5] }),
};

/** The scenes of the open page. */
export const scenes: Scene[] = [...home];

type Writer<T> = (what: T) => Promise<number | undefined>;

export const isCaseStudy = () => scenes[0]?.id === "intro";

const newTickets = () => Array.from({ length: seats }, () => ({ t: 0 }));

/** What moves. GSAP and the scroll change it, and every frame reads it. It is not React state on purpose. */
export const S = {
  index: 0,
  local: 0,
  from: f.sea,
  to: f.name,
  mix: 0,
  intro: calm ? 1 : 0,
  /** Forms that a visitor chose in a section, by its index. */
  swaps: {} as Record<number, { from: number; to: number; t: number }>,
  /** The chosen part of a form, by the index of the form. */
  picks: {} as Record<number, number>,
  /** Where each ticket of EventFlow is: 0 for sale, 0.5 in the tickets service, 1 in Kafka, 2 sent by email. */
  tickets: newTickets(),
  drag: 0,
  dragSpeed: 0,
  spin: 0,
  /** The seconds of everything that moves on its own. They stop when the visitor pauses it, and the clock does not. */
  time: 0,
  clock: 0,
  paused: false,
  launch: 0,
  kick: 0,
  pointer: { x: 0, y: 0, active: 0, down: 0, lastX: null as number | null },
  look: { x: 0, y: 0 },
  shock: { at: -99, x: 0, y: 0, z: 0 },
  /** A place on the screen that K27 looks at instead of the pointer, and how much of its attention it has. */
  gaze: { x: 0, y: 0 },
  gazing: 0,
  shake: 0,
  shrug: 0,
  /** The turn of the ring of projects, in radians. */
  turn: 0,
  /** In the ring and on the wall, the chosen part changes smoothly from this one. */
  was: 0,
  on: 1,
  /** Is something being built up from its pieces? And how much of what the scene asks for is there? */
  building: false,
  whole: 1,
  /** The flight of all blocks to a new place. K27 may lead it, and the helix unwinds (1) or winds up (-1) on the way. */
  hop: { t: 1, lead: false, unwind: 0 },
  /** Where K27 is. */
  guide: { x: 0, y: 0, z: 4 },
  /** The name of the open page, and the things that it lists. */
  film: "",
  items: [] as string[],
  /** Top and height of every section, in pixels. */
  tops: [] as [number, number][],
  /** Is the page with these sections open? */
  active: false,
  /** The width of what K27 says. */
  bubble: 0,
  say: undefined as ((text: string) => void) | undefined,
  /** The forms that are ready. */
  made: new Set<number>(),
  /** These write a form for a text, some projects or some plates, and say which one. Undefined when a later call has replaced this one. */
  retext: undefined as Writer<string> | undefined,
  ring: undefined as Writer<string[]> | undefined,
  wall: undefined as Writer<string[]> | undefined,
};

/** Next.js keeps other pages in the document while they are hidden. */
const shown = (element: Element) => element.getClientRects().length > 0;
export const openPage = () => [...document.querySelectorAll<HTMLElement>("[data-film]")].find(shown);
export const section = (id: string) => openPage()?.querySelector<HTMLElement>(`[data-scene="${id}"]`);
export const listed = () => [...(openPage()?.querySelectorAll<HTMLElement>("[data-item]") ?? [])].filter(shown);

/** Choices of a visitor belong to the page where they were made. */
const choices: Record<string, Pick<typeof S, "swaps" | "picks" | "tickets">> = {};

/** Reads the open page. */
export function measure() {
  const page = openPage();
  if (!page) return;
  const film = page.dataset.film!;
  if (film !== S.film) {
    Object.assign(S, { film }, (choices[film] ??= { swaps: {}, picks: {}, tickets: newTickets() }));
  }
  // A project that was removed or renamed in admin has no section, and then no place in the film.
  const all = films[film] ?? caseStudy(film, f.city, "He built this one too.", fromHome("about"));
  scenes.splice(0, scenes.length, ...all.filter(({ id }) => section(id)));
  S.tops = scenes.map(({ id }) => {
    const box = section(id)!.getBoundingClientRect();
    return [box.top + scrollY, box.height];
  });
  S.items = listed().map((item) => item.dataset.item!);
}
