/**
 * Two devices, one account: sign-in, second factor, sync, conflicts, lost connections and sign-out.
 *   npm run test:cloud          (STARTER=path to use your own file; nothing leaves this computer)
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { startCloud } from './server.mjs';
import { totp } from './totp.mjs';
import { safety } from './safety.mjs';

const { chromium, devices } = createRequire(import.meta.url)('playwright');
const API = 'http://localhost:4191', APP = 'http://localhost:4192/';
const dir = mkdtempSync(join(tmpdir(), 'aurex-cloud-'));
execFileSync('npx', ['vite', 'build', '--outDir', dir, '--logLevel', 'error'], { stdio: 'inherit', env: { ...process.env, VITE_SUPABASE_URL: API, VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test' } });
const cloud = await startCloud({ apiPort: 4191, appPort: 4192, dir });
if (process.env.ONLY_SERVE) { console.log('ready'); await new Promise(() => {}); }
let n = 0; const pass = (s) => { n++; console.log(`  ok    ${s}`); };
const browser = await chromium.launch(), hosts = new Set(), EMAIL = 'qa-owner@example.com';
let secret = '';

async function device(opts = {}) {
  const ctx = await browser.newContext(opts), page = await ctx.newPage(), errors = [];
  page.setDefaultTimeout(8000);
  page.on('pageerror', (e) => errors.push(e.message)); page.on('request', (r) => { if (/^http/.test(r.url())) hosts.add(new URL(r.url()).origin); });
  page.on('console', (m) => { if (/Content Security Policy/.test(m.text())) errors.push(m.text()); });
  await page.goto(APP);
  const go = async (p) => { await page.goto(`${APP}#${p}`); await page.locator('main .animate-page').waitFor(); };
  const dialog = () => page.getByRole('dialog').last();
  const password = async (p = cloud.password) => { await page.getByLabel('Email').fill(EMAIL); await page.getByLabel('Password').fill(p); await page.getByRole('button', { name: 'Sign in' }).click(); };
  const code = async (c) => { await page.getByLabel('6-digit code').fill(c); await page.getByRole('button', { name: /Confirm|Continue/ }).click(); };
  const look = () => page.evaluate(() => window.dispatchEvent(new Event('focus')));
  const traces = () => page.evaluate(async () => [...(await indexedDB.databases()).map((d) => d.name).filter((x) => /aurex/.test(x)), ...Object.keys(localStorage).filter((k) => /session|user/.test(k))]);
  return { ctx, page, errors, go, dialog, password, code, look, traces };
}
const wrong = () => { const c = totp(secret); return (c[0] === '9' ? '0' : '9') + c.slice(1); };
const rows = async (q) => (await cloud.db.query(q)).rows;

try {
  const a = await device();
  await a.page.getByRole('heading', { name: 'Sign in' }).waitFor();
  await a.page.goto(`${APP}#/finance`); await a.page.getByRole('heading', { name: 'Sign in' }).waitFor();
  assert.equal(await a.page.getByRole('navigation').count(), 0); assert.ok(!cloud.log.some((x) => x.includes('sync'))); assert.deepEqual(await a.traces(), []);
  pass('A visitor sees only the sign-in page, on every address, and no records are requested');
  await a.password('wrong password'); await a.page.getByText('The email or password is not right').waitFor(); pass('A wrong password is refused');

  await a.password(); await a.page.getByRole('heading', { name: 'Protect your account' }).waitFor();
  secret = (await a.page.locator('code').innerText()).trim();
  assert.ok(await a.page.getByAltText('QR code for your authenticator app').evaluate((i) => i.decode().then(() => i.naturalWidth > 0)));
  await a.code(wrong()); await a.page.getByText('That code is not right').waitFor(); assert.ok(!cloud.log.some((x) => x.includes('sync')));
  await a.page.reload(); await a.page.getByRole('heading', { name: 'Protect your account' }).waitFor(); secret = (await a.page.locator('code').innerText()).trim();
  cloud.addressChanges = 20; await a.code(totp(secret)); await a.page.getByText('Your internet connection changed').waitFor();
  cloud.addressChanges = 3; await a.code(totp(secret)); await a.page.getByRole('button', { name: 'Load a private file' }).waitFor();
  pass('The first sign-in requires an authenticator; a wrong code or a reload does not get past it, and a changing connection is retried');

  if (process.env.STARTER) {
    const [c] = await Promise.all([a.page.waitForEvent('filechooser'), a.page.getByRole('button', { name: 'Load a private file' }).click()]); await c.setFiles(process.env.STARTER);
  } else await a.page.getByRole('button', { name: 'Start a new workspace' }).click();
  await a.page.getByRole('navigation', { name: 'Main' }).waitFor();
  if (process.env.STARTER) {
    const file = JSON.parse(readFileSync(process.env.STARTER, 'utf8')).data;
    const stored = Object.fromEntries((await rows('select section, count(*)::int as n from public.records where data is not null group by 1')).map((r) => [r.section, r.n]));
    assert.deepEqual(stored, Object.fromEntries(Object.entries(file).filter(([, v]) => v.length).map(([k, v]) => [k, v.length])));
  }
  pass('After signing in, the private file imports into the account, and every record arrives');

  const b = await device(devices['iPhone 13']);
  await b.password(); await b.page.getByRole('heading', { name: 'Enter your code' }).waitFor(); await b.code(wrong()); await b.page.getByText('That code is not right').waitFor();
  assert.deepEqual((await b.traces()).filter((x) => /cloud/.test(x)), []);
  await b.code(totp(secret)); await b.page.getByRole('navigation', { name: 'Mobile' }).waitFor(); await b.go('/portfolio'); await b.page.getByText('10 of 10 published on Upwork.').waitFor();
  await b.page.reload(); await b.page.getByRole('navigation', { name: 'Mobile' }).waitFor();
  pass('A second device needs the password and a code, then shows the same records and stays signed in');

  const add = async (d, kind, fill, button) => { await d.go('/clients'); await d.page.getByRole('button', { name: kind, exact: true }).filter({ visible: true }).first().click(); await fill(d.dialog()); if (button) await d.dialog().getByRole('button', { name: button, exact: true }).click(); };
  await add(a, 'Add client', (x) => x.getByLabel('Business name').fill('QA Client'), 'Add client'); await a.page.getByRole('dialog').waitFor({ state: 'detached' });
  await b.go('/clients'); await b.look(); await b.page.getByText('QA Client').filter({ visible: true }).first().waitFor();
  pass('A client added on the computer appears on the phone');

  await a.go('/invoices/new'); await a.page.getByRole('combobox', { name: 'Client' }).first().selectOption({ label: 'QA Client' });
  await a.page.getByLabel('Item 1 description').fill('QA work'); await a.page.getByLabel(/Item 1 (unit )?price/i).fill('50');
  await a.page.getByRole('button', { name: /Issue/ }).first().click(); await a.page.getByText(/issued/i).first().waitFor();
  await a.page.waitForFunction(() => /invoices\/inv/.test(location.hash)); const inv = await a.page.evaluate(() => location.hash.slice(1));
  await b.look(); await b.go(inv); 
  const pay = async (d) => { await d.page.getByRole('button', { name: 'Record payment' }).filter({ visible: true }).first().click(); await d.dialog().getByLabel('Amount').fill('50'); };
  await pay(a); await pay(b);
  const submit = (d) => d.dialog().getByRole('button', { name: /^(Add|Record|Save)/ }).last().click();
  await submit(a); await a.page.getByRole('dialog').waitFor({ state: 'detached' });
  await submit(b); await b.page.getByText(/changed on another device\..*still due/).first().waitFor();
  assert.equal((await rows(`select count(*)::int n from public.records where section='transactions' and data->>'invoiceId' is not null and data->>'invoiceId' <> ''`))[0].n, 1);
  pass('The same $50 invoice cannot be paid twice from two devices');
  await b.page.keyboard.press('Escape'); if (await b.page.getByRole('button', { name: /Discard/ }).count()) await b.page.getByRole('button', { name: /Discard/ }).click();

  const edit = async (d, note) => { await d.go('/clients'); await d.page.getByRole('button', { name: 'Actions for QA Client' }).filter({ visible: true }).first().click(); await d.page.getByRole('menuitem', { name: 'Edit' }).click(); await d.dialog().getByLabel('Notes').fill(note); };
  const save = (d) => d.dialog().getByRole('button', { name: 'Save', exact: true }).click(), closed = (d) => d.page.getByRole('dialog').waitFor({ state: 'detached' });
  const note = async () => (await rows(`select data->>'notes' n from public.records where data->>'name'='QA Client'`))[0].n;
  await b.look(); await edit(b, 'From phone'); await edit(a, 'From computer'); await save(a); await closed(a);
  await save(b); await b.page.getByRole('heading', { name: 'This was changed on another device' }).waitFor(); await b.page.getByRole('button', { name: 'Keep the other version' }).click(); await b.page.getByText(/Kept the version/).first().waitFor(); assert.equal(await note(), 'From computer');
  await save(b); await b.page.getByRole('button', { name: 'Save my version' }).click(); await closed(b); assert.equal(await note(), 'From phone');
  // The form was opened first, then the other device's change arrived in the background.
  await edit(a, 'Second'); await edit(b, 'Phone again'); await save(b); await closed(b); await a.look(); await a.page.waitForTimeout(400); await save(a);
  await a.page.getByRole('heading', { name: 'This was changed on another device' }).waitFor(); await a.page.getByRole('button', { name: 'Save my version' }).click(); await closed(a); assert.equal(await note(), 'Second');
  pass('Two devices editing one record: nothing is replaced without asking, and both choices work');

  cloud.dropNextReply = true; await add(a, 'Add client', (x) => x.getByLabel('Business name').fill('QA Dropped'), 'Add client'); await closed(a);
  assert.equal((await rows(`select count(*)::int n from public.records where data->>'name'='QA Dropped'`))[0].n, 1); pass('A save whose answer is lost is retried and stored once');

  await b.look(); await b.go('/clients'); await b.page.evaluate(() => navigator.serviceWorker.ready); await b.page.waitForTimeout(800); await b.page.reload(); await b.page.getByRole('navigation', { name: 'Mobile' }).waitFor();
  await b.ctx.setOffline(true); await b.page.reload(); await b.page.getByText('You are offline.').waitFor(); await b.page.getByText('QA Dropped').filter({ visible: true }).first().waitFor();
  await edit(b, 'Offline'); await save(b); await b.page.getByText(/You are offline, so this was not saved/).first().waitFor(); assert.equal(await note(), 'Second');
  await b.ctx.setOffline(false); await save(b); await closed(b); assert.equal(await note(), 'Offline');
  pass('Offline: the app opens and records can be read; a save is refused clearly and works after reconnecting');

  // A lost phone: signed out everywhere, and its short-lived access has run out.
  await a.go('/settings'); await a.page.getByRole('button', { name: 'Sign out everywhere' }).click(); await a.dialog().getByRole('button', { name: 'Sign out everywhere' }).click();
  await a.page.getByRole('heading', { name: 'Sign in' }).waitFor(); await a.page.waitForTimeout(300); assert.deepEqual(await a.traces(), []);
  await b.page.evaluate(() => { const s = JSON.parse(localStorage['aurex.session']); s.expires_at = 1; localStorage['aurex.session'] = JSON.stringify(s); }); await b.page.reload();
  await b.page.getByRole('heading', { name: 'Sign in' }).waitFor(); await b.page.waitForTimeout(300); assert.deepEqual(await b.traces(), []);
  pass('Sign out everywhere ends both devices and removes the records from each browser');

  await a.password(); await a.code(totp(secret)); await a.page.getByRole('navigation', { name: 'Main' }).waitFor(); await a.go('/clients'); await a.page.getByText('QA Dropped').first().waitFor(); pass('Signing in again brings everything back');
  const later = await safety({ device, cloud, pass, rows, totp, secret, devices }); await a.look();
  await cloud.db.query('update public.workspace set revision = revision + 1'); await cloud.db.query('update public.records set data = null, revision = (select revision from public.workspace w where w.owner = records.owner)');
  await a.page.reload(); await a.page.getByRole('button', { name: 'Start a new workspace' }).click(); await a.page.getByRole('navigation', { name: 'Main' }).waitFor(); await a.page.reload(); await a.page.getByRole('navigation', { name: 'Main' }).waitFor(); pass('An emptied workspace starts again from the setup screen');
  assert.deepEqual([...hosts].sort(), [API, APP.slice(0, -1)]); pass('The app contacts only its own address and the database');
  assert.deepEqual([...a.errors, ...b.errors, ...later], []); pass('No page errors or blocked content');
} catch (e) { console.error(`  FAIL  after ${n} checks: ${e.stack}`); if (process.env.SHOT) await Promise.all(browser.contexts().map((c, i) => c.pages()[0].screenshot({ path: `${process.env.SHOT}${i}.png` }))); process.exitCode = 1; }
await browser.close(); await cloud.stop(); rmSync(dir, { recursive: true });
console.log(`\n${n} passed${process.exitCode ? ', 1 failed' : ''}`);
