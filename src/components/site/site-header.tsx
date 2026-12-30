import { Mail } from "lucide-react";
import Link from "next/link";

import { ButtonLink, secondButton } from "./button-link";
import { links } from "./links";

const menuLink = "display min-h-20 items-center text-[clamp(1.5rem,7vw,3rem)]";

export function SiteHeader() {
  return (
    <header className="fixed inset-x-0 top-0 z-4 before:absolute before:inset-x-0 before:top-0 before:-bottom-7.5 before:-z-1 before:bg-linear-to-b before:from-[#141416e8] before:from-30% before:to-[#14141600] before:pointer-events-none has-[:popover-open]:bg-paper print:hidden">
      <a href="#main" className="absolute -top-20 left-4 z-10 bg-volt px-5 py-3 font-semibold text-on-volt focus:top-2">
        Skip to content
      </a>
      <nav aria-label="Main" className="gutter flex items-center gap-2 py-4.5 min-[821px]:gap-[clamp(14px,2.4vw,34px)]">
        <Link href="/" className="mr-auto flex min-h-11 items-center font-bold whitespace-nowrap [font-stretch:125%]">
          Kinesh Lohar
        </Link>
        <ul className="hidden gap-[clamp(14px,2.4vw,34px)] min-[821px]:flex">
          {links.slice(0, -1).map((link) => (
            <li key={link.href}>
              <Link href={link.href} className="flex min-h-11 items-center decoration-2 underline-offset-6 hover:underline">
                {link.name}
              </Link>
            </li>
          ))}
        </ul>
        {/* The browser opens and closes this menu, so it needs no JavaScript. */}
        <button type="button" popoverTarget="menu" className={`${secondButton} burger min-[821px]:hidden`}>
          <i aria-hidden />
          <b className="in-[header:has(:popover-open)]:hidden">Open menu</b>
          <b className="hidden in-[header:has(:popover-open)]:inline">Close menu</b>
        </button>
        <ButtonLink href="/#contact" icon={Mail} className="max-[381px]:[&>svg]:hidden">
          Contact
        </ButtonLink>
        <div id="menu" popover="auto" className="site-menu gutter">
          <ul>
            {links.map(({ name, href }) => {
              const part = href.split("#")[1];
              return (
                <li key={href} className="border-b">
                  <Link href={href} className={`${menuLink} flex ${part ? "noscript:hidden" : ""}`}>
                    {name}
                  </Link>
                  {/* Without scripts only a new page closes the menu, so this address differs from the one it is on. */}
                  {part && (
                    <a href={`/?${part}#${part}`} className={`${menuLink} hidden noscript:flex`}>
                      {name}
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </nav>
    </header>
  );
}
