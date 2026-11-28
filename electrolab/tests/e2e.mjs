/**
 * End-to-end browser test for ElectroLab (production build).
 * Starts serve.mjs, drives every mode, button and experiment flow in Chromium,
 * and fails on any console error or any request that leaves localhost.
 *
 *   npm run build && npm run test:e2e
 */
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';

const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require(process.env.PLAYWRIGHT_PATH ?? '/opt/node-tools/node_modules/playwright'));
}

const PORT = 4391;
const BASE = `http://localhost:${PORT}/`;
const SHOTS = new URL('./screenshots/', import.meta.url).pathname;
mkdirSync(SHOTS, { recursive: true });

const server = spawn(process.execPath, ['serve.mjs', '--no-open', '--port', String(PORT)], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));

const results = [];
let failed = 0;
async function check(name, fn) {
  try {
    await fn();
    results.push(`  ✓ ${name}`);
    console.log(`  ✓ ${name}`);
  } catch (e) {
    failed++;
    results.push(`  ✗ ${name}\n      ${String(e.message ?? e).split('\n')[0]}`);
    console.log(results.at(-1));
  }
}
const assert = (cond, msg) => {
  if (!cond) throw new Error(msg);
};

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
ctx.setDefaultTimeout(8000);
await ctx.addInitScript(() => { try { if (!sessionStorage.getItem('e2e')) { sessionStorage.setItem('e2e', '1'); localStorage.setItem('electrolab:settings:v1', JSON.stringify({ lite: true })); } } catch {} });
const page = await ctx.newPage();
const errors = [];
const external = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(String(e)));
page.on('pageerror', (e) => console.log('    [pageerror]', String(e).slice(0, 160)));
page.on('request', (r) => {
  const u = r.url();
  if (!u.startsWith(BASE) && !u.startsWith('data:') && !u.startsWith('blob:')) external.push(u);
});

const status = (label) => page.locator('section', { hasText: 'Live Scientific Status' }).locator(`text=${label}`).first();
const statusText = () => page.locator('section', { hasText: 'Live Scientific Status' }).first().innerText();
const wait = (ms) => page.waitForTimeout(ms);

await page.goto(BASE);

await check('intro shows title, tagline and skip', async () => {
  await page.getByText('THE INVISIBLE FORCE').waitFor();
  await page.getByText('Making the Invisible Visible.').waitFor();
  assert(await page.getByRole('button', { name: /Skip/ }).isVisible(), 'skip not visible');
});
await check('intro completes within 5 seconds', async () => {
  await page.getByRole('button', { name: 'Enter the Laboratory' }).waitFor({ timeout: 5000 });
  await wait(2600);
  await page.screenshot({ path: SHOTS + 'intro.png' });
});
await check('enter the laboratory → chapter 1', async () => {
  await page.getByRole('button', { name: 'Enter the Laboratory' }).click();
  await page.getByRole('heading', { name: 'Definition' }).waitFor();
});
await check('ten chapters in the progress bar', async () => {
  const n = await page.getByRole('navigation', { name: 'Chapter progress' }).getByRole('button').count();
  assert(n === 10, `expected 10, got ${n}`);
});
await check('next / previous chapter buttons', async () => {
  await page.getByRole('button', { name: 'Next chapter' }).click();
  await page.getByRole('heading', { name: 'History' }).waitFor();
  await page.getByRole('button', { name: 'Previous chapter' }).click();
  await page.getByRole('heading', { name: 'Definition' }).waitFor();
});
await check('arrow key navigation', async () => {
  await page.keyboard.press('ArrowRight');
  await page.getByRole('heading', { name: 'History' }).waitFor();
  await page.keyboard.press('ArrowLeft');
  await page.getByRole('heading', { name: 'Definition' }).waitFor();
});
await check('history timeline is interactive', async () => {
  await page.keyboard.press('2');
  await page.getByRole('tab', { name: /1787/ }).click();
  await page.getByText('Abraham Bennet', { exact: false }).first().waitFor();
});
await check('chapter menu (M) jumps to a chapter', async () => {
  await page.keyboard.press('m');
  await page.getByRole('dialog', { name: 'Chapters' }).waitFor();
  await page.getByRole('dialog', { name: 'Chapters' }).getByRole('button', { name: /Applications/ }).click();
  await page.getByRole('heading', { name: 'Applications' }).waitFor();
});
await check('presenter notes toggle (N) and hide', async () => {
  await page.keyboard.press('n');
  await page.getByLabel('Presenter notes', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Hide notes' }).click();
  await page.getByLabel('Presenter notes', { exact: true }).waitFor({ state: 'detached' });
});
await check('components chapter: select part shows function; exploded view', async () => {
  await page.keyboard.press('3');
  await page.getByRole('heading', { name: 'Components & Functions' }).waitFor();
  await page.getByRole('button', { name: /Insulating Stopper/ }).click();
  await page.getByText('electrically isolates it', { exact: false }).waitFor();
  await page.getByRole('button', { name: /Exploded view/ }).first().click();
  await wait(1500);
  await page.screenshot({ path: SHOTS + 'exploded.png' });
  await page.getByRole('button', { name: /Reassemble/ }).first().click();
});
await check('working principle: vision toggle and charge presets', async () => {
  await page.keyboard.press('4');
  await page.getByRole('radio', { name: 'Charge Vision' }).first().click();
  await page.getByRole('radio', { name: '+ Positive' }).click();
  await wait(1200);
  await page.screenshot({ path: SHOTS + 'principle.png' });
});
await check('contact experiment (negative): steps → negative result; replay', async () => {
  await page.keyboard.press('5');
  await page.getByText('A neutral electroscope').waitFor();
  for (let i = 0; i < 3; i++) {
    await page.getByRole('button', { name: /Next step/ }).click();
    await wait(1300);
  }
  await page.getByText('Result', { exact: true }).waitFor();
  assert((await page.getByText('Net charge').last().locator('..').innerText()).includes('negative'), 'result not negative');
  await page.getByRole('button', { name: 'Replay' }).click();
  await wait(1500);
  await page.screenshot({ path: SHOTS + 'contact.png' });
});
await check('contact experiment (positive) → positive result', async () => {
  await page.getByRole('radio', { name: '+ Positive' }).click();
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight'), await wait(1300);
  assert((await page.getByText('Net charge').last().locator('..').innerText()).includes('positive'), 'result not positive');
});
await check('grounded induction (negative rod) → positive; wrong order → neutral', async () => {
  await page.keyboard.press('6');
  await page.getByRole('radio', { name: 'With grounding' }).click();
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: /Next step/ }).click(), await wait(1400);
  assert((await page.getByText('Net charge').last().locator('..').innerText()).includes('positive'), 'not positive');
  await page.screenshot({ path: SHOTS + 'grounding.png' });
  await page.getByRole('button', { name: 'Wrong order' }).click();
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: /Next step/ }).click(), await wait(1300);
  assert((await page.getByText('Net charge').last().locator('..').innerText()).includes('neutral'), 'not neutral');
});
await check('identification chapter: same widens, opposite narrows text', async () => {
  await page.keyboard.press('7');
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: /Next step/ }).click(), await wait(1200);
  await page.getByText('Divergence DECREASES', { exact: false }).waitFor();
});
await check('discharging chapter → neutral', async () => {
  await page.keyboard.press('8');
  for (let i = 0; i < 2; i++) await page.getByRole('button', { name: /Next step/ }).click(), await wait(1300);
  assert((await page.getByText('Net charge').last().locator('..').innerText()).includes('neutral'), 'not neutral');
});
await check('open lab (L) and return to the same chapter (Esc)', async () => {
  await page.keyboard.press('l');
  await page.getByRole('tab', { name: /Free Laboratory/ }).waitFor();
  await page.keyboard.press('Escape');
  await page.getByRole('heading', { name: 'Discharging the Electroscope' }).waitFor();
});
await check('free lab: contact charging with negative rod', async () => {
  await page.getByRole('button', { name: /3D Laboratory/ }).click();
  await page.getByRole('tab', { name: /Free Laboratory/ }).click();
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await page.getByRole('radio', { name: '− Negative' }).click();
  await page.getByRole('button', { name: 'Touch knob' }).click();
  await wait(600);
  assert((await statusText()).includes('Negative (electron excess)'), await statusText());
  await page.getByRole('button', { name: 'Remove rod' }).click();
  await wait(400);
  assert((await statusText()).includes('Negative (electron excess)'), 'charge lost after removal');
});
await check('free lab: grounding discharges; touching while grounded is refused', async () => {
  await page.getByRole('button', { name: 'Connect Earth' }).click();
  await wait(600);
  assert((await statusText()).includes('Neutral (balanced)'), 'not neutral');
  await page.getByRole('button', { name: 'Touch knob' }).click();
  await page.getByRole('alert').waitFor();
  await page.getByRole('button', { name: 'Disconnect Earth' }).click();
});
await check('free lab: induction via slider keeps neutrality', async () => {
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await page.getByRole('radio', { name: '+ Positive' }).click();
  await page.locator('#prox').fill('80');
  await wait(500);
  const t = await statusText();
  assert(t.includes('Neutral (balanced)') && t.includes('Electrostatic induction'), t);
});
await check('free lab: before/after comparison', async () => {
  await page.getByRole('button', { name: /Capture "before"/ }).click();
  await page.getByRole('button', { name: 'Remove rod' }).click();
  await page.getByText('Before', { exact: true }).waitFor();
  await page.getByText('Now', { exact: true }).waitFor();
});
await check('free lab: keyboard controls (1, →, G, 0)', async () => {
  await page.keyboard.press('0');
  await page.keyboard.press('1');
  for (let i = 0; i < 10; i++) await page.keyboard.press('ArrowRight');
  await page.keyboard.press('g');
  await wait(700);
  assert((await statusText()).includes('Positive (electron deficit)'), await statusText());
  await page.screenshot({ path: SHOTS + 'lab-grounded.png' });
  await page.keyboard.press('g');
  await page.keyboard.press('r');
  await wait(500);
  assert((await statusText()).includes('Positive (electron deficit)'), 'induction charge not kept');
});
await check('event log records actions', async () => {
  const log = await page.locator('section', { hasText: 'Experiment Log' }).innerText();
  assert(log.includes('Connected to Earth'), 'log missing');
});
await check('lab guided experiments: all five load', async () => {
  await page.getByRole('tab', { name: /Guided Experiments/ }).click();
  for (const name of ['Charging by Contact', 'Induction without Grounding', 'Charging by Induction (Grounded)', 'Determining the Sign of a Charge', 'Discharging the Electroscope']) {
    await page.getByRole('button', { name: new RegExp(name.replace(/[()]/g, '\\$&')) }).click();
    await page.getByRole('button', { name: /Next step/ }).click();
    await wait(300);
  }
});
await check('mystery challenge: answer locked until observation, then revealed', async () => {
  await page.getByRole('tab', { name: /Mystery Charge/ }).click();
  await page.getByText(/Mystery Charge · Case/).waitFor();
  assert(await page.getByRole('button', { name: '+ Positive' }).isDisabled(), 'answer not locked');
  assert(await page.getByRole('radio', { name: 'Charge Vision' }).isDisabled(), 'vision not locked');
  await page.locator('#prox').fill('90');
  await wait(400);
  const reading = await page.getByText(/^Observation:/).innerText();
  const stored = (await page.getByText('precharged', { exact: false }).innerText()).includes('positive') ? 'positive' : 'negative';
  const guess = reading.includes('FURTHER') ? stored : stored === 'positive' ? 'negative' : 'positive';
  await page.getByRole('button', { name: guess === 'positive' ? '+ Positive' : '− Negative' }).click();
  await page.getByText('Correct identification.').waitFor();
  await wait(1200);
  await page.screenshot({ path: SHOTS + 'mystery.png' });
  await page.getByRole('button', { name: 'New mystery' }).click();
  await page.getByText(/Case 02/).waitFor();
});
await check('settings: 2D diagram mode renders a working fallback', async () => {
  await page.getByRole('tab', { name: /Free Laboratory/ }).click();
  await page.getByRole('button', { name: 'Display settings' }).click();
  await page.getByText('2D diagram mode').click();
  await wait(500);
  assert((await page.locator('canvas').count()) === 0, 'canvas still present');
  assert((await page.locator('svg[role=img]').count()) >= 1, 'no svg fallback');
  await page.getByRole('radio', { name: '− Negative' }).click();
  await page.getByRole('button', { name: 'Touch knob' }).click();
  await page.mouse.click(5, 450);
  await wait(800);
  await page.screenshot({ path: SHOTS + 'fallback-2d.png' });
  await page.getByRole('button', { name: 'Display settings' }).click();
  await page.getByText('2D diagram mode').click();
  await page.getByText('Lightweight rendering').click();
  await wait(1200);
  assert((await page.locator('canvas').count()) === 1, 'canvas not restored');
  await page.getByText('Lightweight rendering').click();
  await page.mouse.click(5, 450);
});
await check('sound toggle and fullscreen do not break', async () => {
  await page.getByRole('button', { name: 'Enable sound' }).click();
  await page.getByRole('button', { name: 'Mute sound' }).click();
  await page.keyboard.press('f');
  await wait(300);
  await page.keyboard.press('f');
});
await check('help overlay (?)', async () => {
  await page.keyboard.press('?');
  await page.getByRole('dialog', { name: 'Keyboard shortcuts' }).waitFor();
  await page.keyboard.press('Escape');
});
await check('finale screen after chapter 10', async () => {
  await page.keyboard.press('Escape');
  await page.keyboard.press('0');
  await page.getByRole('heading', { name: 'Limitations' }).waitFor();
  await page.getByRole('button', { name: 'Conclusion' }).click();
  await page.getByText('THE INVISIBLE,').waitFor();
  await page.getByText('Electricity may be invisible', { exact: false }).waitFor();
  await wait(3000);
  await page.screenshot({ path: SHOTS + 'finale.png' });
});
await check('no console errors', async () => assert(errors.length === 0, errors.join(' | ')));
await check('no external network requests', async () => assert(external.length === 0, external.join(', ')));

await page.close();
// Skip button + reduced-motion + no-WebGL fallback in a fresh context.
const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
ctx2.setDefaultTimeout(8000);
const p2 = await ctx2.newPage();
await p2.addInitScript(() => {
  const orig = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...a) {
    if (String(type).startsWith('webgl')) return null;
    return orig.call(this, type, ...a);
  };
});
await p2.goto(BASE);
await check('skip button + WebGL-unavailable fallback', async () => {
  await p2.getByRole('button', { name: /Skip/ }).click();
  await p2.getByRole('heading', { name: 'Definition' }).waitFor();
  assert((await p2.locator('canvas').count()) === 0, 'canvas rendered without WebGL');
  assert((await p2.locator('svg[role=img]').count()) === 1, 'svg fallback missing');
  await p2.keyboard.press('5');
  await p2.getByRole('button', { name: /Next step/ }).click();
  await p2.getByRole('button', { name: /Next step/ }).click();
  await p2.waitForTimeout(1500);
  await p2.screenshot({ path: SHOTS + 'no-webgl.png' });
});

await browser.close();
server.kill();
console.log(`\nElectroLab end-to-end tests\n${results.join('\n')}\n\n${results.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
