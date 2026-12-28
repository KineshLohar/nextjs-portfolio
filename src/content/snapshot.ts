import type { ResumeData } from "@/lib/data/resume";
import type { EducationCertificationsData } from "@/types/education-certification.types";
import type { ProjectType } from "@/types/project.types";
import type { SkillSectionType } from "@/types/skill.types";
import type { WorkExperienceType } from "@/types/work-experience.types";

import data from "./snapshot.json" with { type: "json" };

/** Public content saved by `npm run snapshot`, shown when the database is unreachable. */
export type Snapshot = {
  projects: ProjectType[];
  skills: SkillSectionType[];
  education: EducationCertificationsData;
  workExperience: WorkExperienceType[];
  resume: ResumeData | null;
};

export default data as Snapshot;
