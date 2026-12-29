# v-2027: living matter

You are on branch `v-2027` of my portfolio (Next.js App Router, Tailwind 4, MongoDB). The code there follows an old brief: a green site with a dotted building. **I have replaced that design with a working prototype.** Your job is to bring the prototype into this codebase, connect it to my real content, and extend it to every page.

This file replaces every earlier prompt. Delete `claude-code-prompt-v2027.md` in Stage 1.

**The most important rule: port the prototype, do not reinvent it.** It has been designed, tested and approved. Start from its code. Change its look or motion only where this file asks for it.

Work through the six stages in order. At the end of each: run the checks, commit, send the report, and **stop until I reply "continue"**.

---

## Before you start

**1. Check the design folder.** The repo root must contain:

```
design/prototype/        the working prototype (React Three Fiber, GSAP, Lenis)
design/shots/            how each section must look at 1280 x 720
design/3d/               Blender source of the K27 robot, only for later changes
```

If anything is missing, stop and tell me. Then run the prototype and use it fully: scroll it, click everything, type a name, use the command bar.

```
cd design/prototype && npm install && npm run build && npx serve dist
```

**2. Facts from me.** Blank means use the fallback. Never invent a fact, number, client or date.

| Fact | My answer | Fallback |
|---|---|---|
| Do I still work at I-Pangram? | | Use the database dates |
| One confirmed result for Immarsify | | Leave out |
| Interview Analysis: client work or my own? Which year? | | Leave out |
| Production domain | | `https://kineshlohar.vercel.app` |

**3. Rules**
- Commit in small steps on `v-2027`. Do not push, merge or deploy.
- The database is production: read only. Never print secrets or contact messages.
- **Pin these versions.** `three` 0.188, which is in the repo now, does not work with `postprocessing`.

```
three@0.187.0  @types/three@0.187  @react-three/fiber@9.8.2  @react-three/postprocessing@3.2.3
postprocessing@6.39.6  gsap@3.15.1  lenis@1.3.32
```

- No other runtime packages without asking me.
- Read `node_modules/next/dist/docs/` before using Next.js caching, metadata or view transition APIs.
- Never detect Lighthouse or bots to serve them something different.

---

## The idea

**My 2027: matter becomes programmable, and software builds itself around you.** The whole site is made from one body of 16,384 small machined blocks. They never disappear and nothing is swapped in. The same blocks rebuild themselves into every part of my story, on every page. K27, a small hovering robot, guides the visitor.

### How the prototype works

| File | Job |
|---|---|
| `src/shapes.js` | Every form as a list of blocks: position, size, rotation, tone, group |
| `src/Swarm.jsx` | The simulation. Pass 1 moves the blocks of one form. Pass 2 carries them between two forms and applies pointer and click forces. The mesh then only reads the result. |
| `src/Stage.jsx` | Studio lighting, scroll director and camera, K27, automatic quality, bloom and tone mapping |
| `src/store.js` | One entry per section: form, camera, screen position, K27's place and line |
| `src/main.jsx` | Page content, interactions, loader, command bar |

**Keep these decisions. Each one fixed a real problem.**
- Each form is its own small shader program. One large shader froze a Windows laptop for many seconds.
- The simulation runs once per block, not once per corner.
- Shaders compile in the background, before the first frame.
- Quality is tuned before the intro starts, so the canvas never resizes while scrolling.
- Tone mapping always runs, so colours match at every quality level.
- **Sections join without a seam.** Camera, form, K27 and any scroll-driven value must end a section exactly where the next one begins. An earlier version reset the camera's slow drift at every boundary, which showed as a one-frame jump. When you add a section or page, freeze time, step the scroll 1 px at a time across the boundary, and confirm that the camera's step there is no larger than the steps around it.
- A choice made in one section, such as a skill layer, is stored per form in `S.picks`, so it never changes another form.
- `S` is a plain object that GSAP animates. Do not turn it into React state.

### Colour

| Token | Hex | Use |
|---|---|---|
| `paper` | `#141416` | Background |
| `glass` | `#303034` | Controls |
| `ink` | `#F1F1EE` | Text |
| `ink-soft` | `#B4B4B0` | Secondary text |
| `volt` | `#D4FF3F` | Main button, active state, a few blocks |
| `on-volt` | `#111111` | Text on volt |

Volt is a spark, not a theme. Blocks are mostly graphite, ceramic white and titanium, with warm white lights. No green surfaces anywhere.

Headlines use Anek Latin at width 125 and weight 750. Body text is 17 to 18 px. Sentence case. No all-caps labels, numbered markers, glass cards, custom cursors or star fields.

---

## Stage 1: the prototype inside Next.js

1. Tag the old state: `git tag building-version`. Commit `design/`. Delete the old prompt file.
2. **Remove the building:** `src/scene/model.ts`, `model.worker.ts`, `shots.ts`, `stage.ts`, `director.ts`, their stills, the green, peach and yellow tokens, dotted borders, and all building words in ids, file names, comments and copy.
3. **Keep and do not rewrite:** `src/lib/data`, `src/lib/server-actions`, `src/db`, `src/models`, auth, rate limits, mail, admin, the content snapshot, case studies, slugs, filters and redirects.
4. **Port the prototype to TypeScript** in `src/matter/`, keeping the file split above.
   - One `<Canvas>` in the public layout. It stays mounted while pages change.
   - Load all 3D code with a dynamic import, client only. Pages stay Server Components, and only small parts are client components.
   - Every word on the page is in the server HTML and readable without JavaScript.
   - Replace `page-motion.tsx` with the prototype's Lenis setup, but keep its handling of Back, Forward and native touch.
   - Clean up every listener, timer, tween, render target, geometry and texture on unmount. React Strict Mode must not create things twice.
   - Remove the test hooks (`window.__TEST`, `__S`, `__three` and similar), or limit them to development.
5. **Homepage:** all nine sections, exactly as in the prototype.

**Done when** the boundary check above passes for all eight section changes on desktop and phone, each section matches its picture in `design/shots/` at 1280 x 720, every interaction from the prototype works, and build, lint and typecheck pass.
**Report:** side-by-side images of all nine sections, the phone version at 390 px, and a recording of one full scroll. **I must approve this before you go on.**

---

## Stage 2: the loader and real content

**Loader.** Port it from the prototype.
- It follows five real steps: fonts, forms, shaders, K27, tuning. Never fake the progress.
- When ready, K27's eye closes and the screen breaks into tiles that fall away.
- Show it only on the first page of a visit. Never show it again while moving between pages.
- The page's HTML exists underneath it from the start. It must open by itself after 8 seconds, on any error, without JavaScript, and at once with reduced motion.

**Real content.** Replace the text written into the prototype with data from the existing data layer.
- Projects, skills, work, education and certificates come from the database, with the snapshot as fallback. Reuse `case-studies.ts` and `groupSkills`.
- Rename the skill layer "Payments and services" to "AI and services". Order: Interface, API, AI and services, Data, Deployment. Hide tools that no project used.
- The AI PDF Chatbot section answers three prepared questions about me from real page content, and says that the answers are prepared.
- The contact form uses the existing Server Action. **The launch plays only after the server confirms.** On an error, the matter shakes once and K27 looks at the field. Remove the "preview" wording.
- The command bar matches words to pages and projects in the browser. It does not call an AI service.

**Navigation:** Projects, Skills, Resume & education, Contact. On phones, a full-screen menu that also works without JavaScript.

**Report:** a list of what comes from where, plus the site running with the database unreachable.

---

## Stage 3: matter on every page

Every public page uses the same blocks. Add new forms to `shapes.js` in the same style: build them, look at a render from the page's camera, name what looks weak, improve them, and look again. At least two rounds each.

| Page | Form | Interaction |
|---|---|---|
| `/projects` | A ring of nine panels, one per project | Drag to spin it. Hovering or focusing a project in the list turns its panel to the front and lights it. Filters rebuild the ring with only the matching projects. |
| `/projects/[slug]` | The project's own form in three states: scattered for the problem, half built for the decisions, complete for the result | Scrolling builds it. The interaction from the homepage works here too. |
| `/resume` | A wall of plates, one per degree and certificate | The plate for the entry being read slides out and lights. It stays beside the text, never behind it, and is hidden in print. |
| 404 | The digits 404, collapsing | Every click makes them fall apart and try again. K27 shrugs. |
| `/login` | The calm sea of blocks | None |
| `/admin` | No 3D | |

**Forms for the other projects**
- Project management app: a board with columns, and cards that move across
- This portfolio: K27's face, built from blocks
- Nike storefront: a plain running shoe of my own design, with no logo
- Discord clone: speech bubbles joined by a voice wave
- Mojito landing page: a tall glass with rising blocks

Real screenshots stay on every project page as normal images. The 3D never replaces the information.

**Report:** each page at 390 and 1440 px, and a recording of every interaction.

---

## Stage 4: motion between pages

- Changing pages never reloads the scene. The current form breaks up and flies into the next page's form in about 1.2 seconds, while the new text appears at once.
- **Opening a project:** K27 darts ahead, the matter follows, and the screenshot grows into place with `<ViewTransition>`. Going back reverses it.
- **To the resume:** the helix unwinds into the wall of plates.
- Headline letters stretch from narrow to wide once, as in the prototype.
- Any motion can be interrupted. Back, Forward, anchors, keyboard scrolling and find-in-page keep working.
- Add a small button that pauses ambient motion, and a sound button that is **off by default**: soft clicks when matter lands and a low hum while it flies, made with the Web Audio API and no audio files.
- With reduced motion, forms change instantly and nothing drifts.

**Report:** a recording of each transition, forwards and back.

---

## Stage 5: SEO and AI

1. `app/sitemap.ts` and `app/robots.ts` replace `next-sitemap`. Delete the old files in `public/`; they still list admin pages.
2. JSON-LD in the server HTML, with `<` escaped: `Person` with a stable `@id`, `WebSite` and `ProfilePage` on the homepage; `CreativeWork` or `SoftwareSourceCode` per project; `EducationalOccupationalCredential` for certificates; `BreadcrumbList` on inner pages.
3. A share image per page, made from its matter form.
4. `/llms.txt`, `/llms-full.txt` and a Markdown version of every public page, from the same data. Add `rel="alternate"` links and a canonical header to the HTML page.
5. Allow GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot, Claude-User, Claude-SearchBot, PerplexityBot, Google-Extended, Applebot-Extended and CCBot. Repeat the admin and login blocks inside each named group.
6. A "Read as an AI" link in the footer that shows the page as clean text.
7. The homepage keeps a real `<h1>`. `noindex` on login, admin and preview deployments.

**Report:** the head and JSON-LD of one page of each type, and `llms.txt`.

---

## Stage 6: speed, checks and clean-up

**Where the prototype stands, compressed:** about 450 KB of JavaScript, 450 KB for K27 and 112 KB for the font. Improve it:
- Build the forms in a Web Worker with `OffscreenCanvas`. Build only the first two before the intro and the rest while idle.
- Compress K27 with meshopt and share its textures.
- Subset the font to 60 KB or less.
- Keep admin code out of public pages.
- Stop drawing when the tab is hidden, the canvas is covered, or motion is paused.

| Measure (production build, median of five runs) | Target |
|---|---|
| JavaScript before the 3D | 180 KB or less |
| Everything on the homepage | 1 MB on desktop, 800 KB on phones |
| Loader on a mid-range laptop with a normal connection | under 3 seconds |
| Frame rate after tuning | 50 or more on an ordinary laptop, 40 or more on a mid-range phone |
| Lighthouse performance, inner pages | 90 or more on mobile |
| Lighthouse performance, homepage | 75 or more on mobile, 90 or more on desktop |
| Accessibility, best practices, SEO | 100 |
| Layout shift | under 0.05 |

If a target cannot be met, show me what is using the budget and suggest a trade. Do not hide it.

**Checks**
1. JavaScript off, WebGL off, reduced motion, database unreachable.
2. Keyboard only, plus an automated axe check.
3. Chromium, Firefox and WebKit at 360, 390, 768, 1024, 1440 and 1920 px. Look at every screenshot yourself.
4. Visit every page twice and confirm that memory does not keep growing.
5. Contact form success, error and rate limit, without sending real mail.

**Clean up:** delete background videos, cursor images, old share images, starter SVGs, unused components and unused packages. Replace `public/projects/portfolio.webp` with a shot of the new site. Update `README.md`, including how to add a new form.

**Last pass:** look at the site as a strict design director. Name the three weakest moments and fix them.

**Final report:** results against `docs/baseline.md`, anything unfinished, every remaining `TODO(kinesh)`, and the steps to release.

---

Start with "Before you start", then do Stage 1 and stop.
