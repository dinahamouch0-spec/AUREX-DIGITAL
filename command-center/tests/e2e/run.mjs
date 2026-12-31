/**
 * Acceptance run against the production build in a real browser, using
 * throwaway browser profiles. Nothing here touches your own records.
 *
 *   npm run test:e2e
 *   STARTER=private/aurex-starter.json npm run test:e2e   (start from your own file)
 *   SHOTS=1 npm run test:e2e                              (also save screenshots)
 */
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
let chromium, devices;
try { ({ chromium, devices } = require('playwright')); } catch { console.error('Playwright is needed for this run: npm i -D playwright && npx playwright install chromium'); process.exit(1); }

// STANDALONE=1 opens the single HTML file from disk; APP_FILE=path tests a particular copy of it.
const FILE = process.env.APP_FILE ?? (process.env.STANDALONE && 'dist-standalone/AUREX-Command-Center.html');
// CLOUD=1 runs everything signed in, against the stand-in service in tests/cloud.
const CLOUD = !!process.env.CLOUD;
const PORT = 4179, URL_ = CLOUD ? 'http://localhost:4192/' : FILE ? pathToFileURL(FILE).href : `http://localhost:${PORT}/`, OUT = 'tests/e2e/screenshots';
mkdirSync(OUT, { recursive: true });
const server = FILE || CLOUD ? null : spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: ['ignore', 'ignore', 'inherit'], detached: true });
let serverExited = false;
server?.on('exit', () => { serverExited = true; });
const results = [];
const pass = (name) => { results.push([true, name]); console.log(`  ok    ${name}`); };
const PAGES = ['/', '/founder', '/clients', '/pipeline', '/projects', '/tasks', '/calendar', '/finance', '/invoices', '/documents', '/upwork', '/portfolio', '/analytics', '/goals', '/black-beast', '/personal', '/settings'];
const VIEWS = ['/clients?view=messages', '/pipeline?view=today', '/pipeline?view=list', '/finance?view=reports', '/finance?view=closing', '/finance?view=planner', '/finance?view=summary', '/upwork?view=connects', '/upwork?view=score', '/upwork?view=calculator', '/upwork?view=templates', '/upwork?view=catalog', '/personal?view=deen', '/personal?view=education', '/personal?view=physique', '/personal?view=review'];

async function open(browser, opts = {}, data) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true, reducedMotion: 'reduce', ...opts });
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));
  // A reload waits for saves on their way, as a person would; losing the connection mid-save is tested in tests/cloud.
  let saving = 0; const isSave = (r) => /rpc\/sync_push/.test(r.url());
  page.on('request', (r) => { if (isSave(r)) saving++; }); for (const e of ['requestfinished', 'requestfailed']) page.on(e, (r) => { if (isSave(r)) saving--; });
  const reload = page.reload.bind(page); page.reload = async (o) => { if (CLOUD) do { await page.waitForTimeout(150); } while (saving); return reload(o); };
  await page.goto(URL_);
  if (CLOUD) {
    const { totp } = await import('../cloud/totp.mjs');
    await page.getByLabel('Email').fill(`qa-${Math.random()}@example.com`); await page.getByLabel('Password').fill('correct horse battery'); await page.getByRole('button', { name: 'Sign in' }).click();
    await page.getByLabel('6-digit code').fill(totp(await page.locator('code').innerText())); await page.getByRole('button', { name: 'Confirm' }).click();
  }
  const pick = async (button, file) => { const [c] = await Promise.all([page.waitForEvent('filechooser'), button.click()]); await c.setFiles(file); };
  if (process.env.STARTER) await pick(page.getByRole('button', { name: 'Load a private file' }), process.env.STARTER);
  else if (data) await pick(page.getByRole('button', { name: 'Load a private file' }), { name: 'demo.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(data)) });
  else await page.getByRole('button', { name: 'Start a new workspace' }).click();
  await page.getByRole('navigation', { name: 'Main' }).or(page.getByRole('navigation', { name: 'Mobile' })).filter({ visible: true }).first().waitFor();
  const go = async (p) => { await page.goto(`${URL_}#${p}`); await page.locator('main .animate-page').waitFor(); };
  const stat = async (label) => (await page.locator('dl > *', { has: page.getByText(label, { exact: true }) }).locator('dd').first().innerText()).trim();
  const dialog = () => page.getByRole('dialog').last();
  const submit = async (name) => { await dialog().getByRole('button', { name, exact: true }).click(); await page.getByRole('dialog').waitFor({ state: 'detached' }); };
  return { ctx, page, errors, go, stat, dialog, submit, pick };
}
const cents = (s) => Math.round(Number(s.replace(/[^\d.-]/g, '')) * 100);

async function workflow(browser) {
  const { ctx, page, errors, go, stat, dialog, submit, pick } = await open(browser);
  const savings = async () => { await go('/black-beast'); return cents(await page.locator('[data-figure="saved"]').innerText()); };
  const money = async () => { await go('/finance'); return { revenue: cents(await stat('Received revenue')), profit: cents(await stat('Net profit')) }; };

  const base = await money();
  if (!process.env.STARTER) {
    await go('/black-beast'); await page.getByRole('button', { name: 'Add contribution' }).click();
    await dialog().getByLabel('Type').selectOption('Opening balance'); await dialog().getByLabel('Amount').fill('300'); await submit('Add savings entry');
  }
  const saved = await savings();

  await go('/clients'); await page.getByRole('button', { name: 'Add client' }).first().click();
  await dialog().getByRole('button', { name: 'Add client' }).click();
  await dialog().getByText('Business name is required').waitFor();
  await dialog().getByLabel('Company or business name').fill('QA Test Client'); await dialog().getByLabel('Email').fill('nope'); await dialog().getByRole('button', { name: 'Add client' }).click();
  await dialog().getByText('Enter a valid email address').waitFor(); await dialog().getByLabel('Email').fill('qa@example.com'); await submit('Add client');
  await page.getByRole('button', { name: /^QA Test Client/ }).first().waitFor();
  pass('1. Create a client, with invalid input refused');

  await go('/pipeline'); await page.getByRole('button', { name: 'Add deal' }).first().click();
  await dialog().getByLabel('Deal title').fill('QA Test Deal'); await dialog().getByLabel('Client', { exact: true }).selectOption({ label: 'QA Test Client' }); await dialog().getByLabel('Estimated value').fill('50'); await submit('Add deal');
  const card = page.locator('[data-card]', { hasText: 'QA Test Deal' }); await card.waitFor();
  pass('2. Create a deal for that client');

  const target = page.locator('[data-column="Contacted"]'); await card.scrollIntoViewIfNeeded(); const a = await card.boundingBox(); const b = await target.boundingBox();
  await page.mouse.move(a.x + 40, a.y + 30); await page.mouse.down(); await page.mouse.move(b.x + 90, b.y + 200, { steps: 12 }); await page.mouse.up();
  await target.locator('[data-card]', { hasText: 'QA Test Deal' }).waitFor();
  for (const s of ['Proposal Sent', 'Deposit Received', 'Won']) { await page.getByRole('button', { name: 'Move QA Test Deal' }).click(); await page.getByRole('menuitem', { name: s }).click(); await page.locator(`[data-column="${s}"] [data-card]`, { hasText: 'QA Test Deal' }).waitFor(); }
  assert.equal((await money()).revenue, base.revenue);
  pass('3. Move the deal by drag and by menu; no stage creates revenue');

  await go('/pipeline'); await page.getByRole('button', { name: 'List', exact: true }).click();
  await page.locator('tr', { hasText: 'QA Test Deal' }).getByRole('button', { name: 'Create project' }).click();
  await page.waitForURL(/projects\//); await page.getByRole('heading', { name: 'QA Test Deal' }).waitFor();
  pass('4. Create a linked project');

  await page.getByRole('link', { name: 'Create invoice' }).click();
  await page.getByLabel('Item 1 description').waitFor(); assert.equal(await page.getByLabel('Item 1 unit price').inputValue(), '50');
  await page.getByRole('button', { name: 'Issue invoice' }).click(); await page.waitForURL(/invoices\/inv_/);
  const invoiceUrl = page.url();
  pass('5. Create a $50 invoice');

  const payment = async (amt) => {
    await page.goto(invoiceUrl); await page.getByRole('button', { name: 'Record payment' }).click();
    await dialog().getByLabel('Amount').fill('50.01'); await dialog().getByRole('button', { name: 'Add transaction' }).click(); await dialog().getByText(/is still due on this invoice/).waitFor();
    await dialog().getByLabel('Amount').fill(amt); await submit('Add transaction');
  };
  const balance = async () => { await page.goto(invoiceUrl); return cents(await page.locator('.paper tr', { hasText: 'Balance due' }).locator('td').last().innerText()); };
  await payment('25'); pass('6. Record a $25 deposit; overpayment is refused');
  assert.equal((await money()).revenue, base.revenue + 2500); pass('7. Revenue rises by exactly $25');
  assert.equal(await balance(), 2500); pass('8. Invoice balance is $25');
  await payment('25'); assert.equal(await balance(), 0); await page.getByText('Paid', { exact: true }).first().waitFor(); pass('9. Record the remaining $25');
  assert.equal((await money()).revenue, base.revenue + 5000); pass('10. Received revenue is exactly $50');

  await page.getByRole('button', { name: 'Record', exact: true }).click(); await page.getByRole('menuitem', { name: 'Business expense' }).click(); await dialog().getByLabel('Amount').fill('10'); await submit('Add transaction');
  pass('11. Record a $10 expense');
  assert.equal((await money()).profit, base.profit + 4000); pass('12. Net profit is exactly $40');
  assert.equal(await savings(), saved); pass(`13. Personal savings unchanged at ${saved / 100}`);
  await page.getByRole('button', { name: 'Add contribution' }).click(); await dialog().getByLabel('Amount').fill('20'); await submit('Add savings entry');
  assert.equal(await savings(), saved + 2000); assert.equal((await money()).revenue, base.revenue + 5000); pass(`14, 15. A $20 contribution makes savings ${saved / 100 + 20}; revenue unchanged`);

  await page.reload(); assert.equal((await money()).profit, base.profit + 4000); assert.equal(await savings(), saved + 2000); pass('16. Everything survives a refresh');

  await go('/settings');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export backup' }).click()]);
  const file = `${OUT}/qa-backup.json`; await dl.saveAs(file);
  await page.getByRole('button', { name: 'Erase all records' }).click();
  assert.equal(await dialog().getByRole('button', { name: 'Erase everything' }).isDisabled(), true);
  await dialog().getByLabel(/Type ERASE/).fill('ERASE'); await dialog().getByRole('button', { name: 'Erase everything' }).click();
  writeFileSync(`${OUT}/bad.json`, '{"app":"other"}');
  await pick(page.getByRole('button', { name: 'Load a private file' }), `${OUT}/bad.json`); await page.getByText('This is not an AUREX Command Center backup.').waitFor();
  await pick(page.getByRole('button', { name: 'Load a private file' }), file); await page.getByRole('navigation', { name: 'Main' }).waitFor();
  assert.equal((await money()).profit, base.profit + 4000); assert.equal(await savings(), saved + 2000);
  pass('17. Export, erase and restore a backup; a foreign file is refused');

  await go('/clients'); await page.getByRole('button', { name: 'Actions for QA Test Client' }).click(); await page.getByRole('menuitem', { name: 'Delete' }).click();
  await dialog().getByText(/Archive it instead/).waitFor(); await dialog().getByRole('button', { name: 'Close' }).last().click();
  await go('/finance');
  for (let left = await page.getByRole('button', { name: 'Transaction actions' }).count(); left > 0; left--) {
    await page.getByRole('button', { name: 'Transaction actions' }).first().click(); await page.getByRole('menuitem', { name: 'Delete' }).click(); await submit('Delete transaction');
  }
  assert.deepEqual(await money(), { revenue: 0, profit: 0 });
  pass('19. Deleting asks first, protects financial history, and recalculates');
  assert.deepEqual(errors, []);
  await ctx.close();
}

async function modules(browser) {
  const { ctx, page, errors, go, dialog, submit } = await open(browser);
  await go('/tasks'); await page.getByRole('button', { name: 'Add task', exact: true }).click(); await dialog().getByLabel('Task', { exact: false }).first().fill('QA recurring'); await dialog().getByLabel('Repeats').selectOption('Weekly'); await submit('Add task');
  await page.getByRole('checkbox', { name: 'Complete QA recurring' }).click(); await page.getByText('Task completed, next one scheduled').waitFor();
  await page.getByRole('button', { name: 'Recurring', exact: true }).click(); await page.getByRole('checkbox', { name: 'Complete QA recurring' }).waitFor();
  pass('Recurring task schedules its next occurrence');

  await go('/founder'); await page.getByRole('button', { name: 'Choose' }).click(); await page.locator('button[aria-pressed]', { hasText: 'QA recurring' }).click(); await page.getByText('1 of 3 chosen').waitFor();
  await page.getByLabel('What moved forward').fill('Tested'); await page.getByRole('button', { name: 'Close the day' }).click(); await page.getByText('Review saved').waitFor();
  pass('Founder Mode priorities and end-of-day review');

  await go('/upwork'); await page.getByRole('button', { name: 'Connects', exact: true }).click(); await page.getByRole('button', { name: 'Record purchase' }).first().click();
  await dialog().getByLabel('Connects', { exact: false }).first().fill('60'); await dialog().getByLabel('Cost').fill('9'); await submit('Add Connects entry');
  await go('/finance'); assert.equal(await page.locator('tbody tr').count(), 1); await page.getByText('60 Upwork Connects').waitFor();
  await go('/upwork'); await page.getByRole('button', { name: 'Job score', exact: true }).click(); await page.getByLabel('Budget ($)').fill('500'); await page.getByText('100', { exact: true }).first().waitFor();
  pass('Connects purchase is one expense; job score responds');

  await go('/documents/new?kind=Agreement'); await page.getByText(/still to fill in/).waitFor(); await page.getByRole('button', { name: 'Save', exact: true }).click(); await page.waitForURL(/documents\/doc_/);
  const [pdf] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download PDF' }).click()]); await pdf.saveAs(`${OUT}/agreement.pdf`);
  await go('/invoices/new'); await page.getByLabel('Item 1 description').fill('Landing page'); await page.getByLabel('Item 1 unit price').fill('250'); await page.getByLabel('Discount').fill('25');
  await page.getByRole('button', { name: 'Issue invoice' }).click(); await page.getByText('Choose a client before issuing').first().waitFor();
  const [inv] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download PDF' }).click()]); await inv.saveAs(`${OUT}/invoice.pdf`);
  for (const f of ['agreement', 'invoice']) assert.equal(readFileSync(`${OUT}/${f}.pdf`).subarray(0, 5).toString(), '%PDF-');
  await page.pdf({ path: `${OUT}/print.pdf`, preferCSSPageSize: true });
  pass('Agreement from template, PDF files, and an invoice that cannot be issued without a client');

  await go('/goals'); await page.getByRole('button', { name: 'Add goal' }).first().click(); await dialog().getByLabel('Goal', { exact: false }).first().fill('QA goal'); await dialog().getByLabel('How progress is measured').selectOption('Manual quantity'); await dialog().getByRole('textbox', { name: 'Target' }).fill('4'); await submit('Add goal');
  const goal = page.locator('section', { hasText: 'QA goal' }).last(); await goal.getByLabel('New total').fill('1'); await goal.getByRole('button', { name: 'Update' }).click(); await goal.getByText('25%').waitFor();
  await go('/black-beast'); await page.getByRole('button', { name: 'Edit', exact: true }).first().click(); await dialog().getByLabel('Target price (estimate)').fill('30,000'); await submit('Save');
  await page.getByLabel('Monthly income').fill('1000'); await page.getByLabel('Saved %').fill('50'); await page.getByRole('button', { name: 'Add scenario' }).click(); await page.getByText('50% of $1,000, $500.00 a month').waitFor();
  pass('Manual goal progress, vehicle target and income scenario');

  await go('/projects'); await page.getByRole('button', { name: 'Add project' }).first().click(); await dialog().getByLabel('Project name').fill('QA project'); await dialog().getByLabel('Agreed price').fill('100'); await dialog().getByLabel('Revisions included').fill('1'); await submit('Add project');
  await page.getByRole('button', { name: 'Open QA project' }).click(); await page.getByLabel('New deliverable').fill('Home page'); await page.getByLabel('New deliverable').press('Enter'); await page.getByRole('checkbox', { name: 'Complete Home page' }).click();
  for (const r of ['First', 'Second']) { await page.getByLabel('New revision').fill(r); await page.getByLabel('New revision').press('Enter'); await page.getByText(r, { exact: true }).waitFor(); }
  await page.getByText('1 beyond allowance').waitFor(); await page.getByRole('button', { name: 'Mark work complete' }).click(); await page.getByText('Work complete', { exact: true }).waitFor(); await page.getByText('Conditional', { exact: true }).first().waitFor();
  pass('Project checklist and revisions; work complete while payment is still open');

  await page.keyboard.press('Control+k'); await page.getByPlaceholder(/Search records/).fill('verdanza'); await page.getByRole('option', { name: /Verdanza/i }).waitFor(); await page.getByPlaceholder(/Search records/).fill('record exp'); await page.keyboard.press('Enter'); await dialog().getByText('Add transaction').first().waitFor(); assert.equal(await dialog().getByLabel('Type').inputValue(), 'Expense'); await page.keyboard.press('Escape');
  const quick = { 'Add client': 'Add client', 'Add lead': 'Add deal', 'Add project': 'Add project', 'Add task': 'Add task', 'Record payment': 'Add transaction', 'Record expense': 'Add transaction' };
  for (const [item, title] of Object.entries(quick)) { await page.getByRole('button', { name: 'Create', exact: true }).click(); await page.getByRole('menuitem', { name: item }).click(); await page.getByRole('heading', { name: title }).waitFor(); await page.keyboard.press('Escape'); await page.getByRole('dialog').waitFor({ state: 'detached' }); }
  for (const [item, label] of [['Create invoice', 'Item 1 description'], ['Create proposal', 'Section 1 heading']]) { await page.getByRole('button', { name: 'Create', exact: true }).click(); await page.getByRole('menuitem', { name: item }).click(); await page.getByLabel(label).waitFor(); }
  pass('Command palette with search, and all eight Quick Create actions');

  if (!FILE) await go('/'), await page.waitForFunction(() => navigator.serviceWorker.ready.then((r) => !!r.active)); await page.waitForTimeout(1500);
  await page.reload(); await ctx.setOffline(true); await page.reload(); await page.getByRole('navigation', { name: 'Main' }).waitFor(); await go('/analytics'); await ctx.setOffline(false);
  pass(FILE ? 'Opens from disk with no network, with data' : 'Installs its service worker and opens offline with data');
  assert.deepEqual(errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to fetch/.test(e)), []);
  await ctx.close();
}

async function portfolio(browser) {
  const { ctx, page, errors, go, dialog, submit } = await open(browser);
  await go('/portfolio'); await page.getByText('10 of 10 published on Upwork.').waitFor();
  const cards = await page.locator('main li').allInnerTexts(); assert.equal(cards.length, 10);
  assert.equal(cards.filter((c) => /Permission\s+Pending review/.test(c)).length, 10); assert.equal(cards.filter((c) => /Relationship\s+Pending review/.test(c)).length, 9);
  for (const img of await page.locator('main li img').all()) { await img.scrollIntoViewIfNeeded(); assert.ok(await img.evaluate((i) => i.decode().then(() => i.naturalWidth > 0))); }
  await page.getByRole('button', { name: 'Actions for Verdanza' }).click(); await page.getByRole('menuitem', { name: 'Edit' }).click();
  await dialog().getByLabel('Client relationship').selectOption('Design concept'); await submit('Save');
  await page.reload(); const card = page.locator('main li', { hasText: 'Verdanza' });
  assert.match(await card.innerText(), /Relationship\s+Design concept[\s\S]*Upwork profile\s+Published[\s\S]*Permission\s+Pending review/);
  pass('Portfolio: 10 published on Upwork; relationship and permission stay separate, and all pictures load');
  assert.deepEqual(errors, []); await ctx.close();
}

async function files(browser) {
  const { ctx, page, errors, go, dialog, submit, pick } = await open(browser);
  const csv = (text) => ({ name: 'clients.csv', mimeType: 'text/csv', buffer: Buffer.from(text) });
  await go('/clients'); await page.getByRole('button', { name: 'More client actions' }).click();
  await pick(page.getByRole('menuitem', { name: 'Import CSV' }), csv('Business name,Email,Status\n"QA, Imported",qa@example.com,Prospect\nQA Second,qa@example.com,Prospect\nQA Bad,not-an-email,Prospect\n'));
  await dialog().getByText('Skipped: matches QA, Imported').waitFor(); await dialog().getByText(/Skipped: email/).waitFor(); await submit('Import 1 client');
  await page.reload(); await page.getByRole('button', { name: 'Actions for QA, Imported' }).waitFor(); assert.equal(await page.getByText('QA Second').count(), 0);
  await page.getByRole('button', { name: 'More client actions' }).click();
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('menuitem', { name: 'Export CSV' }).click()]);
  assert.match(readFileSync(await dl.path(), 'utf8'), /"QA, Imported"/);
  pass('Client CSV import skips duplicates and bad rows, saves the rest, and exports again');

  await go('/black-beast'); await page.getByRole('button', { name: 'Edit', exact: true }).first().click();
  await pick(dialog().locator('button', { hasText: /^(Choose image|Replace)$/ }), { name: 'fake.png', mimeType: 'image/png', buffer: Buffer.from('not an image') });
  await page.locator('[data-sonner-toast]').first().waitFor();
  await pick(dialog().locator('button', { hasText: /^(Choose image|Replace)$/ }), 'public/icon-512.png'); await dialog().locator('button', { hasText: /^Replace$/ }).waitFor(); await submit('Save');
  await page.reload(); const img = page.locator('main img[src^="data:image/"]').first(); await img.waitFor();
  assert.ok(await img.evaluate((i) => i.decode().then(() => i.naturalWidth > 0)));
  pass('Vehicle image upload is stored and survives a reload; a broken image is refused');
  assert.deepEqual(errors, []); await ctx.close();
}

// A day in a month grid is narrower than a thumb at 320px: seven must share the row. Everything else is at least 44px both ways.
async function tour(browser, name, opts, theme, { data, views, targets } = {}) {
  const { ctx, page, errors, go } = await open(browser, opts, data);
  if (theme === 'light') { await page.evaluate(() => localStorage.setItem('aurex.prefs', '{"theme":"light"}')); await page.reload(); }
  const bad = [];
  for (const p of [...PAGES, '/invoices/new', '/documents/new?kind=Proposal', ...(views ? VIEWS : []), ...(data ? ['/clients/cli_1', '/projects/pro_1', '/invoices/inv_1'] : [])]) {
    await go(p); await page.waitForTimeout(150);
    // The page clips sideways overflow, so look for content past the edge that no scroll area contains.
    const cut = await page.evaluate(() => {
      const scrolls = (e) => { for (let x = e.parentElement; x && x !== document.body; x = x.parentElement) if (/auto|scroll|hidden/.test(getComputedStyle(x).overflowX)) return true; return false; };
      return [...document.querySelectorAll('main *, header *')].find((e) => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 1 && !scrolls(e); })?.outerHTML.slice(0, 120);
    });
    if (cut) bad.push(`${p} is cut off: ${cut}`);
    const spill = await page.evaluate(() => [...document.querySelectorAll('main button, nav a, nav button')].filter((e) => e.clientWidth && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflowX === 'visible').map((e) => (e.getAttribute('aria-label') || e.textContent).slice(0, 40)).slice(0, 3));
    if (spill.length) bad.push(`${p} has text spilling out of: ${spill.join('; ')}`);
    if (targets) {
      const small = await page.evaluate(() => [...document.querySelectorAll('main button, main select, main input, header button, nav button, nav a')].filter((e) => { const r = (e.closest('label') ?? e).getBoundingClientRect(); return r.width && getComputedStyle(e).visibility !== 'hidden' && (r.height < 43.5 || r.width < 43.5) && !e.closest('.paper, td') && !/ items?$/.test(e.getAttribute('aria-label') ?? '') && getComputedStyle(e, '::after').position !== 'absolute'; }).map((e) => `${e.tagName} "${(e.getAttribute('aria-label') || e.textContent).slice(0, 40)}" ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`).slice(0, 4));
      if (small.length) bad.push(`${p} has small targets: ${small.join('; ')}`);
    }
    if (/\bNaN\b|Infinity|undefined|\[object/.test(await page.locator('main').innerText())) bad.push(`${p} shows a broken value`);
    if (process.env.SHOTS) { await page.waitForTimeout(250); await page.screenshot({ path: `${OUT}/${name}-${p.replace(/\W+/g, '-').replace(/^-|-$/g, '') || 'overview'}.png`, fullPage: true }); }
  }
  assert.deepEqual(bad, []); assert.deepEqual(errors, []);
  pass(`${name}: every page renders with no overflow, broken values or console errors`);
  await ctx.close();
}

let cloud;
if (CLOUD) {
  const env = { ...process.env, VITE_SUPABASE_URL: 'http://localhost:4191', VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test' };
  execFileSync('npx', ['vite', 'build', '--outDir', 'dist-cloud-test', '--logLevel', 'error'], { env, stdio: 'inherit' });
  cloud = await (await import('../cloud/server.mjs')).startCloud({ apiPort: 4191, appPort: 4192, dir: 'dist-cloud-test' });
}
const browser = await (async () => { for (let i = 0; !FILE; i++) { try { await fetch(URL_); break; } catch (e) { if (serverExited || i > 60) throw new Error('The preview server did not start. See the message above; another preview of this project may be running.', { cause: e }); await new Promise((r) => setTimeout(r, 200)); } } return chromium.launch(); })();
const only = process.env.ONLY?.split(','), all = { workflow: () => workflow(browser), modules: () => modules(browser), files: () => files(browser), portfolio: () => portfolio(browser), desktop: () => tour(browser, 'desktop', {}), light: () => tour(browser, 'light', {}, 'light'), iphone: () => tour(browser, 'iphone', devices['iPhone 13']), small: () => tour(browser, 'iphone-se', { ...devices['iPhone SE'] }), tablet: () => tour(browser, 'tablet', { viewport: { width: 820, height: 1180 } }) };
Object.assign(all, (await import('./v2.mjs')).jobs({ browser, open, pass, devices, tour, cents }));
const jobs = Object.fromEntries(Object.entries(all).filter(([k]) => !only || only.includes(k)));
const run = await Promise.allSettled(Object.values(jobs).map((f) => f()));
run.forEach((r, i) => { if (r.status === 'rejected') { results.push([false, Object.keys(jobs)[i]]); console.error(`  FAIL  ${Object.keys(jobs)[i]}: ${r.reason.stack}`); } });
await browser.close(); await cloud?.stop();
try { if (server) process.kill(-server.pid); } catch { /* already stopped */ }
const failed = results.filter(([ok]) => !ok).length;
console.log(`\n${results.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
