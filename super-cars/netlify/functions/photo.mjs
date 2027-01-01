/* Sert les photos ajoutées depuis l'espace de gestion. */
import { magasin } from '../../lib/stock.mjs';
const types = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
export default async (req) => {
  const c = new URL(req.url).pathname.replace('/photos-ajout/', '');
  const b = /^[a-f0-9-]{36}-[gp]\.(jpg|png|webp)$/.test(c) ? await magasin('photos').get(c, { type: 'arrayBuffer' }) : null;
  if (!b) return new Response('Photo introuvable', { status: 404 });
  return new Response(b, { headers: { 'content-type': types[c.split('.')[1]], 'x-content-type-options': 'nosniff', 'cache-control': 'public, max-age=31536000, immutable', 'netlify-cdn-cache-control': 'public, durable, max-age=31536000, immutable' } });
};
export const config = { path: '/photos-ajout/*' };
