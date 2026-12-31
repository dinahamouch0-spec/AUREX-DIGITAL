/**
 * A stand-in for a Supabase project, for tests only. Records go through the real setup.sql.
 * The sign-in half imitates Supabase Auth, so the real service is checked again after deployment (live.mjs).
 * Also serves the built app with the headers from dist/_headers, as Cloudflare Pages does.
 */
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { createDatabase } from './database.mjs';
import { totp } from './totp.mjs';

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const b64 = (x) => Buffer.from(JSON.stringify(x)).toString('base64url');

export async function startCloud({ apiPort, appPort, dir }) {
  const { db, as, addUser } = await createDatabase();
  const users = new Map(), sessions = new Map(), refreshes = new Map();
  const cloud = { log: [], dropNextReply: false, addressChanges: 0, password: 'correct horse battery', db };
  const user = (u) => ({ id: u.id, aud: 'authenticated', role: 'authenticated', email: u.email, app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z', factors: u.factors.map(({ secret: _s, ...f }) => f) });
  const issue = (u, aal) => {
    const exp = Math.floor(Date.now() / 1000) + 3600, access_token = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: u.id, aal, role: 'authenticated', exp, jti: randomUUID(), amr: [{ method: 'password', timestamp: 1 }] })}.${b64(randomUUID())}`, refresh_token = randomUUID();
    sessions.set(access_token, { u, aal }); refreshes.set(refresh_token, { u, aal });
    return { access_token, token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token, user: user(u) };
  };
  const fail = (status, error_code, msg) => ({ status, body: { code: status, error_code, msg } });
  async function handle(req, path, q, body) {
    const token = /^Bearer (.+)$/.exec(req.headers.authorization ?? '')?.[1], s = sessions.get(token);
    if (path === '/auth/v1/token') {
      if (q.get('grant_type') === 'refresh_token') { const r = refreshes.get(body.refresh_token); return r ? { body: issue(r.u, r.aal) } : fail(400, 'refresh_token_not_found', 'Invalid Refresh Token'); }
      if (!users.has(body.email) && /^qa-/.test(body.email)) { const u = { id: randomUUID(), email: body.email, factors: [] }; users.set(u.email, u); await addUser(u.id); }
      const u = users.get(body.email);
      return u && body.password === cloud.password ? { body: issue(u, 'aal1') } : fail(400, 'invalid_credentials', 'Invalid login credentials');
    }
    const rpc = /^\/rest\/v1\/rpc\/(sync_pull|sync_push)$/.exec(path)?.[1];
    if (rpc) {
      if (token && !s && !token.startsWith('sb_')) return { status: 401, body: { code: 'PGRST301', message: 'JWT expired' } };
      const claims = s ? { sub: s.u.id, aal: s.aal } : null;
      try {
        const rows = rpc === 'sync_pull' ? await as(claims, 'select public.sync_pull($1) as r', [body.since])
          : await as(claims, 'select public.sync_push($1,$2,$3,$4,$5,$6) as r', [body.expected, body.operation, body.version, JSON.stringify(body.puts), JSON.stringify(body.dels), body.replace_all]);
        if (rpc === 'sync_push' && cloud.dropNextReply) { cloud.dropNextReply = false; return { drop: true }; }
        return { body: rows[0]?.r ?? null };
      } catch (e) { return { status: /^PT(\d+)$/.exec(e.code)?.[1] ?? (e.code === '42501' ? 403 : 400), body: { code: e.code, message: e.message } }; }
    }
    if (!s) return fail(401, 'bad_jwt', 'invalid JWT');
    if (path === '/auth/v1/user') return { body: user(s.u) };
    if (path === '/auth/v1/logout') { if (q.get('scope') === 'global') for (const [k, r] of refreshes) if (r.u === s.u) refreshes.delete(k); sessions.delete(token); return { status: 204 }; }
    if (path === '/auth/v1/factors') {
      if (s.aal !== 'aal2' && s.u.factors.some((f) => f.status === 'verified')) return fail(403, 'insufficient_aal', 'AAL2 required');
      const f = { id: randomUUID(), factor_type: 'totp', friendly_name: body.friendly_name, status: 'unverified', created_at: new Date().toISOString(), updated_at: new Date().toISOString(), secret: Array.from({ length: 32 }, () => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'[Math.floor(Math.random() * 32)]).join('') };
      s.u.factors.push(f);
      return { body: { id: f.id, type: 'totp', friendly_name: f.friendly_name, totp: { qr_code: '<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"><path d="M0 0h9v9z"/></svg>', secret: f.secret, uri: 'otpauth://totp/x' } } };
    }
    const m = /^\/auth\/v1\/factors\/([\w-]+)(?:\/(challenge|verify))?$/.exec(path), f = m && s.u.factors.find((x) => x.id === m[1]);
    if (!f) return fail(404, 'not_found', 'Not found');
    if (m[2] === 'challenge') return { body: { id: randomUUID(), type: 'totp', expires_at: Math.floor(Date.now() / 1000) + 300 } };
    if (m[2] === 'verify') { if (cloud.addressChanges-- > 0) return fail(422, 'mfa_ip_address_mismatch', 'Challenge and verify IP addresses mismatch.'); if (![0, -30000].some((d) => totp(f.secret, Date.now() + d) === body.code)) return fail(422, 'mfa_verification_failed', 'Invalid TOTP code entered'); f.status = 'verified'; return { body: issue(s.u, 'aal2') }; }
    if (f.status === 'verified' && s.aal !== 'aal2') return fail(403, 'insufficient_aal', 'AAL2 required');
    s.u.factors = s.u.factors.filter((x) => x !== f); return { body: { id: f.id } };
  }
  const api = createServer(async (req, res) => {
    const u = new URL(req.url, 'http://x');
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': req.headers['access-control-request-headers'] ?? '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': '*' };
    if (req.method === 'OPTIONS') { res.writeHead(204, cors).end(); return; }
    let raw = ''; for await (const c of req) raw += c;
    cloud.log.push(u.pathname);
    const r = await handle(req, u.pathname, u.searchParams, raw ? JSON.parse(raw) : {});
    if (r.drop) { req.socket.destroy(); return; }
    res.writeHead(Number(r.status ?? 200), { ...cors, 'content-type': 'application/json', 'x-supabase-api-version': '2024-01-01' }).end(r.status === 204 ? '' : JSON.stringify(r.body));
  });
  const headers = Object.fromEntries((await readFile(join(dir, '_headers'), 'utf8')).split('\n\n')[0].split('\n').slice(1).map((l) => [l.slice(0, l.indexOf(':')).trim(), l.slice(l.indexOf(':') + 1).trim()]));
  const app = createServer(async (req, res) => {
    const p = normalize(new URL(req.url, 'http://x').pathname), file = p === '/' ? '/index.html' : p;
    try { const b = await readFile(join(dir, file)); res.writeHead(200, { ...headers, 'content-type': TYPES[extname(file)] ?? 'text/plain' }).end(b); } catch { res.writeHead(404).end(); }
  });
  await Promise.all([new Promise((r) => api.listen(apiPort, r)), new Promise((r) => app.listen(appPort, r))]);
  return Object.assign(cloud, { stop: () => { for (const s of [api, app]) { s.closeAllConnections(); s.close(); } return db.close(); } });
}
