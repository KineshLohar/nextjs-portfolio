import type { Metadata } from "next";
import Link from "next/link";

import { MissingPage } from "@/components/site/missing-page";
import { kindNames, projectLinks } from "@/components/site/project-links";
import { ProjectPicture } from "@/components/site/project-picture";
import { skillName } from "@/content/skills";
import { getProjects } from "@/lib/data/project";

// Built ahead of time, so an unknown address answers 404 instead of an empty page.
export const ensureStatic = "navigation";

type Props = { params: Promise<{ slug: string }> };

async function getProject(slug: string) {
  const response = await getProjects();
  const projects = response.success ? response.data : [];
  const index = projects.findIndex((project) => project.slug === slug);
  if (index < 0) return null;
  return { project: projects[index], next: projects[(index + 1) % projects.length] };
}

export async function generateStaticParams() {
  const response = await getProjects();
  return response.success ? response.data.map(({ slug }) => ({ slug })) : [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await getProject((await params).slug);
  if (!found) return { title: "Page not found" };

  const { project } = found;
  return {
    title: project.title,
    description: project.summary ?? project.description.slice(0, 160),
    alternates: { canonical: `/projects/${project.slug}` },
  };
}

function Part({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t py-8 lg:grid lg:grid-cols-[14rem_1fr] lg:gap-10 lg:py-10">
      <h2 className="text-2xl font-bold">{title}</h2>
      <div className="mt-3 max-w-[65ch] lg:mt-0">{children}</div>
    </section>
  );
}

export default async function CaseStudy({ params }: Props) {
  const found = await getProject((await params).slug);
  if (!found) return <MissingPage />;

  const { project, next } = found;
  const links = projectLinks(project);
  const picture = project.slug === "eventflow" || project.image;

  return (
    <article className="gutter pt-8 pb-20 lg:pt-16">
      <h1 className="display text-page max-w-[18ch]">{project.title}</h1>
      <p className="mt-6 max-w-[48ch] text-[clamp(1.25rem,1.1rem+0.5vw,1.5rem)] leading-snug">
        {project.summary ?? project.description}
      </p>
      <p className="mt-4 text-base text-sea-mist">
        {[project.kind && kindNames[project.kind], project.year].filter(Boolean).join(", ")}
      </p>
      {links.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-x-8">
          {links.map((link) => (
            <li key={link.href}>
              <a href={link.href} className="prose-link flex min-h-11 items-center font-semibold">
                {link.name}
              </a>
            </li>
          ))}
        </ul>
      )}

      {picture && (
        <figure className="mt-8 max-w-6xl">
          <ProjectPicture project={project} sizes="(min-width: 1280px) 72rem, 92vw" eager />
          {project.slug === "eventflow" && (
            <figcaption className="mt-3 max-w-[65ch] text-base text-sea-mist">
              How a request travels through EventFlow, drawn from the public repository.
            </figcaption>
          )}
        </figure>
      )}

      <div className="mt-12 max-w-6xl lg:mt-16">
        {project.problem && <Part title="The problem">{project.problem}</Part>}
        {project.role && <Part title="My role">{project.role}</Part>}
        {!!project.decisions?.length && (
          <Part title="Key decisions">
            <ul className="space-y-4">
              {project.decisions.map((decision) => (
                <li key={decision} className="border-l-2 border-pista pl-4">
                  {decision}
                </li>
              ))}
            </ul>
          </Part>
        )}
        {project.result && <Part title="The result">{project.result}</Part>}
        {project.techs.length > 0 && (
          <Part title="Built with">{project.techs.map((tech) => skillName(tech.skill)).join(", ")}</Part>
        )}
      </div>

      <nav aria-label="Next project" className="mt-10 rounded-tr-[4rem] bg-wet-stone p-6 lg:p-10">
        <p className="text-sea-mist">Next project</p>
        <Link href={`/projects/${next.slug}`} className="display text-item mt-1 inline-flex min-h-11 items-center text-peach-plaster hover:text-lit-window">
          {next.title}
        </Link>
      </nav>
    </article>
  );
}
