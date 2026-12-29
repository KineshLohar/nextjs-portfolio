"use client";

import { useEffect, useRef, useState } from "react";

import { mainButton } from "../button-link";

/** The 3D loads on its own. Whoever is faster than that waits for a moment. */
const play = () => import("@/matter/play");

function Pills({ label, items, value, onPick }: { label: string; items: string[]; value: number; onPick: (i: number) => void }) {
  return (
    <div className="pills" role="group" aria-label={label}>
      {items.map((item, i) => (
        <button key={item} type="button" aria-pressed={value === i} onClick={() => onPick(i)}>
          {item}
        </button>
      ))}
    </div>
  );
}

export function Rooms() {
  const [room, setRoom] = useState(0);
  const furnish = (i: number) => {
    setRoom(i);
    play().then((p) => p.furnish(i));
  };
  return (
    <>
      <h3>Furnish the room</h3>
      <Pills label="Furnish the room" items={["Living room", "Study", "Bedroom"]} value={room} onPick={furnish} />
    </>
  );
}

const steps = [
  "Gateway lets the request in",
  "Tickets service checks the seats",
  "The sale is confirmed",
  "Kafka carries the event",
  "Notifications sends the email",
];

export function Tickets() {
  const [step, setStep] = useState(-1);
  const buy = () => {
    setStep(0);
    play().then((p) => p.buy(steps.length, setStep));
  };
  return (
    <>
      <button type="button" className={mainButton} onClick={buy}>
        {step < 0 ? "Buy a ticket" : "Buy another ticket"}
      </button>
      <ol className="steps" aria-live="polite">
        {steps.map((name, i) => (
          <li key={name} data-on={i <= step}>
            {name}
          </li>
        ))}
      </ol>
    </>
  );
}

const answers = [
  {
    question: "What does Kinesh do?",
    answer: "He is a full-stack developer from Mumbai. He builds the interface, the API behind it and the data underneath.",
    page: "About",
  },
  {
    question: "Has he worked with AI?",
    answer: "Yes. He built a chatbot that answers from your PDF and names the page, and a platform that analyses interviews.",
    page: "Projects",
  },
  {
    question: "Can he lead a project?",
    answer: "At I-Pangram he led the delivery of two client projects, and coordinated work across frontend, backend, DevOps and testing.",
    page: "Experience",
  },
];

export function Questions() {
  const [asked, setAsked] = useState(-1);
  const ask = (i: number) => {
    setAsked(i);
    play().then((p) => p.ask(i));
  };
  return (
    <>
      <Pills label="Ask a question" items={answers.map((a) => a.question)} value={asked} onPick={ask} />
      <div className="answer" aria-live="polite">
        {answers.map(({ question, answer, page }, i) => (
          <div key={question} data-open={asked === i}>
            <p>{answer}</p>
            <p className="soft">From the page: {page}. Prepared answers in this preview.</p>
          </div>
        ))}
      </div>
    </>
  );
}

export function Speak() {
  return (
    <button type="button" className={mainButton} onClick={() => play().then((p) => p.speak())}>
      Say something
    </button>
  );
}

const layers = [
  { name: "Interface", about: "What people see and touch", tools: "React, Next.js, Tailwind CSS, Redux Toolkit, Zustand, TypeScript" },
  { name: "API", about: "The rules, and who may do what", tools: "Node.js, Express, NestJS, tRPC, REST" },
  { name: "AI and services", about: "The outside minds a product depends on", tools: "OpenAI, LlamaParse, Weaviate, Razorpay, Kafka" },
  { name: "Data", about: "Where everything is kept and counted", tools: "MongoDB, PostgreSQL, Prisma, Drizzle" },
  { name: "Deployment", about: "How it is packaged and shipped", tools: "Docker, Git" },
];

export function Layers() {
  const [open, setOpen] = useState(-1);
  const toggle = (i: number) => {
    const next = open === i ? -1 : i;
    setOpen(next);
    play().then((p) => p.openLayer(next));
  };
  return (
    <ul className="layers">
      {layers.map(({ name, about, tools }, i) => (
        <li key={name}>
          <button type="button" aria-expanded={open === i} onClick={() => toggle(i)}>
            <b>{name}</b>
            <span>{about}</span>
          </button>
          <div className="tools" data-open={open === i}>
            <p>{tools}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function Gate() {
  const [name, setName] = useState("");
  const [launched, setLaunched] = useState(false);
  const typing = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(typing.current), []);

  const type = (value: string) => {
    setName(value);
    clearTimeout(typing.current);
    typing.current = setTimeout(() => play().then((p) => p.spell(value.trim())), 320);
  };
  const launch = (event: React.FormEvent) => {
    event.preventDefault();
    clearTimeout(typing.current);
    play().then((p) => p.launch(() => setLaunched(true)));
  };
  return (
    <form onSubmit={launch}>
      <label htmlFor="who">Your name</label>
      <input
        id="who"
        autoComplete="off"
        maxLength={14}
        value={name}
        placeholder="Watch the gate as you type"
        onChange={(e) => type(e.target.value)}
      />
      <label htmlFor="what">Your message</label>
      <textarea id="what" rows={2} />
      <button className={mainButton}>Launch message</button>
      <p className="soft" role="status">
        {launched && "Launched. This is a preview, so nothing was sent."}
      </p>
    </form>
  );
}

const places: [section: string, words: RegExp][] = [
  ["home", /home|start|top/],
  ["ai-pdf-chatbot", /pdf|chat|rag|ai|bot/],
  ["interview-analysis", /interview|recruit|face|voice/],
  ["immarsify", /ar\b|room|immars|project|work|furnit|virtual/],
  ["eventflow", /event|ticket|kafka|backend|micro/],
  ["skills", /skill|stack|tool|react|node|database|build/],
  ["experience", /experience|resume|cv|education|degree|certificate|job/],
  ["contact", /contact|hire|email|message|talk|hello/],
  ["about", /about|who|city/],
];

export function Ask() {
  const [words, setWords] = useState("");
  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    const place = places.find(([, pattern]) => pattern.test(words.toLowerCase()))?.[0];
    const [{ go }, { S }] = await Promise.all([import("@/matter/scroll"), import("@/matter/store")]);
    S.say?.(place ? "Follow me." : "I know AI, projects, skills, resume and contact.");
    if (!place) return;
    setWords("");
    go(place);
  };
  return (
    <form className="ask" onSubmit={send}>
      <label className="sr-only" htmlFor="ask">
        Tell K27 where to go
      </label>
      <input id="ask" value={words} onChange={(e) => setWords(e.target.value)} placeholder="Tell K27: show me AI work" autoComplete="off" />
      <button aria-label="Go">Go</button>
    </form>
  );
}

/** Links to a section glide there, and the headlines stretch as they arrive. */
export function HomeMotion() {
  useEffect(() => {
    const events = new AbortController();
    let undo = () => {};
    import("@/matter/scroll").then(({ go, stretch }) => {
      if (events.signal.aborted) return;
      undo = stretch(document.querySelectorAll<HTMLElement>(".home h2"));
      document.addEventListener(
        "click",
        (event) => {
          const link = event.target instanceof Element && event.target.closest("a");
          if (!link || link.origin !== location.origin || link.pathname !== "/") return;
          if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          if (link.hash !== location.hash) history.pushState(null, "", link.hash || "/");
          go(link.hash.slice(1) || "home");
        },
        { capture: true, signal: events.signal },
      );
    });
    return () => {
      events.abort();
      undo();
    };
  }, []);
  return null;
}
