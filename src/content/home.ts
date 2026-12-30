import type { Place } from "@/lib/find-place";
import type { ProjectType } from "@/types/project.types";
import type { WorkExperienceType } from "@/types/work-experience.types";
import { filterTechs, skillName } from "./skills";

/** The projects with a form and a section of their own on the homepage. */
export const homeProjects = ["immarsify", "eventflow", "ai-pdf-chatbot", "ai-interview-analysis"];

export const lead = "Full-stack developer in Mumbai. This is how I imagine 2027: software that builds itself around you.";
export const about = [
  "From the screen people touch to the data behind it. So far I have built virtual tours where visitors can buy what they see, a dashboard and CRM where each role sees only what it should, online payments, and AI tools that read documents and interviews.",
  "I am at my best when a request is complicated and the result has to feel simple.",
];

export type Answer = { question: string; answer: string; page: string; href: string };

/** The first part of a sentence, as a quote. The whole sentence is on the page that the answer names. */
const quote = (text: string) => `“${text.split(",")[0].replace(/\.$/, "")}.”`;

/** Answers about Kinesh, put together from the texts of this site. A question without its text is left out. */
export function preparedAnswers(projects: ProjectType[], work: WorkExperienceType[]) {
  const withAi = projects.filter((project) => /\bAI\b/.test(`${project.title} ${project.summary}`));
  const role = withAi.find((project) => project.role)?.role;
  const job = work.find((item) => item.descriptions.some(({ text }) => /\bled\b/.test(text)));
  const lead = job?.descriptions.find(({ text }) => /\bled\b/.test(text))?.text;

  const answers: (Answer | false | undefined)[] = [
    {
      question: "What does Kinesh do?",
      answer: "He is a full-stack developer in Mumbai. He works on the whole stack, from the screen people touch to the data behind it.",
      page: "Home",
      href: "/",
    },
    withAi.length > 0 && {
      question: "Has he worked with AI?",
      answer: `Yes, in ${new Intl.ListFormat("en-GB").format(withAi.map((project) => project.title))}.${role ? ` About the first he says: ${quote(role)}` : ""}`,
      page: "Projects",
      href: "/projects",
    },
    job && !!lead && {
      question: "Can he lead a project?",
      answer: `From his work at ${job.company}: ${quote(lead)}`,
      page: "Resume",
      href: "/resume",
    },
  ];
  return answers.filter((answer) => !!answer);
}

/** Everywhere the command bar can lead to. */
export function placesToGo(projects: ProjectType[]): Place[] {
  return [
    ...projects.map((project) => ({
      href: homeProjects.includes(project.slug) ? `/#${project.slug}` : `/projects/${project.slug}`,
      name: project.title,
      details: [project.summary, project.role, project.problem, ...project.techs.map((tech) => skillName(tech.skill))].join(" "),
    })),
    { href: "/projects", name: "Projects", words: "work case study portfolio built all" },
    { href: "/resume", name: "Resume & education", words: "cv certificate degree college download print" },
    { href: "/#skills", name: "Skills", words: "stack tool technology database backend frontend" },
    { href: "/#experience", name: "Experience", words: "job career company history" },
    { href: "/#contact", name: "Contact", words: "hire email message talk hello write reach" },
    { href: "/#about", name: "About", words: "who kinesh" },
    { href: "/", name: "Home", words: "start top beginning" },
    ...filterTechs(projects).map((tech) => ({ href: `/projects?tech=${tech.slug}`, name: `${tech.name} projects` })),
  ];
}
