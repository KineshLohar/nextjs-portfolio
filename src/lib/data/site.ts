import "server-only";

import type { Site } from "@/content/site";
import { getEducationCertifications } from "./education-certification";
import { getProjects } from "./project";
import { getResume } from "./resume";
import { getSkills } from "./skills";
import { getWorkExperiences } from "./work-experience";

/** All public data at once. Each part is cached on its own. */
export async function getSite(): Promise<Site> {
  const [projects, work, skills, education, resume] = await Promise.all([
    getProjects(),
    getWorkExperiences(),
    getSkills(),
    getEducationCertifications(),
    getResume(),
  ]);
  return {
    projects: projects.data ?? [],
    work: work.data ?? [],
    skills: skills.data ?? [],
    education: education.data,
    resume: resume.data?.link,
  };
}
