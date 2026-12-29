import type { Metadata } from "next";
import Link from "next/link";

import { ButtonLink } from "@/components/site/button-link";
import { ContactForm } from "@/components/site/contact-form";
import { Ask, HomeMotion, Layers, Questions, Rooms, Speak, Tickets } from "@/components/site/home/controls";
import { socialLinks } from "@/constants/constants";
import { homeProjects, placesToGo, preparedAnswers } from "@/content/home";
import { groupSkills } from "@/content/skills";
import { getEducationCertifications } from "@/lib/data/education-certification";
import { getProjects } from "@/lib/data/project";
import { getSkills } from "@/lib/data/skills";
import { getWorkExperiences } from "@/lib/data/work-experience";
import { descriptionLines, monthSpan, yearSpan } from "@/lib/format";
import "@/matter/matter.css";

export const metadata: Metadata = { alternates: { canonical: "/" } };

/** These need the room for what a visitor can do with them. Their role is in the case study. */
const crowded = ["eventflow", "ai-pdf-chatbot"];

/** Each section is taller than the screen. Its text stays, while the scroll rebuilds the matter behind it. */
function Section({ id, title, right, children }: { id: string; title: string; right?: boolean; children: React.ReactNode }) {
  return (
    <section id={id} tabIndex={-1} aria-label={title} className={right ? "right" : undefined}>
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
  const [newest, ...others] = education
    ? [
        ...education.onlineCertificates,
        ...education.professionalCertificates,
        ...education.institutionalCertificates,
        ...education.otherCertificates,
      ].sort((a, b) => (b.startDate ?? "").localeCompare(a.startDate ?? ""))
    : [];
  const more = [
    others.length > 0 && `${others.length} more ${others.length > 1 ? "certificates" : "certificate"}`,
    ...(education?.achievements.map((item) => item.title) ?? []),
  ].filter(Boolean);

  // What a visitor can do with the form of each project.
  const controls: Record<string, React.ReactNode> = {
    immarsify: <Rooms />,
    eventflow: <Tickets />,
    "ai-pdf-chatbot": (
      <>
        <h3>Try it on Kinesh</h3>
        <Questions answers={preparedAnswers(all, work ?? [])} />
      </>
    ),
    "ai-interview-analysis": <Speak />,
  };

  return (
    <div className="home">
      <section id="home" tabIndex={-1} aria-label="Kinesh Lohar" className="hero">
        <div className="panel">
          <div className="copy">
            <h1>Kinesh Lohar</h1>
            <p className="lead">Full-stack developer in Mumbai. This is how I imagine 2027: software that builds itself around you.</p>
            <p className="flex flex-wrap gap-3 max-md:gap-2">
              <ButtonLink href={shown[0] ? `/#${shown[0].slug}` : "/projects"}>See projects</ButtonLink>
              <ButtonLink href="/#contact" second>
                Contact me
              </ButtonLink>
            </p>
            <p className="soft">Move to push the blocks. Click to break them. Scroll to rebuild them.</p>
          </div>
        </div>
      </section>

      <Section id="about" title="I work on the whole stack">
        <p>
          From the screen people touch to the data behind it. At I-Pangram I built a SaaS platform for virtual tours, where visitors can buy what they
          see, and a dashboard and CRM where each role sees only what it should.
        </p>
        <p>I am at my best when a request is complicated and the result has to feel simple.</p>
      </Section>

      {shown.map((project, i) => (
        <Section key={project.slug} id={project.slug} title={project.title} right={i % 2 === 1}>
          <p>{project.summary ?? project.description}</p>
          {project.role && !crowded.includes(project.slug) && <p className="soft">{project.role}</p>}
          <p className="links">
            <Link href={`/projects/${project.slug}`}>
              Read the case study<span className="sr-only"> for {project.title}</span>
            </Link>
            {i === shown.length - 1 && <Link href="/projects">See all {all.length} projects</Link>}
          </p>
          {controls[project.slug]}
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
          <Link href="/resume">Read the full resume</Link>
        </p>
      </Section>

      <Section id="contact" title="Tell me what you want to build">
        <ContactForm />
        <p className="links">
          {socialLinks.slice(0, 3).map((link) => (
            <a key={link.href} href={link.href} rel="me">
              {link.name}
            </a>
          ))}
        </p>
      </Section>

      <Ask places={placesToGo(all)} />
      <HomeMotion />
    </div>
  );
}
