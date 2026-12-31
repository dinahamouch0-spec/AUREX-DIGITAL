/**
 * The deployed app and the real Supabase project, used through the interface by one throwaway user on two devices.
 *   APP=... VITE_SUPABASE_URL=... VITE_SUPABASE_PUBLISHABLE_KEY=... QA1=email:password node tests/cloud/live-app.mjs
 * Clears that user's records and authenticator before and after. Never run it with a real account.
 */
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';
import { totp } from './totp.mjs';

const { chromium, devices } = createRequire(import.meta.url)('playwright');
const { APP, QA1, VITE_SUPABASE_URL: API, VITE_SUPABASE_PUBLISHABLE_KEY: KEY } = process.env;
const [email, pass] = [QA1.slice(0, QA1.indexOf(':')), QA1.slice(QA1.indexOf(':') + 1)];
assert.match(email, /^qa-/, 'Use a throwaway qa- user');
let n = 0, retries = 0, secret = '', failed = false; const ok = (s) => { n++; console.log(`  ok    ${s}`); };
const browser = await chromium.launch(), hosts = new Set(), all = [];
async function device(opts) {
  const ctx = await browser.newContext(opts), page = await ctx.newPage(), errors = [];
  page.setDefaultTimeout(15000); all.push(page);
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (/Content Security Policy/.test(m.text())) errors.push(m.text()); });
  page.on('request', (r) => { if (/^http/.test(r.url())) hosts.add(new URL(r.url()).origin); });
  await page.goto(APP); await page.getByRole('heading', { name: 'Sign in' }).waitFor();
  return { ctx, page, errors, go: async (p) => { await page.goto(`${APP}/#${p}`); await page.locator('main .animate-page').waitFor(); }, dialog: () => page.getByRole('dialog').last(),
    password: async (p = pass) => { await page.getByLabel('Email').fill(email); await page.getByLabel('Password').fill(p); await page.getByRole('button', { name: 'Sign in' }).click(); },
    // Behind a proxy that changes address on every request, the service can refuse a code several times. Do as the message says.
    code: async (make) => {
      const moved = page.getByText('Your internet connection changed'), box = page.getByLabel('6-digit code');
      for (let i = 0; i < 6; i++) {
        await box.fill(make()); await page.getByRole('button', { name: /Confirm|Continue/ }).click(); await moved.waitFor({ state: 'detached' });
        const again = await Promise.race([moved.waitFor().then(() => true), page.getByText('That code is not right').waitFor().then(() => false), box.waitFor({ state: 'detached' }).then(() => false)]);
        if (!again) return; retries++;
      }
    },
    look: () => page.evaluate(() => window.dispatchEvent(new Event('focus'))), closed: () => page.getByRole('dialog').waitFor({ state: 'detached' }),
    traces: () => page.evaluate(async () => [...(await indexedDB.databases()).map((d) => d.name).filter((x) => /aurex/.test(x)), ...Object.keys(localStorage).filter((k) => /session|user/.test(k))]) };
}
async function clear() {
  const c = createClient(API, KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const r = await c.auth.signInWithPassword({ email, password: pass }); if (r.error) throw r.error;
  const f = (await c.auth.mfa.listFactors()).data.totp[0]; if (!f) return;
  assert.ok(secret, 'this user already has an authenticator');
  let v; for (let i = 0; i < 12; i++) { v = await c.auth.mfa.challengeAndVerify({ factorId: f.id, code: totp(secret) }); if (v.error?.code !== 'mfa_ip_address_mismatch') break; } if (v.error) throw v.error;
  const { data } = await c.rpc('sync_pull', { since: 0 });
  if (data) { const e = (await c.rpc('sync_push', { expected: data.revision, operation: crypto.randomUUID(), version: null, puts: [], dels: [], replace_all: true })).error; if (e) throw e; }
  const u = await c.auth.mfa.unenroll({ factorId: f.id }); if (u.error) throw u.error; await c.auth.signOut();
}
try {
  await clear();
  const a = await device({}), wrong = () => { const c = totp(secret); return (c[0] === '9' ? '0' : '9') + c.slice(1); };
  await a.go('/finance').catch(() => {}); assert.equal(await a.page.getByRole('navigation').count(), 0); ok('A visitor sees only the sign-in page');
  await a.password('not the password'); await a.page.getByText('The email or password is not right').waitFor(); ok('A wrong password is refused');
  await a.password(); await a.page.getByRole('heading', { name: 'Protect your account' }).waitFor(); secret = (await a.page.locator('code').innerText()).trim();
  assert.ok(await a.page.getByAltText('QR code for your authenticator app').evaluate((i) => i.decode().then(() => i.naturalWidth > 20)));
  if (process.env.SHOT) await a.page.screenshot({ path: `${process.env.SHOT}-qr.png` });
  await a.code(wrong); await a.page.getByText('That code is not right').waitFor(); await a.code(() => totp(secret)); await a.page.getByRole('button', { name: 'Start a new workspace' }).click(); await a.page.getByRole('navigation', { name: 'Main' }).waitFor();
  ok('The first sign-in requires an authenticator, and a wrong code is refused');
  const b = await device(devices['iPhone 13']); await b.password(); await b.page.getByRole('heading', { name: 'Enter your code' }).waitFor(); await b.code(() => totp(secret)); await b.page.getByRole('navigation', { name: 'Mobile' }).waitFor(); await b.page.reload(); await b.page.getByRole('navigation', { name: 'Mobile' }).waitFor();
  ok('A second device signs in with a code and stays signed in');
  await a.go('/'); await a.page.getByRole('button', { name: 'Add client', exact: true }).first().click(); await a.dialog().getByLabel('Business name').fill('QA Live'); await a.dialog().getByRole('button', { name: 'Add client', exact: true }).click(); await a.closed();
  await b.go('/clients'); await b.look(); await b.page.getByText('QA Live').filter({ visible: true }).first().waitFor(); ok('A change on one device appears on the other');
  await a.go('/invoices/new'); await a.page.getByRole('combobox', { name: 'Client' }).first().selectOption({ label: 'QA Live' }); await a.page.getByLabel('Item 1 description').fill('QA work'); await a.page.getByLabel(/Item 1 (unit )?price/i).fill('50'); await a.page.getByRole('button', { name: /Issue/ }).first().click(); await a.page.waitForFunction(() => /invoices\/inv/.test(location.hash)); const inv = await a.page.evaluate(() => location.hash.slice(1));
  await a.page.getByRole('button', { name: 'Record payment' }).first().waitFor(); await b.look(); await b.page.waitForTimeout(1500); await b.go(inv);
  for (const d of [a, b]) { await d.page.getByRole('button', { name: 'Record payment' }).filter({ visible: true }).first().click(); await d.dialog().getByLabel('Amount').fill('50'); }
  const submit = (d) => d.dialog().getByRole('button', { name: /^(Add|Record|Save)/ }).last().click();
  await submit(a); await a.closed(); await submit(b); await b.page.getByText(/changed on another device\..*still due/).first().waitFor();
  await a.go('/finance'); assert.match(await a.page.locator('dl > *', { has: a.page.getByText('Received revenue', { exact: true }) }).locator('dd').first().innerText(), /^\$50\.00/); ok('The same $50 invoice cannot be paid twice from two devices; revenue is $50');
  await b.page.reload(); await b.page.evaluate(() => navigator.serviceWorker.ready); await b.page.waitForTimeout(2500); await b.page.reload(); await b.page.getByRole('navigation', { name: 'Mobile' }).waitFor();
  const m = await b.page.evaluate(async () => (await fetch(document.querySelector('link[rel=manifest]').href)).json()); assert.equal(m.display, 'standalone'); assert.ok(m.icons.length >= 3);
  await b.ctx.setOffline(true); await b.page.reload(); await b.page.getByText('You are offline.').waitFor(); await b.go('/clients'); await b.page.getByText('QA Live').filter({ visible: true }).first().waitFor(); await b.ctx.setOffline(false); ok('Installable as an app, and opens offline with its records');
  await a.go('/settings'); await a.page.getByRole('button', { name: 'Sign out everywhere' }).click(); await a.dialog().getByRole('button', { name: 'Sign out everywhere' }).click(); await a.page.getByRole('heading', { name: 'Sign in' }).waitFor(); await a.page.waitForTimeout(500); assert.deepEqual(await a.traces(), []);
  await b.page.evaluate(() => { const s = JSON.parse(localStorage['aurex.session']); s.expires_at = 1; localStorage['aurex.session'] = JSON.stringify(s); }); await b.page.reload(); await b.page.getByRole('heading', { name: 'Sign in' }).waitFor(); await b.page.waitForTimeout(500); assert.deepEqual(await b.traces(), []);
  ok('Sign out everywhere ends both devices and removes the records from each browser');
  assert.deepEqual([...hosts].sort(), [APP, API].sort()); assert.deepEqual([...a.errors, ...b.errors], []); ok('Only the app and the database are contacted; no page errors or blocked content');
} catch (e) { failed = true; console.log(`  FAIL  after ${n}: ${e.stack.split('\n').slice(0, 6).join('\n')}`); if (process.env.SHOT) for (const [i, p] of all.entries()) await p.screenshot({ path: `${process.env.SHOT}${i}.png` }); }
await browser.close();
try { await clear(); console.log('  ok    Test records and authenticator removed'); } catch (e) { failed = true; console.log(`  FAIL  clean-up: ${e.message}. Setup key of the test user: ${secret}`); }
console.log(`\n${retries} code(s) entered again after an address change\n${n} passed${failed ? ', with a failure' : ''}`); process.exit(failed ? 1 : 0);
