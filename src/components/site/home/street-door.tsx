import { socialLinks } from "@/constants/constants";
import { ContactForm } from "../contact-form";
import { Floor } from "./floor";

export function StreetDoor() {
  return (
    <Floor id="street-door" view="170 1130 460 440">
      <h2 id="street-door-title" className="display text-section">
        The door is open
      </h2>
      <p className="mt-5 max-w-[52ch]">Tell me what you want to build, or what is not working in what you have.</p>
      <ContactForm />
      <ul aria-label="Kinesh elsewhere" className="mt-12 flex flex-wrap gap-x-8">
        {socialLinks.map((link) => (
          <li key={link.href}>
            <a href={link.href} rel="me" className="prose-link flex min-h-11 items-center">
              {link.name}
            </a>
          </li>
        ))}
      </ul>
    </Floor>
  );
}
