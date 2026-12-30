import { Blocks, House } from "lucide-react";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ButtonLink } from "./button-link";

export function PageNotFound() {
  return (
    <div className="gutter" data-film="lost">
      <section data-scene="lost" className="room">
        <div className="sheet stage-text">
          <h1 className="display max-w-[10ch] text-page">This page fell apart</h1>
          <p className="mt-5 max-w-[45ch] text-ink-soft">There is no page at this address. The rest of the site is still standing.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="/" icon={House}>Go home</ButtonLink>
            <ButtonLink href="/projects" icon={Blocks} second>
              See projects
            </ButtonLink>
          </div>
        </div>
      </section>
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
