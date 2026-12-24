/** End-to-end checks against the production build. Usage: npm run build && npm test */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { launch } from '../scripts/browser.mjs';

const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.xml': 'application/xml', '.txt': 'text/plain' };
// Serve with the CSP that netlify.toml ships, so a violation fails here first.
const csp = (await readFile('netlify.toml', 'utf8')).match(/Content-Security-Policy = "([^"]+)"/)[1];
let post = { status: 200, body: '' };
const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://x').pathname;
  if (req.method === 'POST') {
    post.body = '';
    for await (const c of req) post.body += c;
    return res.writeHead(post.status).end();
  }
  const send = async (file, code) => { const data = await readFile(`dist${file}`); res.writeHead(code, { 'Content-Type': types[extname(file)] ?? 'text/plain', 'Content-Security-Policy': csp }).end(data); };
  try { await send(path.endsWith('/') ? `${path}index.html` : path, 200); } catch { await send('/404.html', 404); }
}).listen(0);
const base = `http://localhost:${server.address().port}`;

const browser = await launch();
let failures = 0;
const ok = (name, pass, detail = '') => { if (!pass) failures++; console.log(`${pass ? 'ok  ' : 'FAIL'} ${name}${pass || !detail ? '' : `: ${detail}`}`); };
async function open(path, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...options });
  const page = await context.newPage();
  page.errors = [];
  page.on('console', (m) => m.type() === 'error' && page.errors.push(m.text()));
  page.on('pageerror', (e) => page.errors.push(e.message));
  page.response = await page.goto(base + path);
  return page;
}
const text = (p, s) => p.locator(s).textContent();

const suites = {
  async layout() {
    await Promise.all([320, 375, 768, 1024, 1440, 1920].flatMap((width) => ['/', '/privacy/', '/404.html'].map(async (path) => {
      const p = await open(path, { viewport: { width, height: 800 } });
      const over = await p.evaluate(() => {
        const w = document.documentElement.clientWidth;
        // The page clips sideways overflow, so look for clipped text as well.
        return [...document.querySelectorAll('h1,h2,h3,p,a,button,label,li')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && getComputedStyle(e).position !== 'fixed' && !e.closest('.trap') && (r.right > w + 1 || r.left < -1); }).map((e) => e.textContent.trim().slice(0, 30));
      });
      ok(`layout ${path} at ${width}`, !over.length, over.join(' | '));
      await p.context().close();
    })));
  },
  async accessibility() {
    await Promise.all([['/', 1280], ['/', 375], ['/privacy/', 1280], ['/thanks/', 1280], ['/404.html', 1280]].map(async ([path, width]) => {
      const p = await open(path, { viewport: { width, height: 800 }, reducedMotion: 'reduce' });
      for (const d of await p.locator('details').all()) await d.evaluate((e) => { e.removeAttribute('name'); e.open = true; });
      const { violations } = await new AxeBuilder({ page: p }).analyze();
      ok(`axe ${path} at ${width}`, !violations.length, violations.map((v) => `${v.id} (${v.nodes.map((n) => n.target).slice(0, 4)})`).join('; '));
      ok(`one h1 ${path} at ${width}`, await p.locator('h1').count() === 1);
      await p.context().close();
    }));
  },
  async studies() {
    const p = await open('/');
    await p.locator('#shade-2').check();
    await p.locator('#height-f').check();
    ok('lamp price follows height', await text(p, '#lamp-price') === '$320');
    await p.click('#lamp-add'); await p.click('#lamp-add');
    ok('bag counts', (await text(p, '#bag-list')).includes('2 × Bottle floor lamp'));
    ok('bag total', (await text(p, '#bag-sum')).includes('$640'));
    await p.click('#bag-list button');
    ok('bag empties', await p.locator('#bag-empty').isVisible());
    await p.click('#lamp-switch');
    ok('lamp switches on', await p.getAttribute('#lamp-switch', 'aria-pressed') === 'true');
    await p.focus('#salt-hour'); await p.keyboard.press('End');
    ok('salt clock by keyboard', await text(p, '#salt-time') === '23:00');
    const shot = () => p.locator('#cloth').evaluate((c) => c.toDataURL());
    await p.locator('#loom').scrollIntoViewIfNeeded(); await p.waitForTimeout(1500);
    const before = await shot();
    await p.locator('#tie-grid button').first().click(); await p.waitForTimeout(1500);
    ok('cloth reweaves', await shot() !== before);
    ok('proof readings', /^\d+ KB$/.test(await text(p, '#m-size')) && await text(p, '#m-third') === '0', await text(p, '#m-size'));
    await p.locator('.panels').evaluate((e) => window.scrollTo({ top: e.getBoundingClientRect().top + scrollY - 650, behavior: 'instant' }));
    await p.waitForTimeout(200);
    ok('process panels fold on scroll', !['none', 'matrix(1, 0, 0, 1, 0, 0)'].includes(await p.locator('.panels li').first().evaluate((e) => getComputedStyle(e).transform)));
    ok('no console or CSP errors', !p.errors.length, p.errors.join('; '));
    await p.context().close();
  },
  async form() {
    const p = await open('/');
    await p.locator('.folds summary').nth(1).click();
    await p.locator('[data-need=shop]').click();
    ok('service link preselects need', await p.locator('#need-shop').isChecked());
    await p.click('#brief [type=submit]');
    ok('empty form shows errors', (await text(p, '#email-e')).length > 0);
    ok('focus goes to first error', await p.evaluate(() => document.activeElement.id) === 'name');
    await p.fill('#name', 'Test Person'); await p.fill('#email', 'nope'); await p.fill('#project', 'A test & a check');
    await p.click('#brief [type=submit]');
    ok('bad email rejected', await p.getAttribute('#email', 'aria-invalid') === 'true');
    await p.fill('#email', 'test@example.com');
    post.status = 500; await p.click('#brief [type=submit]');
    await p.locator('#form-status p').waitFor();
    ok('failed send keeps the brief', await p.inputValue('#project') === 'A test & a check');
    post.status = 200; await p.click('#brief [type=submit]');
    await p.locator('#sent').waitFor();
    const sent = new URLSearchParams(post.body);
    ok('form payload', sent.get('form-name') === 'brief' && sent.get('need') === 'shop' && sent.get('project') === 'A test & a check', post.body);
    await p.context().close();
  },
  async navigation() {
    const p = await open('/', { viewport: { width: 375, height: 800 } });
    await p.click('.menu-open');
    ok('menu opens', await p.locator('#menu').isVisible());
    await p.keyboard.press('Escape');
    ok('escape closes menu, focus returns', await p.locator('#menu').isHidden() && await p.evaluate(() => document.activeElement.className) === 'menu-open');
    await p.click('.menu-open'); await p.click('#menu a[href="/#process"]');
    ok('menu link closes and travels', await p.locator('#menu').isHidden() && p.url().endsWith('#process'));
    const bad = [];
    for (const path of ['/', '/privacy/', '/thanks/', '/404.html']) {
      await p.goto(base + path);
      for (const href of new Set(await p.$$eval('a[href^="/"], a[href^="#"]', (a) => a.map((x) => x.href)))) {
        const url = new URL(href);
        const res = await fetch(url), html = await res.text();
        if (!res.ok || (url.hash && !html.includes(`id="${url.hash.slice(1)}"`))) bad.push(`${path} > ${href}`);
      }
    }
    ok('internal links resolve', !bad.length, bad.join(', '));
    ok('unknown address gives 404', (await p.goto(`${base}/nope`)).status() === 404);
    await p.context().close();
    const n = await open('/', { javaScriptEnabled: false });
    ok('readable without JavaScript', await n.locator('h1').isVisible() && await n.locator('.sheet-static').isVisible());
    await n.context().close();
  },
};
const results = await Promise.allSettled(Object.values(suites).map((run) => run()));
results.forEach((r, i) => r.status === 'rejected' && ok(Object.keys(suites)[i], false, r.reason.message));
await browser.close();
server.close();
console.log(failures ? `\n${failures} failed` : '\nAll passed');
process.exit(failures ? 1 : 0);
