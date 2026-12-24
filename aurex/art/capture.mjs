// Captures the live concepts for the device mockups, and the social card.
// usage: BASE=http://localhost:3000 node art/capture.mjs
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const { chromium } = createRequire(import.meta.url)("playwright");
const base = process.env.BASE ?? "http://localhost:3000";
const out = fileURLToPath(new URL("../src/", import.meta.url));
const b = await chromium.launch();

await Promise.all(["serac", "corvane", "lowfire"].flatMap((slug) =>
  [["desktop", 1440, 900, 1, 4200], ["phone", 390, 844, 2, 2600]].map(async ([name, width, height, deviceScaleFactor, max]) => {
    const p = await b.newPage({ viewport: { width, height }, deviceScaleFactor, reducedMotion: "reduce" });
    await p.goto(`${base}/concepts/${slug}`, { waitUntil: "load" });
    // Viewport units would grow with a full-page capture, so freeze scrolling pieces first.
    await p.addStyleTag({ content: ".concept-bar{display:none!important} header{position:relative!important}" });
    const H = await p.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < H; y += height) { await p.evaluate((v) => scrollTo(0, v), y); await p.waitForTimeout(250); }
    await p.evaluate(() => scrollTo(0, 0));
    await p.waitForTimeout(300);
    await p.screenshot({ path: `${out}assets/${slug}-${name}.jpg`, type: "jpeg", quality: 88, fullPage: true, clip: { x: 0, y: 0, width, height: Math.min(H, max) } });
  })));

const p = await b.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: "reduce" });
await p.goto(base, { waitUntil: "load" });
await p.addStyleTag({ content: "header,.hero-w+div{display:none!important} section[aria-label=Introduction]{min-height:630px!important} .stage img{object-position:78% 60%!important}" });
await p.waitForTimeout(500);
await p.screenshot({ path: `${out}app/opengraph-image.jpg`, type: "jpeg", quality: 90 });
await b.close();
