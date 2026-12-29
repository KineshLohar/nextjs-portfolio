// Takes the pictures in public/share from the site itself: the title of each page beside its form.
// Start the site first, then run: npm run share-images -- http://localhost:3000 [page ...]
// It needs Google Chrome. If it is somewhere else, give its address in the variable CHROME.
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

const [base = "http://localhost:3000", ...only] = process.argv.slice(2);
const chrome = process.env.CHROME ?? { win32: "C:/Program Files/Google/Chrome/Application/chrome.exe", darwin: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" }[process.platform] ?? "google-chrome";

const addresses = [...(await (await fetch(`${base}/sitemap.xml`)).text()).matchAll(/<loc>(.+?)<\/loc>/g)].map(([, url]) => new URL(url).pathname);
const pages = addresses.map((path) => ({ path, name: path.split("/").pop() || "home" })).filter(({ name }) => !only.length || only.includes(name));

const browser = spawn(chrome, ["--headless=new", "--no-first-run", "--hide-scrollbars", "--remote-debugging-port=0", `--user-data-dir=${mkdtempSync(join(tmpdir(), "share-"))}`, "about:blank"]);
process.on("exit", () => browser.kill());
const port = await new Promise((found) => browser.stderr.on("data", (text) => { const match = String(text).match(/ws:\/\/[^:]+:(\d+)/); if (match) found(match[1]); }));
const [tab] = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).filter(({ type }) => type === "page");
const socket = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((open) => (socket.onopen = open));
const answers = new Map();
socket.onmessage = ({ data }) => {
  const { id, result, error } = JSON.parse(data);
  answers.get(id)?.(error ? Promise.reject(new Error(error.message)) : result);
};
let last = 0;
const send = (method, params) => new Promise((done) => (answers.set(++last, done), socket.send(JSON.stringify({ id: last, method, params }))));
const run = async (expression) => (await send("Runtime.evaluate", { expression, awaitPromise: true })).result.value;

await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false });
// The still version of the site, which has no intro to wait for.
await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
// Each frame counts as 1/60 second, so a slow computer gets the best quality as well.
await send("Page.addScriptToEvaluateOnNewDocument", {
  source: `{ let now = 1000; const next = requestAnimationFrame.bind(window); const tick = () => { now += 1000 / 60; next(tick); }; next(tick);
    performance.now = () => now; window.requestAnimationFrame = (draw) => next(() => draw(now)); }`,
});
const onlyTitle = `header, footer, .ask, .switches, #bubble { display: none !important }
  [data-film] * { visibility: hidden }
  [data-film] :is(h1, h1 *, h1 + p, .lead) { visibility: visible }`;

mkdirSync("public/share", { recursive: true });
for (const { path, name } of pages) {
  await send("Page.navigate", { url: base + path });
  const end = Date.now() + 60_000;
  while (!(await run(`document.documentElement.classList.contains("live")`))) {
    if (Date.now() > end) throw new Error(`${path}: the matter did not start`);
    await sleep(200);
  }
  await run(`document.head.append(Object.assign(document.createElement("style"), { textContent: ${JSON.stringify(onlyTitle)} }))`);
  await sleep(2500);
  const { data } = await send("Page.captureScreenshot", { format: "jpeg", quality: 84 });
  writeFileSync(`public/share/${name}.jpg`, Buffer.from(data, "base64"));
  console.log(name);
}
process.exit();
