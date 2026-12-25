// Builds one self-contained dist/index.html: fonts, images, 3D and shop all inside.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { LOGO } from './src/logo.js';
const root = new URL('.', import.meta.url).pathname;
const read = (f) => readFileSync(root + f, 'utf8');
const uri = (f, type) => `data:${type};base64,${readFileSync(root + f).toString('base64')}`;
const js = async (f) => (await build({ entryPoints: [root + f], bundle: true, minify: true, format: 'esm', write: false, legalComments: 'none' }))
  .outputFiles[0].text.replace(/<\/script/gi, '<\\/script');

const AR = 'U+0600-06FF,U+0750-077F,U+08A0-08FF,U+200C-200F,U+FB50-FDFF,U+FE70-FEFF';
const face = (family, weight, file, arabic) =>
  `@font-face{font-family:"${family}";font-weight:${weight};font-display:swap;src:url(${uri('node_modules/' + file, 'font/woff2')})${arabic ? `;unicode-range:${AR}` : ''}}`;
const alex = '@fontsource-variable/alexandria/files/alexandria-', plex = '@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-';
const fonts = [
  face('Alexandria Variable', '100 900', alex + 'latin-wght-normal.woff2'), face('Alexandria Variable', '100 900', alex + 'arabic-wght-normal.woff2', true),
  ...[400, 600].flatMap((w) => [face('IBM Plex Sans Arabic', w, plex + `latin-${w}-normal.woff2`), face('IBM Plex Sans Arabic', w, plex + `arabic-${w}-normal.woff2`, true)]),
].join('\n');

const img = (n) => uri(`src/assets/${n}.webp`, 'image/webp');
const plates = Object.fromEntries(['gym', 'physio', 'hussein', 'abbas'].map((n) => [n, img('plate-' + n)]));
const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="105 40 620 620"><rect x="105" y="40" width="620" height="620" fill="#1b1a1c"/><path fill="#fff" fill-rule="evenodd" d="${LOGO.dark}"/><path fill="#ffa114" fill-rule="evenodd" d="${LOGO.amber}"/></svg>`;
const parts = {
  ...LOGO, css: fonts + read('src/styles.css'), favicon: 'data:image/svg+xml;base64,' + Buffer.from(icon).toString('base64'),
  'plate-barbell': img('plate-barbell'), hussein: img('hussein'), 'logo-original': img('logo-original'),
  app: `window.PLATES=${JSON.stringify(plates)};` + await js('src/app.js'), stage: await js('src/stage.js'),
};
const html = read('src/index.html').replace(/\{\{([\w-]+)\}\}/g, (_, k) => { if (!(k in parts)) throw Error('Missing ' + k); return parts[k]; });
mkdirSync(root + 'dist', { recursive: true });
writeFileSync(root + 'dist/index.html', html);
console.log(`dist/index.html ${(html.length / 1024).toFixed(0)} KB`);
