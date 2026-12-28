import Link from "next/link";

import { getProjects } from "@/lib/data/project";
import { cn } from "@/lib/utils";
import type { ProjectType } from "@/types/project.types";
import { ButtonLink } from "../button-link";
import { ProjectPicture } from "../project-picture";
import { SceneSlot } from "../scene-slot";

/** Pictures hang on the left and right in turn, each in its own size, with a doorway on the other side. */
const hangings = [
  { row: "lg:grid-cols-[2fr_1fr]", sizes: "(min-width: 1024px) 62vw, 92vw" },
  { row: "lg:grid-cols-[1fr_1.55fr]", sizes: "(min-width: 1024px) 56vw, 92vw" },
  { row: "lg:grid-cols-[1.35fr_1fr]", sizes: "(min-width: 1024px) 52vw, 92vw" },
  { row: "lg:grid-cols-[1fr_1.15fr]", sizes: "(min-width: 640px) 32rem, 92vw" },
];

function Exhibit({ project, index }: { project: ProjectType; index: number }) {
  const hanging = hangings[index % hangings.length];

  return (
    <article className={cn("lg:grid", hanging.row)}>
      <SceneSlot stop="gallery" index={index} project={project.slug} className={cn("h-44 sm:h-60 lg:h-full", index % 2 === 0 && "lg:order-last")} />
      <div className="gutter lg:py-10">
        <ProjectPicture project={project} sizes={hanging.sizes} link />
        <h3 className="display mt-6 text-item">{project.title}</h3>
        <div className="mt-4 max-w-[60ch] space-y-3">
          <p>{project.summary ?? project.description}</p>
          {project.role && <p className="text-sea-mist">{project.role}</p>}
          <Link href={`/projects/${project.slug}`} className="prose-link inline-flex min-h-11 items-center font-semibold">
            Read the case study<span className="sr-only"> for {project.title}</span>
          </Link>
        </div>
      </div>
    </article>
  );
}

export async function Gallery() {
  const response = await getProjects();
  if (!response.success) return null;
  const projects = response.data.filter((project) => project.featured);

  return (
    <section id="gallery" aria-labelledby="gallery-title" className="py-16 lg:py-28">
      <h2 id="gallery-title" className="gutter display text-section">
        <span className="block max-w-[16ch]">Projects worth a closer look</span>
      </h2>
      <div className="mt-6 space-y-14 lg:mt-16 lg:space-y-40">
        {projects.map((project, i) => (
          <Exhibit key={project._id} project={project} index={i} />
        ))}
      </div>
      {/* On large screens, away from the last doorway. */}
      <div className={cn("gutter mt-16", projects.length % 2 === 0 && "lg:text-right")}>
        <ButtonLink href="/projects" second>
          See all {response.data.length} projects
        </ButtonLink>
      </div>
    </section>
  );
}
