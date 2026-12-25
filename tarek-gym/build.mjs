// Builds one self-contained dist/index.html: fonts, photos, styles and shop all inside.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { LOGO } from './src/logo.js';
const root = new URL('.', import.meta.url).pathname;
const read = (f) => readFileSync(root + f, 'utf8');
const uri = (f, type) => `data:${type};base64,${readFileSync(root + f).toString('base64')}`;
const AR = 'U+0600-06FF,U+0750-077F,U+08A0-08FF,U+200C-200F,U+FB50-FDFF,U+FE70-FEFF';
const face = (family, weight, file, range) => `@font-face{font-family:"${family}";font-weight:${weight};font-display:swap;src:url(${uri('node_modules/' + file, 'font/woff2')})${range ? `;unicode-range:${range}` : ''}}`;
const fonts = [
  face('Cairo Variable', '200 1000', '@fontsource-variable/cairo/files/cairo-latin-wght-normal.woff2'),
  face('Cairo Variable', '200 1000', '@fontsource-variable/cairo/files/cairo-arabic-wght-normal.woff2', AR),
  face('Anton', '400', '@fontsource/anton/files/anton-latin-400-normal.woff2'),
  face('Aref Ruqaa', '700', '@fontsource/aref-ruqaa/files/aref-ruqaa-arabic-700-normal.woff2', AR),
  face('Kaushan Script', '400', '@fontsource/kaushan-script/files/kaushan-script-latin-400-normal.woff2'),
].join('');
const img = Object.fromEntries(readdirSync(root + 'src/assets').map((f) => [f.replace('.webp', ''), uri('src/assets/' + f, 'image/webp')]));

// Torn paper edge, the same every build
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const torn = (cls) => {
  let y = 24, d = 'M0 48V24';
  for (let x = 0; x <= 1440; x += 3 + rnd() * 7) { y = Math.max(4, Math.min(42, y + (rnd() - 0.5) * 15)); d += `L${x.toFixed(0)} ${y.toFixed(0)}`; if (rnd() > 0.93) d += `l2 ${-Math.min(y - 1, 14 * rnd()).toFixed(0)}l3 9`; }
  return `<svg class="edge ${cls}" viewBox="0 0 1440 48" preserveAspectRatio="none" aria-hidden="true"${cls === 'b' ? ' style="transform:scaleY(-1)"' : ''}><path d="${d}L1440 48z"/></svg>`;
};
const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="105 40 620 620"><rect x="105" y="40" width="620" height="620" fill="#070707"/><path fill="#fff" fill-rule="evenodd" d="${LOGO.dark}"/><path fill="#ffa114" fill-rule="evenodd" d="${LOGO.amber}"/></svg>`;
const js = (await build({ entryPoints: [root + 'src/app.js'], bundle: true, minify: true, format: 'esm', write: false })).outputFiles[0].text;
const { hero, rack, ...shop } = img;
const parts = { ...img, dark: LOGO.dark, amber: LOGO.amber, css: fonts + read('src/styles.css'), favicon: 'data:image/svg+xml;base64,' + Buffer.from(icon).toString('base64'),
  tornTop: torn('t'), tornBottom: torn('b'), app: (`window.IMG=${JSON.stringify(shop)};` + js).replace(/<\/script/gi, '<\\/script') };
const html = read('src/index.html').replace(/\{\{([\w-]+)\}\}/g, (_m, k) => { if (!(k in parts)) throw Error('Missing ' + k); return parts[k]; });
mkdirSync(root + 'dist', { recursive: true });
writeFileSync(root + 'dist/index.html', html);
console.log(`dist/index.html ${(html.length / 1024).toFixed(0)} KB`);
