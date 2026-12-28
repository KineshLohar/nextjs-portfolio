import Link from "next/link";

import { filterTechs, skillSlug } from "@/content/skills";
import { getProjects } from "@/lib/data/project";
import { cn } from "@/lib/utils";
import type { ProjectType } from "@/types/project.types";
import { kindNames } from "./project-links";
import { ProjectPicture } from "./project-picture";

function MainProject({ project, eager }: { project: ProjectType; eager: boolean }) {
  return (
    <article
      className={cn(
        "grid items-center gap-x-12 gap-y-5 border-t py-10 lg:py-14",
        // The diagram needs more room than a screenshot to stay readable.
        project.slug === "eventflow" ? "xl:grid-cols-[1.3fr_1fr]" : "lg:grid-cols-[1.3fr_1fr]"
      )}
    >
      <ProjectPicture project={project} sizes="(min-width: 1024px) 52vw, 92vw" eager={eager} link />
      <div>
        <h3 className="display text-item">
          <Link href={`/projects/${project.slug}`} className="hover:text-lit-window">
            {project.title}
          </Link>
        </h3>
        <p className="mt-4 max-w-[60ch]">{project.summary ?? project.description}</p>
        <p className="mt-3 text-base text-sea-mist">
          {[project.kind && kindNames[project.kind], project.year].filter(Boolean).join(", ")}
        </p>
        <Link href={`/projects/${project.slug}`} className="prose-link mt-2 inline-flex min-h-11 items-center font-semibold">
          Read the case study<span className="sr-only"> for {project.title}</span>
        </Link>
      </div>
    </article>
  );
}

function PracticeBuild({ project }: { project: ProjectType }) {
  return (
    <li className="grid items-start gap-x-6 gap-y-3 border-t py-6 sm:grid-cols-[12rem_1fr]">
      <ProjectPicture project={project} sizes="(min-width: 640px) 12rem, 92vw" link className="rounded-tr-3xl" />
      <div>
        <h3 className="text-xl font-bold">
          <Link href={`/projects/${project.slug}`} className="prose-link inline-flex min-h-11 items-center">
            {project.title}
          </Link>
        </h3>
        <p className="max-w-[60ch] text-base text-sea-mist">{project.summary ?? project.description}</p>
      </div>
    </li>
  );
}

/** Every project, or only those that use one technology. */
export async function ProjectsPage({ tech }: { tech?: string }) {
  const response = await getProjects();
  if (!response.success) return null;

  const techs = filterTechs(response.data);
  const current = techs.find((item) => item.slug === tech);

  const shown = current
    ? response.data.filter((project) => project.techs.some((item) => skillSlug(item.skill) === tech))
    : response.data;
  const main = shown.filter((project) => project.kind !== "practice");
  const practice = shown.filter((project) => project.kind === "practice");
  const filters = [{ name: "All", slug: undefined }, ...techs];

  return (
    <div className="gutter pt-8 pb-20 lg:pt-16">
      <h1 className="display text-page">{current ? `Projects with ${current.name}` : "Projects"}</h1>
      <p className="mt-5 max-w-[60ch]">
        Client work and products of my own come first. The builds I made to learn a tool are listed after them.
      </p>

      <nav aria-label="Filter projects by technology" className="mt-8">
        <ul className="flex flex-wrap gap-2">
          {filters.map((item) => {
            const active = item.slug === current?.slug;
            return (
              <li key={item.name}>
                {/* A plain link: the client router would keep the old list, because only the query changes. */}
                <a
                  href={item.slug ? `/projects?tech=${item.slug}` : "/projects"}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 items-center rounded-l-sm rounded-r-full border py-1 pr-5 pl-3 text-base",
                    active ? "border-lit-window bg-lit-window font-semibold text-night-sea" : "border-input hover:border-lit-window"
                  )}
                >
                  {item.name}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>

      {main.length > 0 && (
        <section aria-labelledby="main-projects" className="mt-14">
          <h2 id="main-projects" className="display text-section mb-10">
            Client and original work
          </h2>
          {main.map((project, i) => (
            <MainProject key={project._id} project={project} eager={i === 0} />
          ))}
        </section>
      )}

      {practice.length > 0 && (
        <section aria-labelledby="practice-builds" className="mt-14 max-w-4xl">
          <h2 id="practice-builds" className="display text-section">
            Practice builds
          </h2>
          <p className="mt-4 mb-8 max-w-[60ch]">
            Copies of products you may know, made to learn how they work. They have no link to the brands.
          </p>
          <ul>
            {practice.map((project) => (
              <PracticeBuild key={project._id} project={project} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
