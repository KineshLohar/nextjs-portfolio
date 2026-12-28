import { Scene } from "../building";
import { ButtonLink } from "../button-link";

export function Terrace() {
  return (
    <section id="terrace" aria-labelledby="terrace-title" className="flex min-h-[calc(100svh-4.5rem)] flex-col lg:grid lg:grid-cols-[1.1fr_1fr]">
      <div className="gutter order-last flex flex-col justify-center pt-2 pb-12 lg:order-first lg:pr-4 lg:pb-24">
        <h1 id="terrace-title" className="display text-[clamp(3.25rem,1rem+10.5vw,10rem)] leading-[0.92]">
          <span className="block">Kinesh </span>
          <span className="block">Lohar</span>
        </h1>
        <p className="mt-6 max-w-[34ch] text-[clamp(1.25rem,1.1rem+0.7vw,1.75rem)] leading-snug lg:mt-10">
          I build SaaS platforms, dashboards and virtual tours you can shop inside.
        </p>
        <p className="mt-3 text-sea-mist">Full-stack developer in Mumbai.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink href="/projects">See projects</ButtonLink>
          <ButtonLink href="#street-door" second>
            Contact me
          </ButtonLink>
        </div>
      </div>
      <Scene
        view="60 0 680 860"
        fit="xMidYMin slice"
        className="min-h-64 w-full flex-1 mask-b-from-80% mask-b-to-100% max-lg:h-0 lg:h-[calc(100svh-4.5rem)]"
      />
    </section>
  );
}
