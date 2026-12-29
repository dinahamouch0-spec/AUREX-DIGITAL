// Films the two fictional pages. usage: node record.mjs IMG_DIR OUT
import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module"; const { chromium } = createRequire(import.meta.url)("playwright");
const D = path.dirname(new URL(import.meta.url).pathname), [IMG, OUT] = process.argv.slice(2), b = await chromium.launch();
for (const [job, page, vp, s, a, z] of [["before-d","before",[1440,900],3,0,1],["before-m","before",[390,844],3,0,1],["after-m","after",[390,844],3,400,401],["after-d","after",[1440,900],2,160,276]]) {
  const p = await b.newPage({ viewport: { width: vp[0], height: vp[1] }, deviceScaleFactor: s }), t = path.join(D, `.${job}.html`), dir = path.join(OUT, job); fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(t, fs.readFileSync(path.join(D, page + ".html"), "utf8").replaceAll("IMG/", "file://" + path.resolve(IMG) + "/")); await p.goto("file://" + t); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
  for (let f = a; f < z; f++) { const n = f >= 190 && f < 217 ? 6 : 1; for (let j = 0; j < n; j++) { await p.evaluate(x => draw(x), f + (n > 1 ? .45 * ((j + .5) / n - .5) : 0)); await p.screenshot({ path: `${dir}/${String(f).padStart(4, "0")}_${j}.jpg`, quality: 95, type: "jpeg" }); } }
  fs.unlinkSync(t); await p.close(); console.log(job, "ok");
} await b.close();
