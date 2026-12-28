import { getImageProps } from "next/image";
import Link from "next/link";

import { getProjects } from "@/lib/data/project";
import type { ProjectType } from "@/types/project.types";
import { ButtonLink } from "../button-link";
import { ProjectPicture } from "../project-picture";

/** The live scene shows the screenshot on a cartridge. It comes from this site, so that WebGL may use it. */
const screenshot = ({ image }: ProjectType) => image && getImageProps({ src: image, alt: "", width: 640, height: 307 }).props.src;

function FeaturedProject({ project }: { project: ProjectType }) {
  return (
    <article>
      <h3 className="display text-item">{project.title}</h3>
      <div className="mt-4 max-w-[60ch] space-y-3">
        <p>{project.summary ?? project.description}</p>
        {project.role && <p className="text-ink-soft">{project.role}</p>}
        <Link href={`/projects/${project.slug}`} className="prose-link inline-flex min-h-11 items-center font-semibold">
          Read the case study<span className="sr-only"> for {project.title}</span>
        </Link>
      </div>
    </article>
  );
}

export async function Projects() {
  const response = await getProjects();
  if (!response.success) return null;
  const featured = response.data.filter((project) => project.featured);

  return (
    <section id="projects" aria-labelledby="projects-title">
      {featured.map((project, i) => (
        <div key={project._id} className="chapter">
          <div
            data-beat="project"
            data-slug={project.slug}
            data-title={project.title}
            data-picture-src={screenshot(project)}
            className="beat"
          >
            {i === 0 && (
              <h2 id="projects-title" className="display mb-10 max-w-[16ch] text-section lg:mb-14">
                Projects worth a closer look
              </h2>
            )}
            <FeaturedProject project={project} />
            {i === featured.length - 1 && (
              <ButtonLink href="/projects" second className="mt-10">
                See all {response.data.length} projects
              </ButtonLink>
            )}
          </div>
          <ProjectPicture project={project} sizes="(min-width: 1024px) 45vw, 92vw" link className="live:hidden" />
        </div>
      ))}
    </section>
  );
}
