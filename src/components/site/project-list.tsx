"use client";

import { useLayoutEffect, useState } from "react";

import { cn } from "@/lib/utils";

type Entry = { slug: string; techs: string[]; card: React.ReactNode };
type Tech = { name: string; slug: string };

/** The projects and their filters. Without JavaScript every filter is a page of its own. */
export function ProjectList({ tech, techs, main, practice }: { tech?: string; techs: Tech[]; main: Entry[]; practice: Entry[] }) {
  const [chosen, setChosen] = useState(tech);
  const current = techs.find((item) => item.slug === chosen);
  const fits = (entry: Entry) => !current || entry.techs.includes(current.slug);
  const title = current ? `Projects with ${current.name}` : "Projects";
  const count = [...main, ...practice].filter(fits).length;

  useLayoutEffect(() => {
    const read = () => {
      if (location.pathname === "/projects") setChosen(new URLSearchParams(location.search).get("tech") ?? undefined);
    };
    read();
    addEventListener("popstate", read);
    return () => removeEventListener("popstate", read);
  }, []);

  useLayoutEffect(() => {
    document.title = `${title} | Kinesh Lohar`;
  }, [title]);

  const filter = (event: React.MouseEvent<HTMLAnchorElement>, item: Partial<Tech>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (item.slug === current?.slug) return;
    history.pushState(null, "", event.currentTarget.href);
    setChosen(item.slug);
  };

  return (
    <>
      {/* A new element for a new title, because scroll.ts may have split the old one into letters. */}
      <h1 key={title} className="display text-page">
        {title}
      </h1>
      <p className="mt-5 max-w-[60ch]">
        Client work and products of my own come first. The builds I made to learn a tool are listed after them.
      </p>

      <nav aria-label="Filter projects by technology" className="mt-8">
        <ul className="flex flex-wrap gap-2">
          {[{ name: "All", slug: undefined }, ...techs].map((item) => {
            const active = item.slug === current?.slug;
            return (
              <li key={item.name}>
                <a
                  href={item.slug ? `/projects?tech=${item.slug}` : "/projects"}
                  onClick={(event) => filter(event, item)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 items-center rounded-full px-4.5 pt-0.5 text-base font-medium transition-colors",
                    active ? "bg-ink text-on-volt" : "bg-glass/85 hover:bg-[#45454b]",
                  )}
                >
                  {item.name}
                </a>
              </li>
            );
          })}
        </ul>
        <p role="status" className="sr-only">
          {count} projects
        </p>
      </nav>

      <section aria-labelledby="main-projects" hidden={!main.some(fits)} className="mt-14">
        <h2 id="main-projects" className="display text-item mb-2">
          Client and original work
        </h2>
        {main.map((entry) => (
          <div key={entry.slug} hidden={!fits(entry)}>
            {entry.card}
          </div>
        ))}
      </section>

      <section aria-labelledby="practice-builds" hidden={!practice.some(fits)} className="mt-14">
        <h2 id="practice-builds" className="display text-item">
          Practice builds
        </h2>
        <p className="mt-4 mb-8 max-w-[60ch]">
          Copies of products you may know, made to learn how they work. They have no link to the brands.
        </p>
        {practice.map((entry) => (
          <div key={entry.slug} hidden={!fits(entry)}>
            {entry.card}
          </div>
        ))}
      </section>
    </>
  );
}
