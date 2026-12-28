# Rebuild my portfolio as v-2027

You are working in my portfolio repo, `KineshLohar/nextjs-portfolio` (Next.js App Router, Tailwind CSS 4, MongoDB with Mongoose, Cloudinary, hosted on Vercel). The live site is https://kineshlohar.vercel.app.

Turn it into a new dark-only site with a Three.js scene, smooth transitions, full server-rendered HTML, strong SEO and excellent Lighthouse scores on a phone on slow 4G.

Work through the phases in order. At the end of each phase, commit, give me a short report with evidence, and **stop until I say continue**.

---

## 0. Facts I must confirm

I fill these in before you start. If one is blank, use the fallback and list it in your report. Never invent a fact, number, client, quote or date.

| Fact | My answer | Fallback if blank |
|---|---|---|
| Do I still work at I-Pangram? (homepage says Nov 2023 to Jan 2026, resume says Present) | | Use the database value, and leave `worksFor` out of the JSON-LD |
| May I publish "page load time cut by 40%"? | | Leave it out |
| Production domain | | `https://kineshlohar.vercel.app` |
| Public contact email | | Show only the contact form |
| New portrait photo at `public/portrait-2027.jpg` | | Leave the portrait out; do not use a stock or generated person |
| Correct X and Instagram handles | | `x.com/kinesh_lohar`, `instagram.com/kinesh_lohar` |

---

## 1. Ground rules

- **Base branch:** `development`. It matches the live site. `main` is old (May 2025, Next 15), so do not branch from it. If my local `development` is behind or has uncommitted work, tell me before doing anything.
- **New branch:** `v-2027`. Never commit to `development` or `main`. Commit locally in small steps. Do not push, merge or deploy unless I ask.
- **The database may be production.** Read from it only. Schema changes must be additive and optional, so the live site keeps working on the same data. Any script that writes must default to a dry run, and needs my yes before it runs for real.
- **Secrets:** never print, log or commit values from `.env*`, and never print people's contact messages.
- **Keep working:** the admin area, login, Cloudinary uploads and the contact form.
- **Dependencies:** three.js and Lenis are the only new runtime packages you may add. Ask before adding another.
- **Docs:** Next.js 16 differs from what you may remember. Read the version-matched docs in `node_modules/next/dist/docs/` before using caching, view transition or metadata APIs.
- **Honest scores:** never detect Lighthouse, bots or headless browsers to serve them something different.

---

## 2. Phase A: branch and upgrade Next.js

Do this before any refactoring.

1. Confirm Node is 20.9 or later. Run `git fetch`, check out `development`, pull, then create `v-2027`.
2. Record a baseline: build result, typecheck result, compressed JavaScript per public page, and mobile Lighthouse for `/`, `/projects` and `/resume`. Save it to `docs/baseline.md`.
3. The branch is on `next@16.3.0`. Upgrade `next`, `react`, `react-dom` and `eslint-config-next` to the latest stable versions, plus the React types. Use `npx @next/codemod@canary upgrade latest`.
4. Leave other packages at their current major version, TypeScript included, unless the upgrade requires a change.
5. `next lint` no longer exists. Move the `lint` script to the ESLint CLI with a flat config. Fix new React Hooks lint errors in the code instead of switching rules off.
6. `cacheComponents: true` is already on. Keep it.
7. Check that build, lint and typecheck pass, and that every public page, login and admin still work.

Commit: `chore: upgrade next and react`. **Stop and report.**

---

## 3. Phase B: fix the data layer and security

I found these by reading `development`. Verify each one, then fix it.

**Data**
1. **Errors get cached.** Functions in `src/lib/data/*` use `"use cache"` with `cacheLife("max")`, but catch database errors and return `{ success: false }`. One brief failure can then be served as "Failed to load projects" for a long time.
   - On success, use the long cache life.
   - On failure, return a fallback snapshot with a short cache life (about 60 seconds revalidate, 1 hour expire). Check the docs for calling `cacheLife` in separate branches.
   - Check the page-level `"use cache"` on the homepage, so it cannot hold a fallback for longer than that.
2. **A failed connection sticks.** `src/db/connectDB.ts` keeps a rejected promise. Reset `cached.promise` on failure, and set a short server selection timeout.
3. **Snapshot:** add `npm run snapshot`, which writes public content only (projects, skills, work, education, resume link) to `src/content/snapshot.json`. Never include users or contact messages. With the database unreachable, the site must still build and show real content.
4. **Cache refresh:** creating or deleting a contact request does not refresh the `contact-requests` tag, so new messages may not show in admin. Also confirm that every admin edit updates the homepage.

**Security**
5. **Contact messages may be exposed.** `/admin/contact-requests` relies on the check in `admin/layout.tsx`, while the page itself loads cached data with no check. A layout check alone is not enough, because pages can be prerendered or fetched separately.
   - Test on a local production build, logged out: does the HTML or RSC payload of any admin page contain private data? Report yes or no without printing it.
   - Require auth in every admin page and in every private data function. Do not put contact messages in a shared cache.
6. **`"use server"` is on files that are not actions:** `send-mail.ts`, `server-auth.ts` and `data/resume.ts`. This can turn their exports into callable endpoints, including a mail sender with a free `sendTo`. Use `import "server-only"` there instead.
7. **Secrets in logs:** `send-mail.ts` logs the SMTP username and password when verification fails. `server-auth.ts` logs the decoded token. Remove both.
8. **Mail:** send from my own address, with the visitor's address as `replyTo`. Correct the port and `secure` mismatch.
9. **Abuse:** add rate limits to login and contact, and a hidden honeypot field to the contact form.

Commit in small steps. **Stop and report.** Put item 5 first in the report.

---

## 4. Concept: a building you travel through

I have built AR and virtual-tour software for property and interiors, so my portfolio is a place you walk through: **one Mumbai Art Deco building at night, drawn as glowing points, like a laser scan.** The visitor starts on the roof terrace, moves down through the floors while scrolling, and leaves by the street door as the first light of 2027 arrives.

The building is the only bold thing on the site. Everything around it is quiet, precise and easy to read.

### Colour (dark only)

| Token | Hex | Use |
|---|---|---|
| `night-sea` | `#05211F` | Page background |
| `wet-stone` | `#0C322E` | Raised surfaces |
| `lime-wash` | `#E9EFE3` | Main text |
| `sea-mist` | `#9DB5AB` | Secondary text |
| `pista` | `#B9D8A0` | Building structure, focus rings |
| `peach-plaster` | `#F4B08C` | Links, main button, doorways |
| `lit-window` | `#FFE0A3` | Lit windows, active states |

Define these as Tailwind `@theme` tokens. Remove `next-themes`, the light theme, and all pink, purple and blue gradients from the public site. Set `color-scheme: dark` and a matching `theme-color`.

### Type

- **Anek Latin** (variable width and weight, SIL Open Font License) for everything. Wide and heavy for headlines, normal width for reading.
- Self-host with `next/font/local`, subset to Latin. Target 60 KB or less. If that is not possible, use the weight-only file.
- Body text 17 to 18 px, line length under 75 characters, fluid headline sizes with `clamp()`.
- Sentence case everywhere.

### Avoid

- All-caps labels above headings, 01/02/03 markers, and text joined with middle dots
- A single coloured or italic word inside a headline
- Glass cards, glow borders, custom cursors, typewriter text, logo marquees, count-up numbers
- Grids of identical rounded cards
- Fade-and-slide entrances on every section, parallax text, scroll-jacking, tilt on hover
- Loading screens or preloaders

### Taste skill

Install it with `npx skills add Leonxlnx/taste-skill --skill design-taste-frontend`. Read its files before running any of its scripts. Use it to review layout, spacing, type, copy and motion. Where it conflicts with this brief (palette, dark theme, concept, stack), this brief wins.

### References

Take the lesson, never the design, code or copy.
- https://www.bhavyadhanwani.dev/ : personality, a real person up front, case studies for each project
- https://vbase.studio/skill/ : big plain headlines, one living image at a time, very little JavaScript

---

## 5. Phase C: pages as fast, plain HTML

Build every page with real content and final layout, **with no 3D yet**. Each must be complete and good-looking with JavaScript turned off.

Use Server Components by default. Add `"use client"` only to small leaves. Public pages must not load admin code: move `ModalProvider`, Radix, React Hook Form, date pickers and similar into the admin area.

### Homepage

Each section is semantic HTML with its own heading, and an `id` that the scene can read.

1. **Terrace (hero).** H1: `Kinesh Lohar`. Line: "I build SaaS platforms, dashboards and virtual tours you can shop inside." Second line: "Full-stack developer in Mumbai." Buttons: "See projects" and "Contact me". Portrait here if supplied, used as it is, with no changes to my face or body.
2. **Living room (about).** Three or four plain sentences about who I am and what I am good at, plus one confirmed proof.
3. **Gallery (projects).** Four projects, in this order: Immarsify, EventFlow, AI PDF Chatbot, AI-Powered Interview Analysis. Each has a large real screenshot, one sentence on what it does, one on what I did, and a link to the case study. Vary the size and position; do not use a uniform card grid.
4. **Plant room (skills).** Show skills as layers of a working system: interface, API, data, payments and services, deployment. Choosing a layer reveals the tools and the projects that used them. Build it with native `<details>` or radio inputs, so it works without JavaScript.
5. **Staircase (experience).** Work and education as landings in time order, then certificates in a compact list.
6. **Street door (contact).** A short invitation, the form (name, email, message), and social links. The form is a Server Action that works without JavaScript, with clear inline errors and a success message.

### Other routes

- **`/projects`**: every project. Client and original work first; the Nike, Discord and Mojito practice projects in a clearly labelled "Practice builds" group. Filter with URL parameters.
- **`/projects/[slug]`**: new case studies with problem, my role, key decisions, result, tech, links and next project. Use `generateStaticParams`.
- **`/resume`**: a real HTML resume built from the database, including education and certificates, a print stylesheet and a "Download PDF" link. Remove the Google Drive iframe.
- **`/educations-certifications`**: permanent redirect to `/resume#education`.
- **404**: "This lift is stuck between floors", with links home and to projects.
- **`/admin` and `/login`**: restyle lightly with the new tokens. Keep every function.

### Project data

Add optional fields: `slug`, `featured`, `order`, `kind` (`client`, `original`, `practice`), `year`, `role`, `summary`, `problem`, `decisions[]`, `result`. Add them to the admin forms and validation.

Write a migration script that suggests slugs and order, with a dry run by default. Until I approve it, generate slugs in code. Draft case-study text only from existing descriptions, the resume and the public repos. Mark every gap `TODO(kinesh)`, list them for me, and never show a TODO on the page.

EventFlow currently uses a stock placeholder image. Replace it with an architecture diagram drawn from the real repo as inline SVG. For Immarsify, describe my contribution to the product, not ownership of it, and use only public screens.

### Layout

- Design for 360, 390, 768, 1024, 1440 and 1920 px. No sideways scrolling at any of them.
- On large screens, text holds one side and the building the other, and the sides change by section. On phones, the scene sits above or behind a solid text area, never behind paragraphs.
- Touch targets at least 44 px, visible focus states, a skip link, correct heading order.

**Stop and report**, with screenshots at 390 and 1440 px.

---

## 6. Phase D: the 3D building

Use plain `three` with named imports. Do not add React Three Fiber or drei. In my measurements, plain three was about 113 KB compressed against about 211 KB with React Three Fiber.

### The model

- Generated in code. No model or texture downloads.
- Recognisably Mumbai Art Deco: stepped parapet, rounded corner balconies, vertical fins, porthole windows, and thin ledges shading the windows, with sea and a low skyline behind.
- One `Points` object with one custom shader: about 45,000 points on desktop and 15,000 on phones. Tune by measuring.
- Colour by height and light: pista structure, peach doorways, lit-window lamps. Fog fades to `night-sea`.

### Behaviour

- One fixed canvas in the public layout, kept alive between pages, `aria-hidden` and with `pointer-events: none`.
- Camera path keyed to the real position of each section in the page, so text length never breaks the sync.
- Terrace: points settle into the building once, in about 1.5 seconds. The pointer acts as a soft torch.
- Living room: the camera sinks through the roof and lamps come on.
- Gallery: each doorway lights as its project reaches the middle of the screen.
- Plant room: the chosen layer lights up in the building.
- Staircase: the camera turns one landing per entry.
- Street door: the camera steps outside and the horizon warms slightly. The page stays dark.

### Loading and fallbacks

- The server sends a still image of the scene (AVIF, 40 KB or less) with the HTML. Create it by capturing the real scene with a script. It must not delay the main text.
- Load three.js with a dynamic import only after the main content has painted and the browser is idle. Fade from the still to the live scene with no layout shift.
- Keep still images, one per section and lazily loaded, when any of these is true: reduced motion, data saver, no WebGL, very low device memory, or a lost WebGL context.
- Render only when something changes. Stop when idle, when the tab is hidden, or when the canvas is covered. Limit pixel ratio to 1.5 on phones and 2 on desktop.
- If frame rate stays low for two seconds, reduce points and pixel ratio. If it is still low, switch to the still.
- Dispose of everything on cleanup.

**Stop and report**, with screenshots of all six sections on phone and desktop, and frame timing under 4x CPU slowdown.

---

## 7. Phase E: scrolling and transitions

- **Lenis** for wheel scrolling on desktop only. Keep native touch scrolling. Turn it off for reduced motion. Make sure anchors, keyboard scrolling, find-in-page, back and forward positions, and scrollable panels all still work.
- Drive Lenis and the scene from one animation loop.
- Remove GSAP, ScrollTrigger and Motion from public pages. Use CSS and React's `<ViewTransition>`.
- **Project to case study:** the project's screenshot grows into the case-study hero while the camera moves through its doorway, in about 600 ms. Going back reverses it.
- **To the resume:** the building dims to a faint outline, so reading comes first.
- **Between other pages:** a short crossfade while the camera moves.
- Small feedback only: links draw an underline, buttons respond to press, images scale slightly on hover.
- Navigation must never wait for an animation. Unsupported browsers navigate normally.
- With reduced motion, everything appears at once and nothing is hidden.

**Stop and report**, with a short screen recording or frame sequence of the project transition.

---

## 8. Phase F: SEO and AI

- **Metadata:** unique title, description and canonical on every page from one helper. Remove the `keywords` lists and the false `next` and `prev` links. Keep the Google verification tag.
- **Share images:** generated per page with `opengraph-image`, in the new design.
- **JSON-LD:** real `<script type="application/ld+json">` tags in the server HTML. It currently uses `next/script`, so it only appears after JavaScript runs. Escape `<` in the output. Include:
  - `Person` with a stable `@id`, `WebSite` and `ProfilePage` on the homepage
  - `CreativeWork` or `SoftwareSourceCode` per project
  - `EducationalOccupationalCredential` for certificates
  - `BreadcrumbList` on inner pages
  - Correct `sameAs` links; the X link currently points to the wrong handle
- **Sitemap and robots:** replace `next-sitemap` with `app/sitemap.ts` and `app/robots.ts`, and delete the old files in `public/`. The current sitemap lists `/login` and the admin pages; remove them and add `noindex` to those pages.
- **AI crawlers:** allow GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot, Claude-User, Claude-SearchBot, PerplexityBot, Google-Extended, Applebot-Extended and CCBot. A named group ignores the `*` rules, so repeat the admin and login blocks in each one.
- **AI files:** `/llms.txt`, `/llms-full.txt` and a Markdown version of every public page (for example `/projects/eventflow.md`), all generated from the same data as the pages. Link each with `rel="alternate"` and send a canonical header back to the HTML page.
- **"Read as an AI" switch** in the footer: shows the current page as the clean text a machine gets. It is an ordinary link to the Markdown version, improved into an in-page view when JavaScript is available.
- Preview deployments must be `noindex`.

**Stop and report**, with the raw HTML head and JSON-LD of one page of each type.

---

## 9. Phase G: speed, polish and final checks

### Targets

Test a production build with mobile Lighthouse, using the median of five runs per page.

| Measure | Target |
|---|---|
| Lighthouse performance | 95 or more |
| Accessibility, best practices, SEO | 100 |
| Largest Contentful Paint | under 2.0 s |
| Cumulative Layout Shift | under 0.05 |
| Total Blocking Time | under 150 ms |
| JavaScript before the 3D loads | 180 KB compressed or less |
| Homepage total, including 3D | 700 KB or less |

The current homepage loads about 550 KB of compressed JavaScript. If a target cannot be met, show me what is using the budget and suggest a trade. Do not hide it.

### Checks

1. All public pages with JavaScript off, with reduced motion, and with the database unreachable.
2. Keyboard only, plus an automated axe check.
3. Chromium, Firefox and WebKit at all six widths. Look at every screenshot yourself and fix what looks wrong.
4. Slow 4G with 4x CPU slowdown, from first load to a case study and back.
5. Contact form success, error and rate-limit cases, without sending real mail.
6. Admin: log in, create, edit and delete a test item, but only on a non-production database.
7. JSON-LD, sitemap, robots, redirects, 404 and Markdown routes.

### Clean up

- Delete unused components, packages, the two background videos, cursor images and old fonts. Compress what remains in `public/`.
- Remove commented-out code and debug logs.
- Update `README.md` with setup, environment variable names only, scripts and how the scene works.

### Last pass

Look at the finished site as a strict design director. Name the three weakest things and fix them. Then remove one decorative element that is not earning its place.

**Final report:** before and after numbers against `docs/baseline.md`, anything unfinished, every remaining `TODO(kinesh)`, and the steps to release. Do not push or merge.

---

## Start now

Read the repo, check section 0, and begin Phase A. If something in the code contradicts this brief, tell me what you found and what you suggest before working around it.
