import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ButtonLink } from "./button-link";

export function PageNotFound() {
  return (
    <div className="gutter flex min-h-[75svh] flex-col justify-center py-12">
      <h1 className="display max-w-[10ch] text-page">This page is unplugged</h1>
      <p className="mt-5 max-w-[45ch] text-ink-soft">There is no page at this address. The rest of the site is still running.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <ButtonLink href="/">Go home</ButtonLink>
        <ButtonLink href="/projects" second>
          See projects
        </ButtonLink>
      </div>
    </div>
  );
}

function Interrupt(): never {
  notFound();
}

/** Answers 404. On its own, notFound() sends an empty page to visitors without JavaScript. */
export function MissingPage() {
  return (
    <Suspense fallback={<PageNotFound />}>
      <Interrupt />
    </Suspense>
  );
}
