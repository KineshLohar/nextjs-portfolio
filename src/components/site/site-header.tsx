import Link from "next/link";

import { ButtonLink, secondButton } from "./button-link";

const contact = { name: "Contact", href: "/#contact" };
const parts = [
  { name: "Projects", href: "/#immarsify" },
  { name: "Skills", href: "/#skills" },
  { name: "Resume & education", href: "/#experience" },
];

export function SiteHeader() {
  return (
    <header className="fixed inset-x-0 top-0 z-4 before:absolute before:inset-x-0 before:top-0 before:-bottom-7.5 before:-z-1 before:bg-linear-to-b before:from-[#141416e8] before:from-30% before:to-[#14141600] before:pointer-events-none print:hidden">
      <a href="#main" className="absolute -top-20 left-4 z-10 rounded-full bg-volt px-5 py-3 font-semibold text-on-volt focus:top-2">
        Skip to content
      </a>
      <nav aria-label="Main" className="gutter flex items-center gap-2 py-4.5 min-[821px]:gap-[clamp(14px,2.4vw,34px)]">
        <Link href="/" className="mr-auto flex min-h-11 items-center font-bold whitespace-nowrap [font-stretch:125%]">
          Kinesh Lohar
        </Link>
        <ul className="hidden gap-[clamp(14px,2.4vw,34px)] min-[821px]:flex">
          {parts.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className="flex min-h-11 items-center decoration-2 underline-offset-6 hover:underline">
                {link.name}
              </Link>
            </li>
          ))}
        </ul>
        {/* The browser opens and closes this menu, so it needs no JavaScript. */}
        <button type="button" popoverTarget="menu" className={`${secondButton} px-4.5 min-[821px]:hidden`}>
          Menu
        </button>
        {/* Stays in reach while the menu is open. In the menu it would need JavaScript to close it on the homepage. */}
        <ButtonLink href={contact.href} className="px-5.5 pt-0.75">
          {contact.name}
        </ButtonLink>
        <div id="menu" popover="auto" className="site-menu gutter">
          <ul>
            {parts.map((link) => (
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
