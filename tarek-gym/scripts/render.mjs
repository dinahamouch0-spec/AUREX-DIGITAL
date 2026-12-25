// Photographs the 3D plates into src/assets/*.webp. Only needed when a price or plate design changes.
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { writeFileSync, readFileSync, rmSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = new URL('..', import.meta.url).pathname;
const js = (await build({ entryPoints: [root + 'src/scene.js'], bundle: true, write: false, format: 'iife', globalName: 'S' })).outputFiles[0].text;
const font = readFileSync(root + 'node_modules/@fontsource-variable/alexandria/files/alexandria-latin-wght-normal.woff2').toString('base64');
const b = await chromium.launch();
const p = await b.newPage();
await p.setContent(`<style>@font-face{font-family:"Alexandria Variable";font-weight:100 900;src:url(data:font/woff2;base64,${font})}</style>`);
await p.addScriptTag({ content: js });
for (const [name, size] of [['gym', 1000], ['physio', 1000], ['hussein', 1000], ['abbas', 1000], ['barbell', 1200]]) {
  const url = await p.evaluate(([n, s]) => S.still(n, s), [name, size]);
  const tmp = `${root}src/assets/${name}.png`;
  writeFileSync(tmp, Buffer.from(url.split(',')[1], 'base64'));
  execFileSync('python3', ['-c', 'import sys;from PIL import Image;i=Image.open(sys.argv[1]);i.crop(i.getbbox()).save(sys.argv[2],quality=86)', tmp, `${root}src/assets/plate-${name}.webp`]);
  rmSync(tmp);
}
await b.close();
