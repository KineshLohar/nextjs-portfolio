// Saves public content to src/content/snapshot.json. Reads the database, never writes to it.
import { existsSync, writeFileSync } from "node:fs";

import { load } from "./site-modules.mjs";

const target = "src/content/snapshot.json";
if (!existsSync(target)) writeFileSync(target, "{}\n");

const [projects, skills, education, work, resume] = await Promise.all(
  ["project", "skills", "education-certification", "work-experience", "resume"].map((name) => load(`lib/data/${name}`))
);

const content = {
  projects: projects.getProjects(),
  skills: skills.getSkills(),
  education: education.getEducationCertifications(),
  workExperience: work.getWorkExperiences(),
  resume: resume.getResume(),
};

for (const [key, pending] of Object.entries(content)) {
  const result = await pending;
  if (!result.success || result.isFallback) {
    console.error(`Could not read ${key}. The snapshot was not changed.`);
    process.exit(1);
  }
  content[key] = result.data;
}

const json = JSON.stringify(content, null, 2);
if (/"(userId|password|fullName|message)":/.test(json)) {
  console.error("Private fields found. The snapshot was not changed.");
  process.exit(1);
}

writeFileSync(target, `${json}\n`);
console.log(`Saved ${content.projects.length} projects, ${content.skills.length} skill groups and ${content.workExperience.length} jobs.`);
process.exit(0);
