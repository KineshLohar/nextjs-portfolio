import { ArrowRight, ArrowUpRight, Blocks, Mail } from "lucide-react";
import Link from "next/link";

import { ButtonLink } from "@/components/site/button-link";
import { ContactForm } from "@/components/site/contact-form";
import { Ask, HomeMotion, Layers } from "@/components/site/home/controls";
import { ProjectControls } from "@/components/site/home/project-controls";
import { socialLinks } from "@/constants/constants";
import { about, homeProjects, lead, placesToGo } from "@/content/home";
import { certificatesOf } from "@/content/site";
import { groupSkills } from "@/content/skills";
import { getEducationCertifications } from "@/lib/data/education-certification";
import { getProjects } from "@/lib/data/project";
import { getSkills } from "@/lib/data/skills";
import { getWorkExperiences } from "@/lib/data/work-experience";
import { descriptionLines, monthSpan, yearSpan } from "@/lib/format";
import { homeGraph, JsonLd, pageMetadata, siteDescription, siteTitle } from "@/lib/seo";

export const metadata = pageMetadata({ path: "/", title: siteTitle, description: siteDescription, picture: "home" });

/** These need the room for what a visitor can do with them. Their role is in the case study. */
const crowded = ["eventflow", "ai-pdf-chatbot", "ai-interview-analysis"];

/** Each section is taller than the screen. Its text stays, while the scroll rebuilds the matter behind it. */
function Section({ id, title, right, children }: { id: string; title: string; right?: boolean; children: React.ReactNode }) {
  return (
    <section id={id} data-scene={id} tabIndex={-1} aria-label={title} className={right ? "right" : undefined}>
      <div className="panel">
        <div className="copy">
          <h2>{title}</h2>
          {children}
        </div>
      </div>
    </section>
  );
}

/** The sections and their order match the scenes in src/matter/store.ts. Everything but the introduction comes from the database. */
export default async function Home() {
  const [{ data: projects }, { data: skills }, { data: work }, { data: education }] = await Promise.all([
    getProjects(),
    getSkills(),
    getWorkExperiences(),
    getEducationCertifications(),
  ]);
  const all = projects ?? [];
  const shown = homeProjects.flatMap((slug) => all.find((project) => project.slug === slug) ?? []);
  const degree = education?.education[0];
  const [newest, ...others] = certificatesOf(education).sort((a, b) => (b.startDate ?? "").localeCompare(a.startDate ?? ""));
  const more = [
    others.length > 0 && `${others.length} more ${others.length > 1 ? "certificates" : "certificate"}`,
    ...(education?.achievements.map((item) => item.title) ?? []),
  ].filter(Boolean);

  return (
    <div className="home" data-film="home">
      <section id="home" data-scene="home" tabIndex={-1} aria-label="Kinesh Lohar" className="hero">
        <div className="panel">
          <div className="copy">
            <h1>Kinesh Lohar</h1>
            <p className="lead">{lead}</p>
            <p className="flex flex-wrap gap-3 max-md:gap-2">
              <ButtonLink href={shown[0] ? `/#${shown[0].slug}` : "/projects"} icon={Blocks}>See projects</ButtonLink>
              <ButtonLink href="/#contact" icon={Mail} second>
                Contact me
              </ButtonLink>
            </p>
            <p className="needs-matter soft">Move to push the blocks. Click to break them. Scroll to rebuild them.</p>
          </div>
        </div>
      </section>

      <Section id="about" title="I work on the whole stack">
        {about.map((text) => (
          <p key={text}>{text}</p>
        ))}
      </Section>

      {shown.map((project, i) => (
        <Section key={project.slug} id={project.slug} title={project.title} right={i % 2 === 1}>
          <p>{project.summary ?? project.description}</p>
          {project.role && !crowded.includes(project.slug) && <p className="soft">{project.role}</p>}
          <p className="links">
            <Link href={`/projects/${project.slug}`}>
              Read the case study<span className="sr-only"> for {project.title}</span>
              <ArrowRight aria-hidden />
            </Link>
            {i === shown.length - 1 && (
              <Link href="/projects">
                See all {all.length} projects
                <ArrowRight aria-hidden />
              </Link>
            )}
          </p>
          <ProjectControls slug={project.slug} projects={all} work={work ?? []} />
        </Section>
      ))}

      <Section id="skills" title="How I build a product">
        <Layers
          layers={groupSkills(skills ?? [], all).map(({ name, about, tools }) => ({
            name,
            about,
            tools: tools
              .filter((tool) => tool.projects.length > 0)
              .map((tool) => tool.name)
              .join(", "),
          }))}
        />
      </Section>

      <Section id="experience" title="How I got here" right>
        <dl>
          {work?.map((job) => (
            <div key={job._id}>
              <dt>{monthSpan(job.startDate, job.currentlyWorking ? null : job.endDate)}</dt>
              <dd>
                <b>{job.role}</b>
                {job.company}, {job.location}
              </dd>
            </div>
          ))}
          {degree && (
            <div>
              <dt>{yearSpan(degree.startDate, degree.endDate)}</dt>
              <dd>
                <b>{degree.title}</b>
                {descriptionLines(degree.description).join(". ")}
              </dd>
            </div>
          )}
          {newest && (
            <div>
              <dt>Certificates</dt>
              <dd>
                <b>{newest.title}</b>
                {more.length > 0 && `And ${new Intl.ListFormat("en-GB").format(more as string[])}`}
              </dd>
            </div>
          )}
        </dl>
        <p className="links">
          <Link href="/resume">
            Read the full resume
            <ArrowRight aria-hidden />
          </Link>
        </p>
      </Section>

      <Section id="contact" title="Tell me what you want to build">
        <ContactForm />
        <p className="links">
          {socialLinks.slice(0, 3).map((link) => (
            <a key={link.href} href={link.href} rel="me">
              {link.name}
              <ArrowUpRight aria-hidden />
            </a>
          ))}
        </p>
      </Section>

      <Ask places={placesToGo(all)} />
      <HomeMotion />
      <JsonLd graph={homeGraph({ skills: skills ?? [], projects: all })} />
    </div>
  );
}
