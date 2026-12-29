import { domain, socialLinks } from "@/constants/constants";
import { descriptionLines, monthSpan, yearSpan } from "@/lib/format";
import type { EducationCertificationsData } from "@/types/education-certification.types";
import type { ProjectType } from "@/types/project.types";
import type { SkillSectionType } from "@/types/skill.types";
import type { WorkExperienceType } from "@/types/work-experience.types";
import { kindNames, projectLinks } from "@/components/site/project-links";
import { about, lead } from "./home";
import { groupSkills, skillName } from "./skills";

/** Everything that the public pages show. */
export type Site = {
  projects: ProjectType[];
  work: WorkExperienceType[];
  skills: SkillSectionType[];
  education: EducationCertificationsData | null;
  resume?: string;
};

export const certificatesOf = (education: EducationCertificationsData | null) =>
  education
    ? [
        ...education.onlineCertificates,
        ...education.professionalCertificates,
        ...education.institutionalCertificates,
        ...education.otherCertificates,
      ]
    : [];

/** Every public page, as an address without its first slash. The homepage is "index". */
export const pagesOf = ({ projects }: Pick<Site, "projects">) => ["index", "projects", ...projects.map(({ slug }) => `projects/${slug}`), "resume"];
export const addressOf = (page: string) => (page === "index" ? domain : `${domain}/${page}`);

type Line = string | false | null | undefined;
const join = (...parts: Line[]) => parts.filter(Boolean).join("\n\n");
const list = (items: Line[]) => items.filter(Boolean).map((item) => `- ${item}`).join("\n");
const link = (name: string, href: string) => `[${name}](${href})`;
const facts = (project: ProjectType) => [project.kind && kindNames[project.kind], project.year].filter(Boolean).join(", ");
const summary = (project: ProjectType) => project.summary ?? project.description;

const jobs = (work: WorkExperienceType[], details: boolean) =>
  work.map((job) =>
    join(
      `### ${job.role}, ${job.company}`,
      `${job.location}, ${monthSpan(job.startDate, job.currentlyWorking ? null : job.endDate)}`,
      details && list(job.descriptions.map(({ text }) => text)),
    ),
  );
/** Only the tools that a project used have a place on the homepage. The resume lists all of them. */
const skills = (site: Site, all: boolean) =>
  list(
    groupSkills(site.skills, site.projects).map(({ name, about, tools }) => {
      const shown = tools.filter((tool) => all || tool.projects.length > 0).map((tool) => tool.name);
      return `${name}: ${all ? "" : `${about} `}${shown.join(", ")}`;
    }),
  );
const contact = () => join("## Contact", `Write with the form at ${domain}/#contact, or use one of these:`, list(socialLinks.map(({ name, href }) => link(name, href))));

function home(site: Site) {
  const degree = site.education?.education[0];
  return join(
    "# Kinesh Lohar",
    lead,
    "## I work on the whole stack",
    ...about,
    "## Projects",
    list(site.projects.map((project) => `${link(project.title, `${domain}/projects/${project.slug}`)}: ${summary(project)}`)),
    "## How I build a product",
    skills(site, false),
    "## How I got here",
    ...jobs(site.work, false),
    degree && join(`### ${degree.title}`, yearSpan(degree.startDate, degree.endDate), descriptionLines(degree.description).join(". ")),
    `The full history is in the ${link("resume", `${domain}/resume`)}.`,
    contact(),
  );
}

function allProjects({ projects }: Site) {
  const part = (title: string, some: ProjectType[]) =>
    some.length > 0 && join(`## ${title}`, ...some.map((project) => join(`### ${link(project.title, `${domain}/projects/${project.slug}`)}`, summary(project), facts(project))));
  return join(
    "# Projects",
    "Client work and products of my own come first. The builds I made to learn a tool are listed after them.",
    part("Client and original work", projects.filter(({ kind }) => kind !== "practice")),
    part("Practice builds", projects.filter(({ kind }) => kind === "practice")),
  );
}

function caseStudy(project: ProjectType) {
  const part = (title: string, text: Line) => text && `## ${title}\n\n${text}`;
  return join(
    `# ${project.title}`,
    summary(project),
    facts(project),
    list(projectLinks(project).map(({ name, href }) => link(name, href))),
    part("The problem", project.problem),
    part("My role", project.role),
    part("Key decisions", list(project.decisions ?? [])),
    part("The result", project.result),
    part("Built with", project.techs.map((tech) => skillName(tech.skill)).join(", ")),
  );
}

function resume(site: Site) {
  const { education } = site;
  return join(
    "# Resume & education",
    "Kinesh Lohar, full-stack developer in Mumbai",
    site.resume && link("Resume as a PDF", site.resume),
    "## Work",
    ...jobs(site.work, true),
    "## Projects",
    ...site.projects.filter(({ featured }) => featured).map((project) => join(`### ${link(project.title, `${domain}/projects/${project.slug}`)}`, summary(project), project.role)),
    "## Skills",
    skills(site, true),
    education && "## Education",
    ...(education?.education ?? []).map((item) => join(`### ${item.title}`, yearSpan(item.startDate, item.endDate), list(descriptionLines(item.description)))),
    education && "## Certificates and tests",
    list([...(education?.achievements ?? []), ...certificatesOf(education)].map((item) => `${item.link ? link(item.title, item.link) : item.title}: ${item.description.trim()}`)),
  );
}

/** One page as Markdown, with the same words as its HTML. Undefined when there is no such page. */
export function markdownOf(page: string, site: Site) {
  const project = site.projects.find(({ slug }) => page === `projects/${slug}`);
  const text = page === "index" ? home(site) : page === "projects" ? allProjects(site) : page === "resume" ? resume(site) : project && caseStudy(project);
  return text && `${text}\n\nPage: ${addressOf(page)}\n`;
}

/** What an AI model should read first: https://llmstxt.org */
export function llms(site: Site) {
  const entry = (page: string, name: string, about: string) => `${link(name, `${domain}/${page}.md`)}: ${about}`;
  return `${join(
    "# Kinesh Lohar",
    "> Full-stack developer in Mumbai. This is his portfolio: projects, skills, work, education and contact details.",
    `Every page is also there as Markdown, at the same address with .md at the end. All of them together are in ${link("llms-full.txt", `${domain}/llms-full.txt`)}.`,
    "## Pages",
    list([
      entry("index", "Home", "who he is, what he builds and how to reach him"),
      entry("projects", "Projects", "all projects, client and original work first"),
      entry("resume", "Resume & education", "work, skills, degrees and certificates"),
    ]),
    "## Projects",
    list(site.projects.map((project) => entry(`projects/${project.slug}`, project.title, summary(project)))),
    contact(),
  )}\n`;
}
export const llmsFull = (site: Site) => pagesOf(site).map((page) => markdownOf(page, site)).join("\n---\n\n");
