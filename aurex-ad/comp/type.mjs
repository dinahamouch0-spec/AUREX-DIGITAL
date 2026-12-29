// Renders the typography layer to transparent PNGs, four sub-frames each for real motion blur.
// usage: node comp/type.mjs OUT [--sub 4] [--frames a:b[:step]]
import { createRequire } from "node:module"; import { fileURLToPath } from "node:url"; import { mkdirSync, existsSync } from "node:fs";
const req = createRequire(import.meta.url); let pw; try { pw = req("playwright"); } catch { pw = createRequire("/opt/node22/lib/node_modules/")("playwright"); }
const [out, ...r] = process.argv.slice(2), opt = (k, d) => { const i = r.indexOf(k); return i < 0 ? d : r[i + 1]; };
const SUB = +opt("--sub", 4), [a, b, st = 1] = opt("--frames", "0:450").split(":").map(Number); mkdirSync(out, { recursive: true });
const jobs = []; for (let f = a; f < b; f += st) for (let s = 0; s < SUB; s++) jobs.push([f, s]);
const br = await pw.chromium.launch({ args: ["--allow-file-access-from-files"] }); let n = 0;
await Promise.all([0, 1, 2].map(async () => {
  const p = await br.newPage({ viewport: { width: 1080, height: 1920 } }); await p.goto(new URL(opt("--page", "./type.html"), import.meta.url).href); await p.waitForFunction("window.ready");
  while (jobs.length) { const [f, s] = jobs.shift(); const path = `${out}/t_${String(f).padStart(4, "0")}_${s}.png`;
    await p.evaluate((t) => draw(t), (f + (s / SUB) * 0.5) / 30); await p.screenshot({ path, omitBackground: true }); n++; }
}));
await br.close(); console.log(n, "layers");
