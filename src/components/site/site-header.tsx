import Link from "next/link";

import { ButtonLink, secondButton } from "./button-link";

const contact = { name: "Contact", href: "/#contact" };
const pages = [
  { name: "Home", href: "/" },
  { name: "Projects", href: "/projects" },
  { name: "Resume & education", href: "/resume" },
];
export const siteLinks = [...pages, contact];

export function SiteHeader() {
  return (
    <header className="site-header bg-paper print:hidden">
      <a href="#main" className="absolute -top-20 left-4 z-10 rounded-full bg-volt px-5 py-3 font-semibold text-on-volt focus:top-2">
        Skip to content
      </a>
      <nav aria-label="Main" className="gutter flex h-18 items-center gap-2 md:h-24 md:gap-9">
        <Link href="/" className="display mr-auto flex min-h-11 items-center text-lg whitespace-nowrap sm:text-xl">
          Kinesh Lohar
        </Link>
        <ul className="hidden gap-9 md:flex">
          {pages.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className="flex min-h-11 items-center draw-line">
                {link.name}
              </Link>
            </li>
          ))}
        </ul>
        {/* Stays in reach while the menu is open. In the menu it would need JavaScript to close it on the homepage. */}
        <ButtonLink href={contact.href} className="min-h-11 px-4 py-1 md:px-7">
          {contact.name}
        </ButtonLink>
        {/* The browser opens and closes this menu, so it needs no JavaScript. */}
        <button type="button" popoverTarget="menu" className={`${secondButton} min-h-11 cursor-pointer px-4 py-1 md:hidden`}>
          Menu
        </button>
        <div id="menu" popover="auto" className="site-menu gutter">
          <ul>
            {pages.map((link) => (
              <li key={link.href} className="border-b">
                <Link href={link.href} className="display flex min-h-20 items-center text-[clamp(1.5rem,7vw,3rem)]">
                  {link.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </nav>
    </header>
  );
}
