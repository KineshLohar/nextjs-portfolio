import type { Metadata } from "next";

import { ButtonLink } from "@/components/site/button-link";
import { Ask, Gate, HomeMotion, Layers, Questions, Rooms, Speak, Tickets } from "@/components/site/home/controls";
import { socialLinks } from "@/constants/constants";
import "@/matter/matter.css";

export const metadata: Metadata = { alternates: { canonical: "/" } };

/** Each section is taller than the screen. Its text stays, while the scroll rebuilds the matter behind it. */
function Section({ id, title, right, children }: { id: string; title: string; right?: boolean; children: React.ReactNode }) {
  return (
    <section id={id} tabIndex={-1} aria-label={title} className={right ? "right" : undefined}>
      <div className="panel">
        <div className="copy">
          <h2>{title}</h2>
          {children}
        </div>
      </div>
    </section>
  );
}

/** The sections and their order match the scenes in src/matter/store.ts. */
export default function Home() {
  return (
    <div className="home">
      <section id="home" tabIndex={-1} aria-label="Kinesh Lohar" className="hero">
        <div className="panel">
          <div className="copy">
            <h1>Kinesh Lohar</h1>
            <p className="lead">Full-stack developer in Mumbai. This is how I imagine 2027: software that builds itself around you.</p>
            <p className="flex flex-wrap gap-3 max-md:gap-2">
              <ButtonLink href="/#immarsify">See projects</ButtonLink>
              <ButtonLink href="/#contact" second>
                Contact me
              </ButtonLink>
            </p>
            <p className="soft">Move to push the blocks. Click to break them. Scroll to rebuild them.</p>
          </div>
        </div>
      </section>

      <Section id="about" title="I work on the whole stack">
        <p>
          From the screen people touch to the data behind it. At I-Pangram I built a SaaS platform for virtual tours, where visitors can buy what they
          see, and a dashboard and CRM where each role sees only what it should.
        </p>
        <p>I am at my best when a request is complicated and the result has to feel simple.</p>
      </Section>

      <Section id="immarsify" title="Immarsify">
        <p>See a flat that is not built yet, or a sofa you have not bought, standing in your own room through AR on your phone.</p>
        <p className="soft">Kinesh coordinated the team and built access control, Razorpay payments and analytics.</p>
        <Rooms />
      </Section>

      <Section id="eventflow" title="EventFlow" right>
        <p>The backend of a ticketing service. The sale never waits for the email, because services talk through events.</p>
        <Tickets />
      </Section>

      <Section id="ai-pdf-chatbot" title="AI PDF Chatbot">
        <p>Upload a PDF, ask a question, and get an answer that names the page it came from. Try it on Kinesh.</p>
        <Questions />
      </Section>

      <Section id="interview-analysis" title="AI-Powered Interview Analysis" right>
        <p>It studies expression, tone of voice and spoken answers, then writes a report for the recruiter.</p>
        <p className="soft">Kinesh built the web app and the Express and Flask services behind it.</p>
        <Speak />
      </Section>

      <Section id="skills" title="How I build a product">
        <Layers />
      </Section>

      <Section id="experience" title="How I got here" right>
        <dl>
          <dt>November 2023 to January 2026</dt>
          <dd>
            <b>Software Developer</b>I-Pangram Digital Service LLP, Surat (remote)
          </dd>
          <dt>2020 to 2023</dt>
          <dd>
            <b>BSc in Information Technology</b>L S Raheja College, Mumbai. 9.13 CGPA
          </dd>
          <dt>Certificates</dt>
          <dd>
            <b>CS50x, HarvardX</b>Machine learning, animation and graphics, and eight more, plus the TCS NQT
          </dd>
        </dl>
      </Section>

      <Section id="contact" title="Tell me what you want to build">
        <Gate />
        <p className="links">
          {socialLinks.slice(0, 3).map((link) => (
            <a key={link.href} href={link.href} rel="me">
              {link.name}
            </a>
          ))}
        </p>
      </Section>

      <Ask />
      <HomeMotion />
    </div>
  );
}
