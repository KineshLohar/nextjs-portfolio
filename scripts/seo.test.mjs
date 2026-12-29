import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { load } from "./site-modules.mjs";

const { llms, llmsFull, markdownOf, pagesOf } = await load("content/site");
const saved = JSON.parse(readFileSync("src/content/snapshot.json", "utf8"));
const site = { projects: saved.projects, work: saved.workExperience, skills: saved.skills, education: saved.education, resume: saved.resume?.link };

const pages = pagesOf(site);
assert.equal(pages.length, saved.projects.length + 3);
for (const page of pages) {
  const text = markdownOf(page, site);
  assert.match(text, /^# \S/, page);
  assert.equal(text.match(/^# /gm).length, 1, page);
  assert.doesNotMatch(text, /undefined|null|\[object|\n{3}|NaN/, page);
  assert.ok(llmsFull(site).includes(text), page);
  assert.ok(llms(site).includes(`/${page}.md)`), page);
}
// Nothing private, and no page that does not exist.
assert.doesNotMatch(llms(site) + llmsFull(site), /\/admin|\/login/);
for (const page of ["admin", "login", "projects/none", ""]) assert.equal(markdownOf(page, site), undefined);
// A page still has its text when the database has nothing.
for (const page of ["index", "projects", "resume"]) assert.match(markdownOf(page, { projects: [], work: [], skills: [], education: null }), /^# /);
console.log("seo: ok");
