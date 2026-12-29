import Link from "next/link";

import { links } from "./links";

export function SiteFooter() {
  return (
    <footer className="gutter relative z-1 flex flex-wrap items-center gap-x-8 gap-y-2 border-t bg-paper py-6 text-base text-ink-soft max-[820px]:pb-24 print:hidden">
      <p>Kinesh Lohar, Mumbai</p>
      <ul className="flex flex-wrap gap-x-6">
        {[{ name: "Home", href: "/" }, ...links].map((link) => (
          <li key={link.href}>
            <Link href={link.href} className="flex min-h-11 items-center draw-line">
              {link.name}
            </Link>
          </li>
        ))}
      </ul>
    </footer>
  );
}
