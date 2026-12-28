// Draws every stop of the 3D scene in Chrome and saves it as a small AVIF still.
// Usage: npm run stills [-- <output folder>]      Set CHROME if Chrome is somewhere unusual.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { stripTypeScriptTypes } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";

const out = process.argv[2] ?? "src/content/stills";
const chrome = [
  process.env.CHROME,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].find((path) => path && existsSync(path));
if (!chrome) throw new Error("Chrome not found. Set CHROME to its path.");

const page = /* html */ `<!doctype html><canvas id="c"></canvas>
<script type="importmap">{"imports":{"three":"/three/three.module.js"}}</script>
<script type="module">
  import { Vector3, PerspectiveCamera } from "three";
  import { Stage } from "/scene/stage";
  import { frames, shotFor } from "/scene/shots";
  import { buildModel, FLOOR, ROOF } from "/scene/model";
  const send = (path, body) => fetch(path, { method: "POST", body });
  try {
    const canvas = document.querySelector("canvas");
    const stage = new Stage(canvas, buildModel());
    await stage.ready();
    const floors = {};
    const sent = [];
    for (const [shape, { width, height }] of Object.entries(frames)) {
      stage.setSize(width, height, 1);
      const frame = { left: 0, top: 0, width, height };
      for (const stop of ["terrace", "living-room", "gallery", "plant-room", "staircase", "street-door"]) {
        // No layer is lit in the plant room picture: the page lights it with an overlay.
        const shot = shotFor(stop, shape, { index: 0, count: 4, floor: -1 });
        stage.draw([{ shot, shape, frame, fit: "cover", area: frame, soft: 0 }]);
        // toBlob copies the picture at once, so the next one can be drawn while this one is saved.
        sent.push(new Promise((done) => canvas.toBlob(done)).then((blob) => send("/still/" + stop + "-" + shape, blob)));
        if (stop === "plant-room") {
          const camera = new PerspectiveCamera(shot[6], width / height);
          camera.position.set(...shot.slice(0, 3));
          camera.lookAt(...shot.slice(3, 6));
          camera.updateMatrixWorld();
          const place = (x, y) => {
            const p = new Vector3(x, y, 7).project(camera);
            return Math.round((p.x * 0.5 + 0.5) * width) + " " + Math.round((0.5 - p.y * 0.5) * height);
          };
          floors[shape] = [0, 1, 2, 3, 4].map((f) => {
            const y = ROOF - FLOOR * (f + 1);
            return [-1, 1].map((s) => "M" + [[4.9, 0.95], [8.5, 0.95], [8.5, 2.6], [4.9, 2.6]].map(([x, h]) => place(s * x, y + h)).join("L") + "Z").join("");
          });
        }
      }
    }
    await Promise.all(sent);
    await send("/floors", JSON.stringify(floors));
    await send("/done", "");
  } catch (error) {
    await send("/done", String(error.stack ?? error));
  }
</script>`;

mkdirSync(out, { recursive: true });
const profile = mkdtempSync(join(tmpdir(), "stills-"));

await new Promise((resolve, reject) => {
  let browser;
  const server = createServer(async (request, response) => {
    try {
      const { url } = request;
      if (request.method === "POST") {
        const body = Buffer.concat(await request.toArray());
        if (url.startsWith("/still/")) {
          const file = join(out, `${url.slice(7)}.avif`);
          let still;
          for (let quality = 40; !still || still.length > 40 * 1024; quality -= 4) {
            still = await sharp(body).removeAlpha().avif({ quality, effort: 5 }).toBuffer();
          }
          writeFileSync(file, still);
          console.log(`${file}  ${(still.length / 1024).toFixed(1)} KB`);
        } else if (url === "/floors") {
          writeFileSync(join(out, "floors.json"), `${JSON.stringify(JSON.parse(body), null, 2)}\n`);
        } else {
          browser.kill();
          server.close();
          if (body.length) reject(new Error(String(body)));
          else resolve();
        }
        return response.end();
      }
      if (url === "/") return response.setHeader("content-type", "text/html").end(page);
      response.setHeader("content-type", "text/javascript");
      if (url.startsWith("/three/")) return response.end(readFileSync(`node_modules/three/build/${url.slice(7)}`));
      if (/^\/scene\/\w+$/.test(url)) return response.end(stripTypeScriptTypes(readFileSync(`src${url}.ts`, "utf8")));
      response.writeHead(404).end();
    } catch (error) {
      reject(error);
    }
  });
  server.listen(0, "127.0.0.1", () => {
    browser = spawn(chrome, ["--headless=new", "--no-first-run", `--user-data-dir=${profile}`, `http://127.0.0.1:${server.address().port}/`]);
  });
  setTimeout(() => {
    browser?.kill();
    server.close();
    reject(new Error("Timed out after a minute."));
  }, 60_000).unref();
});
rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
