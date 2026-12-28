import { getEducationCertifications } from "@/lib/data/education-certification";
import { getWorkExperiences } from "@/lib/data/work-experience";
import { descriptionLines, monthSpan, yearSpan } from "@/lib/format";
import { Certificates } from "../certificates";
import { Floor } from "./floor";

export async function Staircase() {
  const [education, work] = await Promise.all([getEducationCertifications(), getWorkExperiences()]);
  if (!education.success || !work.success) return null;

  const landings = [
    ...education.data.education.map((item) => ({
      id: item._id,
      start: item.startDate ?? "",
      dates: yearSpan(item.startDate, item.endDate),
      title: item.title,
      lines: descriptionLines(item.description),
    })),
    ...work.data.map((job) => ({
      id: job._id,
      start: job.startDate,
      dates: monthSpan(job.startDate, job.currentlyWorking ? null : job.endDate),
      title: job.role,
      lines: [job.company, job.location],
    })),
  ].sort((a, b) => a.start.localeCompare(b.start));

  return (
    <Floor id="staircase" sceneFirst follow>
      <h2 id="staircase-title" className="display text-section">
        How I got here
      </h2>
      <ol className="mt-8">
        {landings.map((landing, i) => (
          <li
            key={landing.id}
            data-landing
            style={{ "--step": i } as React.CSSProperties}
            className="ml-[calc(var(--step)*0.75rem)] border-b-4 border-l-4 border-dotted border-pista/60 py-6 pl-5 sm:ml-[calc(var(--step)*2.25rem)]"
          >
            <p className="text-base text-lit-window">{landing.dates}</p>
            <h3 className="mt-1 text-xl leading-snug font-bold">{landing.title}</h3>
            {landing.lines.map((line) => (
              <p key={line} className="text-base text-sea-mist">
                {line}
              </p>
            ))}
          </li>
        ))}
      </ol>
      <h3 className="mt-14 mb-5 text-xl font-bold">Certificates and tests</h3>
      <Certificates data={education.data} />
    </Floor>
  );
}
