import { getEducationCertifications } from "@/lib/data/education-certification";
import { getWorkExperiences } from "@/lib/data/work-experience";
import { descriptionLines, monthSpan, yearSpan } from "@/lib/format";
import { ButtonLink } from "../button-link";
import { SceneStill } from "../scene-still";

/** Jobs and the degree, newest first. School certificates are on the resume page. */
export async function Experience() {
  const [education, work] = await Promise.all([getEducationCertifications(), getWorkExperiences()]);
  if (!education.success || !work.success) return null;

  const entries = [
    ...work.data.map((job) => ({
      id: job._id,
      start: job.startDate,
      dates: monthSpan(job.startDate, job.currentlyWorking ? null : job.endDate),
      title: job.role,
      lines: [job.company, job.location],
    })),
    ...education.data.education
      .filter((item) => !/certificate/i.test(item.title))
      .map((item) => ({
        id: item._id,
        start: item.startDate ?? "",
        dates: yearSpan(item.startDate, item.endDate),
        title: item.title,
        lines: descriptionLines(item.description),
      })),
  ].sort((a, b) => b.start.localeCompare(a.start));

  return (
    <section id="experience" aria-labelledby="experience-title" className="chapter">
      <div>
        <ol>
          {entries.map((entry, i) => (
            <li key={entry.id} data-beat="experience" className="beat">
              {i === 0 && (
                <h2 id="experience-title" className="display mb-10 text-section lg:mb-14">
                  How I got here
                </h2>
              )}
              <p className="text-ink-soft">{entry.dates}</p>
              <div className="mt-2">
                <h3 className="max-w-[24ch] text-item leading-tight font-bold">{entry.title}</h3>
                <div className="mt-3">
                  {entry.lines.map((line) => (
                    <p key={line} className="text-ink-soft">
                      {line}
                    </p>
                  ))}
                </div>
              </div>
              {i === entries.length - 1 && (
                <ButtonLink href="/resume" second className="mt-10">
                  See resume and education
                </ButtonLink>
              )}
            </li>
          ))}
        </ol>
      </div>
      <SceneStill scene="experience" />
    </section>
  );
}
