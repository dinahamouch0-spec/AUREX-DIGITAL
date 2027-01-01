import { configure, json, memeSite, motDePasseJuste, ouvrir } from '../../lib/session.mjs';
export default async (req) => {
  if (req.method !== 'POST' || !memeSite(req)) return json({ erreur: 'Requête refusée.' }, 403);
  if (!configure()) return json({ erreur: 'Aucun mot de passe n’est encore défini. Ajoutez SC_ADMIN_PASSWORD (10 caractères minimum) dans Netlify, puis relancez un déploiement.' }, 503);
  const { motDePasse } = await req.json().catch(() => ({}));
  if (!motDePasseJuste(motDePasse)) { await new Promise((r) => setTimeout(r, 600)); return json({ erreur: 'Mot de passe incorrect.' }, 401); }
  return json({ ok: true }, 200, { 'set-cookie': ouvrir() });
};
export const config = { path: '/api/connexion', rateLimit: { windowLimit: 8, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
