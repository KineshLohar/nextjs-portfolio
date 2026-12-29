import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Canvas, useThree } from "@react-three/fiber";
import * as THREE from "three";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";
import { Swarm, retext } from "./Swarm.jsx";
import { Director, Finish, Guide, Studio, Tuner } from "./Stage.jsx";
import { S, scenes, quality, calm, measure } from "./store.js";
import { formIndex as f } from "./shapes.js";

gsap.registerPlugin(ScrollTrigger, SplitText);
let lenis;
const able = (() => { try { return !!document.createElement("canvas").getContext("webgl2"); } catch { return false; } })();
const go = (id) => { const e = document.getElementById(id), y = e.offsetTop + (id === "home" ? 0 : e.offsetHeight * 0.12); lenis ? lenis.scrollTo(y, { duration: 1.6 }) : window.scrollTo({ top: y, behavior: calm ? "auto" : "smooth" }); };

/** The loader follows the real steps: fonts, block forms, shaders, K27, then tuning for this device. */
const born = performance.now(), steps5 = { font: "Gathering blocks", forms: "Teaching them to move", shaders: "Waking K27", guide: "Tuning for your screen", tuned: "Ready" }, doneSteps = new Set();
let opened = false;
function loaded(step) {
  if (doneSteps.has(step) || opened) return; doneSteps.add(step);
  const names = Object.keys(steps5), n = doneSteps.size, on = Math.round((n / names.length) * 24);
  document.querySelectorAll(".bar i").forEach((b, i) => setTimeout(() => i < on && b.classList.add("on"), calm ? 0 : (i % 5) * 45));
  document.querySelector("#load p").textContent = steps5[names[n - 1]];
}
function open(then) {
  if (opened) return; opened = true; const load = document.getElementById("load"), end = () => load.remove();
  if (calm || window.__TEST) { end(); then(); return; }
  gsap.timeline({ delay: Math.max(0.35, 1.1 - (performance.now() - born) / 1000), onComplete: end })
    .set(".eye", { animation: "none" }).to(".eye", { scale: 1.25, duration: 0.18, ease: "power2.out" }).to(".eye", { scale: 0, duration: 0.42, ease: "back.in(2)" }).to(".bar, #load p", { opacity: 0, duration: 0.2 }, "<").add(then, "-=0.1")
    .to("#tiles i", { scale: 0, rotate: () => gsap.utils.random(-90, 90), y: () => gsap.utils.random(20, 160), duration: 0.75, ease: "power3.in", stagger: { amount: 0.55, from: "center", grid: "auto" } }, "<");
}

/** Rebuilds the current form into another one, without scrolling. */
const rebuild = (scene, to) => { const from = S.swaps[scene]?.to ?? scenes[scene].form; if (from === to) return; if (S.swaps[scene]) gsap.killTweensOf(S.swaps[scene]); S.swaps[scene] = { from, to, t: 0 }; gsap.to(S.swaps[scene], { t: 1, duration: calm ? 0.01 : 1.9, ease: "power1.inOut" }); };
const pick = (form, n) => { S.picks[form] = n; gsap.fromTo(S, { kick: 1 }, { kick: 0, duration: 1.2, ease: "power2.out" }); };

const answers = [
  ["What does Kinesh do?", "He is a full-stack developer from Mumbai. He builds the interface, the API behind it and the data underneath.", "From the page: About"],
  ["Has he worked with AI?", "Yes. He built a chatbot that answers from your PDF and names the page, and a platform that analyses interviews.", "From the page: Projects"],
  ["Can he lead a project?", "At I-Pangram he led the delivery of two client projects, and coordinated work across frontend, backend, DevOps and testing.", "From the page: Experience"],
];
const layers = [
  ["Interface", "What people see and touch", "React, Next.js, Tailwind CSS, Redux Toolkit, Zustand, TypeScript"],
  ["API", "The rules, and who may do what", "Node.js, Express, NestJS, tRPC, REST"],
  ["AI and services", "The outside minds a product depends on", "OpenAI, LlamaParse, Weaviate, Razorpay, Kafka"],
  ["Data", "Where everything is kept and counted", "MongoDB, PostgreSQL, Prisma, Drizzle"],
  ["Deployment", "How it is packaged and shipped", "Docker, Git"],
];
const steps = ["Gateway lets the request in", "Tickets service checks the seats", "The sale is confirmed", "Kafka carries the event", "Notifications sends the email"];

const Pills = ({ label, items, value, onPick }) => <div className="pills" role="group" aria-label={label}>{items.map((t, i) => <button key={t} aria-pressed={value === i} onClick={() => onPick(i)}>{t}</button>)}</div>;
const Section = ({ id, side = "left", children }) => <section id={id} className={side}><div className="panel"><div className="copy">{children}</div></div></section>;

function Immarsify() {
  const [room, set] = useState(0);
  return <Section id="immarsify"><h2>Immarsify</h2><p>See a flat that is not built yet, or a sofa you have not bought, standing in your own room through AR on your phone.</p><p className="soft">Kinesh coordinated the team and built access control, Razorpay payments and analytics.</p><h3>Furnish the room</h3><Pills label="Furnish the room" items={["Living room", "Study", "Bedroom"]} value={room} onPick={(i) => { set(i); rebuild(2, [f.living, f.study, f.bedroom][i]); }} /></Section>;
}
function EventFlow() {
  const [at, set] = useState(-1), [n, count] = useState(0);
  const buy = () => { count(n + 1); set(0); gsap.fromTo(S, { burst: 0 }, { burst: 1, duration: 0.5, yoyo: true, repeat: 1, repeatDelay: 1.6, ease: "power2.inOut" }); gsap.killTweensOf(buy); steps.forEach((_, i) => gsap.delayedCall(i * 0.62, () => set(i))); };
  return <Section id="eventflow" side="right"><h2>EventFlow</h2><p>The backend of a ticketing service. The sale never waits for the email, because services talk through events.</p><button className="main" onClick={buy}>{n ? "Buy another ticket" : "Buy a ticket"}</button><ol className="steps" aria-live="polite">{steps.map((s, i) => <li key={s} data-on={i <= at}>{s}</li>)}</ol></Section>;
}
function Library() {
  const [q, set] = useState(-1);
  return <Section id="ai-pdf-chatbot"><h2>AI PDF Chatbot</h2><p>Upload a PDF, ask a question, and get an answer that names the page it came from. Try it on Kinesh.</p><Pills label="Ask a question" items={answers.map((a) => a[0])} value={q} onPick={(i) => { set(i); pick(f.library, i + 1); }} /><div className="answer" aria-live="polite">{q >= 0 && <><p>{answers[q][1]}</p><p className="soft">{answers[q][2]}. Prepared answers in this preview.</p></>}</div></Section>;
}
function Interview() {
  const bar = useRef();
  const speak = () => { gsap.timeline().to(S, { kick: 1, duration: 0.18, repeat: 9, yoyo: true, ease: "sine.inOut" }).to(S, { kick: 0, duration: 0.4 }); };
  return <Section id="interview-analysis" side="right"><h2>AI-Powered Interview Analysis</h2><p>It studies expression, tone of voice and spoken answers, then writes a report for the recruiter.</p><p className="soft">Kinesh built the web app and the Express and Flask services behind it.</p><button className="main" ref={bar} onClick={speak}>Say something</button></Section>;
}
function Skills() {
  const [on, set] = useState(-1);
  return <Section id="skills"><h2>How I build a product</h2><ul className="layers">{layers.map(([name, about, tools], i) => <li key={name}><button aria-expanded={on === i} onClick={() => { const n = on === i ? -1 : i; set(n); pick(f.reactor, n + 1); }}><b>{name}</b><span>{about}</span></button><div className="tools" data-open={on === i}><p>{tools}</p></div></li>)}</ul></Section>;
}
function Contact() {
  const [name, set] = useState(""), [sent, send] = useState(false), wait = useRef();
  const type = (v) => { set(v); clearTimeout(wait.current); wait.current = setTimeout(() => { const t = v.trim().slice(0, 14); rebuild(8, t ? retext(t) : f.portal); }, 320); };
  const launch = (e) => { e.preventDefault(); rebuild(8, f.portal); gsap.timeline({ delay: calm ? 0 : 1.4, onComplete: () => send(true) }).to(S, { launch: 1, duration: 1.1, ease: "power2.in" }).to(S, { launch: 0, duration: 1.4, ease: "power3.out" }); };
  return <Section id="contact"><h2>Tell me what you want to build</h2><form onSubmit={launch}><label htmlFor="who">Your name</label><input id="who" autoComplete="off" maxLength={14} value={name} placeholder="Watch the gate as you type" onChange={(e) => type(e.target.value)} /><label htmlFor="what">Your message</label><textarea id="what" rows={2} /><button className="main">Launch message</button><p className="soft" role="status">{sent ? "Launched. This is a preview, so nothing was sent." : ""}</p></form><p className="links"><a href="https://github.com/KineshLohar">GitHub</a><a href="https://www.linkedin.com/in/kineshlohar">LinkedIn</a><a href="https://x.com/kinesh_lohar">X</a></p></Section>;
}

const routes = [["home", /home|start|top/], ["ai-pdf-chatbot", /pdf|chat|rag|ai|bot/], ["interview-analysis", /interview|recruit|face|voice/], ["immarsify", /ar\b|room|immars|project|work|furnit|virtual/], ["eventflow", /event|ticket|kafka|backend|micro/], ["skills", /skill|stack|tool|react|node|database|build/], ["experience", /experience|resume|cv|education|degree|certificate|job/], ["contact", /contact|hire|email|message|talk|hello/], ["about", /about|who|city/]];
function Ask({ say }) {
  const [v, set] = useState("");
  const send = (e) => { e.preventDefault(); const hit = routes.find(([, r]) => r.test(v.toLowerCase())); if (hit) { go(hit[0]); say("Follow me."); set(""); document.activeElement.blur(); } else say("I know AI, projects, skills, resume and contact."); };
  return <form className="ask" onSubmit={send}><label className="hide" htmlFor="ask">Tell K27 where to go</label><input id="ask" value={v} onChange={(e) => set(e.target.value)} placeholder="Tell K27: show me AI work" autoComplete="off" /><button aria-label="Go">Go</button></form>;
}

function Clock() { // the preview check steps the clock by hand
  const advance = useThree((s) => s.advance), three = useThree();
  useEffect(() => { window.__three = three; window.__advance = advance; }, [advance, three]);
  return null;
}

function App() {
  const [text, setText] = useState(""), say = useCallback((t) => setText(t), []), [ready, setReady] = useState(false), [level, setLevel] = useState(0), [settled, setSettled] = useState(false), settle = useCallback(() => { loaded("tuned"); setSettled(true); }, []), [built, setBuilt] = useState(false), onBuilt = useCallback(() => { loaded("shaders"); setBuilt(true); document.documentElement.classList.add("live"); }, []);
  useEffect(() => {
    measure(); const re = () => { measure(); ScrollTrigger.refresh(); }; addEventListener("resize", re); const watch = new ResizeObserver(measure); watch.observe(document.body);
    if (!calm && !quality.small && !window.__TEST) { lenis = new Lenis({ lerp: 0.09 }); lenis.on("scroll", ScrollTrigger.update); gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
    const point = (e) => { const x = (e.clientX / innerWidth) * 2 - 1; if (S.pointer.down && S.pointer.lastX != null) S.dragSpeed = (S.pointer.lastX - e.clientX) * 0.0016; S.pointer.lastX = e.clientX; S.pointer.x = x; S.pointer.y = 1 - (e.clientY / innerHeight) * 2; S.pointer.active = 1; };
    const free = (e) => !e.target.closest?.("a,button,input,textarea,label");
    const down = (e) => { point(e); if (!free(e) || !window.__three) return; S.pointer.down = 1; const { camera } = window.__three, p = new THREE.Vector3(S.pointer.x, S.pointer.y, 0.5).unproject(camera).sub(camera.position).normalize(); const n = camera.getWorldDirection(new THREE.Vector3()), k = -camera.position.dot(n) / p.dot(n); p.multiplyScalar(k).add(camera.position); Object.assign(S.shock, { at: S.time, x: p.x, y: p.y, z: p.z }); };
    const up = (e) => { S.pointer.down = 0; S.pointer.lastX = null; if (e.pointerType === "touch") S.pointer.active = 0; };
    addEventListener("pointermove", point, { passive: true }); addEventListener("pointerdown", down); addEventListener("pointerup", up); addEventListener("pointercancel", up); document.addEventListener("pointerleave", () => (S.pointer.active = 0));
    S.poke = () => { say(["Hey.", "That tickles.", "Focus. Look at the work.", "I run on curiosity."][(S.pokes = (S.pokes ?? -1) + 1) % 4]); gsap.fromTo(S, { spin: 0 }, { spin: Math.PI * 2, duration: 1.1, ease: "back.out(1.4)", onComplete: () => (S.spin = 0) }); };
    document.fonts.ready.then(() => document.querySelectorAll("h2").forEach((h) => { // letters stretch from narrow to wide as a section arrives
      const split = SplitText.create(h, { type: "words,chars", aria: "auto" });
      if (!calm) gsap.fromTo(split.chars, { fontVariationSettings: '"wdth" 75, "wght" 200', opacity: 0, yPercent: 30 }, { fontVariationSettings: '"wdth" 125, "wght" 750', opacity: 1, yPercent: 0, duration: 0.9, ease: "expo.out", stagger: 0.022, scrollTrigger: { trigger: h, start: "top 88%", toggleActions: "play none none reverse" } });
    }));
    return () => removeEventListener("resize", re);
  }, [say]);
  useEffect(() => { if (!able) open(() => {}); const t = setTimeout(() => open(() => (S.intro = 1)), 14000); return () => clearTimeout(t); }, []);
  useEffect(() => { if (ready && settled) open(() => { if (!calm && !window.__TEST) gsap.to(S, { intro: 1, duration: 4.2, delay: 0.25, ease: "power1.inOut" }); }); }, [ready, settled]);
  useEffect(() => { if (!text) return; gsap.fromTo("#bubble span", { opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1, duration: 0.45, ease: "back.out(2)" }); const t = gsap.to("#bubble span", { opacity: 0, duration: 0.4, delay: 5 }); return () => t.kill(); }, [text]);
  return (
    <>
      {able && <div className="stage" aria-hidden="true"><Canvas shadows={quality.shadows} dpr={quality.dpr} frameloop={window.__TEST ? "never" : "always"} gl={{ antialias: false, powerPreference: "high-performance", stencil: false }} camera={{ fov: 34, near: 0.1, far: 90, position: [0, 0, 14] }} eventSource={document.getElementById("root")} eventPrefix="client">
        <Clock /><Studio level={level} /><Tuner level={level} setLevel={setLevel} onSettled={settle} built={built} /><Director /><Swarm level={level} onBuilt={onBuilt} onForms={() => loaded("forms")} /><Suspense fallback={null}><Guide onSay={say} /><Ready set={setReady} /></Suspense><Finish level={level} />
      </Canvas></div>}
      <div id="bubble" aria-hidden="true"><span>{text}</span></div>
      <header><a href="#home" onClick={(e) => { e.preventDefault(); go("home"); }}>Kinesh Lohar</a><nav>{[["immarsify", "Projects"], ["skills", "Skills"], ["experience", "Resume & education"], ["contact", "Contact"]].map(([id, t]) => <a key={id} href={"#" + id} className={id === "contact" ? "main" : ""} onClick={(e) => { e.preventDefault(); go(id); }}>{t}</a>)}</nav></header>
      <main>
        <section id="home" className="hero"><div className="panel"><div className="copy"><h1>Kinesh Lohar</h1><p className="lead">Full-stack developer in Mumbai. This is how I imagine 2027: software that builds itself around you.</p><p><button className="main" onClick={() => go("immarsify")}>See projects</button><button className="second" onClick={() => go("contact")}>Contact me</button></p><p className="soft">Move to push the blocks. Click to break them. Scroll to rebuild them.</p></div></div></section>
        <Section id="about"><h2>I work on the whole stack</h2><p>From the screen people touch to the data behind it. At I-Pangram I built a SaaS platform for virtual tours, where visitors can buy what they see, and a dashboard and CRM where each role sees only what it should.</p><p>I am at my best when a request is complicated and the result has to feel simple.</p></Section>
        <Immarsify /><EventFlow /><Library /><Interview /><Skills />
        <Section id="experience" side="right"><h2>How I got here</h2><dl><dt>November 2023 to January 2026</dt><dd><b>Software Developer</b>I-Pangram Digital Service LLP, Surat (remote)</dd><dt>2020 to 2023</dt><dd><b>BSc in Information Technology</b>L S Raheja College, Mumbai. 9.13 CGPA</dd><dt>Certificates</dt><dd><b>CS50x, HarvardX</b>Machine learning, animation and graphics, and eight more, plus the TCS NQT</dd></dl></Section>
        <Contact />
      </main>
      <Ask say={say} />
    </>
  );
}
function Ready({ set }) { useEffect(() => { loaded("guide"); set(true); window.__ready = true; if (window.__TEST) { window.__S = S; S.intro = 1; } }, [set]); return null; }

document.fonts.load('750 200px "Anek Latin"').finally(() => (loaded("font"), setTimeout(() => createRoot(document.getElementById("root")).render(<App />), 30)));
