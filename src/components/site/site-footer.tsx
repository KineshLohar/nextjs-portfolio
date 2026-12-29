import Link from "next/link";
import { Suspense } from "react";

import { pagesOf } from "@/content/site";
import { getProjects } from "@/lib/data/project";
import { links } from "./links";
import { ReadAsAI } from "./read-as-ai";

export async function SiteFooter() {
  const pages = pagesOf({ projects: (await getProjects()).data ?? [] });
  return (
    <footer className="gutter relative z-1 flex flex-wrap items-center gap-x-8 gap-y-2 border-t bg-paper py-6 text-base text-ink-soft max-[1240px]:pb-24 print:hidden">
      <p>Kinesh Lohar, Mumbai</p>
      <ul className="flex flex-wrap gap-x-6">
        {[{ name: "Home", href: "/" }, ...links].map((link) => (
          <li key={link.href}>
            <Link href={link.href} className="flex min-h-11 items-center draw-line">
              {link.name}
            </Link>
          </li>
        ))}
        <li>
          {/* The address of a missing page is only known when somebody asks for it. */}
          <Suspense>
            <ReadAsAI pages={pages} />
          </Suspense>
        </li>
      </ul>
    </footer>
  );
}
