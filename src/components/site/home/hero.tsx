import { ButtonLink } from "../button-link";

export function Hero() {
  return (
    <section id="hero" data-beat="hero" aria-labelledby="hero-title" className="story-hero gutter">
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
    </section>
  );
}
