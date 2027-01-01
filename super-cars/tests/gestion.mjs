/* Vérifie l'espace de gestion de bout en bout, avec un vrai stockage Netlify Blobs local et jetable. */
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { BlobsServer } from '@netlify/blobs/server';
const dir = await mkdtemp(path.join(tmpdir(), 'sc-')), s = new BlobsServer({ directory: dir, token: 't' }), { port } = await s.start(), edge = `http://localhost:${port}`;
process.env.NETLIFY_BLOBS_CONTEXT = Buffer.from(JSON.stringify({ edgeURL: edge, uncachedEdgeURL: edge, token: 't', siteID: 'x' })).toString('base64');
delete process.env.SC_ADMIN_PASSWORD; console.error = () => {};
const [site, connexion, gestion, commande, photo] = await Promise.all(['site', 'connexion', 'gestion', 'commande', 'photo'].map(async (f) => (await import(`../netlify/functions/${f}.mjs`)).default));
const O = 'https://supercars.test'; let cookie = '';
const req = (f, p, { m = 'GET', c, o = O, k = cookie } = {}) => f(new Request(O + p, { method: m, headers: { host: 'supercars.test', ...(o && { origin: o }), ...(k && { cookie: k }) }, body: c instanceof FormData ? c : c && JSON.stringify(c) }));
const page = async (p) => { const r = await req(site, p, { k: '' }); return [r.status, await r.text()]; };
const veh = (slug, champs, x) => req(gestion, '/api/gestion/vehicule', { m: 'POST', c: { slug, champs }, ...x });
try {
  // accès
  assert.equal((await req(connexion, '/api/connexion', { m: 'POST', c: { motDePasse: '' } })).status, 503, 'sans mot de passe configuré, personne n’entre');
  process.env.SC_ADMIN_PASSWORD = 'un-long-mot-de-passe';
  assert.equal((await req(connexion, '/api/connexion', { m: 'POST', c: { motDePasse: 'faux' } })).status, 401);
  assert.equal((await req(connexion, '/api/connexion', { m: 'POST', c: { motDePasse: 'un-long-mot-de-passe' }, o: 'https://pirate.test' })).status, 403);
  const r = await req(connexion, '/api/connexion', { m: 'POST', c: { motDePasse: 'un-long-mot-de-passe' } }); assert.match(r.headers.get('set-cookie'), /HttpOnly; Secure; SameSite=Strict/); cookie = r.headers.get('set-cookie').split(';')[0];
  for (const k of ['', 'sc_session=9999999999999.faux', cookie.replace(/=\d/, '=9')]) { assert.equal((await req(gestion, '/api/gestion/etat', { k })).status, 401); assert.equal((await veh('toyota-rav4', { prix: 1e6 }, { k })).status, 401); }
  assert.equal((await veh('toyota-rav4', { prix: 1e6 }, { o: 'https://pirate.test' })).status, 403);
  // prix et vente
  assert.equal((await veh('kia-seltos', { prix: 14500000 })).status, 200); assert.match((await page('/kia-seltos.html'))[1], /14\u202f500\u202f000/);
  assert.equal((await veh('kia-seltos', { prix: 12 })).status, 400); assert.equal((await veh('kia-seltos', { prix: 'abc' })).status, 400); assert.equal((await veh('inconnu', { prix: 1e6 })).status, 404);
  await veh('toyota-rav4', { vendu: true }); assert.equal((await page('/toyota-rav4.html'))[0], 404); assert.ok(!(await page('/'))[1].includes('toyota-rav4.html')); await veh('toyota-rav4', { vendu: false }); assert.equal((await page('/toyota-rav4'))[0], 200);
  // un enregistrement arrive pendant un autre : aucun des deux ne se perd
  const { modifierStock } = await import('../lib/stock.mjs'); let tours = 0;
  await modifierStock(async (f) => { if (!tours++) await veh('kia-kx1', { km: 1000 }); f['mazda-cx-5'] = { slug: 'mazda-cx-5', km: 1001 }; }); assert.equal(tours, 2);
  const etat = async () => (await req(gestion, '/api/gestion/etat')).json(), km = Object.fromEntries((await etat()).vehicules.map((v) => [v.slug, v.km])); assert.deepEqual([km['kia-kx1'], km['mazda-cx-5']], [1000, 1001]);
  // ajout : photos, fiche minimale, textes hostiles
  const jpg = new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5, 6, 7, 8])]), fd = (b) => { const f = new FormData(); f.set('g', b); f.set('p', b); f.set('w', '1400'); f.set('h', '900'); return f; };
  assert.equal((await req(gestion, '/api/gestion/photo', { m: 'POST', c: fd(new Blob(['<svg onload=alert(1)>'])) })).status, 400);
  const p = await (await req(gestion, '/api/gestion/photo', { m: 'POST', c: fd(jpg) })).json(); assert.equal((await req(photo, `/${p.petit}`, { k: '' })).headers.get('content-type'), 'image/jpeg');
  assert.equal((await veh(null, { marque: 'BMW', modele: 'X5', photos: [] })).status, 400); assert.equal((await veh(null, { marque: 'BMW', modele: 'X5', photos: [{ w: 1, h: 1, grand: '"><script>', petit: 'x' }] })).status, 400);
  const { slug } = await (await veh(null, { marque: 'BMW', modele: 'X5 <script>alert(1)</script>', description: '"><img src=x onerror=alert(1)>', photos: [p] })).json();
  const [code, h] = await page(`/${slug}.html`); assert.equal(code, 200); assert.ok(!h.includes('<script>alert') && !h.includes('<img src=x')); assert.ok(!/undefined|>null</.test(h.replace(/<script[\s\S]*?<\/script>/g, ''))); assert.ok((await page('/sitemap.xml'))[1].includes(slug)); assert.ok((await page('/vehicules.html'))[1].includes(p.petit));
  // commandes : prix relus dans le stock, jamais dans le navigateur
  const cmd = (x) => req(commande, '/api/commande', { m: 'POST', k: '', c: { ref: 'SC-AB12C', nom: 'Awa', tel: '0700000000', vehicules: ['kia-seltos'], ...x } });
  assert.equal((await cmd({ prix: 1 })).status, 201); assert.equal((await cmd({ vehicules: ['rien'] })).status, 400); assert.equal((await cmd({ nom: '' })).status, 400); assert.equal((await cmd({ message: 'x'.repeat(9000) })).status, 413);
  const [c] = (await etat()).commandes; assert.equal(c.vehicules[0].prix, 14500000); assert.equal((await req(gestion, `/api/gestion/commande/${c.id}`, { m: 'POST', c: { statut: 'traitee' } })).status, 200); assert.equal((await etat()).commandes[0].statut, 'traitee'); await req(gestion, `/api/gestion/commande/${c.id}`, { m: 'DELETE' }); assert.equal((await etat()).commandes.length, 0);
  // suppression, stock vide, stockage en panne
  assert.equal((await req(gestion, '/api/gestion/vehicule/kia-seltos', { m: 'DELETE' })).status, 400); assert.equal((await req(gestion, `/api/gestion/vehicule/${slug}`, { m: 'DELETE' })).status, 200); assert.equal((await page(`/${slug}.html`))[0], 404); assert.equal((await req(photo, `/${p.petit}`, { k: '' })).status, 404);
  for (const v of (await etat()).vehicules) await veh(v.slug, { vendu: true }); for (const u of ['/', '/vehicules.html', '/services.html', '/a-propos.html', '/panier.html']) assert.equal((await page(u))[0], 200);
  process.env.SC_ADMIN_PASSWORD = 'un-autre-mot-de-passe'; assert.equal((await req(gestion, '/api/gestion/etat')).status, 401, 'changer le mot de passe déconnecte');
  await s.stop(); assert.equal((await page('/kia-seltos.html'))[0], 200, 'le site reste en ligne même si le stockage ne répond pas');
  console.log('✓ espace de gestion : accès, prix, vente, ajout, photos, commandes');
} finally { await s.stop().catch(() => {}); await rm(dir, { recursive: true, force: true }); }
process.exit(0);
