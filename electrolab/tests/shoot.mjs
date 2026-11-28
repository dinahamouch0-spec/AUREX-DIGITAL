// Quick visual inspection: screenshots of key screens + console errors + external requests.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.argv[2] ?? 'http://localhost:4173/';
const out = process.argv[3] ?? '/tmp/shots';
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errors = [];
const external = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(String(e)));
page.on('request', (r) => { const u = r.url(); if (!u.startsWith(base) && !u.startsWith('data:') && !u.startsWith('blob:')) external.push(u); });
await page.goto(base);
await page.waitForTimeout(1200);
await page.screenshot({ path: `${out}/01-intro-early.png` });
await page.waitForTimeout(2600);
await page.screenshot({ path: `${out}/02-intro.png` });
await page.keyboard.press('Enter');
await page.waitForTimeout(2000);
await page.screenshot({ path: `${out}/03-ch1.png` });
for (let i = 2; i <= 10; i++) {
  await page.keyboard.press('PageDown');
  await page.waitForTimeout(2200);
  await page.screenshot({ path: `${out}/ch${String(i).padStart(2, '0')}.png` });
}
await page.keyboard.press('l');
await page.waitForTimeout(1500);
await page.keyboard.press('1');
await page.waitForTimeout(300);
for (let i = 0; i < 14; i++) { await page.keyboard.press('ArrowRight'); await page.waitForTimeout(40); }
await page.keyboard.press('v');
await page.waitForTimeout(2200);
await page.screenshot({ path: `${out}/lab-induction.png` });
await page.keyboard.press('g');
await page.waitForTimeout(1800);
await page.screenshot({ path: `${out}/lab-grounded.png` });
console.log(JSON.stringify({ errors, external }, null, 1));
await browser.close();
