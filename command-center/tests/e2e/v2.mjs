/** Checks for what version 2.0 added. Run through run.mjs; every record is invented. */
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { full } from './demo.mjs';

const WIDTHS = [320, 375, 390, 393, 430];
export function jobs({ browser, open, pass, devices, tour, cents }) {
  const text = async (l) => (await l.innerText()).trim();
  const start = async (data = full(), opts) => { const t = await open(browser, opts, data); return { ...t, end: async () => { assert.deepEqual(t.errors, []); await t.ctx.close(); } }; };
  return {
    async overview() {
      const { page, go, dialog, end } = await start(); await go('/');
      const received = page.locator('[data-figure="received"]'), figures = {};
      for (const p of ['Week', 'Month', 'Quarter', 'Year', 'All']) { await page.getByRole('button', { name: p, exact: true }).click(); await page.waitForTimeout(60); figures[p] = cents(await text(received)); }
      assert.equal(figures.All, 119000); assert.ok(figures.Week <= figures.Month && figures.Month <= figures.Quarter && figures.Quarter <= figures.All);
      await page.getByRole('button', { name: 'Hide amounts' }).first().click(); assert.equal(/.{0,40}\$\d.{0,20}/.exec(await page.locator('main').innerText()), null);
      for (const p of ['/finance', '/pipeline', '/black-beast', '/projects/pro_1', '/clients/cli_1', '/analytics', '/upwork', '/goals']) { await go(p); const seen = /[$]\d[\d,.]*/.exec(await page.locator('main').innerText()); assert.equal(seen, null, `${p} still shows ${seen}`); }
      await go('/invoices'); await page.reload(); await go('/'); assert.ok(!/\$\d/.test(await page.locator('main').innerText()));
      await page.getByRole('button', { name: 'Show amounts' }).first().click(); await received.getByText(/\$/).waitFor();
      pass('Overview: figures follow the period, and hiding amounts covers every business page and survives a reload');
      await page.getByRole('button', { name: 'Customize' }).click(); const box = dialog().getByRole('checkbox', { name: 'Recent activity' }); await box.click(); await page.waitForFunction((e) => !e.checked, await box.elementHandle()); await dialog().getByRole('button', { name: 'Done' }).click(); await page.reload();
      await page.getByRole('heading', { name: /priorities/ }).waitFor(); assert.equal(await page.getByRole('heading', { name: 'Recent activity' }).count(), 0);
      pass('Overview: a hidden section stays hidden after a reload'); await end();
    },
    async sales() {
      const { page, go, dialog, end } = await start({ ...full(), data: { ...full().data, templates: [] } }); await go('/clients?view=messages');
      await page.getByRole('button', { name: /starter|examples/i }).first().click(); await page.getByText('Gentle follow-up').waitFor();
      await go('/pipeline?view=today'); await page.getByRole('button', { name: /^(Write|Message)/ }).first().click(); await dialog().getByLabel('Template').selectOption({ label: 'Gentle follow-up' });
      const body = await dialog().locator('textarea').inputValue(); assert.ok(body.length > 20 && !/\{(contact|founder|company)\}/.test(body)); 
      const links = await dialog().getByRole('link').evaluateAll((a) => a.map((x) => x.href)); assert.ok(links.every((x) => /^(https:\/\/wa\.me\/\d+\?text=|mailto:)/.test(x)));
      await dialog().getByRole('button', { name: 'Close' }).last().click(); pass('Sales: a follow-up message is prepared from a template, and only opened in another app'); await end();
    },
    async project() {
      const { page, go, dialog, submit, end } = await start(); await go('/projects/pro_2');
      const before = await text(page.locator('main'));
      const ticks = () => page.locator('main [role=checkbox]').evaluateAll((x) => [x.length, x.filter((y) => y.getAttribute('aria-checked') === 'true').length]); const [, ticked] = await ticks();
      await page.getByRole('button', { name: 'Use template' }).click(); await page.getByRole('menuitem', { name: 'Business Website' }).click(); await page.getByText('Homepage design approved').first().waitFor();
      const [n, done] = await ticks(); assert.ok(n >= 20); assert.equal(done, ticked);
      await page.getByRole('button', { name: 'Use template' }).click(); await page.getByRole('menuitem', { name: 'Business Website' }).click(); await page.waitForTimeout(300); assert.equal((await ticks())[0], n);
      assert.ok(/45%/.test(before) && /45%/.test(await text(page.locator('main')))); pass('Project template adds milestones, checks and tasks, ticks nothing, and adds nothing twice');
      await page.getByLabel('Link name').fill('Design'); await page.getByLabel('Link address').fill('javascript:alert(1)'); await page.getByLabel('Link address').press('Enter'); await page.getByText('Enter a web address').waitFor();
      await page.getByLabel('Link address').fill('example.com/design'); await page.getByLabel('Link address').press('Enter'); assert.equal(await page.getByRole('link', { name: 'Design', exact: true }).getAttribute('href'), 'https://example.com/design');
      await go('/projects/pro_1'); await page.getByText('Covered', { exact: true }).waitFor(); pass('Project links accept only web addresses, and a paid deposit is no longer called overdue');
      await page.getByRole('button', { name: 'Record payment' }).click(); await dialog().getByLabel('Amount').fill('50'); await submit('Add transaction');
      await page.getByRole('button', { name: 'Record payment' }).click(); await dialog().getByLabel('Amount').fill('50'); await dialog().getByRole('button', { name: 'Add transaction' }).click(); await dialog().getByText(/already|same/i).first().waitFor();
      pass('A payment that looks like one already recorded is pointed out before it is saved'); await end();
    },
    async finance() {
      const { page, go, stat, dialog, end } = await start(); await go('/finance'); const revenue = await stat('Received revenue');
      await page.getByRole('button', { name: 'Planner' }).click(); await page.getByLabel('Projects a month').fill('10'); await page.getByLabel('Average price').fill('1000'); await page.getByLabel('Platform fees %').fill('10'); await page.getByLabel('Monthly expenses').fill('100'); await page.getByText('$8,900.00', { exact: true }).waitFor();
      await page.getByLabel('Average price').fill('abc'); await page.getByText('Enter a number in every box').waitFor();
      await go('/finance'); assert.equal(await stat('Received revenue'), revenue); pass('Planner: a hypothetical month is worked out and never recorded');
      await go('/finance?view=closing'); await page.getByLabel('What to remember about this month').fill('Steady month'); await page.getByRole('button', { name: 'Close month' }).click(); await page.getByText(/^Closed on/).waitFor(); await page.reload(); assert.equal(await page.getByLabel('What to remember about this month').inputValue(), 'Steady month');
      const m = await page.getByLabel('Month', { exact: true }).inputValue(); await go('/finance'); await page.getByRole('button', { name: 'Record', exact: true }).click(); await page.getByRole('menuitem', { name: 'Business expense' }).click(); await dialog().getByLabel('Amount').fill('5'); await dialog().getByLabel('Date').fill(`${m}-10`); await dialog().getByRole('button', { name: 'Add transaction' }).click(); await page.getByRole('dialog').waitFor({ state: 'detached' });
      await go('/finance?view=closing'); await page.getByText('The records changed after closing.').waitFor(); pass('Monthly closing keeps its figures and says so when the records change later'); await end();
    },
    async upwork() {
      const { page, go, dialog, end } = await start(); await go('/upwork?view=calculator'); assert.equal(await page.getByLabel('Price of one Connect').inputValue(), ''); assert.equal(await page.getByLabel('Platform fee %').inputValue(), '');
      for (const [l, v] of [['Connects for this job', '16'], ['Price of one Connect', '0.15'], ['Proposed value', '300'], ['Platform fee %', '10'], ['Other expenses', '20']]) await page.getByLabel(l).fill(v);
      await page.getByText('$247.60', { exact: true }).waitFor(); await page.getByRole('button', { name: 'Remember the price and fee' }).click(); await page.reload(); assert.equal(await page.getByLabel('Price of one Connect').inputValue(), '0.15');
      await go('/upwork?view=catalog'); for (const x of ['$100', '$300', '$600']) await page.getByText(x, { exact: true }).waitFor(); await page.getByRole('button', { name: 'Edit' }).first().click(); await dialog().getByLabel(/Starting price/).fill('120'); await dialog().getByRole('button', { name: 'Save offer' }).click(); await page.getByText('$120', { exact: true }).waitFor();
      pass('Upwork calculator uses only typed figures; catalog prices can be edited'); await end();
    },
    async showcase() {
      const { page, go, dialog, end } = await start(); await go('/portfolio'); await page.getByRole('button', { name: 'Feature Verdanza' }).click(); await page.locator('main li').first().getByText('Verdanza').first().waitFor();
      await page.getByRole('button', { name: 'Compact list' }).click(); await page.reload(); await page.getByRole('button', { name: 'Verdanza', exact: true }).waitFor(); assert.equal(await page.locator('main li').count(), 10); await page.getByRole('button', { name: 'Verdanza', exact: true }).click();
      await page.getByRole('button', { name: 'View Verdanza full screen' }).click(); await page.getByRole('button', { name: 'Close preview' }).click(); await dialog().getByText('Arabic description').waitFor(); await page.keyboard.press('Escape');
      await page.getByLabel('Featured', { exact: true }).selectOption('Featured only'); assert.equal(await page.locator('main li').count(), 1); assert.equal(await page.locator('iframe').count(), 0); pass('Portfolio: featured first, compact list, full-screen preview, and no embedded sites'); await end();
    },
    async road() {
      const { page, go, dialog, submit, pick, end } = await start(); await go('/black-beast'); await page.getByRole('button', { name: /^\$1,750, not reached/ }).waitFor();
      await page.getByRole('button', { name: 'Add contribution' }).click(); await dialog().getByLabel('Amount').fill('300'); await submit('Add savings entry'); await page.getByText('$1,750 reached').waitFor(); await page.getByRole('button', { name: /^\$1,750, reached/ }).waitFor();
      await page.reload(); await page.getByRole('button', { name: /^\$1,750, reached/ }).waitFor(); assert.equal(await page.getByText('$1,750 reached').count(), 0); pass('Road to SRT: a milestone is celebrated once, when a recorded contribution crosses it');
      await page.getByRole('button', { name: 'Edit steps' }).click(); await dialog().getByLabel('Amounts').fill('2000\n9000'); await dialog().getByRole('button', { name: 'Save', exact: true }).click(); await page.getByRole('button', { name: /^\$9,000,/ }).waitFor(); assert.equal(await page.getByRole('button', { name: /^\$17,500,/ }).count(), 0);
      await pick(page.getByRole('button', { name: 'Add photo' }), 'public/icon-512.png'); const frame = page.getByRole('group', { name: /Photo position/ }); await page.waitForTimeout(200); await frame.focus(); await page.keyboard.press('ArrowUp'); await page.getByLabel('Zoom').fill('2'); await page.getByRole('button', { name: 'Use photo' }).click();
      const img = page.locator('section[aria-label="Vehicle goal"] img'); await img.waitFor(); const [w, h] = await img.evaluate((i) => i.decode().then(() => [i.naturalWidth, i.naturalHeight])); assert.ok(Math.abs(w / h - 16 / 9) < 0.02); assert.equal(w, 256); pass('Road to SRT: own steps, and a photo is cropped to the frame'); await end();
    },
    async personal() {
      const { page, go, dialog, end } = await start(); await go('/personal'); await page.getByText('SAMPLE — PROJECT 2027').waitFor();
      const asr = page.getByRole('checkbox', { name: 'Asr', exact: true }), isha = page.getByRole('checkbox', { name: 'Isha', exact: true }); await asr.click(); await isha.click(); await page.getByLabel('Read for 20 minutes').click(); await page.getByLabel('Notes for the day').fill('Private thought'); await page.getByLabel('Notes for the day').blur(); await page.waitForTimeout(200); await page.reload();
      assert.equal(await asr.getAttribute('aria-checked'), 'true'); assert.equal(await isha.getAttribute('aria-checked'), 'true'); assert.ok(await page.getByLabel('Read for 20 minutes').isChecked()); assert.equal(await page.getByLabel('Notes for the day').inputValue(), 'Private thought');
      await go('/personal?view=physique'); await page.getByRole('button', { name: 'Log workout' }).click(); await dialog().getByLabel('Workout', { exact: true }).fill('Heavy push'); await dialog().getByRole('button', { name: 'Add exercise' }).click(); await dialog().getByLabel('Exercise 1', { exact: true }).fill('Bench press'); await dialog().getByLabel('Set 1 reps').fill('5'); await dialog().getByLabel('Set 1 weight in kg').fill('72.5'); await dialog().getByRole('button', { name: 'Save workout' }).click(); await page.getByText('72.5 kg × 5').waitFor();
      await page.getByLabel('Sleep, hours').fill('30'); await page.getByLabel('Sleep, hours').blur(); await page.getByText('Between 0 and 24').waitFor();
      await go('/personal?view=education'); await page.getByRole('button', { name: 'Exam', exact: true }).click(); await dialog().getByLabel('Title').fill('Statistics final'); await dialog().getByRole('button', { name: /^Add/ }).click(); await page.getByText('Statistics final').first().waitFor();
      await go('/personal?view=review'); await page.getByLabel('New aim').fill('Sleep earlier'); await page.getByLabel('New aim').press('Enter'); await page.getByRole('checkbox', { name: 'Sleep earlier' }).waitFor(); await go('/founder'); await page.getByRole('heading', { name: 'Weekly plan' }).waitFor(); assert.equal(await page.getByText('Sleep earlier').count(), 0);
      pass('Personal space: checklist, prayers, study, workouts and plans are kept, separately from business plans');
      await go('/settings'); const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export business only' }).click()]); const out = readFileSync(await dl.path(), 'utf8');
      assert.ok(/Cedar & Salt Bakery/.test(out)); for (const x of ['Private thought', 'Bench press', 'Statistics final', 'Calculus', 'fajr', 'Sleep earlier', 'Black Beast', 'PROJECT 2027', 'Heavy push', 'Read for 20']) assert.ok(!out.includes(x), `${x} is in the business export`);
      await page.getByRole('switch', { name: /Show my personal space/ }).click(); await page.waitForTimeout(200); assert.equal(await page.getByRole('link', { name: 'Personal' }).count(), 0); await page.keyboard.press('Control+k'); await page.getByPlaceholder(/Search records/).fill('Calculus'); await page.waitForTimeout(150); assert.equal(await page.getByRole('option', { name: /Calculus/ }).count(), 0); await page.keyboard.press('Escape');
      await page.getByRole('switch', { name: /Show my personal space/ }).click(); await go('/personal'); assert.equal(await page.getByLabel('Notes for the day').inputValue(), 'Private thought'); pass('Personal records are absent from the business export, hidden from menus and search when off, and kept'); await end();
    },
    async founder() {
      const { page, go, end } = await start(); await go('/founder'); await page.getByRole('button', { name: 'Use my usual day' }).click(); await page.getByRole('checkbox', { name: /Deep work/ }).click(); await page.getByLabel('New plan line').fill('Call the bakery'); await page.getByLabel('New plan line').press('Enter'); await page.getByText('1 of 2 done').waitFor();
      await page.evaluate(() => { const real = window.setTimeout; window.setTimeout = (f, t, ...a) => (t === 1200 ? 0 : real(f, t, ...a)); }); await page.getByLabel('Quick notes').fill('Away'); await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); delete document.hidden; }); await page.getByText('Saved', { exact: true }).waitFor();
      await page.getByLabel('Quick notes').fill('Remember the invoice'); await go('/tasks'); await go('/founder'); assert.equal(await page.getByLabel('Quick notes').inputValue(), 'Remember the invoice'); await page.reload(); assert.equal(await page.getByLabel('Quick notes').inputValue(), 'Remember the invoice');
      await page.clock.install(); await page.getByRole('button', { name: 'Start', exact: true }).click(); await go('/tasks'); await page.clock.runFor(60_000); await go('/founder'); assert.match(await page.getByRole('timer').innerText(), /^(24:0\d|23:5\d)$/); await page.clock.runFor(25 * 60_000); await page.getByText('Time is up.').waitFor();
      pass('Founder Mode: daily plan, notes saved even when leaving at once, and a timer that keeps time'); await end();
    },
    async backups() {
      const { page, go, dialog, pick, end } = await start(); await go('/settings'); const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export backup' }).click()]); const old = await dl.path();
      await go('/clients'); await page.getByRole('button', { name: 'Add client' }).first().click(); await dialog().getByLabel('Company or business name').fill('Newer Client'); await dialog().getByRole('button', { name: 'Add client' }).click(); await page.getByRole('dialog').waitFor({ state: 'detached' });
      await go('/settings'); await pick(page.getByRole('button', { name: 'Restore from file' }), old); await dialog().getByText('This file is older than your records.').waitFor(); const b = dialog().getByRole('button', { name: 'Replace my records' }); assert.ok(await b.isDisabled()); await dialog().getByLabel(/Type REPLACE/).fill('replace'); assert.ok(await b.isEnabled()); await dialog().getByRole('button', { name: 'Cancel' }).click();
      const [biz] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export business only' }).click()]); await pick(page.getByRole('button', { name: 'Restore from file' }), await biz.path()); await dialog().getByText(/business-only copy/).waitFor(); await page.keyboard.press('Escape');
      await go('/clients'); await page.getByRole('button', { name: /^Newer Client/ }).first().waitFor(); pass('An older backup cannot replace newer records without typed confirmation, and a business copy cannot be restored'); await end();
    },
    async slow() {
      // Several quick taps while every save takes over half a second, as on a weak phone connection.
      const { page, go, dialog, end } = await start(); await page.route('**/rpc/sync_push', async (r) => { await new Promise((f) => setTimeout(f, 600)); await r.continue(); });
      await go('/personal'); const names = ['Asr', 'Maghrib', 'Isha']; for (const x of names) await page.getByRole('checkbox', { name: x, exact: true }).click(); await page.getByLabel('Read for 20 minutes').click(); await page.waitForTimeout(5000); await page.reload(); await page.getByText('SAMPLE — PROJECT 2027').waitFor();
      assert.deepEqual([...await Promise.all(names.map((x) => page.getByRole('checkbox', { name: x, exact: true }).getAttribute('aria-checked'))), await page.getByLabel('Read for 20 minutes').isChecked()], ['true', 'true', 'true', true]);
      await go('/projects/pro_2'); await page.getByRole('button', { name: 'Use template' }).click(); await page.getByRole('menuitem', { name: 'Business Website' }).click(); await page.getByText('Homepage design approved').first().waitFor(); const boxes = page.locator('main [role=checkbox][aria-checked=false]'); const marks = (await boxes.evaluateAll((b) => b.slice(0, 3).map((x) => x.getAttribute('aria-label') ?? x.textContent))); assert.equal(marks.length, 3); const left = await boxes.count(); const hs = (await boxes.elementHandles()).slice(0, 3); for (const h of hs) await h.click(); await page.waitForTimeout(5000); await page.reload(); await page.getByText('Homepage design approved').first().waitFor(); assert.equal(await boxes.count(), left - 3);
      await go('/'); await page.getByRole('button', { name: 'Customize' }).click(); const cs = dialog().getByRole('checkbox'); for (const i of [2, 3, 4]) await cs.nth(i).click(); await page.waitForTimeout(3500); assert.deepEqual(await Promise.all([2, 3, 4].map((i) => cs.nth(i).isChecked())), [false, false, false]);
      pass('Quick taps on a slow connection are all kept'); await end();
    },
    async animated() {
      const { page, go, dialog, end } = await start(full(), { reducedMotion: 'no-preference' }); await go('/black-beast'); await page.getByRole('button', { name: 'Add contribution' }).click(); await dialog().getByLabel('Amount').fill('1.11'); await dialog().getByRole('button', { name: 'Add savings entry' }).click();
      await page.locator('[data-figure="saved"]').getByText('$1,451.11').waitFor(); pass('With motion on, an animated total settles on the exact figure'); await end();
    },
    async mobile() {
      const { page, go, end } = await start(full(), devices['iPhone 13']); await go('/');
      await page.getByRole('button', { name: 'Create', exact: true }).click(); const sheet = page.getByRole('dialog'); for (const x of ['Add client', 'Add lead', 'Add project', 'Record payment', 'Record expense', 'Create invoice', 'Add task', 'Founder Mode']) await sheet.getByRole('button', { name: new RegExp(x) }).first().waitFor();
      await sheet.getByRole('button', { name: /Add task/ }).first().click(); await page.getByRole('heading', { name: 'Add task' }).waitFor(); await page.keyboard.press('Escape'); await page.getByRole('dialog').waitFor({ state: 'detached' });
      await go('/clients'); await page.evaluate(() => scrollTo(0, 500)); await page.waitForTimeout(250); await page.getByRole('navigation', { name: 'Mobile' }).getByRole('link', { name: 'Tasks' }).click(); await page.waitForTimeout(250); assert.ok((await page.evaluate(() => scrollY)) < 5); await page.goBack(); await page.waitForTimeout(400); assert.ok((await page.evaluate(() => scrollY)) > 200, 'the scroll position was not restored');
      pass('Phone: Quick Create sheet opens real forms, and going back returns to the same place'); await end();
    },
    ...Object.fromEntries(WIDTHS.map((w) => [`w${w}`, () => tour(browser, `${w}px`, { ...devices['iPhone 13'], viewport: { width: w, height: 760 } }, undefined, { data: full(), views: true, targets: true })])),
    large: () => tour(browser, 'large data, long names, 375px', { ...devices['iPhone 13'], viewport: { width: 375, height: 760 } }, undefined, { data: full(new Date(), 400), views: true }),
    largeDesktop: () => tour(browser, 'large data, long names, desktop', {}, undefined, { data: full(new Date(), 400), views: true }),
    fullLight: () => tour(browser, 'light, full data', {}, 'light', { data: full(), views: true }),
  };
}
