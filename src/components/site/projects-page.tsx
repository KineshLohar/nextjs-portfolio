import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { filterTechs, skillSlug } from "@/content/skills";
import { getProjects } from "@/lib/data/project";
import type { ProjectType } from "@/types/project.types";
import { Follow } from "./follow";
import { kindNames } from "./project-links";
import { ProjectList } from "./project-list";
import { ProjectPicture } from "./project-picture";

function MainProject({ project, eager }: { project: ProjectType; eager: boolean }) {
  return (
    <article data-item={project.slug} data-name={project.title} className="border-t py-10">
      <h3 className="display text-item">
        <Link href={`/projects/${project.slug}`} className="draw-line">
          {project.title}
        </Link>
      </h3>
      <p className="mt-3 max-w-[60ch]">{project.summary ?? project.description}</p>
      <p className="mt-2 text-base text-ink-soft">
        {[project.kind && kindNames[project.kind], project.year].filter(Boolean).join(", ")}
      </p>
      <Link href={`/projects/${project.slug}`} className="icon-link prose-link mt-1 mb-4 min-h-11 font-semibold">
        Read the case study<span className="sr-only"> for {project.title}</span>
        <ArrowRight aria-hidden />
      </Link>
      <ProjectPicture project={project} sizes="(min-width: 821px) 40rem, 92vw" eager={eager} link />
    </article>
  );
}

function PracticeBuild({ project }: { project: ProjectType }) {
  return (
    <article data-item={project.slug} data-name={project.title} className="grid items-start gap-x-6 gap-y-3 border-t py-6 sm:grid-cols-[11rem_1fr]">
      <ProjectPicture project={project} sizes="(min-width: 640px) 11rem, 92vw" link />
      <div>
        <h3 className="text-xl font-bold">
          <Link href={`/projects/${project.slug}`} className="prose-link inline-flex min-h-11 items-center">
            {project.title}
          </Link>
        </h3>
        <p className="max-w-[60ch] text-base text-ink-soft">{project.summary ?? project.description}</p>
      </div>
    </article>
  );
}

/** Every project, or only those that use one technology. The ring beside the list has a panel for each one that is shown. */
export async function ProjectsPage({ tech }: { tech?: string }) {
  const response = await getProjects();
  if (!response.success) return null;

  const entries = (practice: boolean) =>
    response.data
      .filter((project) => (project.kind === "practice") === practice)
      .map((project, i) => ({
        slug: project.slug,
        techs: project.techs.map((item) => skillSlug(item.skill)),
        card: practice ? <PracticeBuild project={project} /> : <MainProject project={project} eager={i === 0} />,
      }));

  return (
    <div className="gutter" data-film="projects">
      <section data-scene="list" className="room">
        <div className="sheet pb-20 min-[821px]:pt-10">
          <ProjectList tech={tech} techs={filterTechs(response.data)} main={entries(false)} practice={entries(true)} />
        </div>
      </section>
      <Follow />
    </div>
  );
}
