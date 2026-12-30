# Portfolio of Kinesh Lohar

A Next.js site where one 3D scene follows the visitor through every page. 16,384 small blocks (7,744 on phones) form a name, a city, a living room or an eye, and K27, a small robot, shows the way. All text is in the HTML, so the site also works without JavaScript, without WebGL and with reduced motion.

## Start

You need Node.js 22.18 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:3000. The public pages need no settings: without a database they show the content that is saved in `src/content/snapshot.json`.

For the admin area, the contact form and live content, add a `.env` file. Never commit it.

| Variable | For |
| --- | --- |
| `MONGO_URI` | the content, the sign-in and the contact messages |
| `TOKEN_SECRET` | the sign-in |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | pictures and the resume file |
| `SMTP_SERVER_HOST`, `SMTP_SERVER_USERNAME`, `SMTP_SERVER_PASSWORD`, `SITE_MAIL_RECIEVER` | mail from the contact form |

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | starts the site for development |
| `npm run build`, `npm start` | builds the site, and serves that build |
| `npm run typecheck`, `npm run lint`, `npm test` | the checks to run before a commit |
| `npm run snapshot` | saves the public content of the database to `src/content/snapshot.json`; it only reads the database |
| `npm run share-images -- http://localhost:3000 [page ...]` | takes the pictures in `public/share` from the running site |

## Where things are

| Place | What it holds |
| --- | --- |
| `src/app/(main)` | the public pages |
| `src/app/admin`, `src/app/login` | the admin area |
| `src/content` | texts that are not in the database: the homepage and the skill layers. Projects and their case studies are edited in the admin area |
| `src/lib/data`, `src/lib/server-actions` | reading and changing the content |
| `src/lib/seo.tsx`, `src/content/site.ts` | titles, structured data, and every page as Markdown for AI tools |
| `src/matter` | the 3D scene |
| `design` | the prototype, the source of K27 and the script that packs it |

## How the matter works

- `names.ts` lists the forms and says how the blocks of each one move.
- `shapes.ts` builds the forms. It runs in a worker (`worker.ts`, ordered by `forge.ts`), so the page never waits for it.
- `store.ts` holds the scenes of every page and `S`, a plain object with everything that moves. GSAP and the scroll change it. Do not turn it into React state.
- `swarm.tsx` moves and draws the blocks on the graphics card. Each kind of motion is its own small program.
- `stage.tsx` has the camera, the light, K27 and the tuner, which finds a quality that the device can hold.
- `play.ts` has what a visitor can do: choose a room, buy a ticket, type a name.
- `warm.ts` compiles the programs in the background, before the loader opens.

A section or a page belongs to a scene through its attributes: `data-film` on the page and `data-scene` on the section have the names that `store.ts` uses.

## Add a new form

As an example, a form with the name `rocket`:

1. **Name it.** Add `"rocket"` to `drawn` in `src/matter/names.ts`.
2. **Build it.** Write `const rocket: Build = (out, k, N) => { ... }` in `src/matter/shapes.ts`, and add it to `forms` at the end of the file. Call `add` for a single block and `box` for a whole piece.
   - The form should fit between -5 and 5 to the sides and between -3 and 4 in height. The floor is at -3.1.
   - Stay below `N` blocks, because the rest is cut off. Multiply your counts by `k`, the share of the blocks that the device draws.
   - Tones: 0 graphite, 1 ceramic, 2 volt light, 3 titanium, 4 white light. Volt is a spark, so give it to few blocks.
   - Use `rnd` and `between` instead of `Math.random`, so that the form is the same on every visit.
3. **Let it move, if it should.** Add its name to `motions` in `names.ts`, and a branch `else if (f == ${m.rocket})` to the program `motion` in `src/matter/swarm.tsx`. There `g` is the group of a block, the fifth argument of `add`, so parts can move on their own. A form without its own motion stands still.
4. **Give it a place.** In `src/matter/store.ts`, use `f.rocket` in a scene. For the case study of a new project, add one line to `films` with the slug of the project: `rocket: caseStudy("rocket", f.rocket, "Ready to launch.")`. Without that line the page shows the city.
5. **Draw its panel.** For a project, add a small drawing under its slug to `drawings` in `shapes.ts`. It is the picture on the ring of the projects page.
6. **Look at it.** Check the section on a wide and on a narrow screen, and scroll slowly over both of its edges. The scenes have separate values for phones: `phone`, `far`, `azPhone` and `botPhone`.
7. **Take its share image.** Run `npm run share-images -- http://localhost:3000 rocket`, and add the slug to `pictured` in `src/lib/seo.tsx`.

## The font and K27

- The font files hold only the letters that the site uses. `scripts/subset-font.py` makes them again from the full font, and the command is in its first lines.
- `design/3d/pack-k27.mjs` packs K27 into `public/k27.glb`. How to run it is also in its first lines.
