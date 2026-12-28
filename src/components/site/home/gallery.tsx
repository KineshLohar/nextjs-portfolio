import Link from "next/link";

import { getProjects } from "@/lib/data/project";
import { cn } from "@/lib/utils";
import type { ProjectType } from "@/types/project.types";
import { ButtonLink } from "../button-link";
import { ProjectPicture } from "../project-picture";

/** Each picture hangs differently. More than four projects start again from the second. */
const hangings = [
  { row: "", picture: "", text: "lg:grid lg:grid-cols-[1fr_1.4fr] lg:gap-16", sizes: "92vw" },
  { row: "xl:grid-cols-[1fr_1.7fr]", picture: "xl:order-last", text: "", sizes: "(min-width: 1280px) 58vw, 92vw" },
  { row: "lg:grid-cols-[1.5fr_1fr] lg:pr-[6vw]", picture: "lg:-ml-[2vw]", text: "", sizes: "(min-width: 1024px) 52vw, 92vw" },
  { row: "lg:grid-cols-[1.3fr_1fr] lg:pl-[10vw]", picture: "lg:order-last", text: "", sizes: "(min-width: 640px) 32rem, 92vw" },
];

function Exhibit({ project, index }: { project: ProjectType; index: number }) {
  const hanging = hangings[index < 4 ? index : 1 + ((index - 1) % 3)];

  return (
    <article className={cn("grid items-center gap-x-14 gap-y-6", hanging.row)}>
      <div className={hanging.picture}>
        <ProjectPicture project={project} sizes={hanging.sizes} />
      </div>
      <div className={hanging.text}>
        <h3 className="display text-item">{project.title}</h3>
        <div className={cn("max-w-[60ch] space-y-3", index > 0 && "mt-4", index === 0 && "max-lg:mt-4")}>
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
    <section id="gallery" aria-labelledby="gallery-title" className="gutter py-16 lg:py-28">
      <h2 id="gallery-title" className="display text-section max-w-[16ch]">
        Projects worth a closer look
      </h2>
      <div className="mt-10 space-y-20 lg:mt-16 lg:space-y-36">
        {projects.map((project, i) => (
          <Exhibit key={project._id} project={project} index={i} />
        ))}
      </div>
      <ButtonLink href="/projects" second className="mt-16">
        See all {response.data.length} projects
      </ButtonLink>
    </section>
  );
}
