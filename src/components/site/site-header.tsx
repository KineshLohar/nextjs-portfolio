import Link from "next/link";

export const siteLinks = [
  { name: "Projects", href: "/projects" },
  { name: "Resume", href: "/resume" },
  { name: "Contact", href: "/#street-door" },
];

export function SiteHeader() {
  return (
    <header className="print:hidden">
      <a
        href="#main"
        className="absolute -top-20 left-4 z-10 bg-lit-window px-4 py-3 font-semibold text-night-sea focus:top-2"
      >
        Skip to content
      </a>
      <nav aria-label="Main" className="gutter flex h-18 items-center justify-between gap-3">
        <Link href="/" className="flex min-h-11 items-center font-bold whitespace-nowrap">
          Kinesh Lohar
        </Link>
        <ul className="flex gap-4 sm:gap-8">
          {siteLinks.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className="flex min-h-11 items-center underline-offset-8 hover:underline">
                {link.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
