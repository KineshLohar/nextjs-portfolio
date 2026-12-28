// Copies the case-study drafts into the database, filling only fields that are still empty.
// Shows what it would do. Add --write to save.
import { load } from "./site-modules.mjs";

const write = process.argv.includes("--write");
const [{ default: connectDB }, { default: Project }, { caseStudyDrafts, titleDrafts }] = await Promise.all(
  ["db/connectDB", "models/ProjectsModel", "content/case-studies"].map(load)
);

await connectDB();
const projects = await Project.find().lean();
let changes = 0;

for (const project of projects) {
  const draft = caseStudyDrafts[String(project._id)] ?? {};
  const set = Object.fromEntries(Object.entries(draft).filter(([field]) => project[field] === undefined));
  if (titleDrafts[project.title]) set.title = titleDrafts[project.title];

  console.log(`\n${project.title}`);
  if (!Object.keys(set).length) {
    console.log("  nothing to change");
    continue;
  }
  for (const [field, value] of Object.entries(set)) console.log(`  ${field}: ${JSON.stringify(value)}`);
  changes++;

  if (write) await Project.updateOne({ _id: project._id }, { $set: set }, { runValidators: true });
}

console.log(
  write ? `\nUpdated ${changes} projects.` : `\nDry run: ${changes} projects would change. Nothing was saved. Add --write to save.`
);
process.exit(0);
