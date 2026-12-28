import { socialLinks } from "@/constants/constants";
import { ContactForm } from "../contact-form";
import { SceneStill } from "../scene-still";

export function Contact() {
  return (
    <section id="contact" aria-labelledby="contact-title" className="chapter chapter-right">
      <SceneStill scene="contact" />
      <div data-beat="contact" className="beat">
        <h2 id="contact-title" className="display max-w-[11ch] text-section">
          Tell me what you want to build
        </h2>
        <p className="mt-5 max-w-[36ch] text-ink-soft">Or tell me what is not working in what you already have.</p>
        <ul aria-label="Kinesh elsewhere" className="mt-6 flex flex-wrap gap-x-8">
          {socialLinks.map((link) => (
            <li key={link.href}>
              <a href={link.href} rel="me" className="prose-link flex min-h-11 items-center">
                {link.name}
              </a>
            </li>
          ))}
        </ul>
        <ContactForm />
      </div>
    </section>
  );
}
