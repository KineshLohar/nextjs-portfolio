import { SceneStill } from "../scene-still";

export function About() {
  return (
    <section id="about" aria-labelledby="about-title" className="chapter">
      <div data-beat="about" className="beat">
        <h2 id="about-title" className="display max-w-[10ch] text-page">
          I work on the whole stack
        </h2>
        <div className="mt-8 max-w-[60ch] space-y-5">
          <p>
            I am a software developer from Mumbai, and I work on every layer of a product, from the screen people touch to the
            data behind it.
          </p>
          <p>
            At I-Pangram I built a SaaS platform for virtual tours, where visitors can buy what they see without leaving the tour.
            I also built its team a dashboard and CRM where each role sees only what it should.
          </p>
          <p>I am at my best when a request is complicated and the result has to feel simple.</p>
          <p className="max-w-[28ch] pt-5 text-item leading-tight font-semibold">
            At I-Pangram I also led the delivery of two client projects.
          </p>
        </div>
      </div>
      <SceneStill scene="about" />
    </section>
  );
}
