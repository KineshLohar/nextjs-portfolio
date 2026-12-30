import { ArrowUpRight, CodeXml, type LucideIcon } from "lucide-react";

import { domain } from "@/constants/constants";
import type { ProjectType } from "@/types/project.types";

/** Saved links that open a sign-in screen, and the public page to show instead. */
const publicLinks: Record<string, string> = {
  "https://app.immarsify.com/#/auth/sign-in": "https://www.immarsify.com/",
};

export const kindNames = { client: "Client work", original: "Original work", practice: "Practice build" };

/** Where to see a project, with a label that says what is behind the link. */
export function projectLinks({ demoLink, repoLink }: ProjectType) {
  const links: { name: string; href: string; icon: LucideIcon }[] = [];
  if (demoLink && !demoLink.startsWith(domain)) {
    links.push({ name: demoLink.includes("linkedin.com") ? "See the post on LinkedIn" : "Visit the live site", href: publicLinks[demoLink] ?? demoLink, icon: ArrowUpRight });
  }
  if (repoLink) links.push({ name: "Read the code on GitHub", href: repoLink, icon: CodeXml });
  return links;
}
