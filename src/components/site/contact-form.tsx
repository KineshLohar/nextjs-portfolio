"use client";

import { LoaderCircle, Rocket } from "lucide-react";
import { useActionState, useEffect, useRef } from "react";

import { createContactRequest, type ContactState } from "@/lib/server-actions/contact.server";
import { mainButton } from "./button-link";

const fields = [
  { name: "fullName", label: "Your name", autoComplete: "name", placeholder: "Watch the gate as you type" },
  { name: "email", label: "Your email", type: "email", autoComplete: "email" },
  { name: "message", label: "Your message" },
] as const;

const initial: ContactState = { status: "idle" };
const play = () => import("@/matter/play");

export function ContactForm() {
  // Without JavaScript the page reloads, and the link scrolls back to the result.
  const [state, action, pending] = useActionState(createContactRequest, initial, "/#contact");
  const form = useRef<HTMLFormElement>(null);
  const typing = useRef<ReturnType<typeof setTimeout>>(undefined);
  const answered = useRef(initial);
  useEffect(() => () => clearTimeout(typing.current), []);

  // Only the answer of the server moves the matter, and only once: this page can be hidden and shown again.
  useEffect(() => {
    if (answered.current === state) return;
    answered.current = state;
    // Taking focus also reads the result out loud.
    const next = form.current?.querySelector<HTMLElement>('[aria-invalid="true"]') ?? form.current?.querySelector<HTMLElement>(".result");
    next?.focus({ preventScroll: true });
    play().then((p) => (state.status === "success" ? p.launch() : next && p.refuse(next)));
  }, [state]);

  const spell = (name: string) => {
    clearTimeout(typing.current);
    typing.current = setTimeout(() => play().then((p) => p.spell(name.trim().slice(0, 14).trim())), 320);
  };

  return (
    <form ref={form} action={action} onSubmit={() => clearTimeout(typing.current)} noValidate>
      {!pending && state.message && (
        <p role={state.status === "error" ? "alert" : "status"} tabIndex={-1} className="result">
          {state.message}
        </p>
      )}
      {fields.map(({ name, label, ...input }) => {
        const error = state.errors?.[name];
        const props = {
          id: name,
          name,
          required: true,
          defaultValue: state.values?.[name],
          "aria-invalid": error ? true : undefined,
          "aria-describedby": error ? `${name}-error` : undefined,
        };
        return (
          <div key={name} className={name}>
            <label htmlFor={name}>{label}</label>
            {name === "message" ? (
              <textarea {...props} rows={2} maxLength={5000} />
            ) : (
              <input {...props} {...input} onChange={name === "fullName" ? (e) => spell(e.target.value) : undefined} />
            )}
            {error && (
              <p id={`${name}-error`} className="wrong">
                {error}
              </p>
            )}
          </div>
        );
      })}

      {/* Hidden from people. Only bots fill it in. */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="trap" />

      <button disabled={pending} className={`${mainButton} disabled:cursor-wait disabled:opacity-70`}>
        <span>{pending ? "Sending" : "Launch message"}</span>
        {pending ? <LoaderCircle aria-hidden className="animate-spin" /> : <Rocket aria-hidden />}
      </button>
    </form>
  );
}
