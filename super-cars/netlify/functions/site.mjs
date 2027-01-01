/* Sert les pages du site avec le stock à jour. Le résultat est gardé par le CDN jusqu'au prochain enregistrement. */
import { site } from '../../data/site.mjs';
import { gabarits } from '../../src/templates.mjs';
import { photos as decor, rev } from '../../genere/photos.mjs';
import { langues } from '../../genere/langues.mjs';
import { fusionner, lireStock } from '../../lib/stock.mjs';

const fixes = { index: 'accueil', vehicules: 'liste', services: 'services', 'a-propos': 'apropos', contact: 'contact', panier: 'panier' };

export default async (req) => {
  let stock, sur = true;
  try { stock = await lireStock(); } catch (e) { console.error('stock illisible, fiches du code utilisées', e); stock = fusionner(); sur = false; }
  const vehicules = stock.filter((v) => !v.vendu && v.photos.length), photos = Object.fromEntries(vehicules.map((v) => [v.slug, v.photos]));
  const chemin = new URL(req.url).pathname;
  const entetes = { 'cache-control': 'public, max-age=0, must-revalidate', 'netlify-cache-tag': 'stock', 'netlify-vary': 'query=apercu', ...(sur && { 'netlify-cdn-cache-control': 'public, durable, s-maxage=86400' }) };

  if (chemin === '/sitemap.xml') {
    const pages = ['', ...Object.keys(fixes).filter((k) => !['index', 'panier'].includes(k)).map((k) => `${k}.html`), ...vehicules.map((v) => `${v.slug}.html`)];
    const urls = site.langues.flatMap((l, i) => pages.map((p) => `${site.baseUrl}/${i ? `${l}/` : ''}${p}`));
    return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => `<url><loc>${u}</loc></url>`).join('')}</urlset>`, { headers: { ...entetes, 'content-type': 'application/xml' } });
  }
  const i = Math.max(0, site.langues.findIndex((l, k) => k && chemin.startsWith(`/${l}/`)));
  const nom = chemin.slice(i ? site.langues[i].length + 2 : 1).replace(/\.html$/, '').replace(/\/$/, '') || 'index';
  const g = gabarits({ t: langues[site.langues[i]], site, root: i ? '../' : '/', photos, decor, rev, langues: site.langues, vehicules });
  const v = vehicules.find((x) => x.slug === nom), page = Object.hasOwn(fixes, nom) ? g[fixes[nom]]() : v ? g.fiche(v) : null;
  return new Response(page ?? g.p404(), { status: page ? 200 : 404, headers: { ...entetes, 'content-type': 'text/html; charset=utf-8', 'x-content-type-options': 'nosniff', 'x-frame-options': 'SAMEORIGIN', 'referrer-policy': 'strict-origin-when-cross-origin' } });
};

export const config = {
  path: '/*',
  excludedPath: ['/api/*', '/photos/*', '/photos-ajout/*', '/brand/*', '/fonts/*', '/.netlify/*', '/style.css', '/app.js', '/gestion', '/gestion.html', '/gestion.js', '/gestion.css', '/robots.txt', '/favicon.ico'],
};
