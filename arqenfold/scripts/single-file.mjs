/** Packs the built homepage into one self-contained HTML file for sharing a preview. */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const read = (p) => readFileSync(`dist${p}`);
let html = read('/index.html').toString();
const font = (css) => css.replace(/url\((["']?)(\/_astro\/[^)"']+\.woff2)\1\)/g, (_, q, p) => `url(data:font/woff2;base64,${read(p).toString('base64')})`);
const scripts = [];
html = html
  .replace(/<link rel="stylesheet" href="([^"]+)"[^>]*>/g, (_, p) => `<style>${font(read(p).toString())}</style>`)
  .replace(/<link rel="preload"[^>]*>/g, '')
  .replace(/<link rel="icon"[^>]*>/, `<link rel="icon" href="data:image/svg+xml;base64,${read('/favicon.svg').toString('base64')}">`)
  .replace(/<script type="module" src="([^"]+)"><\/script>/g, (_, p) => { scripts.push(read(p).toString()); return ''; })
  .replace(/href="\/(#[\w-]+)"/g, 'href="$1"').replace(/href="\/"/g, 'href="#main"')
  .replace(/<li><a href="\/privacy\/">Privacy<\/a><\/li>/, '').replace(/ <a href="\/privacy\/">Privacy<\/a>/, '')
  // Nothing receives briefs from a preview, so make sending fail and say so.
  .replace('action="/thanks/"', 'action="https://preview.invalid/"')
  .replace('</title>', '</title><meta name="robots" content="noindex"><meta name="claude:search" content="Homepage of ARQENFOLD, an independent digital agency for websites, e-commerce and digital experiences. A folded lime sheet carries the wordmark and reacts to the pointer, followed by three usable concept studies (a lamp shop, a guesthouse whose light follows the hour, a weaving loom), services, process, questions and a project brief form.">');
if (/(src|href)="\/(?!\/)/.test(html)) throw new Error('A root-relative link is left in the preview');
const keep = process.env.PREVIEW_EXTRA ? readFileSync(process.env.PREVIEW_EXTRA, 'utf8') : '';
html = html.replace('</body>', () => `${scripts.map((s) => `<script type="module">${s.replaceAll('</script', '<\\/script')}</script>`).join('\n')}${keep}</body>`);
mkdirSync('.preview', { recursive: true });
writeFileSync('.preview/index.html', html);
console.log(`.preview/index.html ${(html.length / 1024).toFixed(0)} KB`);
