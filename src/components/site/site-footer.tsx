import Link from "next/link";

const pages = [
  { name: "Home", href: "/" },
  { name: "All projects", href: "/projects" },
  { name: "Full resume & education", href: "/resume" },
];

export function SiteFooter() {
  return (
    <footer className="gutter relative z-1 flex flex-wrap items-center gap-x-8 gap-y-2 border-t bg-paper py-6 text-base text-ink-soft max-[820px]:pb-24 print:hidden">
      <p>Kinesh Lohar, Mumbai</p>
      <ul className="flex flex-wrap gap-x-6">
        {pages.map((link) => (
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
