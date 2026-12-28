import { Floor } from "./floor";

export function LivingRoom() {
  return (
    <Floor id="living-room" view="-60 250 480 560" sceneFirst>
      <h2 id="living-room-title" className="display text-section">
        At home in the whole stack
      </h2>
      <div className="mt-8 max-w-[60ch] space-y-5">
        <p>
          I am a software developer from Mumbai, and I work on every layer of a product, from the screen people touch to
          the data behind it.
        </p>
        <p>
          At I-Pangram I built a SaaS platform for virtual tours, where visitors can buy what they see without leaving
          the room. I also built its team a dashboard and CRM where each role sees only what it should.
        </p>
        <p>I am at my best when a request is complicated and the result has to feel simple.</p>
      </div>
      <p className="mt-8 max-w-[34ch] border-l-4 border-lit-window pl-5 text-item leading-tight font-semibold">
        I led the delivery of two client projects there.
      </p>
    </Floor>
  );
}
