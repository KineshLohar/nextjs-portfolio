import { formIndex as f } from "./shapes.js";
const small = matchMedia("(max-width: 820px)").matches;
export const quality = { small, side: small ? 88 : 128, floor: !small, shadows: !small, bloom: true, dpr: small ? [1, 1.5] : [1, 1.75] };
export const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * One entry per section: the form the matter takes, the camera, where the form sits on screen
 * (shift, as a share of the screen; the second pair is for phones) and where K27 hovers.
 */
export const scenes = [
  { id: "home", form: f.name, az: -0.16, el: 0.08, dist: 15.2, target: [0, 0.1, 0], shift: [0.02, -0.11], phone: [0, -0.2], far: 1.78, bot: [4.6, -0.3, 2.5], botPhone: [2.2, 2.6, 1], says: "This is matter. Push it." },
  { id: "about", form: f.city, az: 0.55, el: 0.42, dist: 19, target: [0, -0.4, 0], shift: [0.25, 0.04], phone: [0, -0.2], far: 1.35, bot: [-3.1, 2.9, 5], botPhone: [2.2, 2.6, 1], says: "Every floor is a layer he has worked on." },
  { id: "immarsify", form: f.living, az: 0.32, el: 0.1, dist: 14.5, target: [0, 0, 0], shift: [0.22, 0], phone: [0, -0.2], far: 1.72, bot: [-3.5, 2.5, 3], botPhone: [2.2, 2.6, 1], says: "Change the room. I will move the furniture." },
  { id: "eventflow", form: f.flow, az: 0.5, azPhone: 1.12, el: 0.34, dist: 19, target: [0, 0, 0], shift: [-0.21, 0], phone: [0, -0.2], far: 1.55, bot: [1.6, 3.7, 2], botPhone: [2.2, 2.6, 1], says: "Buy a ticket and watch where it goes." },
  { id: "ai-pdf-chatbot", form: f.library, az: 0.5, el: 0.06, dist: 15.5, target: [0.8, 0, -1.5], shift: [0.23, 0], phone: [0, -0.2], far: 1.5, bot: [-2.9, 2.6, 2.5], botPhone: [2.2, 2.6, 1], says: "Ask it something. It answers from the page." },
  { id: "interview-analysis", form: f.eye, az: -0.12, el: 0.02, dist: 16, target: [0, 0, 0], shift: [-0.2, 0], phone: [0, -0.2], far: 1.62, bot: [4.1, 2.7, 2], botPhone: [2.2, 2.6, 1], says: "It is looking at you. Try to hide." },
  { id: "skills", form: f.reactor, az: 0.35, el: 0.52, dist: 15.5, target: [0, 0, 0], shift: [0.21, 0], phone: [0, -0.2], far: 1.72, bot: [-3.0, 2.9, 2], botPhone: [2.2, 2.6, 1], says: "Five rings. Spin them, or pick one." },
  { id: "experience", form: f.helix, az: 0.1, el: 0.04, dist: 13.5, target: [0, 0, 0], shift: [-0.2, 0], phone: [0.2, -0.17], far: 1.5, bot: [2.7, 2.0, 1.5], botPhone: [-0.4, 2.3, 1], says: "Time, wound tight." },
  { id: "contact", form: f.portal, az: 0, el: 0, dist: 15.5, target: [0, 0, 0], shift: [0.22, 0], phone: [0, -0.2], far: 1.55, bot: [-3.0, 2.6, 2], botPhone: [2.2, 2.6, 1], says: "Type your name. I will build it." },
];

export const S = {
  index: 0, local: 0, from: f.sea, to: f.name, mix: 0, intro: calm ? 1 : 0, swaps: {},
  picks: {}, burst: 0, drag: 0, dragSpeed: 0, pointer: { x: 0, y: 0, active: 0, down: 0 }, look: { x: 0, y: 0 },
  shock: { at: -99, x: 0, y: 0, z: 0 }, time: 0, launch: 0, kick: 0, tops: [],
};
export const measure = () => { S.tops = scenes.map(({ id }) => { const e = document.getElementById(id); return [e.offsetTop, e.offsetHeight]; }); };
