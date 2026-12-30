import { Download } from "lucide-react";
import Link from "next/link";

import { secondButton } from "@/components/site/button-link";
import { Certificates } from "@/components/site/certificates";
import { Follow } from "@/components/site/follow";
import { domain, socialLinks } from "@/constants/constants";
import { groupSkills } from "@/content/skills";
import { getEducationCertifications } from "@/lib/data/education-certification";
import { getProjects } from "@/lib/data/project";
import { getResume } from "@/lib/data/resume";
import { getSkills } from "@/lib/data/skills";
import { getWorkExperiences } from "@/lib/data/work-experience";
import { descriptionLines, monthSpan, yearSpan } from "@/lib/format";
import { JsonLd, pageMetadata, resumeGraph } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/resume",
  title: "Resume & education",
  description: "Work, projects, skills, education and certificates of Kinesh Lohar, full-stack developer in Mumbai.",
  picture: "resume",
});

/** Google Drive opens its viewer by default. This form of the link downloads the file. */
function downloadLink(link: string) {
  const id = link.match(/drive\.google\.com\/file\/d\/([\w-]+)/)?.[1];
  return id ? `https://drive.google.com/uc?export=download&id=${id}` : link;
}

function Part({ id, title, children }: { id?: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 border-t py-8 print:py-3">
      <h2 className="display text-item print:text-lg">{title}</h2>
      <div className="mt-5 max-w-[65ch] space-y-7 print:space-y-3">{children}</div>
    </section>
  );
}

export default async function Resume() {
  const [resume, work, projects, skills, education] = await Promise.all([
    getResume(),
    getWorkExperiences(),
    getProjects(),
    getSkills(),
    getEducationCertifications(),
  ]);
  const pdf = resume.success ? resume.data?.link : undefined;

  return (
    <div className="gutter print:p-0" data-film="resume">
      <article data-scene="list" className="room">
        <div className="sheet pb-20 min-[821px]:pt-10 print:p-0">
        <h1 className="display text-page print:hidden">Resume & education</h1>
        <p className="display hidden text-3xl print:block">Kinesh Lohar</p>
        <p className="mt-4 text-xl print:mt-1 print:text-base">
          <span className="print:hidden">Kinesh Lohar, full</span>
          <span className="hidden print:inline">Full</span>-stack developer in Mumbai
        </p>
        <ul className="mt-2 flex flex-wrap gap-x-6 text-base">
          <li className="hidden print:block">{domain.replace("https://", "")}</li>
          {socialLinks.slice(0, 2).map((link) => (
            <li key={link.href}>
              <a href={link.href} className="prose-link flex min-h-11 items-center print:min-h-0 print:no-underline">
                <span className="print:hidden">{link.name}</span>
                <span className="hidden print:inline">{link.href.replace(/https:\/\/(www\.)?/, "")}</span>
              </a>
            </li>
          ))}
        </ul>
        {pdf && (
          <a href={downloadLink(pdf)} className={`${secondButton} mt-5 print:hidden`}>
            <span>Download PDF</span>
            <Download aria-hidden />
          </a>
        )}

        <nav aria-label="On this page" className="mt-10 print:hidden">
          <ul className="flex flex-wrap gap-x-8">
            {["Work", "Education", "Certificates"].map((name) => (
              <li key={name}>
                <a href={`#${name.toLowerCase()}`} className="prose-link flex min-h-11 items-center font-semibold">
                  {name}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="mt-6 print:mt-4">
          {work.success && (
            <Part id="work" title="Work">
              {work.data.map((job) => (
                <section key={job._id}>
                  <h3 className="text-xl leading-snug font-bold print:text-base">{job.role}</h3>
                  <p>
                    {job.company}, {job.location}
                  </p>
                  <p className="text-base text-ink-soft">
                    {monthSpan(job.startDate, job.currentlyWorking ? null : job.endDate)}
                  </p>
                  <ul className="mt-3 list-disc space-y-2 pl-5 marker:text-input print:mt-1 print:space-y-0.5">
                    {job.descriptions.map((description) => (
                      <li key={description.text}>{description.text}</li>
                    ))}
                  </ul>
                </section>
              ))}
            </Part>
          )}

          {projects.success && (
            <Part title="Projects">
              {projects.data
                .filter((project) => project.featured)
                .map((project) => (
                  <section key={project._id} className="break-inside-avoid">
                    <h3 className="text-xl font-bold print:text-base">
                      <Link href={`/projects/${project.slug}`} className="prose-link print:no-underline">
                        {project.title}
                      </Link>
                    </h3>
                    <p className="mt-1">{project.summary ?? project.description}</p>
                    {project.role && <p className="text-ink-soft">{project.role}</p>}
                  </section>
                ))}
            </Part>
          )}

          {skills.success && projects.success && (
            <Part title="Skills">
              <dl className="space-y-3 print:space-y-0.5">
                {groupSkills(skills.data, projects.data).map((layer) => (
                  <div key={layer.id} className="lg:grid lg:grid-cols-[11rem_1fr] print:grid print:grid-cols-[13rem_1fr]">
                    <dt className="font-semibold">{layer.name}</dt>
                    <dd>{layer.tools.map((tool) => tool.name).join(", ")}</dd>
                  </div>
                ))}
              </dl>
            </Part>
          )}

          {education.success && (
            <>
              <Part id="education" title="Education">
                {education.data.education.map((item) => (
                  <section key={item._id} data-item="degree" className="break-inside-avoid">
                    <h3 className="text-xl leading-snug font-bold print:text-base">{item.title}</h3>
                    <p className="text-base text-ink-soft">{yearSpan(item.startDate, item.endDate)}</p>
                    {descriptionLines(item.description).map((line) => (
                      <p key={line}>{line}</p>
                    ))}
                  </section>
                ))}
              </Part>
              <Part id="certificates" title="Certificates and tests">
                <Certificates data={education.data} />
              </Part>
            </>
          )}
        </div>
        </div>
      </article>
      <Follow />
      <JsonLd graph={resumeGraph({ education: education.data })} />
    </div>
  );
}
