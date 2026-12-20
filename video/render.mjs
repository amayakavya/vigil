/* Renders the submission video.
     node render.mjs                     the whole film, to build/vigil-seva.mp4
     node render.mjs --stills 5,40,60    single frames, to build/still-*.png
     node render.mjs --voice voice.m4a [--trim 0.6]   lays a recorded voice under the rendered film
   Needs Playwright (PLAYWRIGHT, a path to its package) and ffmpeg (FFMPEG).
   CHROME names a browser when Playwright has not fetched its own. */
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { readFile, mkdir, rm, writeFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, ".."), OUT = path.join(HERE, "build");
const require = createRequire(import.meta.url);
const FFMPEG = process.env.FFMPEG || path.join(homedir(), "vigil-data/ffmpeg/node_modules/ffmpeg-static/ffmpeg");
const { LINES, DURATION } = require("./script.js");
const FPS = 30, WORKERS = 4;
const arg = k => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1]; };
const ff = a => { const r = spawnSync(FFMPEG, ["-hide_banner", "-loglevel", "error", "-y", ...a], { stdio: "inherit" }); if (r.status) process.exit(1); };
const film = path.join(OUT, "vigil-seva.mp4"), voiced = path.join(OUT, "vigil-seva-voice.mp4");

if (arg("--voice")) {
  // --trim is the reader's lag behind the captions, taken off the front. The last second is
  // faded, which loses the tap that stops the recorder. Speech is brought to -16 LUFS.
  const af = `atrim=start=${Number(arg("--trim") || 0)},asetpts=PTS-STARTPTS,highpass=f=80,afftdn=nr=8,loudnorm=I=-16:TP=-1.5:LRA=11,afade=t=in:d=0.2,afade=t=out:st=${(DURATION - 1.8).toFixed(2)}:d=0.3,apad`;
  ff(["-i", film, "-i", path.resolve(arg("--voice")), "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-af", af, "-ar", "48000", "-ac", "2", "-c:a", "aac", "-b:a", "192k", "-t", String(DURATION), "-movflags", "+faststart", voiced]);
  console.log(voiced); process.exit(0);
}

const { chromium } = require(process.env.PLAYWRIGHT || path.join(homedir(), "Documents/Playground/node_modules/playwright"));
const TYPE = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".wasm": "application/wasm", ".png": "image/png", ".woff2": "font/woff2" };
const server = createServer(async (q, s) => {
  const f = path.join(ROOT, decodeURIComponent(new URL(q.url, "http://x").pathname));
  if (!f.startsWith(path.resolve(ROOT))) { s.writeHead(403).end(); return; }
  try { const b = await readFile(f); s.writeHead(200, { "Content-Type": TYPE[path.extname(f)] || "application/octet-stream" }).end(b); } catch { s.writeHead(404).end(); }
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const URL0 = `http://127.0.0.1:${server.address().port}`;
await mkdir(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined });

// the phone's two screens, from the app itself: its opening, and the demo node's verdict
{
  const p = await (await browser.newContext({ viewport: { width: 400, height: 864 }, deviceScaleFactor: 2, serviceWorkers: "block" })).newPage();
  await p.goto(`${URL0}/docs/index.html#/simple`); await p.waitForTimeout(800);
  await p.screenshot({ path: path.join(OUT, "phone-1.png") });
  await p.click("#q-demo"); await p.waitForSelector("#check:not([hidden])");
  for (let i = 0; i < 11 && !(await p.textContent("#q-word")).startsWith("Replace"); i++) { await p.click("#q-next:not([disabled])"); await p.waitForTimeout(400); }
  console.log("phone verdict:", await p.textContent("#q-word"), await p.textContent("#q-score"));
  await p.waitForTimeout(700);
  await p.screenshot({ path: path.join(OUT, "phone-2.png") });
}

async function open() {
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, serviceWorkers: "block" });
  // inside the film the board has no clock of its own, and draws its plots at twice size for the camera
  await ctx.addInitScript(() => { if (location.search === "?film") { window.requestAnimationFrame = () => 0; Object.defineProperty(window, "devicePixelRatio", { get: () => 2 }); } });
  const p = await ctx.newPage();
  p.on("pageerror", e => { console.error("page:", e.message); process.exitCode = 1; });
  await p.goto(`${URL0}/video/index.html`);
  await p.evaluate(() => window.ready);
  return p;
}

if (arg("--stills")) {
  const p = await open();
  for (const t of arg("--stills").split(",").map(Number)) { await p.evaluate(t => draw(t), t); await p.screenshot({ path: path.join(OUT, `still-${t}.png`) }); }
} else {
  const frames = path.join(OUT, "frames"), total = Math.round(DURATION * FPS);
  await rm(frames, { recursive: true, force: true }); await mkdir(frames);
  let next = 0;
  await Promise.all(Array.from({ length: WORKERS }, async () => {
    const p = await open();
    for (let i; (i = next++) < total;) {
      await p.evaluate(t => draw(t), i / FPS);
      await p.screenshot({ path: path.join(frames, `${String(i).padStart(5, "0")}.jpg`), type: "jpeg", quality: 96 });
      if (i % 500 === 0) console.log(`${i} of ${total}`);
    }
  }));
  // a silent track is laid in, since some upload forms refuse a file without one
  ff(["-framerate", String(FPS), "-i", path.join(frames, "%05d.jpg"), "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo", "-shortest",
    "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-profile:v", "high",
    "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart", film]);
  await rm(frames, { recursive: true });
  const ts = s => { const ms = Math.round(s * 1000); return `${new Date(ms).toISOString().slice(11, 19)},${String(ms % 1000).padStart(3, "0")}`; };
  await writeFile(path.join(OUT, "vigil-seva.srt"), LINES.map((l, i) => `${i + 1}\n${ts(l.start)} --> ${ts(l.end - 0.12)}\n${l.text}\n`).join("\n"));
  console.log(film);
}
await browser.close(); server.close();
