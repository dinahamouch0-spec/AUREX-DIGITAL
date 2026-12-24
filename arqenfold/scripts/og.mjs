/** Redraws public/og.png from the live hero. Run `npm run preview` first. */
import { launch } from './browser.mjs';
const base = process.env.BASE_URL || 'http://localhost:4321';
const browser = await launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.goto(base);
await page.addStyleTag({ content: `.sheet{height:350px!important;max-height:none!important}.hero{min-height:560px!important}.top-nav,.top-cta,.hero-side{display:none!important}.hero-copy{grid-template-columns:1fr!important;padding-top:26px!important}h1{font-size:46px!important;max-width:22ch}` });
await page.waitForTimeout(3000);
await page.screenshot({ path: 'public/og.png' });
await browser.close();
