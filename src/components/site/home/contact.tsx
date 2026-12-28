import { socialLinks } from "@/constants/constants";
import { ContactForm } from "../contact-form";

export function Contact() {
  return (
    <section id="contact" aria-labelledby="contact-title" className="gutter py-16 lg:grid lg:grid-cols-[1fr_1.2fr] lg:gap-16 lg:py-28">
      <div>
        <h2 id="contact-title" className="display max-w-[11ch] text-section">
          Tell me what you want to build
        </h2>
        <p className="mt-5 max-w-[36ch] text-ink-soft">Or tell me what is not working in what you already have.</p>
        <ul aria-label="Kinesh elsewhere" className="mt-6 flex flex-wrap gap-x-8 lg:mt-10">
          {socialLinks.map((link) => (
            <li key={link.href}>
              <a href={link.href} rel="me" className="prose-link flex min-h-11 items-center">
                {link.name}
              </a>
            </li>
          ))}
        </ul>
      </div>
      <ContactForm />
    </section>
  );
}
