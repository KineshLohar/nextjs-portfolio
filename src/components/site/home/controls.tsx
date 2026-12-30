"use client";

import { Armchair, ArrowRight, Bed, LampDesk, Layers2, Mail, MailX, Mic, Plus, Power, RotateCcw, Sofa, Square, Ticket, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import type { Answer } from "@/content/home";
import { findPlace, type Place } from "@/lib/find-place";
import { seats } from "@/matter/names";
import type { VoiceReport } from "@/matter/voice";
import { mainButton, secondButton } from "../button-link";

/** The 3D loads on its own. Whoever is faster than that waits for a moment. */
const play = () => import("@/matter/play");

function Pills({ label, items, value, onPick }: { label: string; items: { name: string; icon?: LucideIcon }[]; value: number; onPick: (i: number) => void }) {
  return (
    <div className="pills" role="group" aria-label={label}>
      {items.map(({ name, icon: Icon }, i) => (
        <button key={name} type="button" aria-pressed={value === i} onClick={() => onPick(i)}>
          {Icon && <Icon aria-hidden />}
          {name}
        </button>
      ))}
    </div>
  );
}

const rooms = [
  { name: "Living room", icon: Sofa },
  { name: "Study", icon: LampDesk },
  { name: "Bedroom", icon: Bed },
];

export function Rooms() {
  const [room, setRoom] = useState(0);
  const furnish = (i: number) => {
    setRoom(i);
    play().then((p) => p.furnish(i));
  };
  return (
    <div className="needs-matter">
      <h3>Furnish the room</h3>
      <Pills label="Furnish the room" items={rooms} value={room} onPick={furnish} />
    </div>
  );
}

/** How far a ticket is. */
const step = { free: 0, asked: 1, sold: 2, waiting: 3, sending: 4, sent: 5 };
const free = Array<number>(seats).fill(step.free);
const plural = (n: number, thing: string) => `${n} ${thing}${n === 1 ? "" : "s"}`;

/** A small model of EventFlow: a sale needs a free seat, but never waits for the email. */
export function Tickets() {
  const [tickets, setTickets] = useState(free),
    [mail, setMail] = useState(true),
    [note, setNote] = useState("A small model of EventFlow with six seats. Buy a ticket, then switch the email service off and buy another.");
  const move = (i: number, to: number) => setTickets((all) => all.with(i, to));
  const left = tickets.filter((at) => at === step.free).length,
    waiting = tickets.filter((at) => at === step.waiting).length,
    sent = tickets.filter((at) => at === step.sent).length;

  // A ticket on its way would arrive in the new sale.
  const busy = !left && tickets.some((at) => at !== step.sent && at !== step.waiting);

  const restart = () => {
    setTickets(free);
    setNote("Six new seats.");
    play().then((p) => p.reprint());
  };
  const buy = async () => {
    const i = tickets.indexOf(step.free);
    move(i, step.asked);
    const [{ carry }, { S }] = await Promise.all([play(), import("@/matter/store")]),
      ticket = S.tickets[i];
    await carry(ticket, 0.5, 1.3, "power1.in");
    move(i, step.sold);
    setNote(
      mail
        ? `Seat ${i + 1} is sold. The buyer is done, and the email follows on its own.`
        : `Seat ${i + 1} is sold, although the email service is off. Kafka keeps the message until it is back.`,
    );
    await carry(ticket, 1, 1, "power1.out");
    move(i, step.waiting);
  };

  // The email service takes one message after the other, as long as it is on.
  const next = mail && !tickets.includes(step.sending) ? tickets.indexOf(step.waiting) : -1;
  useEffect(() => {
    if (next < 0) return;
    const start = setTimeout(async () => {
      const { carry } = await play(),
        { S } = await import("@/matter/store");
      move(next, step.sending);
      await carry(S.tickets[next], 2, 1.3);
      move(next, step.sent);
    }, 350);
    return () => clearTimeout(start);
  }, [next]);

  const flip = () => {
    setMail(!mail);
    setNote(
      mail
        ? "The email service is off. Buy a ticket and see what happens."
        : waiting
          ? `The email service is back. Kafka hands over ${plural(waiting, "message")}, and nothing is lost.`
          : "The email service is on.",
    );
  };

  const rows = [
    { name: "Seats", icon: Armchair, on: (at: number) => at >= step.sold, count: left ? `${left} left` : "Sold out" },
    { name: "Kafka", icon: Layers2, on: (at: number) => at === step.waiting, count: `${waiting} waiting` },
    { name: "Email", icon: mail ? Mail : MailX, on: (at: number) => at === step.sent, count: mail ? `${sent} sent` : "Off" },
  ];
  return (
    <div className="tickets">
      <div className="flex flex-wrap gap-2">
        <button type="button" className={mainButton} disabled={busy} onClick={left ? buy : restart}>
          <span>{left ? "Buy a ticket" : "Start again"}</span>
          {left ? <Ticket aria-hidden /> : <RotateCcw aria-hidden />}
        </button>
        <button type="button" className={`${secondButton} max-[380px]:[&>svg]:hidden`} onClick={flip}>
          <span>Turn email {mail ? "off" : "on"}</span>
          <Power aria-hidden />
        </button>
      </div>
      <dl>
        {rows.map(({ name, icon: Icon, on, count }) => (
          <div key={name} data-off={count === "Off"}>
            <dt>
              <Icon aria-hidden />
              {name}
            </dt>
            <dd>
              {tickets.map((at, i) => (
                <i key={i} data-on={on(at)} />
              ))}
              <span>{count}</span>
            </dd>
          </div>
        ))}
      </dl>
      <p aria-live="polite">{note}</p>
    </div>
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
      <Pills label="Ask a question" items={answers.map((a) => ({ name: a.question }))} value={asked} onPick={ask} />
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

/** Measures how a visitor speaks, which is one of the things that the project studies. The eye hears it too. */
export function Speak() {
  const [listening, setListening] = useState<AbortController>(),
    [report, setReport] = useState<VoiceReport>(),
    [problem, setProblem] = useState("");
  // Nobody listens on a page that is not open.
  useEffect(() => () => listening?.abort(), [listening]);

  const start = async () => {
    if (listening) return listening.abort();
    const stop = new AbortController();
    setProblem("");
    setReport(undefined);
    try {
      const [{ listen }, { hear }, { S }] = await Promise.all([import("@/matter/voice"), play(), import("@/matter/store")]);
      setListening(stop);
      S.say?.("I am all ears.");
      const heard = await listen(stop.signal, hear);
      setReport(heard);
      if (heard) S.say?.("Thank you. Next question.");
      else setProblem("I heard nothing. Move closer to the microphone and try again.");
    } catch {
      setProblem("There is no microphone to listen with. Allow it for this site in your browser, then try again.");
    }
    setListening(undefined);
  };

  const lively = report && report.high / report.low > 1.35;
  return (
    <div className="voice">
      <button type="button" className={mainButton} onClick={start}>
        <span>{listening ? "Stop and see the report" : report ? "Answer again" : "Answer a question"}</span>
        {listening ? <Square aria-hidden /> : <Mic aria-hidden />}
      </button>
      <div aria-live="polite">
        {listening && <p>“What are you proud of?” Say it out loud. The eye moves with your voice.</p>}
        {problem && <p>{problem}</p>}
        {report && (
          <dl>
            <div>
              <dt>You spoke for</dt>
              <dd>{report.seconds.toFixed(1)} s</dd>
            </div>
            <div>
              <dt>Pauses</dt>
              <dd>{report.pauses}</dd>
            </div>
            {report.low > 0 && (
              <div>
                <dt>Tone</dt>
                <dd>
                  {lively ? "Lively" : "Steady"}, {report.low} to {report.high} Hz
                </dd>
              </div>
            )}
          </dl>
        )}
      </div>
      <p className="soft">Measured in your browser. Nothing is recorded or sent.</p>
    </div>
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
            <Plus aria-hidden />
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
      <button aria-label="Go">
        <ArrowRight aria-hidden />
      </button>
      <output>{reply}</output>
    </form>
  );
}

/** Links to a section glide there. */
export function HomeMotion() {
  useEffect(() => {
    const events = new AbortController();
    import("@/matter/scroll").then(({ go }) => {
      if (events.signal.aborted) return;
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
    return () => events.abort();
  }, []);
  return null;
}
