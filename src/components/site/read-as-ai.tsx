"use client";

import { usePathname } from "next/navigation";

/** The open page as plain text, the way an AI model reads it. A filtered list has the text of the whole list, and a missing page that of the homepage. */
export function ReadAsAI({ pages }: { pages: string[] }) {
  const page = usePathname().slice(1).replace(/^projects\/tech\/.+/, "projects");
  return (
    <a href={`/${pages.includes(page) ? page : "index"}.txt`} className="flex min-h-11 items-center draw-line">
      Read as an AI
    </a>
  );
}
