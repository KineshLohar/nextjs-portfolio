import type { ProjectType } from "@/types/project.types";
import type { SkillSectionType } from "@/types/skill.types";
import { slugify } from "@/lib/slugify";

/** Correct spellings for skill names as they are saved in the database. */
const names: Record<string, string> = {
  NextJs: "Next.js",
  "Node Js": "Node.js",
  "Express Js": "Express",
  NestJs: "NestJS",
  Typescript: "TypeScript",
  "RESTFUL API's": "REST APIs",
};

export const skillName = (saved: string) => names[saved] ?? saved;
export const skillSlug = (saved: string) => slugify(skillName(saved));

export const layers = [
  { id: "interface", name: "Interface", about: "What people see and touch." },
  { id: "api", name: "API", about: "The rules, and who is allowed to do what." },
  { id: "services", name: "AI and services", about: "The models and outside systems a product depends on." },
  { id: "data", name: "Data", about: "Where everything is kept and counted." },
  { id: "deployment", name: "Deployment", about: "How it is packaged, checked and shipped." },
] as const;

export type LayerId = (typeof layers)[number]["id"];

const layerOfSkill: Record<string, LayerId> = {
  MongoDB: "data",
  Mongoose: "data",
  PostgreSQL: "data",
  Prisma: "data",
  Drizzle: "data",
  "Apache Kafka": "services",
  Postman: "api",
};
const layerOfType: Record<string, LayerId> = {
  Frontend: "interface",
  Backend: "api",
  Tools: "deployment",
};

/** Services named in the project descriptions that are not saved as skills, with the projects that used them. */
const services: Record<string, string[]> = {
  Razorpay: ["immarsify"],
  OpenAI: ["ai-pdf-chatbot"],
  LlamaParse: ["ai-pdf-chatbot"],
  Weaviate: ["ai-pdf-chatbot"],
  Clerk: ["project-management", "discord-clone"],
  LiveKit: ["discord-clone"],
};
/** Projects that used a skill although it is missing from their saved tech list. */
const alsoUsedIn: Record<string, string[]> = {
  "Apache Kafka": ["eventflow"],
  Docker: ["eventflow", "ai-interview-analysis"],
  TypeScript: ["project-management", "nike-storefront"],
  Prisma: ["discord-clone"],
  Drizzle: ["nike-storefront"],
};

export function groupSkills(sections: SkillSectionType[], projects: ProjectType[]) {
  const usedIn = (saved: string) =>
    projects.filter(
      (project) =>
        project.techs.some((tech) => tech.skill === saved) ||
        alsoUsedIn[skillName(saved)]?.includes(project.slug)
    );

  const tools = sections.flatMap((section) =>
    section.skills.map((skill) => ({
      name: skillName(skill.skill),
      layer: layerOfSkill[skill.skill] ?? layerOfType[section.type] ?? "deployment",
      projects: usedIn(skill.skill),
    }))
  );
  const extra = Object.entries(services).map(([name, slugs]) => ({
    name,
    layer: "services" as LayerId,
    projects: projects.filter((project) => slugs.includes(project.slug)),
  }));

  return layers.map((layer) => ({
    ...layer,
    tools: [...tools, ...extra]
      .filter((tool) => tool.layer === layer.id)
      .sort((a, b) => b.projects.length - a.projects.length),
  }));
}

/** Technologies worth filtering by: used in at least two projects, and not in nearly all of them. */
export function filterTechs(projects: ProjectType[]) {
  const counts = new Map<string, number>();
  for (const project of projects)
    for (const tech of project.techs) counts.set(tech.skill, (counts.get(tech.skill) ?? 0) + 1);

  return [...counts]
    .filter(([skill, count]) => count >= 2 && !["Git", "RESTFUL API's", "Mongoose"].includes(skill))
    .sort((a, b) => b[1] - a[1])
    .map(([skill]) => ({ name: skillName(skill), slug: skillSlug(skill) }));
}
