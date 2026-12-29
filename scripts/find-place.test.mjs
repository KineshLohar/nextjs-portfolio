// Asks the command bar for the usual things, with the saved content: npm test
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { load } from "./site-modules.mjs";

const { projects } = JSON.parse(readFileSync("src/content/snapshot.json", "utf8"));
const [{ findPlace }, { placesToGo }] = [await load("lib/find-place"), await load("content/home")];
const places = placesToGo(projects);

for (const [request, href] of Object.entries({
  "show me AI work": "/#ai-pdf-chatbot",
  "show me your resume": "/resume",
  CV: "/resume",
  "projects": "/projects",
  "React projects": "/projects?tech=react",
  "next.js": "/projects?tech=next-js",
  "the interview thing": "/#ai-interview-analysis",
  kafka: "/#eventflow",
  "buy a ticket": "/#eventflow",
  furniture: "/#immarsify",
  discord: "/projects/discord-clone",
  nike: "/projects/nike-storefront",
  "what are your skills?": "/#skills",
  "tell me about your skills": "/#skills",
  "I want to hire you": "/#contact",
  "about you": "/#about",
  "who is Kinesh": "/#about",
  home: "/",
  "certificates": "/resume",
}))
  assert.equal(findPlace(request, places)?.href, href, request);

for (const nothing of ["", "   ", "???", "zzz", "weather"]) assert.equal(findPlace(nothing, places), undefined, nothing);
console.log("The command bar finds its places.");
