import { ButtonLink } from "../button-link";
import { SceneSlot } from "../scene-slot";

export function Hero() {
  return (
    <section
      id="hero"
      aria-labelledby="hero-title"
      className="relative flex min-h-[calc(100svh-4.5rem)] flex-col justify-between md:min-h-[calc(100svh-6rem)] lg:justify-center"
    >
      <div className="gutter relative z-1 pt-6 pb-8 lg:pt-0 lg:pb-16">
        <h1 id="hero-title" className="display text-[clamp(3.75rem,19vw,8rem)] leading-[0.92] lg:text-[clamp(4rem,6.9vw,8.5rem)]">
          <span className="block">Kinesh </span>
          <span className="block">Lohar</span>
        </h1>
        <p className="mt-6 max-w-[28ch] text-balance text-[clamp(1.25rem,0.9rem+0.9vw,1.875rem)] leading-snug text-ink-soft lg:mt-10 lg:max-w-[28vw]">
          I build full-stack products, AI tools and virtual spaces.
        </p>
        <div className="mt-8 flex flex-wrap gap-3 lg:max-w-[28vw]">
          <ButtonLink href="/projects">See projects</ButtonLink>
          <ButtonLink href="#contact" second>
            Contact me
          </ButtonLink>
        </div>
      </div>
      <SceneSlot
        scene="hero"
        eager
        className="relative mx-auto mb-10 aspect-[744/690] w-[92vw] sm:aspect-[1000/650] sm:w-[min(92vw,44rem)] lg:absolute lg:inset-y-0 lg:right-[5vw] lg:m-0 lg:aspect-auto lg:w-[62.5vw]"
      />
    </section>
  );
}
