"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import type { Answer } from "@/content/home";
import { findPlace, type Place } from "@/lib/find-place";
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

export function Questions({ answers }: { answers: Answer[] }) {
  const [asked, setAsked] = useState(-1);
  const ask = (i: number) => {
    setAsked(i);
    play().then((p) => p.ask(i));
  };
  return (
    <>
      <Pills label="Ask a question" items={answers.map((a) => a.question)} value={asked} onPick={ask} />
      <div className="answer" aria-live="polite">
        {answers.map(({ question, answer, page, href }, i) => (
          <div key={question} data-open={asked === i}>
            <p>{answer}</p>
            <p className="soft">
              Prepared answer, from the page{" "}
              <Link href={href} className="prose-link">
                {page}
              </Link>
            </p>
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

export function Layers({ layers }: { layers: { name: string; about: string; tools: string }[] }) {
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

export function Ask({ places }: { places: Place[] }) {
  const [words, setWords] = useState(""),
    [reply, setReply] = useState("");
  const router = useRouter();
  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    const place = findPlace(words, places);
    const line = place ? "Follow me." : "I know the projects, skills, resume and contact.";
    setReply(line);
    const [{ go }, { S }] = await Promise.all([import("@/matter/scroll"), import("@/matter/store")]);
    S.say?.(line);
    if (!place) return;
    setWords("");
    const [path, part] = place.href.split("#");
    if (path === "/") go(part ?? "home");
    // The client router would keep an open list of projects when only its filter changes.
    else if (path.includes("?")) location.assign(path);
    else router.push(path);
  };
  return (
    <form className="ask" onSubmit={send}>
      <label className="sr-only" htmlFor="ask">
        Tell K27 where to go
      </label>
      <input id="ask" value={words} onChange={(e) => setWords(e.target.value)} placeholder="Tell K27: show me AI work" autoComplete="off" />
      <button aria-label="Go">Go</button>
      <output>{reply}</output>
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
