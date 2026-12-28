"use client";

import { useActionState } from "react";

import { createContactRequest, type ContactState } from "@/lib/server-actions/contact.server";
import { mainButton } from "./button-link";

const fields = [
  { name: "fullName", label: "Your name", autoComplete: "name" },
  { name: "email", label: "Your email", type: "email", autoComplete: "email" },
  { name: "message", label: "Your message" },
] as const;

const initial: ContactState = { status: "idle" };

export function ContactForm() {
  const [state, action, pending] = useActionState(
    createContactRequest,
    initial,
    // Without JavaScript the page reloads, and this scrolls back to the result.
    "/#contact-form"
  );

  return (
    <form id="contact-form" action={action} noValidate className="mt-8 max-w-xl scroll-mt-8">
      {/* Taking focus announces the result to screen readers. */}
      {!pending && state.message && (
        <p
          role={state.status === "error" ? "alert" : "status"}
          tabIndex={-1}
          ref={(element) => element?.focus()}
          className="mb-6 rounded-tr-3xl border-l-4 border-lit-window bg-wet-stone p-4 pr-8 outline-none"
        >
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
          className:
            "mt-1 block min-h-12 w-full rounded-sm border border-input bg-wet-stone px-4 py-2.5 aria-invalid:border-2 aria-invalid:border-destructive",
        };
        return (
          <div key={name} className="mb-5">
            <label htmlFor={name} className="font-semibold">
              {label}
            </label>
            {name === "message" ? <textarea {...props} rows={5} maxLength={5000} /> : <input {...props} {...input} />}
            {error && (
              <p id={`${name}-error`} className="mt-1 text-base text-destructive">
                {error}
              </p>
            )}
          </div>
        );
      })}

      {/* Hidden from people. Only bots fill it in. */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] size-px" />

      <button type="submit" disabled={pending} className={`${mainButton} cursor-pointer disabled:cursor-wait disabled:opacity-70`}>
        {pending ? "Sending" : "Send message"}
      </button>
    </form>
  );
}
