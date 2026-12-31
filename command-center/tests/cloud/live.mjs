/**
 * Security checks on the deployed app and the real Supabase project. Run while the database holds no real records.
 *   APP=https://name.pages.dev VITE_SUPABASE_URL=... VITE_SUPABASE_PUBLISHABLE_KEY=... node tests/cloud/live.mjs
 * Two throwaway users (QA1, QA2 as email:password, deleted afterwards) also prove that accounts are kept apart.
 */
import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';
import { totp } from './totp.mjs';

const { APP, VITE_SUPABASE_URL: URL_, VITE_SUPABASE_PUBLISHABLE_KEY: KEY, QA1, QA2 } = process.env;
let failed = 0;
const check = async (name, f) => { try { await f(); console.log(`  ok    ${name}`); } catch (e) { failed++; console.log(`  FAIL  ${name}: ${e.message.split('\n')[0]}`); } };
const client = () => createClient(URL_, KEY, { auth: { persistSession: false, autoRefreshToken: false } });
const push = (c, expected, puts, replace_all = false) => c.rpc('sync_push', { expected, operation: crypto.randomUUID(), version: 2, puts, dels: [], replace_all });
const denied = (r, what) => assert.ok(r.error || !r.data || (Array.isArray(r.data) && !r.data.length), `${what} returned data`);
const refused = (r, what) => assert.ok(r.error, `${what} was accepted`);

if (APP) await check('The app is served over HTTPS with its security headers, and is not indexed', async () => {
  const r = await fetch(APP), h = r.headers;
  assert.equal(r.status, 200); assert.match(APP, /^https:/); assert.ok(h.get('content-security-policy')?.includes(new URL(URL_).origin)); assert.match(h.get('content-security-policy'), /frame-ancestors 'none'/); assert.match(h.get('x-robots-tag') ?? '', /noindex/);
});
if (APP) await check('No private file or secret key is in the deployed app', async () => {
  for (const p of ['private/aurex-starter.json', 'aurex-starter.json', '.env', 'supabase/setup.sql']) { const t = await (await fetch(new URL(p, APP))).text(); assert.ok(!/"schemaVersion"|create table|SUPABASE/.test(t), p); }
  const seen = new Set(), todo = ['index.html', 'sw.js'];
  while (todo.length) { const p = todo.pop(); if (seen.has(p)) continue; seen.add(p); const t = await (await fetch(new URL(p, APP))).text(); assert.ok(!/sb_secret_[\w-]{8}|eyJhbGciOi[\w-]{20}/.test(t), p); for (const m of t.matchAll(/assets\/[\w.-]+\.js/g)) todo.push(m[0]); }
  assert.ok(seen.size > 5, 'too few files were scanned');
});
await check('New sign-ups are switched off', async () => { const s = await (await fetch(`${URL_}/auth/v1/settings`, { headers: { apikey: KEY } })).json(); assert.equal(s.disable_signup, true); assert.ok(!s.external?.anonymous_users, 'anonymous sign-in is on'); });
await check('A visitor cannot read, write or call anything', async () => {
  const c = client();
  for (const t of ['records', 'workspace', 'operations']) { refused(await c.from(t).select('*'), `reading ${t}`); refused(await c.from(t).insert({}), `writing ${t}`); refused(await c.from(t).delete().neq('revision', -1), `deleting ${t}`); }
  refused(await c.rpc('sync_pull', { since: 0 }), 'sync_pull'); refused(await push(c, 0, []), 'sync_push');
});
if (QA1 && QA2) {
  const enter = async (s) => { const c = client(), i = s.indexOf(':'); const r = await c.auth.signInWithPassword({ email: s.slice(0, i), password: s.slice(i + 1) }); if (r.error) throw r.error; return { c, id: r.data.user.id }; };
  const verify = async (c) => { const e = await c.auth.mfa.enroll({ factorType: 'totp', friendlyName: `qa ${Date.now()}` }); if (e.error) throw e.error; const v = await c.auth.mfa.challengeAndVerify({ factorId: e.data.id, code: totp(e.data.totp.secret) }); if (v.error) throw v.error; return e.data.id; };
  const rec = (id, name) => ({ section: 'clients', data: { id, name } });
  let a, b;
  await check('A password alone, without the authenticator code, opens nothing', async () => {
    a = await enter(QA1); b = await enter(QA2);
    denied(await a.c.from('records').select('*'), 'records'); denied(await a.c.rpc('sync_pull', { since: 0 }), 'sync_pull'); refused(await push(a.c, 0, [rec('q', 'x')]), 'sync_push');
    refused(await a.c.from('records').insert({ owner: a.id, section: 'clients', id: 'q', data: { id: 'q' }, revision: 1 }), 'direct write');
  });
  await check('Two fully signed-in users cannot see or change each other’s records', async () => {
    a.factor = await verify(a.c); b.factor = await verify(b.c);
    for (const u of [a, b]) u.rev = (await u.c.rpc('sync_pull', { since: 0 })).data?.revision ?? 0;
    for (const [u, n] of [[a, 'QA one'], [b, 'QA two']]) { const r = await push(u.c, u.rev, [rec('q', n)], true); assert.ok(!r.error, r.error?.message); }
    const seen = await b.c.from('records').select('*'); assert.ok(seen.data?.every((x) => x.owner === b.id)); assert.deepEqual(seen.data.filter((x) => x.data).map((x) => x.data.name), ['QA two']);
    denied(await b.c.from('records').select('*').eq('owner', a.id), 'reading another owner'); denied(await b.c.from('records').update({ data: null }).eq('owner', a.id).select(), 'changing another owner');
    refused(await b.c.from('records').insert({ owner: a.id, section: 'clients', id: 'z', data: { id: 'z' }, revision: 9 }), 'writing as another owner');
    assert.equal((await a.c.rpc('sync_pull', { since: 0 })).data.changes.find((x) => x.data).data.name, 'QA one');
  });
  await check('Even the owner, fully signed in, cannot write to a table directly', async () => {
    refused(await a.c.from('records').update({ data: null }).eq('owner', a.id).select(), 'update'); refused(await a.c.from('records').delete().eq('owner', a.id).select(), 'delete');
    refused(await a.c.from('records').insert({ owner: a.id, section: 'clients', id: 'z', data: { id: 'z' }, revision: 9 }), 'insert'); refused(await a.c.from('workspace').update({ revision: 99 }).eq('owner', a.id).select(), 'revision change');
    refused(await a.c.from('operations').select('*'), 'reading operations'); assert.equal((await a.c.rpc('sync_pull', { since: 0 })).data.changes.find((x) => x.data).data.name, 'QA one');
  });
  await check('Repeating a save whose answer was lost stores it once', async () => {
    const go = () => a.c.rpc('sync_push', { expected: a.rev + 1, operation: a.op, version: 2, puts: [rec('q3', 'once')], dels: [], replace_all: false }); a.op = crypto.randomUUID(); const x = await go(), y = await go(); assert.ok(!x.error && !y.error, x.error?.message ?? y.error?.message); assert.equal(x.data, y.data); a.rev++;
  });
  await check('A save based on old records is refused', async () => { const r = await push(a.c, a.rev, [rec('q2', 'late')]); assert.match(r.error?.message ?? '', /revision_conflict/); });
  await check('The test records and authenticators are cleared, so these users can be used again', async () => {
    for (const u of [a, b]) { const r = await push(u.c, u.rev + 1, [], true); assert.ok(!r.error, r.error?.message); const f = await u.c.auth.mfa.unenroll({ factorId: u.factor }); assert.ok(!f.error, f.error?.message); await u.c.auth.signOut(); }
  });
} else console.log('  --    Signed-in checks not run: QA1 and QA2 are not set');
console.log(failed ? `\n${failed} failed` : '\nAll checks that ran passed'); process.exit(failed ? 1 : 0);
