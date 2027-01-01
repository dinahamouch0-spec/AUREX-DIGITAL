import { mkdir, readdir, rm, cp, writeFile, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import sharp from 'sharp';
import { site } from './data/site.mjs';
import { vehicules as tous } from './data/vehicules.mjs';
import { gabarits } from './src/templates.mjs';
import { erreurFiche } from './lib/fiche.mjs';

const ici = import.meta.dirname, dist = path.join(ici, 'dist'), cache = path.join(ici, '.cache');
const vehicules = tous.filter((v) => !v.vendu);
const stop = (m) => { console.error(`\n✗ ${m}\n`); process.exit(1); };

/* 1. Contrôle des fiches : mieux vaut un message clair qu'une page cassée. */
const vus = new Set();
for (const v of tous) {
  const e = erreurFiche(v); if (e) stop(`${v.slug} : ${e}`);
  if (vus.has(v.slug)) stop(`slug en double : ${v.slug}`);
  vus.add(v.slug);
}
if (site.whatsapp && !/^\d{8,15}$/.test(site.whatsapp)) stop('site.whatsapp : chiffres uniquement, avec l’indicatif (ex. 2250700000000)');

/* 2. Photos : deux tailles WebP par photo, mises en cache. */
await rm(dist, { recursive: true, force: true });
await mkdir(path.join(dist, 'photos'), { recursive: true });
await mkdir(cache, { recursive: true });
const photos = {};
async function traiter(slug, fichier) {
  const src = path.join(ici, 'photos', slug, fichier);
  const base = `${slug}-${path.parse(fichier).name}`;
  const cle = createHash('sha1').update(await readFile(src)).digest('hex').slice(0, 10);
  const info = path.join(cache, `${base}-${cle}.json`), g = `${base}-${cle}.webp`, p = `${base}-${cle}-640.webp`;
  if (!existsSync(info)) {
    const im = sharp(src).rotate();
    const dejaPret = fichier.endsWith('.webp') && (await sharp(src).metadata()).width <= 1400;
    if (dejaPret) await cp(src, path.join(cache, g)); else await im.clone().resize({ width: 1400, withoutEnlargement: true }).webp({ quality: 78 }).toFile(path.join(cache, g));
    await im.clone().resize({ width: 640, withoutEnlargement: true }).webp({ quality: 72 }).toFile(path.join(cache, p));
    const m = await sharp(path.join(cache, g)).metadata();
    await writeFile(info, JSON.stringify({ w: m.width, h: m.height }));
  }
  for (const f of [g, p]) await cp(path.join(cache, f), path.join(dist, 'photos', f));
  return { ...JSON.parse(await readFile(info, 'utf8')), grand: `photos/${g}`, petit: `photos/${p}` };
}
for (const v of tous) {
  const dir = path.join(ici, 'photos', v.slug);
  if (!existsSync(dir)) stop(`${v.slug} : le dossier photos/${v.slug}/ n'existe pas`);
  const fs = (await readdir(dir)).filter((f) => /\.(jpe?g|png|webp)$/i.test(f)).sort();
  if (!fs.length) stop(`${v.slug} : aucune photo dans photos/${v.slug}/`);
  photos[v.slug] = await Promise.all(fs.map((f) => traiter(v.slug, f)));
}

/* 3. Fichiers communs. */
await cp(path.join(ici, 'src/fonts'), path.join(dist, 'fonts'), { recursive: true });
await cp(path.join(ici, 'src/brand'), path.join(dist, 'brand'), { recursive: true });
const css = await readFile(path.join(ici, 'src/style.css')), js = await readFile(path.join(ici, 'src/app.js'));
await writeFile(path.join(dist, 'style.css'), css);
await writeFile(path.join(dist, 'app.js'), js);
for (const f of ['gestion.html', 'gestion.css', 'gestion.js']) await cp(path.join(ici, 'src', f), path.join(dist, f));
const rev = createHash('sha1').update(css).update(js).digest('hex').slice(0, 8);

/* Ce dont les fonctions Netlify ont besoin pour afficher les mêmes pages avec le stock à jour. */
await mkdir(path.join(ici, 'genere'), { recursive: true });
await writeFile(path.join(ici, 'genere/photos.mjs'), `export const rev = ${JSON.stringify(rev)};\nexport const photos = ${JSON.stringify(photos)};\n`);
await writeFile(path.join(ici, 'genere/langues.mjs'), `${site.langues.map((l) => `import ${l} from '../i18n/${l}.mjs';`).join('\n')}\nexport const langues = { ${site.langues.join(', ')} };\n`);

/* 4. Pages, pour chaque langue. */
const urls = [];
for (const [i, code] of site.langues.entries()) {
  const t = (await import(`./i18n/${code}.mjs`)).default, sous = i ? `${code}/` : '';
  const g = gabarits({ t, site, root: i ? '../' : '', photos, decor: photos, rev, langues: site.langues, vehicules });
  const sortie = { index: g.accueil(), vehicules: g.liste(), services: g.services(), 'a-propos': g.apropos(), contact: g.contact(), panier: g.panier(), 404: g.p404(), ...Object.fromEntries(vehicules.map((v) => [v.slug, g.fiche(v)])) };
  await mkdir(path.join(dist, sous), { recursive: true });
  for (const [nom, html] of Object.entries(sortie)) {
    await writeFile(path.join(dist, sous, `${nom}.html`), html);
    if (nom !== '404' && nom !== 'panier') urls.push(`${site.baseUrl}/${sous}${nom === 'index' ? '' : `${nom}.html`}`);
  }
}
if (site.baseUrl) await writeFile(path.join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => `<url><loc>${u}</loc></url>`).join('')}</urlset>`);
await writeFile(path.join(dist, 'robots.txt'), `User-agent: *\nAllow: /\n${site.baseUrl ? `Sitemap: ${site.baseUrl}/sitemap.xml\n` : ''}`);

console.log(`✓ ${urls.length} pages, ${vehicules.length} véhicules, ${Object.values(photos).flat().length} photos`);
if (!site.whatsapp) console.log('! Aucun numéro WhatsApp dans data/site.mjs : les boutons WhatsApp sont masqués.');
if (!site.baseUrl) console.log('! Aucun domaine dans data/site.mjs : pas de plan du site ni d’aperçu de partage.');
