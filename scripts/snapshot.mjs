// Saves public content to src/content/snapshot.json. Reads the database, never writes to it.
import { existsSync, writeFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { pathToFileURL } from "node:url";

const target = "src/content/snapshot.json";
if (!existsSync(target)) writeFileSync(target, "{}\n");

// Run the site's own data functions in plain Node: resolve "@/", and stub the Next.js modules.
const stub = `data:text/javascript,${encodeURIComponent(
  "export const cacheLife=()=>{},cacheTag=()=>{},cookies=()=>{},redirect=()=>{}"
)}`;
const src = pathToFileURL("src/").href;
registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "server-only" || specifier.startsWith("next/")) {
      return { url: stub, shortCircuit: true };
    }
    const local = specifier.startsWith("@/")
      ? src + specifier.slice(2)
      : specifier.startsWith(".") && context.parentURL?.startsWith(src)
        ? new URL(specifier, context.parentURL).href
        : null;
    if (!local) return next(specifier, context);
    return next(/\.(ts|json)$/.test(local) ? local : `${local}.ts`, context);
  },
});

const load = (name) => import(pathToFileURL(`src/lib/data/${name}.ts`).href);
const [projects, skills, education, work, resume] = await Promise.all(
  ["project", "skills", "education-certification", "work-experience", "resume"].map(load)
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
