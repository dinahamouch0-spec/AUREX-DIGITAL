/* Garde une copie de chaque commande du panier. WhatsApp reste le canal principal : une panne ici ne bloque pas le client. */
import { randomUUID } from 'node:crypto';
import { json, memeSite } from '../../lib/session.mjs';
import { lireStock, magasin } from '../../lib/stock.mjs';
import { nomComplet } from '../../src/templates.mjs';
const txt = (x, max) => typeof x === 'string' ? x.trim().slice(0, max) : '';
export default async (req) => {
  if (req.method !== 'POST' || !memeSite(req)) return json({ erreur: 'Requête refusée.' }, 403);
  const brut = await req.text(); if (brut.length > 8000) return json({ erreur: 'Commande trop longue.' }, 413);
  let c; try { c = JSON.parse(brut); } catch { return json({ erreur: 'Commande illisible.' }, 400); }
  const stock = await lireStock(), choisis = (Array.isArray(c?.vehicules) ? [...new Set(c.vehicules)].slice(0, 20) : []).map((s) => stock.find((v) => v.slug === s && !v.vendu)).filter(Boolean);
  const nom = txt(c?.nom, 100), tel = txt(c?.tel, 40);
  if (nom.length < 2 || (tel.match(/\d/g) ?? []).length < 8 || !choisis.length) return json({ erreur: 'Commande incomplète.' }, 400);
  const date = Date.now();
  await magasin('commandes').setJSON(`${date}-${randomUUID().slice(0, 8)}`, {
    date, ref: /^SC-[A-Z0-9]{3,8}$/.test(c.ref) ? c.ref : '', nom, tel, email: txt(c.email, 120), ville: txt(c.ville, 80), souhait: txt(c.souhait, 60), message: txt(c.message, 1000),
    vehicules: choisis.map((v) => ({ slug: v.slug, nom: nomComplet(v), prix: v.prix ?? null })), statut: 'nouvelle',
  });
  return json({ ok: true }, 201);
};
export const config = { path: '/api/commande', rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
