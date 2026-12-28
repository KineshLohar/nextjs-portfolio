import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Building, Scene } from "./building";
import { ButtonLink } from "./button-link";

export function StuckLift() {
  return (
    <div className="lg:grid lg:min-h-[75svh] lg:grid-cols-2">
      <Building />
      <Scene
        view="210 780 380 330"
        className="h-64 w-full mask-x-from-88% mask-x-to-100% mask-y-from-85% mask-y-to-100% sm:h-80 lg:order-last lg:h-full"
      />
      <div className="gutter flex flex-col justify-center py-12">
        <h1 className="display text-section">This lift is stuck between floors</h1>
        <p className="mt-5 max-w-[45ch]">There is no page at this address. The stairs still work.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink href="/">Go home</ButtonLink>
          <ButtonLink href="/projects" second>
            See projects
          </ButtonLink>
        </div>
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
    <Suspense fallback={<StuckLift />}>
      <Interrupt />
    </Suspense>
  );
}
