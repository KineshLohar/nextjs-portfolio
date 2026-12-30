import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { hasControls, ProjectControls } from "@/components/site/home/project-controls";
import { MissingPage } from "@/components/site/missing-page";
import { kindNames, projectLinks } from "@/components/site/project-links";
import { ProjectPicture } from "@/components/site/project-picture";
import { skillName } from "@/content/skills";
import { getProjects } from "@/lib/data/project";
import { getWorkExperiences } from "@/lib/data/work-experience";
import { JsonLd, pageMetadata, projectGraph } from "@/lib/seo";

// Built ahead of time, so an unknown address answers 404 instead of an empty page.
export const ensureStatic = "navigation";

type Props = { params: Promise<{ slug: string }> };

async function getProject(slug: string) {
  const response = await getProjects();
  const projects = response.success ? response.data : [];
  const index = projects.findIndex((project) => project.slug === slug);
  if (index < 0) return null;
  return { project: projects[index], next: projects[(index + 1) % projects.length], projects };
}

export async function generateStaticParams() {
  const response = await getProjects();
  return response.success ? response.data.map(({ slug }) => ({ slug })) : [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await getProject((await params).slug);
  if (!found) return { title: "Page not found" };

  const { project } = found;
  return pageMetadata({
    path: `/projects/${project.slug}`,
    title: project.title,
    description: project.summary ?? project.description.slice(0, 160),
    picture: project.slug,
  });
}

function Part({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="not-first:mt-10">
      <h2 className="display text-item">{title}</h2>
      <div className="mt-4 max-w-[60ch]">{children}</div>
    </section>
  );
}

/** While the visitor scrolls, the project falls to pieces for its problem, and is built again from its decisions. */
export default async function CaseStudy({ params }: Props) {
  const found = await getProject((await params).slug);
  if (!found) return <MissingPage />;

  const { project, next, projects } = found;
  const work = await getWorkExperiences();
  const links = projectLinks(project);
  const picture = project.slug === "eventflow" || project.image;

  const role = project.role && <Part title="My role">{project.role}</Part>;
  const tools = project.techs.length > 0 && <Part title="Built with">{project.techs.map((tech) => skillName(tech.skill)).join(", ")}</Part>;
  const decisions = !!project.decisions?.length && (
    <Part title="Key decisions">
      <ul className="list-disc space-y-3 pl-5 marker:text-input">
        {project.decisions.map((decision) => (
          <li key={decision}>{decision}</li>
        ))}
      </ul>
    </Part>
  );
  // A project without a saved problem or decision still has three stages.
  const beginning = project.problem ? <Part title="The problem">{project.problem}</Part> : role;
  const middle = (project.problem && role) || decisions;

  return (
    <article className="gutter" data-film={project.slug}>
      <section data-scene="intro" className="room">
        <div className="sheet stage-text">
          <h1 className="display text-page max-w-[14ch]">{project.title}</h1>
          <p className="mt-6 max-w-[44ch] text-[clamp(1.25rem,1.1rem+0.5vw,1.5rem)] leading-snug">{project.summary ?? project.description}</p>
          <p className="mt-4 text-base text-ink-soft">
            {[project.kind && kindNames[project.kind], project.year].filter(Boolean).join(", ")}
          </p>
          {links.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-x-8">
              {links.map((link) => (
                <li key={link.href}>
                  <a href={link.href} className="icon-link prose-link min-h-11 font-semibold">
                    {link.name}
                    <link.icon aria-hidden />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
        {picture && (
          <figure className="paper">
            <ProjectPicture project={project} sizes="(min-width: 1280px) 72rem, 92vw" eager />
            {project.slug === "eventflow" && (
              <figcaption className="mt-3 max-w-[65ch] text-base text-ink-soft">
                How a request travels through EventFlow, drawn from the public repository.
              </figcaption>
            )}
          </figure>
        )}
      </section>

      {beginning && (
        <section data-scene="problem" className="room">
          <div className="sheet stage-text">{beginning}</div>
        </section>
      )}
      <section data-scene="decisions" className="room">
        <div className="sheet stage-text">
          {project.problem && role}
          {decisions}
          {!middle && tools}
        </div>
      </section>

      <section data-scene={project.slug} className="room">
        <div className="sheet stage-text">
          {project.result && <Part title="The result">{project.result}</Part>}
          {hasControls(project.slug) && (
            <Part title={project.result ? "Try it" : "The finished thing"}>
              <ProjectControls slug={project.slug} projects={projects} work={work.data ?? []} />
            </Part>
          )}
          {middle && tools}
          <nav aria-label="Next project" className="mt-12 border-t pt-6">
            <p className="text-ink-soft">Next project</p>
            <Link href={`/projects/${next.slug}`} className="icon-link display text-item mt-1 min-h-11 draw-line">
              {next.title}
              <ArrowRight aria-hidden />
            </Link>
          </nav>
        </div>
      </section>
      <JsonLd graph={projectGraph(project)} />
    </article>
  );
}
