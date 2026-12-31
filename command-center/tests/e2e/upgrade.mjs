/**
 * Version 1 to 2 and back, at one address, as an installed app would experience it. Invented records only.
 *   node tests/e2e/upgrade.mjs <folder with the version 1 build> <folder with the new build>
 */
import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { demo, full } from './demo.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const [V1, V2] = process.argv.slice(2); let dir = V1, failed = false; const ok = (s) => console.log(`  ok    ${s}`);
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = createServer((q, r) => { const p = normalize(decodeURIComponent(q.url.split('?')[0])), f = join(dir, p === '/' ? 'index.html' : p); if (!existsSync(f)) { r.writeHead(404).end(); return; } r.writeHead(200, { 'content-type': TYPE[extname(f)] ?? 'application/octet-stream', 'cache-control': 'no-cache' }).end(readFileSync(f)); }).listen(4181);
const browser = await chromium.launch(), URL_ = 'http://localhost:4181/';
const file = (d) => ({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(typeof d === 'string' ? d : JSON.stringify(d)) });
async function open() {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true, reducedMotion: 'reduce' }), page = await ctx.newPage(), errors = []; page.setDefaultTimeout(10000); page.on('pageerror', (e) => errors.push(e.message)); await page.goto(URL_);
  const load = async (d) => { const [c] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: 'Load a private file' }).click()]); await c.setFiles(file(d)); await page.getByRole('navigation', { name: 'Main' }).waitFor(); };
  const backup = async () => { await page.goto(`${URL_}#/settings`); const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export backup' }).first().click()]); return JSON.parse(readFileSync(await dl.path(), 'utf8')); };
  return { ctx, page, errors, load, backup };
}
/** Every field of every old record is still there, with the same value. */
const holds = (old, now, path = '') => { for (const [k, v] of Object.entries(old)) { if (v && typeof v === 'object') holds(v, now?.[k] ?? {}, `${path}/${k}`); else assert.deepEqual(now?.[k], v, `${path}/${k}`); } };
const byId = (d) => Object.fromEntries(Object.entries(d.data).filter(([, x]) => Array.isArray(x)).map(([k, x]) => [k, Object.fromEntries(x.map((r) => [r.id, r]))]));
try {
  const a = await open(); await a.load(demo()); const before = await a.backup();
  await a.page.evaluate(() => navigator.serviceWorker.ready); await a.page.waitForTimeout(1500);
  dir = V2; await a.page.reload(); await a.page.evaluate(async () => { await (await navigator.serviceWorker.getRegistration()).update(); }); await a.page.waitForTimeout(2500);
  const update = a.page.getByRole('button', { name: /^(Update|Reload|Refresh)/ }); if (await update.count()) await update.first().click(); else await a.page.reload();
  await a.page.getByRole('link', { name: 'Personal' }).or(a.page.getByRole('button', { name: 'Customize' })).or(a.page.getByRole('button', { name: 'Export business only' })).first().waitFor(); ok('An installed version 1 updates itself to version 2');
  const after = await a.backup(); const old = byId(before); for (const k of ['updatedAt', 'lastBackupAt']) delete old.settings.app[k]; /* exporting notes its own time */ holds(old, byId(after)); assert.equal(after.schemaVersion, before.schemaVersion); assert.deepEqual(a.errors, []); ok('Every record and every field from version 1 is unchanged after the update');
  dir = V1; const b = await open(); const v2 = full(); await b.load(v2); await b.page.goto(`${URL_}#/finance`); const revenue = async (p) => (await p.locator('dl > *', { has: p.getByText('Received revenue', { exact: true }) }).locator('dd').first().innerText()).trim();
  assert.equal(await revenue(b.page), '$1,190.00'); const back = byId(await b.backup()); for (const k of ['clients', 'deals', 'projects', 'invoices', 'transactions', 'tasks', 'savings']) assert.equal(Object.keys(back[k]).length, v2.data[k].length, k); assert.deepEqual(b.errors, []); ok('Version 1 opens a version 2 backup with the same clients, invoices, payments and savings (rollback)');
} catch (e) { failed = true; console.log(`  FAIL  ${e.stack.split('\n').slice(0, 6).join('\n')}`); }
await browser.close(); server.close(); process.exit(failed ? 1 : 0);
