import Link from "next/link";

import { getProjects } from "@/lib/data/project";
import { cn } from "@/lib/utils";
import type { ProjectType } from "@/types/project.types";
import { ButtonLink } from "../button-link";
import { ProjectPicture } from "../project-picture";

/** The picture sits on the left and right in turn. */
function FeaturedProject({ project, flipped }: { project: ProjectType; flipped: boolean }) {
  // The diagram needs more room than a screenshot to stay readable.
  const wide = project.slug === "eventflow";
  return (
    <article
      className={cn(
        "grid items-center gap-x-14 gap-y-6",
        flipped
          ? wide ? "xl:grid-cols-[1fr_1.4fr]" : "lg:grid-cols-[1fr_1.4fr]"
          : wide ? "xl:grid-cols-[1.7fr_1fr]" : "lg:grid-cols-[1.7fr_1fr]"
      )}
    >
      <div className={cn(flipped && (wide ? "xl:order-last" : "lg:order-last"))}>
        <ProjectPicture project={project} sizes="(min-width: 1024px) 58vw, 92vw" link />
      </div>
      <div className="max-w-[60ch]">
        <h3 className="display text-item">{project.title}</h3>
        <div className="mt-4 space-y-3">
          <p>{project.summary ?? project.description}</p>
          {project.role && <p className="text-ink-soft">{project.role}</p>}
          <Link href={`/projects/${project.slug}`} className="prose-link inline-flex min-h-11 items-center font-semibold">
            Read the case study<span className="sr-only"> for {project.title}</span>
          </Link>
        </div>
      </div>
    </article>
  );
}

export async function Projects() {
  const response = await getProjects();
  if (!response.success) return null;

  return (
    <section id="projects" aria-labelledby="projects-title" className="gutter py-16 lg:py-28">
      <h2 id="projects-title" className="display max-w-[16ch] text-section">
        Projects worth a closer look
      </h2>
      <div className="mt-10 space-y-20 lg:mt-20 lg:space-y-36">
        {response.data
          .filter((project) => project.featured)
          .map((project, i) => (
            <FeaturedProject key={project._id} project={project} flipped={i % 2 === 1} />
          ))}
      </div>
      <ButtonLink href="/projects" second className="mt-16 lg:mt-24">
        See all {response.data.length} projects
      </ButtonLink>
    </section>
  );
}
