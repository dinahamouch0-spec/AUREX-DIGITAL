/* Actions de l'espace de gestion. Tout exige une session valide. */
import { randomUUID } from 'node:crypto';
import { purgeCache } from '@netlify/functions';
import { connecte, fermer, json, memeSite } from '../../lib/session.mjs';
import { lireStock, magasin, modifierStock } from '../../lib/stock.mjs';
import { erreurFiche, nettoyer, reserves, slugifier } from '../../lib/fiche.mjs';

class Refus extends Error { constructor(m, code = 400) { super(m); this.code = code; } }
const publier = () => purgeCache({ tags: ['stock'] }).catch((e) => console.error('purge du cache', e.message));
const AJOUT = /^photos-ajout\/([a-f0-9-]{36}-[gp])\.(jpg|webp|png)$/;
const cle = (chemin) => chemin.replace('photos-ajout/', '');

function photosValides(l, actuelles) {
  if (!Array.isArray(l) || !l.length) throw new Refus('Ajoutez au moins une photo.');
  if (l.length > 30) throw new Refus('30 photos au maximum par véhicule.');
  return l.map((p) => {
    const connue = actuelles.find((x) => x.grand === p?.grand); if (connue) return connue;
    if (!AJOUT.test(p?.grand) || !AJOUT.test(p?.petit) || ![p.w, p.h].every((n) => Number.isInteger(n) && n > 0 && n < 10000)) throw new Refus('Une photo est invalide. Ajoutez-la de nouveau.');
    return { w: p.w, h: p.h, grand: p.grand, petit: p.petit };
  });
}
async function enregistrer({ slug, champs }) {
  if (!champs || typeof champs !== 'object') throw new Refus('Fiche illisible.');
  return modifierStock((fiches, tous) => {
    const actuel = slug ? tous.find((v) => v.slug === slug) : null;
    if (slug && !actuel) throw new Refus('Ce véhicule n’existe plus.', 404);
    const v = { ...(slug ? fiches[slug] : null), ...nettoyer(champs) };
    if (!slug) {
      const racine = slugifier([v.marque, v.modele, v.version, v.annee].filter(Boolean).join(' ')) || 'vehicule'; let s = racine;
      for (let n = 2; tous.some((x) => x.slug === s) || reserves.includes(s); n++) s = `${racine}-${n}`;
      slug = s;
    }
    v.slug = slug;
    if ('photos' in champs || !actuel) { v.photos = photosValides(champs.photos, actuel?.photos ?? []); if (actuel && v.photos[0].grand !== actuel.photos[0]?.grand) v.cadrage = '50% 50%'; }
    const e = erreurFiche({ ...actuel, ...v }); if (e) throw new Refus(e);
    fiches[slug] = v; return { slug };
  });
}
async function supprimer(slug) {
  const photos = await modifierStock((fiches, tous) => {
    const v = tous.find((x) => x.slug === slug); if (!v) throw new Refus('Ce véhicule n’existe plus.', 404);
    if (!v.ajout) throw new Refus('Ce véhicule fait partie du site d’origine : marquez-le vendu pour le retirer.');
    delete fiches[slug]; return v.photos;
  });
  const m = magasin('photos'); await Promise.allSettled(photos.flatMap((p) => [p.grand, p.petit]).filter((c) => AJOUT.test(c)).map((c) => m.delete(cle(c))));
}
function format(o) {
  if (o[0] === 0xff && o[1] === 0xd8 && o[2] === 0xff) return 'jpg';
  if (o[0] === 0x89 && o[1] === 0x50 && o[2] === 0x4e && o[3] === 0x47) return 'png';
  if (String.fromCharCode(...o.slice(0, 4), ...o.slice(8, 12)) === 'RIFFWEBP') return 'webp';
}
async function photo(req) {
  const f = await req.formData(), id = randomUUID(), m = magasin('photos'), r = { w: +f.get('w'), h: +f.get('h') };
  if (![r.w, r.h].every((n) => Number.isInteger(n) && n > 0 && n < 10000)) throw new Refus('Photo illisible.');
  for (const [k, nom] of [['g', 'grand'], ['p', 'petit']]) {
    const b = f.get(k); if (!(b instanceof Blob) || b.size > 2.5e6) throw new Refus('Photo trop lourde ou illisible.');
    const o = new Uint8Array(await b.arrayBuffer()), ext = format(o); if (!ext) throw new Refus('Ce format de photo n’est pas accepté.');
    await m.set(`${id}-${k}.${ext}`, o.buffer); r[nom] = `photos-ajout/${id}-${k}.${ext}`;
  }
  return r;
}
async function commandes() {
  const m = magasin('commandes'), { blobs } = await m.list(), cles = blobs.map((b) => b.key).sort().reverse().slice(0, 200);
  return (await Promise.all(cles.map(async (id) => { const c = await m.get(id, { type: 'json' }); return c && { id, ...c }; }))).filter(Boolean);
}

export default async (req) => {
  const [action, id = ''] = new URL(req.url).pathname.replace('/api/gestion/', '').split('/').map(decodeURIComponent), route = `${req.method} ${action}`;
  if (!connecte(req)) return json({ erreur: 'Connectez-vous.' }, 401);
  if (req.method !== 'GET' && !memeSite(req)) return json({ erreur: 'Requête refusée.' }, 403);
  try {
    if (route === 'GET etat') { const [v, c] = await Promise.all([lireStock(), commandes()]); return json({ vehicules: v, commandes: c }); }
    if (route === 'POST vehicule') { const r = await enregistrer(await req.json()); await publier(); return json(r); }
    if (route === 'DELETE vehicule') { await supprimer(id); await publier(); return json({ ok: true }); }
    if (route === 'POST photo') return json(await photo(req));
    if (route === 'POST commande' || route === 'DELETE commande') {
      if (!/^\d{13}-[a-f0-9]{8}$/.test(id)) throw new Refus('Commande inconnue.', 404);
      const m = magasin('commandes'); if (req.method === 'DELETE') { await m.delete(id); return json({ ok: true }); }
      const c = await m.get(id, { type: 'json' }); if (!c) throw new Refus('Commande inconnue.', 404);
      const { statut } = await req.json(); if (!['nouvelle', 'traitee'].includes(statut)) throw new Refus('Statut inconnu.');
      await m.setJSON(id, { ...c, statut }); return json({ ok: true });
    }
    if (route === 'POST deconnexion') return json({ ok: true }, 200, { 'set-cookie': fermer() });
    return json({ erreur: 'Action inconnue.' }, 404);
  } catch (e) {
    if (e instanceof Refus) return json({ erreur: e.message }, e.code);
    console.error(e); return json({ erreur: 'Une erreur est survenue. Réessayez.' }, 500);
  }
};
export const config = { path: '/api/gestion/*' };
