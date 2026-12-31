/** What must hold between two devices, and after a device is locked or signed out. Runs inside run.mjs. */
import assert from 'node:assert/strict';

export async function safety({ device, cloud, pass, rows, totp, secret, devices }) {
  const EMAIL2 = 'qa-second@example.com', field = async (name, f) => (await rows(`select data->>'${f}' v from public.records where section='clients' and data->>'name'='${name}'`))[0]?.v;
  const join = async (d, nav) => { await d.password(); await d.code(totp(secret)); await d.page.getByRole('navigation', { name: nav }).waitFor(); };
  const a = await device(), b = await device(devices['iPhone 13']); await join(a, 'Main'); await join(b, 'Mobile');
  const closed = (d) => d.page.getByRole('dialog').waitFor({ state: 'detached' });
  const add = async (d, name) => { await d.go('/clients'); await d.page.getByRole('button', { name: 'Add client' }).filter({ visible: true }).first().click(); await d.dialog().getByLabel('Business name').fill(name); await d.dialog().getByRole('button', { name: 'Add client', exact: true }).click(); await closed(d); };
  const menu = async (d, name, item) => { await d.go('/clients'); await d.page.getByRole('button', { name: `Actions for ${name}` }).filter({ visible: true }).first().click(); await d.page.getByRole('menuitem', { name: item }).click(); };
  const save = async (d) => d.dialog().getByRole('button', { name: 'Save', exact: true }).click();
  await add(a, 'Shared One'); await b.look(); await b.go('/clients'); await b.page.getByRole('button', { name: 'Actions for Shared One' }).waitFor();

  await menu(a, 'Shared One', 'Edit'); await menu(b, 'Shared One', 'Edit'); await a.dialog().getByLabel('Country').fill('Cyprus'); await b.dialog().getByLabel('Industry').fill('Retail'); await save(a); await closed(a); await save(b); await closed(b);
  assert.deepEqual([await field('Shared One', 'country'), await field('Shared One', 'industry')], ['Cyprus', 'Retail']); pass('Two devices changing different details of one client: both changes are kept, without a question');

  // The delete question is open on the computer while the phone edits the same client.
  await a.look(); await menu(a, 'Shared One', 'Delete'); await a.dialog().getByRole('button', { name: /^Delete/ }).waitFor(); await menu(b, 'Shared One', 'Edit'); await b.dialog().getByLabel('Notes').fill('Newer than the delete'); await save(b); await closed(b);
  await a.dialog().getByRole('button', { name: /^Delete/ }).click(); await a.page.getByRole('heading', { name: /changed/i }).last().waitFor(); assert.equal(await field('Shared One', 'notes'), 'Newer than the delete');
  await a.dialog().getByRole('button').filter({ hasNotText: /delete/i }).last().click(); await a.page.waitForTimeout(300); assert.equal(await field('Shared One', 'notes'), 'Newer than the delete'); pass('A delete confirmed on one device never removes a change made meanwhile on another without asking again');

  const caches = await b.page.evaluate(async () => { const out = []; for (const k of await window.caches.keys()) for (const r of await (await window.caches.open(k)).keys()) out.push(r.url); return out; });
  assert.ok(caches.length > 5); assert.ok(caches.every((u) => u.startsWith('http://localhost:4192/')), caches.find((u) => !u.startsWith('http://localhost:4192/'))); pass('The offline cache holds only app files, never sign-in or record responses');

  await b.go('/settings'); await b.page.getByRole('button', { name: 'Lock now' }).click(); await b.page.getByRole('heading', { name: 'Locked' }).waitFor(); assert.equal(await b.page.getByText('Shared One').count(), 0); await b.page.reload(); await b.page.getByRole('heading', { name: 'Locked' }).waitFor();
  await b.page.getByLabel('Password').fill('not the password'); await b.page.getByRole('button', { name: 'Unlock' }).click(); await b.page.getByText('The email or password is not right').waitFor(); await b.page.getByLabel('Password').fill(cloud.password); await b.page.getByRole('button', { name: 'Unlock' }).click(); await b.page.getByRole('navigation', { name: 'Mobile' }).waitFor();
  await b.go('/settings'); await b.page.getByLabel('Lock after no activity').selectOption('1'); await b.page.evaluate(() => { for (const k of Object.keys(localStorage)) if (/seen|active/i.test(k)) localStorage.setItem(k, String(Date.now() - 61_000)); }); await b.page.reload(); await b.page.getByRole('heading', { name: 'Locked' }).waitFor();
  await b.page.getByLabel('Password').fill(cloud.password); await b.page.getByRole('button', { name: 'Unlock' }).click(); await b.page.getByRole('navigation', { name: 'Mobile' }).waitFor(); pass('Locking hides everything, survives a reload, needs the real password, and happens by itself after the chosen time');

  await b.go('/settings'); await b.page.getByRole('switch', { name: /Keep a copy for offline use/ }).click(); await b.page.getByText('The copy was removed from this device').waitFor(); assert.deepEqual((await b.traces()).filter((x) => /cloud/.test(x)), []);
  await b.go('/clients'); await b.page.getByText('Shared One').filter({ visible: true }).first().waitFor(); await add(b, 'Online Only'); await b.page.reload(); await b.page.getByText('Online Only').filter({ visible: true }).first().waitFor(); assert.deepEqual((await b.traces()).filter((x) => /cloud/.test(x)), []);
  await b.ctx.setOffline(true); await b.page.reload(); await b.page.waitForTimeout(800); assert.equal(await b.page.getByText('Online Only').count(), 0); await b.ctx.setOffline(false); pass('Without an offline copy, everything still works online, nothing is stored on the device, and offline shows no records');

  // A slow answer that arrives after signing out must not bring anything back.
  await a.go('/clients'); await add(a, 'Late Reply'); let release; const held = new Promise((r) => { release = r; }); await a.page.route('**/rpc/sync_pull', async (r) => { const res = await r.fetch().catch(() => null); await held; if (res) await r.fulfill({ response: res }).catch(() => {}); });
  await a.page.evaluate(() => { window.dispatchEvent(new Event('focus')); }); await a.page.waitForTimeout(200); await a.page.getByRole('button', { name: 'Profile menu' }).click(); await a.page.getByRole('menuitem', { name: /Sign out/ }).click(); await a.page.getByRole('heading', { name: 'Sign in' }).waitFor(); release(); await a.page.waitForTimeout(800);
  assert.equal(await a.page.getByRole('navigation').count(), 0); assert.deepEqual(await a.traces(), []); await a.page.goBack().catch(() => {}); await a.page.waitForTimeout(200); assert.equal(await a.page.getByText('Late Reply').count(), 0); await a.page.unroute('**/rpc/sync_pull'); pass('Signing out during a slow request: nothing comes back, on screen or in storage, even with the Back button');

  await a.page.goto('http://localhost:4192/'); await a.page.getByLabel('Email').fill(EMAIL2); await a.page.getByLabel('Password').fill(cloud.password); await a.page.getByRole('button', { name: 'Sign in' }).click(); await a.page.getByRole('heading', { name: 'Protect your account' }).waitFor(); await a.code(totp((await a.page.locator('code').innerText()).trim()));
  await a.page.getByRole('button', { name: 'Start a new workspace' }).click(); await a.page.getByRole('navigation', { name: 'Main' }).waitFor(); await a.go('/clients'); await a.page.getByText('No clients yet').waitFor(); assert.equal(await a.page.getByText('Shared One').count(), 0); pass('A second account on the same browser sees none of the first account’s records');
  return [...a.errors, ...b.errors];
}
