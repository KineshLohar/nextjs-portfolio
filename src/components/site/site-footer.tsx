import Link from "next/link";

import { siteLinks } from "./site-header";

export function SiteFooter() {
  return (
    <footer className="gutter flex flex-wrap items-center justify-between gap-x-8 gap-y-2 border-t bg-night-sea py-6 text-base text-sea-mist print:hidden">
      <p>Kinesh Lohar, Mumbai</p>
      <ul className="flex flex-wrap gap-x-6">
        {siteLinks.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className="flex min-h-11 items-center underline-offset-4 hover:underline">
              {link.name}
            </Link>
          </li>
        ))}
      </ul>
    </footer>
  );
}
