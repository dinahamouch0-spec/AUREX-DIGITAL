// Records the live portfolio sites frame by frame: real scrolling, real clicks, the sites' own transitions.
// usage: BASE=http://localhost:3111 node record.mjs OUT   (run the AUREX website first)
import { createRequire } from "node:module"; import { mkdirSync } from "node:fs";
let pw; try { pw = createRequire(import.meta.url)("playwright"); } catch { pw = createRequire("/opt/node22/lib/node_modules/")("playwright"); }
const base = process.env.BASE ?? "http://localhost:3111", out = process.argv[2]; const only = process.argv.slice(3);
const D = [1440, 900, 2], M = [390, 844, 3];
const io = (x) => { x = Math.max(0, Math.min(1, x)); return x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2; };
// scroll: [f0, f1, target]  target = css px or a function run in the page. taps: [frame, selector function source]
const near = (txt, off = 0) => `(() => { const e = [...document.querySelectorAll('h1,h2,h3,label,button,dt,li,span,p')].find(e => e.textContent.trim().startsWith(${JSON.stringify(txt)})); return e.getBoundingClientRect().top + scrollY + ${off}; })()`;
const el = (sel, txt) => `[...document.querySelectorAll('${sel}')].find(e => e.textContent.trim() === ${JSON.stringify(txt)})`;
const JOBS = {
  "serac-d": { site: "serac", vp: D, f: [72, 228], scroll: [[96, 140, "SECTION:Column gown"]], taps: [[176, el("label", "38"), "Column gown"], [199, `[...document.querySelectorAll('button')].find(e => e.textContent.includes('Add to bag'))`]], dot: [152, 1010, 760] },
  "corvane-d": { site: "corvane", vp: D, f: [216, 306], scroll: [], taps: [[243, el("button", "Front")], [271, el("button", "Profile")]], dot: [224, 420, 700] },
  "corvane-m": { site: "corvane", vp: M, f: [294, 360], scroll: [[300, 344, "[...document.querySelectorAll('h2')].find(e => e.textContent.trim() === 'Model Two').getBoundingClientRect().top + scrollY - 150"]], taps: [] },
  "lowfire-m": { site: "lowfire", vp: M, f: [348, 440], scroll: [[358, 386, near("Save me a seat", -70)]], taps: [[395, el("label", "4")], [406, el("label", "Sat")], [417, el("label", "20:30")]], dot: [386, 330, 700] },
  "lowfire-d": { site: "lowfire", vp: D, f: [348, 440], scroll: [], taps: [], start: near("Scallops", -190) },
  ...Object.fromEntries(["serac", "corvane", "lowfire"].flatMap((s) => [[`${s}-hd`, { site: s, vp: D, f: [0, 1], scroll: [], taps: [] }], [`${s}-hm`, { site: s, vp: M, f: [0, 1], scroll: [], taps: [] }]])),
};
const b = await pw.chromium.launch();
await Promise.all(Object.entries(JOBS).filter(([k]) => !only.length || only.includes(k)).map(async ([name, j]) => {
  const [w, h, d] = j.vp, dir = `${out}/${name}`; mkdirSync(dir, { recursive: true });
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: d });
  await p.goto(`${base}/concepts/${j.site}`, { waitUntil: "networkidle" });
  await p.addStyleTag({ content: ".concept-bar{display:none!important} html{scroll-behavior:auto!important} ::-webkit-scrollbar{display:none} #dot{position:fixed;z-index:99;left:0;top:0;width:34px;height:34px;margin:-17px;border-radius:50%;background:rgba(128,128,128,.38);border:1.5px solid rgba(255,255,255,.9);opacity:0;pointer-events:none}" });
  await p.evaluate(async () => { const H = document.documentElement.scrollHeight; for (let y = 0; y < H; y += 600) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); } scrollTo(0, 0); await Promise.all([...document.images].map((i) => i.decode().catch(() => {}))); document.body.insertAdjacentHTML("beforeend", "<i id=dot></i>"); await new Promise((r) => setTimeout(r, 900)); });
  const at = async (t) => typeof t === "number" ? t : t.startsWith("SECTION:") ? p.evaluate((n) => { let e = [...document.querySelectorAll("h2,h3")].find((e) => e.textContent.trim() === n); while (e.parentElement && e.getBoundingClientRect().width < innerWidth * .95) e = e.parentElement; const r = e.getBoundingClientRect(); return r.top + scrollY + (r.height - innerHeight) / 2; }, t.slice(8)) : p.evaluate(t);
  let y0 = j.start ? await at(j.start) : 0; const legs = []; for (const [a, z, t] of j.scroll) { const y1 = await at(t); legs.push([a, z, y0, y1]); y0 = y1; }
  if (j.start) await p.evaluate((v) => scrollTo(0, v), y0);
  const pos = (f) => { for (const [a, z, s, e] of [...legs].reverse()) if (f >= a) return s + (e - s) * io((f - a) / (z - a)); return legs.length ? legs[0][2] : y0; };
  const pts = []; let cur = j.dot && [j.dot[0], j.dot[1], j.dot[2]];
  for (let f = j.f[0]; f < j.f[1]; f++) {
    for (const [tf, sel, sec] of j.taps) if (f === tf - 14 || (f === j.dot?.[0] && tf - 14 < f)) { // aim for the control
      const q = await p.evaluate(([s]) => { const r = eval(s).getBoundingClientRect(); return [r.left + Math.min(r.width / 2, 90), r.top + r.height / 2]; }, [sel]); pts.push([f, tf - 2, cur[1], cur[2], q[0], q[1], tf]); cur = [0, ...q]; }
    const tap = j.taps.find((t) => t[0] === f); if (tap) await p.evaluate((s) => { const e = eval(s); (e.querySelector("input") ?? e).click(); }, tap[1]);
    // The site's own CSS transitions, advanced by exactly one frame.
    await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => { for (const a of document.getAnimations()) { if (a.playState !== "paused") { a.pause(); a.currentTime = 0; } a.currentTime = Math.min((a.currentTime ?? 0) + 1000 / 30, a.effect.getComputedTiming().endTime); if (a.currentTime >= a.effect.getComputedTiming().endTime) a.finish(); } r(); })));
    if (j.dot) { const o = io((f - j.dot[0]) / 8) * (1 - io((f - (j.taps.at(-1)[0] + 12)) / 10)); let x = j.dot[1], y = j.dot[2], s = 1; for (const [a, z, xa, ya, xb, yb, tf] of pts) { const k = io((f - a) / (z - a)); x = xa + (xb - xa) * k; y = ya + (yb - ya) * k; s = 1 - .32 * Math.max(0, 1 - Math.abs(f - tf) / 4); }
      await p.evaluate(([x, y, o, s]) => { const e = document.getElementById("dot"); e.style.transform = `translate(${x}px,${y}px) scale(${s})`; e.style.opacity = o; }, [x, y, o, s]); }
    const a = pos(f), z = pos(f + .5), n = Math.max(1, Math.min(8, Math.ceil(Math.abs(z - a) / 5)));
    for (let i = 0; i < n; i++) { if (legs.length) await p.evaluate((v) => scrollTo(0, v), a + (z - a) * i / n); await p.screenshot({ path: `${dir}/${String(f).padStart(4, "0")}_${i}.jpg`, type: "jpeg", quality: 93 }); }
  }
  console.log(name, "ok");
}));
await b.close();
