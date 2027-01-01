/* Vérifie le site généré : liens, ancres, images, titres, et cohérence avec les fiches. */
import { readdir, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { vehicules } from '../data/vehicules.mjs';
const dist = path.resolve(import.meta.dirname, '../dist'), err = [], titres = new Map();
const pages = (await readdir(dist, { recursive: true })).filter((f) => f.endsWith('.html'));
const html = Object.fromEntries(await Promise.all(pages.map(async (p) => [p, await readFile(path.join(dist, p), 'utf8')])));
for (const [p, h] of Object.entries(html)) {
  const refs = [...h.matchAll(/(?:href|src)="([^"]+)"/g)].map((m) => m[1]).concat([...h.matchAll(/srcset="([^"]+)"/g)].flatMap((m) => m[1].split(', ').map((x) => x.split(' ')[0])));
  for (const r of refs) {
    if (/^(https?:|mailto:|tel:|data:)/.test(r)) continue;
    const [chemin, ancre] = r.split('#'), cible = path.normalize(chemin.split('?')[0].startsWith('/') ? chemin.split('?')[0].slice(1) || 'index.html' : chemin.split('?')[0] ? path.join(path.dirname(p), chemin.split('?')[0]) : p);
    if (!existsSync(path.join(dist, cible))) err.push(`${p} : lien mort ${r}`);
    else if (ancre && !html[cible]?.includes(`id="${ancre}"`)) err.push(`${p} : ancre absente ${r}`);
  }
  const t = h.match(/<title>(.*?)<\/title>/)[1]; if (titres.has(t)) err.push(`${p} : même titre que ${titres.get(t)}`); titres.set(t, p);
  if (p !== 'gestion.html' && (h.match(/<h1/g) ?? []).length !== 1) err.push(`${p} : il faut un seul h1`);
  if (/<img(?![^>]*\balt=)/.test(h)) err.push(`${p} : image sans texte alternatif`);
  const visible = h.replace(/<script(?! type="application\/ld)[\s\S]*?<\/script>/g, '');
  if (/undefined|\[object|NaN|>null</.test(visible)) err.push(`${p} : valeur technique visible`);
  if (/À vérifier/i.test(h)) err.push(`${p} : note interne publiée`);
}
for (const v of vehicules.filter((v) => !v.vendu)) if (!html[`${v.slug}.html`]) err.push(`fiche absente : ${v.slug}`);
if (err.length) { console.error(err.join('\n')); process.exit(1); }
console.log(`✓ ${pages.length} pages vérifiées, aucun lien mort`);
