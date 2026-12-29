import { homeProjects, preparedAnswers } from "@/content/home";
import type { ProjectType } from "@/types/project.types";
import type { WorkExperienceType } from "@/types/work-experience.types";
import { Questions, Rooms, Speak, Tickets } from "./controls";

export const hasControls = (slug: string) => homeProjects.includes(slug);

/** What a visitor can do with the form of a project, on the homepage and in its case study. */
export function ProjectControls({ slug, projects, work }: { slug: string; projects: ProjectType[]; work: WorkExperienceType[] }) {
  if (slug === "immarsify") return <Rooms />;
  if (slug === "eventflow") return <Tickets />;
  if (slug === "ai-interview-analysis") return <Speak />;
  if (slug !== "ai-pdf-chatbot") return null;
  return (
    <>
      <h3>Try it on Kinesh</h3>
      <Questions answers={preparedAnswers(projects, work)} />
    </>
  );
}
