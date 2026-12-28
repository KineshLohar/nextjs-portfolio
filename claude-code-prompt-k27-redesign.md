# v-2027: replace the building with K27 and the Core

You are on branch `v-2027` of my portfolio. The code so far follows an older brief: a green site with a dotted Mumbai building. **I have changed the design direction completely.** Your job is to keep the engineering and replace the look, the 3D and the motion.

This file replaces `claude-code-prompt-v2027.md`. Ignore that file and delete it in Stage 1.

Work through the seven stages in order. At the end of each one: run the checks, commit, send me the report it asks for, and **stop until I reply "continue"**.

---

## Before you start

**1. Check the design folder.** The repo root must contain:

```
design/hero-preview.png       the approved look
design/objects-preview.png    the other seven objects
design/hero-live-start.png    what the starting code below looks like in a browser
design/hero-reference.js      tested three.js code for the hero: camera, lights, materials
design/3d/web/*.glb           11 web-ready models
design/3d/build.py, textures.py, tex/   Blender source, only for later changes
```

If anything is missing, stop and tell me. Open the three images and the reference code, and study them before writing code.

**2. Facts from me.** Blank means use the fallback. Never invent a fact, number, client or date.

| Fact | My answer | Fallback |
|---|---|---|
| Do I still work at I-Pangram? | | Show the database dates; no `worksFor` in JSON-LD |
| Years I worked on Immarsify | | Leave out |
| One confirmed result for Immarsify | | Leave out |
| Interview Analysis: client work or my own? Which year? | | Leave out |
| Portrait at `public/portrait-2027.jpg` | | No portrait, and no stock or generated person |
| Production domain | | `https://kineshlohar.vercel.app` |

**3. Rules**
- Commit in small steps on `v-2027`. Do not push, merge or deploy.
- Treat the database as production: read only. Never print secrets or contact messages.
- No new runtime packages. `three` and `lenis` are already installed. Do not bring back GSAP, and do not add React Three Fiber.
- Read `node_modules/next/dist/docs/` before using Next.js caching, metadata or view transition APIs.
- Never detect Lighthouse or bots to serve them something different.

---

## What stays and what goes

I reviewed the branch. The build and lint pass, there is no sideways scrolling, and pages work from the saved snapshot when the database is down.

**Keep, and do not rewrite**
- Everything in `src/lib/data`, `src/lib/server-actions`, `src/db`, `src/models`, auth, rate limits, mail and admin
- `src/content/snapshot.*`, `src/content/case-studies.ts`, the project slugs, filters and redirects
- `src/scene/loop.ts`, `src/lib/when-idle.ts`, `src/lib/when-scrolled.ts`
- The ideas in `scene-canvas.tsx` (one canvas, loaded when idle, stills for weak devices) and `page-motion.tsx` (Lenis, native touch, quick navigation, Back and Forward handling)
- The pattern in `scene-slot.tsx`: the server sends a still, and the live scene takes over in the same place
- Anek Latin and `src/fonts`

**Remove completely**
- `src/scene/model.ts`, `model.worker.ts`, `shots.ts`, `stage.ts`, `director.ts`, and every still in `src/content/stills`
- The green, peach and yellow palette, dotted borders, balcony-shaped buttons, and `rounded-tr-[4rem]` corners
- All building words in ids, file names, comments and copy: terrace, living room, plant room, staircase, street door, lift, floors, doorways

---

## The look

**A product launch film from 2027.** Dark studio, precise machining, soft reflections, one electric colour.
- **The Core** is a computing block whose five layers show how I build software.
- **K27** is a small hovering robot, my AI co-worker, who guides visitors through the site.

Do not claim on the page that they are real products.

### Colour (dark only)

| Token | Hex | Use |
|---|---|---|
| `paper` | `#141416` | Background |
| `well` | `#0C0C0D` | Recessed areas |
| `glass` | `#303034` | Raised surfaces, inputs |
| `ink` | `#F1F1EE` | Text |
| `ink-soft` | `#B4B4B0` | Secondary text |
| `volt` | `#D4FF3F` | Main button, active state, light in the 3D |
| `on-volt` | `#111111` | Text on volt |

Volt covers less than about 5% of any screen. No green surfaces, no second accent, no text gradients.

### Type and layout
- Headlines: Anek Latin at width 125, weight 750, large, with tight line height. Body: 17 to 18 px, width 100, weight 400, under 75 characters a line.
- Buttons are full pills. Images have one small radius (12 px).
- Text sits on calm background, never over busy 3D.
- Design for 360, 390, 768, 1024, 1440 and 1920 px.

### Avoid
All-caps labels above headings, 01/02/03 numbering, text joined by middle dots, glass cards, glowing borders, star fields, grid floors, floating blobs, custom cursors, count-up numbers, loading screens, and the same fade-in on every section. Do not copy Bhavya Dhanwani's layout or ideas; only the colour family is shared.

---

## The models

All are in `design/3d/web/`. Copy them to `public/3d/`. They use meshopt compression and WebP textures. Up is +Y and fronts face +Z. I loaded all of them in three.js 0.188 without errors.

| File | Size | Named parts to animate |
|---|---|---|
| `core.glb` | 293 KB | `core_0_rods`, `core_1_infra`, `core_2_data`, `core_3_intelligence`, `core_4_api`, `core_5_interface` |
| `k27.glb` | 268 KB | `k27_body`, `k27_eye`, `k27_vane_l`, `k27_vane_r`, `k27_thruster`, `k27_fin` |
| `core-phone.glb`, `k27-phone.glb` | 171 KB, 123 KB | The same parts, lighter |
| `cart.glb` | 40 KB | `cart_body`, `cart_pins`, `cart_light`, `cart_screen` (clean UVs: put the project screenshot here) |
| `portal.glb` | 80 KB | `portal_frame`, `portal_room`, `portal_furniture`, `portal_lamp` |
| `flow.glb` | 142 KB | `flow_gateway`, `flow_auth`, `flow_events`, `flow_tickets`, `flow_notify`, `flow_tubes`, `flow_capsules`, `flow_base` |
| `pdf.glb` | 131 KB | `pdf_sheet_1` to `pdf_sheet_6`, `pdf_cubes`, `pdf_cubes_lit` |
| `lens.glb` | 213 KB | `lens_barrel`, `lens_ring_a`, `lens_ring_b`, `lens_ring_c`, `lens_iris`, `lens_wave`, `lens_glass` |
| `arch.glb` | 98 KB | `arch_frame`, `arch_plate_1` to `arch_plate_6` |
| `plug.glb` | 72 KB | `plug_head`, `plug_cable`, `plug_socket` |

Load them with `GLTFLoader` and `MeshoptDecoder` from `three/addons`. **Never set position, rotation or scale directly on a named part:** the compressed files store their own transforms there, and the parts will jump. Wrap each named part in its own group first, and animate the group. `design/hero-reference.js` shows how. Match only the top-level named parts, because their child meshes have similar names.

### Lighting recipe (this is what makes it look premium)

A default three.js setup makes these models look flat and grey. `design/hero-reference.js` is a tested start with the camera and lights below. It already gets the framing, metal and volt colour right. It still lacks contact shadows, believable glass blocks, a brighter circuit board and deep blacks between the layers. Those are yours to add.

1. **Environment:** a small scene of glowing rectangles on near-black, baked once with `PMREMGenerator`. Panels, as position and size: key (-5, 6.5, 6) 5x3; right rim (7, 4.5, -1.5) 1.6x6; top back strip (-4, 4, -5) 7x1.4; low front (1.5, -0.5, 8) 7x1.2; and a volt strip (6, -1, -5) 0.6x5. Aim each at the centre.
2. **One soft directional light** from the key side for shape and contact shadow.
3. **Tone mapping:** AgX, starting at exposure 1.15. Give the material named `lime_light` an unlit volt colour with tone mapping off, so it stays exactly `#D4FF3F`.
4. **Glass:** three.js cannot show glass behind glass, and stacked transmissive parts turn blurry. Use real transmission on at most one part in view. Make all other glass a transparent physical material with low opacity, strong reflections and bright edges. This matters most for `arch`, `pdf` and `flow`.
5. **Bloom** on volt only, small and soft, on capable desktops.

**Camera that matches the hero preview:** vertical field of view 23 degrees at 16:9, position (0.15, 3.2, 13.6), looking at (-0.35, 0.05, 0). Core at (2.35, -1.72, -1.0), turned 33 degrees, scale 0.86, with the layers above the base raised by a further 0.42, 0.84, 1.26 and 1.68, and the rods stretched 1.76 times. K27 at (-0.35, 0.25, 2.6), turned 17 degrees, scale 0.86, tilted slightly.

---

## Stage 1: clear the old design

1. Tag the current state: `git tag building-version`. Commit the `design/` folder. Delete the old prompt file.
2. Remove everything in the "Remove completely" list. Replace the colour tokens and restyle buttons, forms, filters, project pictures and admin with the new ones. Update `themeColor`.
3. Rename the homepage sections and their ids: `hero`, `about`, `projects`, `skills`, `experience`, `contact`. Fix every link that used the old ids.
4. **Navigation:** Home, Projects, Resume & education, and a volt Contact button. On phones, a full-screen menu that also works without JavaScript.
5. **New copy**
   - Hero: "I build full-stack products, AI tools and virtual spaces." Buttons: "See projects", "Contact me".
   - About heading: "I work on the whole stack"
   - Skills heading: "How I build a product"
   - Contact heading: "Tell me what you want to build"
   - 404: "This page is unplugged"
6. **Content fixes from my review**
   - Skills: rename "Payments and services" to "AI and services". Order from top to bottom: Interface, API, AI and services, Data, Deployment. Hide tools that say "Not in a project shown here".
   - Experience: newest first, with the job and the degree only. School certificates belong on the resume page.
   - Resume page title: "Resume & education", with jump links to Work, Education and Certificates.
7. Use a temporary crop of `design/hero-preview.png` as the hero still.

**Done when** no old colour, word or file is left (prove it with a search), and build, lint and typecheck pass.
**Report:** screenshots of every page at 390 and 1440 px.

---

## Stage 2: the hero, live

This stage decides whether the site looks premium. Take your time.

1. Start from `design/hero-reference.js`. Build the new scene code in `src/scene/`: `assets.ts` (loading, caching, disposal), `studio.ts` (renderer, environment, materials), `quality.ts` (levels), `director.ts` (page and scroll to scene), and `scenes/hero.ts`.
2. Give every scene the same shape, so later ones are easy to add: load, enter, update with scroll progress and pointer, leave, dispose.
3. **Opening move, about 2 seconds:** the Core is closed and dark. A volt line runs around the base. The layers part one after another. K27's eye lights, it lifts, and it turns to the visitor. Name and buttons are readable from the first paint.
4. **K27 feels alive:** a slow hover, side vanes that react to movement, a blink every few seconds, and eye and body following the pointer with a slight delay. On phones it reacts to scrolling and taps.
5. **Portrait framing for phones:** name first, machines below, nothing cropped badly.
6. **Compare** a live screenshot with `design/hero-preview.png` side by side. List every difference in light, metal, glass and colour, fix them, and compare again. At least three rounds.

**Done when** the live hero looks as good as the preview or better.
**Report:** the final side-by-side image, the phone version, a short recording, and frame rate. **I must approve this before you go on.**

---

## Stage 3: the homepage story

Use sticky sections with normal scroll distance. Scrolling is never trapped, every scene plays forwards and backwards, and any stopping point looks composed. No two sections use the same move.

| Section | What happens |
|---|---|
| About | K27 flies in close until its eye fills the frame. The camera passes through the ring and comes out facing the text, and the portrait if there is one. |
| Projects | The Core ejects one cartridge per project, with its real screenshot on `cart_screen`. As each project reaches the middle, its cartridge opens and its own object rises out: `portal` for Immarsify, `flow` for EventFlow, `pdf` for AI PDF Chatbot, `lens` for Interview Analysis. |
| Skills | The Core pulls fully apart. The open layer slides forward and lights, and the others dim. It follows the existing `<details>` list: `core_5` Interface, `core_4` API, `core_3` AI and services, `core_2` Data, `core_1` Deployment. |
| Experience | K27 travels along a rail of light and docks beside each entry. |
| Contact | The Core closes. When a message is really sent, it becomes a capsule, K27 carries it in, and the block pulses once. An error makes K27 look at the field. |

**How the project objects move**
- **Portal:** the view shifts with the pointer or scroll, so the room feels deeper than its frame. The lamp switches on.
- **Flow:** capsules travel from gateway to services, then to notifications. The base of each block lights as one arrives.
- **PDF:** the sheets fan out and shed cubes. A few light up and return as the highlighted answer.
- **Lens:** the rings turn against each other, the iris opens, and `lens_wave` moves like a voice.

**Done when** the whole page tells one continuous story on desktop and phone.
**Report:** a recording of the full scroll at both sizes, and three screenshots per section.

---

## Stage 4: 3D on every other page

| Page | Scene |
|---|---|
| `/projects` | A deep rack of cartridges with real screenshots. Hovering or focusing a project slides its cartridge out and turns it to the viewer. Filters rearrange the rack. |
| `/projects/[slug]` | The project's own object as a large hero, then again in close-up beside "Key decisions". Projects without one use a cartridge with their screenshot. |
| `/resume` | The glass archive beside the text. The plate for the entry being read slides out and lights. Reuse the six plates for all entries. Never behind the text, and hidden in print. |
| 404 | The Core is dark, with the plug pulled out. K27 looks at the plug, then at the visitor. |
| `/login` | K27 asleep, as a still image. |
| `/admin` | No 3D. |

The project list and filters must keep working as plain HTML links.

**Report:** screenshots of each page at 390 and 1440 px, and download size per page.

---

## Stage 5: transitions between pages

- **Project to case study:** the cartridge flies to the camera, its screenshot fills the frame, and becomes the case-study picture. About 800 ms. Going back reverses it. Build on the existing `ViewTransition` and `page-motion.tsx`.
- **To the resume:** the Core turns side-on and its layers become the glass plates.
- **Other pages:** K27 darts ahead and the camera follows. About 600 ms.
- **Headlines:** letters settle from normal to wide, once per page.
- **Small details:** buttons compress on press, links draw a line, K27 glances at the hovered main button.
- New text is readable at once, any animation can be interrupted, and scroll position stays right with Back and Forward.
- Add a small visible button that pauses ambient motion.
- With reduced motion, everything appears immediately and the stills are used.

**Report:** a recording of each transition, forwards and back.

---

## Stage 6: SEO and AI

1. `app/sitemap.ts` and `app/robots.ts` replace `next-sitemap`. Delete the old files in `public/`, which still list admin pages.
2. JSON-LD in the server HTML, with `<` escaped: `Person` with a stable `@id`, `WebSite` and `ProfilePage` on the homepage; `CreativeWork` or `SoftwareSourceCode` per project; `EducationalOccupationalCredential` for certificates; `BreadcrumbList` on inner pages.
3. A new share image per page with `opengraph-image`, using the new renders.
4. `/llms.txt`, `/llms-full.txt` and a Markdown version of every public page, from the same data as the pages. Add `rel="alternate"` links, and a canonical header pointing to the HTML page.
5. Allow GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot, Claude-User, Claude-SearchBot, PerplexityBot, Google-Extended, Applebot-Extended and CCBot. Repeat the admin and login blocks inside each named group.
6. A "Read as an AI" link in the footer that shows the current page as clean text.
7. `noindex` on login, admin and preview deployments.

**Report:** the head and JSON-LD of one page of each type, and the contents of `llms.txt`.

---

## Stage 7: speed, quality and clean-up

### Quality levels

| Level | Who | What |
|---|---|---|
| High | Capable desktops | Full models, one real glass part, bloom, soft shadow, pixel ratio up to 2 |
| Medium | Phones and average laptops | Phone models, simple glass, baked shadow, no bloom, pixel ratio up to 1.5 |
| Still | Reduced motion, data saver, no WebGL, weak devices | Rendered stills for every scene |

Build the levels in from Stage 2 and finish them here. Measure real frame time and step down by itself if it stays slow. Capture new stills from the live scenes by updating `scripts/capture-stills.mjs` (AVIF, 60 KB or less).

### Targets (production build, median of five mobile Lighthouse runs)

| Measure | Target |
|---|---|
| Performance | 90 on mobile, 95 on desktop |
| Accessibility, best practices, SEO | 100 |
| Largest Contentful Paint | under 2.0 s |
| Layout shift | under 0.05 |
| Total Blocking Time | under 200 ms |
| JavaScript before 3D | 180 KB compressed or less |
| Homepage total | 2 MB on desktop, 1.3 MB on phones |

Load models in order of need: the hero first, project objects only as their section comes near. If looks and speed conflict, keep the desktop rich and simplify the phone.

### Checks
1. JavaScript off, reduced motion, database unreachable.
2. Keyboard only, plus an automated axe check.
3. Chromium, Firefox and WebKit at all six widths. Look at every screenshot yourself.
4. Memory: visit every page twice and confirm that models and textures are released.
5. Contact form success, error and rate limit, without sending real mail.

### Clean up
- Delete the background videos, cursor images, old share images, starter SVGs, unused components and unused packages (check `next-sitemap`, `lineicons`, `@tabler/icons-react`, `autoprefixer`, and whichever date picker is not needed).
- Replace `public/projects/portfolio.webp` with a screenshot of the new site.
- Update `README.md`.

### Last pass
Judge the site as a strict design director. Compare each page with `hero-preview.png` and `objects-preview.png`. Name the three weakest things and fix them. A page that looks cheaper than the previews is not finished.

**Final report:** results against `docs/baseline.md`, anything unfinished, every remaining `TODO(kinesh)`, and the steps to release.

---

Start with "Before you start", then do Stage 1 and stop.
