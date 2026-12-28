// Draws the still pictures of every scene in Chrome, from the live scenes themselves, and saves them as small AVIF files.
// "start" is the first frame of the opening move, for visitors who are about to get the live scene.
// Usage: npm run stills [-- <output folder>]      Set CHROME if Chrome is somewhere unusual.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { stripTypeScriptTypes } from "node:module";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import sharp from "sharp";

const LIMIT = 60 * 1024;
const out = process.argv[2] ?? "src/content/stills";
const chrome = [
  process.env.CHROME,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].find((path) => path && existsSync(path));
if (!chrome) throw new Error("Chrome not found. Set CHROME to its path.");

const page = /* html */ `<!doctype html>
<section id="skills" hidden><details open></details><details></details><details></details><details></details><details></details></section>
<script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script>
<script type="module">
  import { levels } from "/scene/quality";
  import { createStudio } from "/scene/studio";
  import { heroCuts, loadStory } from "/scene/scenes/story";
  const send = (path, body) => fetch(path, { method: "POST", body });
  try {
    const story = ["hero", "about", "skills", "experience", "experience", "contact"].map((beat) => {
      const text = document.createElement("div");
      text.dataset.beat = beat;
      return text;
    });
    async function save(canvas, name, width) {
      const blob = await new Promise((done) => canvas.toBlob(done));
      await send("/still/" + name + "/" + width, blob);
    }
    // Phones get the lighter models, so their still shows those as well.
    for (const [shape, level, width] of [["wide", "high", 1250], ["tall", "medium", 744]]) {
      const canvas = document.createElement("canvas");
      const studio = createStudio(canvas, levels[level]);
      const scene = await loadStory(studio, story);
      const cut = heroCuts[shape];
      const area = { width, height: Math.round((width * cut.height) / cut.width) };
      // Drawn twice as large, and made smaller afterwards: the still has the clean edges of a sharp screen.
      studio.setSize(area.width, area.height, 2);
      scene.fit(area, { left: 0, top: 0, ...area }, { phone: shape === "tall", beside: false });
      for (const [name, rested] of [["hero-" + shape, true], ["hero-" + shape + "-start", false]]) {
        scene.enter(rested);
        scene.update({ step: 0, place: 0, read: 0, pointer: null, speed: 0 });
        studio.render(scene.scene, scene.camera);
        await save(canvas, name, width);
      }
      if (shape === "wide") {
        const [width, height] = [900, 800];
        studio.setSize(width, height, 2);
        scene.fit({ width, height }, { left: 0, top: 0, width, height }, { phone: false, beside: false });
        for (const [place, name] of [[1, "about"], [2, "skills"], [3, "experience"], [5, "contact"]]) {
          // K27 needs a moment to turn its head, and the open layer to come out.
          for (let i = 0; i < 120; i++) scene.update({ step: 16, place, read: 0.5, pointer: null, speed: 0 });
          studio.render(scene.scene, scene.camera);
          await save(canvas, name, width);
        }
      }
      scene.dispose();
      studio.dispose();
    }
    await send("/done", "");
  } catch (error) {
    await send("/done", String(error.stack ?? error));
  }
</script>`;

const types = { ".js": "text/javascript", ".glb": "model/gltf-binary" };
/** The files the page asks for: three.js, the scene code without its types, and the models. */
function file(url) {
  if (url.startsWith("/three/")) return readFileSync(`node_modules${url}`);
  if (url.startsWith("/scene/")) return stripTypeScriptTypes(readFileSync(`src${url}.ts`, "utf8"));
  return readFileSync(`public${url}`);
}

mkdirSync(out, { recursive: true });
const profile = mkdtempSync(join(tmpdir(), "stills-"));

await new Promise((resolve, reject) => {
  let browser;
  const server = createServer(async (request, response) => {
    const { url } = request;
    try {
      if (request.method !== "POST") {
        if (url === "/") return response.setHeader("content-type", "text/html").end(page);
        const body = file(url);
        return response.setHeader("content-type", types[extname(url)] ?? "text/javascript").end(body);
      }
      const body = Buffer.concat(await request.toArray());
      if (url.startsWith("/still/")) {
        const [, , name, width] = url.split("/");
        const path = join(out, `${name}.avif`);
        let still;
        for (let quality = 66; !still || still.length > LIMIT; quality -= 4) {
          still = await sharp(body).removeAlpha().resize(Number(width)).avif({ quality, effort: 6, chromaSubsampling: "4:4:4" }).toBuffer();
        }
        writeFileSync(path, still);
        console.log(`${path}  ${(still.length / 1024).toFixed(1)} KB`);
      } else {
        browser.kill();
        server.close();
        server.closeAllConnections();
        if (body.length) reject(new Error(body.toString()));
        else resolve();
      }
      response.end();
    } catch {
      response.writeHead(404).end();
    }
  }).listen(0, "127.0.0.1", () => {
    const { port } = server.address();
    browser = spawn(chrome, ["--headless=new", "--no-first-run", `--user-data-dir=${profile}`, `http://127.0.0.1:${port}/`], { stdio: "ignore" });
    browser.on("error", reject);
  });
  setTimeout(() => {
    browser?.kill();
    server.close();
    reject(new Error("Timed out after two minutes."));
  }, 120_000).unref();
}).finally(() => new Promise((done) => setTimeout(done, 500)).then(() => rmSync(profile, { recursive: true, force: true, maxRetries: 5 })));
