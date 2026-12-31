import { beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error plain JavaScript helper
import { createDatabase } from '../cloud/database.mjs';

const A = '00000000-0000-4000-8000-00000000000a', B = '00000000-0000-4000-8000-00000000000b';
const full = (sub: string) => ({ sub, aal: 'aal2' }), half = (sub: string) => ({ sub, aal: 'aal1' });
let as: (c: object | null, sql: string, p?: unknown[]) => Promise<any[]>;
const op = () => crypto.randomUUID();
const push = async (c: object | null, expected: number, puts: unknown[], dels: unknown[] = [], o = op(), all = false, v: number | null = 2) =>
  Number((await as(c, 'select public.sync_push($1,$2,$3,$4,$5,$6) as r', [expected, o, v, JSON.stringify(puts), JSON.stringify(dels), all]))[0].r);
const pull = async (c: object | null, since = 0) => (await as(c, 'select public.sync_pull($1) as r', [since]))[0]?.r ?? null;
const client = (id: string, name: string) => ({ section: 'clients', data: { id, name } });

beforeAll(async () => {
  const x = await createDatabase(); as = x.as;
  await x.addUser(A); await x.addUser(B);
  await push(full(A), 0, [client('c1', 'Secret A')], [], op(), true);
  await push(full(B), 0, [client('c1', 'Secret B')], [], op(), true);
}, 30000);

describe('database access rules', () => {
  it('gives a visitor who is not signed in nothing', async () => {
    for (const q of ['select * from public.records', 'select * from public.workspace', 'select * from public.operations', 'select public.sync_pull(0)', `insert into public.records values ('${A}','clients','x','{"id":"x"}',1)`, `update public.records set data=null`, 'delete from public.records', 'truncate public.records'])
      await expect(as(null, q), q).rejects.toThrow(/permission denied/);
    await expect(push(null, 0, [])).rejects.toThrow(/permission denied/);
  });
  it('gives a password without the authenticator code nothing', async () => {
    expect(await as(half(A), 'select * from public.records')).toEqual([]);
    expect(await as(half(A), 'select * from public.workspace')).toEqual([]);
    await expect(pull(half(A))).rejects.toThrow(/second factor/);
    await expect(push(half(A), 1, [client('c2', 'x')])).rejects.toThrow(/second factor/);
    for (const c of [half(A), { sub: A }]) for (const q of ['update public.records set data = null', `insert into public.records values ('${A}','clients','x','{"id":"x"}',9)`, `update public.workspace set revision = 0`]) await expect(as(c, q), q).rejects.toThrow(/permission denied/);
  });
  it('keeps two fully signed-in users apart', async () => {
    expect((await as(full(B), 'select owner, data from public.records')).map((r) => [r.owner, r.data.name])).toEqual([[B, 'Secret B']]);
    expect(await as(full(B), `select * from public.records where owner = '${A}'`)).toEqual([]);
    expect((await pull(full(A))).changes.map((c: any) => c.data.name)).toEqual(['Secret A']);
  });
});

describe('direct writes', () => {
  // Version 1 let the signed-in owner change their own rows directly, which skipped the revision check.
  it('are refused even to the fully signed-in owner, on every table', async () => {
    for (const u of [A, B]) for (const q of [
      `insert into public.records values ('${A}','clients','x','{"id":"x"}',9)`, `update public.records set data = '{"id":"c1","name":"BYPASS"}'`, 'delete from public.records', 'truncate public.records',
      `insert into public.workspace values ('${A}', 9)`, 'update public.workspace set revision = 0', 'delete from public.workspace', 'select * from public.operations', `insert into public.operations values ('${A}','${op()}',1)`,
    ]) await expect(as(full(u), q), q).rejects.toThrow(/permission denied/);
    expect(await pull(full(A))).toMatchObject({ revision: 1, changes: [{ data: { name: 'Secret A' } }] });
  });
  it('cannot be reached by naming another owner in a record', async () => {
    await push(full(B), 1, [{ section: 'clients', owner: A, data: { id: 'c1', name: 'B again', owner: A } }]);
    expect((await as(full(A), 'select owner, data from public.records')).map((r) => [r.owner, r.data.name])).toEqual([[A, 'Secret A']]);
    expect((await pull(full(B))).changes[0].data.name).toBe('B again');
  });
  it('leaves the save function with a fixed search path, and only what it needs', async () => {
    const f = await as(full(A), `select proname, prosecdef, proconfig, has_function_privilege('anon', oid, 'execute') anon from pg_proc where proname like 'sync_%' order by 1`);
    expect(f).toEqual([{ proname: 'sync_pull', prosecdef: false, proconfig: ['search_path=""'], anon: false }, { proname: 'sync_push', prosecdef: true, proconfig: ['search_path=""'], anon: false }]);
  });
});

describe('sync functions', () => {
  it('refuses malformed requests before changing anything', async () => {
    const raw = (puts: string, dels = '[]', v: number | null = 2, all = false, o: string | null = op()) => as(full(A), 'select public.sync_push(1,$1,$2,$3,$4,$5)', [o, v, puts, dels, all]);
    for (const x of ['{}', '[1]', '[{"section":"clients"}]', '[{"section":"clients","data":[]}]', '[{"section":"no-such; drop","data":{"id":"a"}}]', '[{"section":"clients","data":{"id":5}}]', `[{"section":"clients","data":{"id":"${'x'.repeat(81)}"}}]`, '[{"section":"clients","data":{"id":"a"}},{"section":"clients","data":{"id":"a"}}]'])
      await expect(raw(x), x).rejects.toThrow(/invalid_/);
    await expect(raw('[]', '[{"section":"clients"}]')).rejects.toThrow(/invalid_record/);
    await expect(raw('[]', '[]', 0)).rejects.toThrow(/invalid_version/); await expect(raw('[]', '[]', null)).rejects.toThrow(/invalid_version/);
    await expect(raw('[{"section":"clients","data":{"id":"a"}}]', '[]', null, true)).rejects.toThrow(/invalid_version/);
    await expect(raw('[]', '[]', 2, false, null)).rejects.toThrow(/invalid_request/);
    await expect(raw(`[{"section":"clients","data":{"id":"a","x":"${'x'.repeat(60_000_000)}"}}]`)).rejects.toThrow(/too_large/);
    expect((await pull(full(A))).revision).toBe(1);
  }, 20000);
  it('refuses a save based on old records, and changes nothing', async () => {
    const r = await push(full(A), 1, [client('c2', 'Two')]); expect(r).toBe(2);
    await expect(push(full(A), 1, [client('c3', 'Late')])).rejects.toThrow(/revision_conflict/);
    expect((await pull(full(A))).changes).toHaveLength(2);
  });
  it('does not apply a repeated operation twice', async () => {
    const o = op(); expect(await push(full(A), 2, [client('c4', 'Once')], [], o)).toBe(3); expect(await push(full(A), 2, [client('c4', 'Once')], [], o)).toBe(3);
    expect((await pull(full(A))).revision).toBe(3);
  });
  it('recognises a repeated operation even after another device has saved since', async () => {
    const o = op(); expect(await push(full(A), 3, [client('r1', 'First try')], [], o)).toBe(4); expect(await push(full(A), 4, [client('r1', 'Other device')])).toBe(5);
    expect(await push(full(A), 3, [client('r1', 'First try')], [], o)).toBe(4);
    expect((await pull(full(A), 4)).changes).toEqual([{ section: 'clients', id: 'r1', data: { id: 'r1', name: 'Other device' } }]);
    expect(await push(full(A), 5, [], [{ section: 'clients', id: 'r1' }])).toBe(6);
  });
  it('saves all or nothing, and reports deletions to other devices', async () => {
    await expect(push(full(A), 6, [client('c5', 'Good'), { section: 'clients', data: { name: 'No ID' } }])).rejects.toThrow();
    expect((await pull(full(A), 6)).changes).toEqual([]);
    expect(await push(full(A), 6, [], [{ section: 'clients', id: 'c4' }])).toBe(7);
    expect((await pull(full(A), 6)).changes).toEqual([{ section: 'clients', id: 'c4', data: null }]);
  });
  it('refuses an outdated app version, and replaces everything on restore', async () => {
    await expect(push(full(A), 7, [], [], op(), false, 1)).rejects.toThrow(/version_mismatch/);
    expect(await push(full(A), 7, [client('c9', 'Only')], [], op(), true)).toBe(8);
    const all = (await pull(full(A))).changes; expect(all.filter((c: any) => c.data).map((c: any) => c.id)).toEqual(['c9']); expect(all).toHaveLength(5);
  });
});

describe('upgrading the database', () => {
  it('keeps every record, closes direct writes, and can be rolled back and forward', async () => {
    const x = await createDatabase('v1-rollback.sql'); await x.addUser(A);
    const p = (n: number, puts: unknown[], all = false) => x.as(full(A), 'select public.sync_push($1,$2,2,$3,$4,$5) as r', [n, op(), JSON.stringify(puts), '[]', all]);
    await p(0, [client('c1', 'Kept'), client('c2', 'Also kept')], true); await p(1, [client('c1', 'Kept, edited')]);
    const all = () => x.as(full(A), 'select section, id, data, revision::int from public.records order by id');
    const before = await all(), direct = `update public.records set data = '{"id":"c2","name":"BYPASS"}' where id = 'c2' returning id`;
    // The finding, shown on the version 1 rules inside a rolled-back statement.
    await expect(x.as(full(A), `${direct}, (select 1/(count(*)-count(*)) from public.records)`)).rejects.toThrow(/division by zero/);
    await x.run('setup.sql'); expect(await all()).toEqual(before);
    await expect(x.as(full(A), direct)).rejects.toThrow(/permission denied/);
    expect(Number((await p(2, [client('c3', 'After')]))[0].r)).toBe(3);
    const after = await all(); await x.run('v1-rollback.sql'); expect(await all()).toEqual(after); expect(Number((await p(3, [client('c4', 'Old rules')]))[0].r)).toBe(4);
    await x.run('setup.sql'); expect(Number((await p(4, []))[0].r)).toBe(5); expect(await all()).toHaveLength(4);
  }, 30000);
  it('stops without changing anything when run by the wrong role', async () => {
    const x = await createDatabase('v1-rollback.sql'); await x.db.exec('create role other login; set role other');
    await expect(x.run('setup.sql')).rejects.toThrow(/Nothing was changed/); await x.db.exec('rollback; reset role');
    expect((await x.db.query(`select has_table_privilege('authenticated','public.records','update') as u`)).rows[0]).toEqual({ u: true });
  }, 30000);
});
