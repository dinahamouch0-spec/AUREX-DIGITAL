/* Connexion à l'espace de gestion. Le mot de passe vit uniquement dans la variable Netlify SC_ADMIN_PASSWORD :
 * le changer déconnecte tous les appareils. */
import { createHmac, timingSafeEqual, createHash } from 'node:crypto';
const JOURS = 30, NOM = 'sc_session';
const secret = () => process.env.SC_ADMIN_PASSWORD ?? '';
export const configure = () => secret().length >= 10;
const egal = (a, b) => timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());
const signer = (exp) => createHmac('sha256', `super-cars:${secret()}`).update(String(exp)).digest('base64url');
const cookie = (v, age) => `${NOM}=${v}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${age}`;

export const motDePasseJuste = (m) => configure() && typeof m === 'string' && egal(m, secret());
export const ouvrir = () => { const exp = Date.now() + JOURS * 864e5; return cookie(`${exp}.${signer(exp)}`, JOURS * 86400); };
export const fermer = () => cookie('', 0);
export function connecte(req) {
  if (!configure()) return false;
  const c = (req.headers.get('cookie') ?? '').split(/;\s*/).find((x) => x.startsWith(`${NOM}=`))?.slice(NOM.length + 1) ?? '';
  const [exp, sig] = c.split('.');
  return !!sig && /^\d+$/.test(exp) && +exp > Date.now() && egal(sig, signer(exp));
}
/** Refuse toute écriture venant d'un autre site. */
export const memeSite = (req) => { const o = req.headers.get('origin'); try { return !!o && new URL(o).host === (req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? new URL(req.url).host); } catch { return false; } };
export const json = (x, status = 200, entetes = {}) => new Response(JSON.stringify(x), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...entetes } });
