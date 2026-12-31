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
    for (const q of ['select * from public.records', 'select * from public.workspace', 'select public.sync_pull(0)', `insert into public.records values ('${A}','clients','x','{"id":"x"}',1)`, `update public.records set data=null`, 'delete from public.records', 'truncate public.records'])
      await expect(as(null, q), q).rejects.toThrow(/permission denied/);
    await expect(push(null, 0, [])).rejects.toThrow(/permission denied/);
  });
  it('gives a password without the authenticator code nothing', async () => {
    expect(await as(half(A), 'select * from public.records')).toEqual([]);
    expect(await as(half(A), 'select * from public.workspace')).toEqual([]);
    expect(await pull(half(A))).toBeNull();
    expect(await as(half(A), 'update public.records set data = null returning id')).toEqual([]);
    await expect(push(half(A), 1, [client('c2', 'x')])).rejects.toThrow(/second factor/);
    await expect(as(half(A), `insert into public.records values ('${A}','clients','x','{"id":"x"}',9)`)).rejects.toThrow(/row-level security/);
    await expect(as({ sub: A }, `insert into public.records values ('${A}','clients','x','{"id":"x"}',9)`)).rejects.toThrow(/row-level security/);
  });
  it('keeps two fully signed-in users apart', async () => {
    expect((await as(full(B), 'select owner, data from public.records')).map((r) => [r.owner, r.data.name])).toEqual([[B, 'Secret B']]);
    expect(await as(full(B), `select * from public.records where owner = '${A}'`)).toEqual([]);
    expect(await as(full(B), `update public.records set data = null where owner = '${A}' returning id`)).toEqual([]);
    await expect(as(full(B), `insert into public.records values ('${A}','clients','x','{"id":"x"}',9)`)).rejects.toThrow(/row-level security/);
    await expect(as(full(B), `update public.records set owner = '${A}', id = 'z', data = '{"id":"z"}'`)).rejects.toThrow(/row-level security/);
    await expect(as(full(B), 'delete from public.records')).rejects.toThrow(/permission denied/);
    await expect(as(full(B), 'truncate public.records')).rejects.toThrow(/permission denied/);
    expect((await pull(full(A))).changes.map((c: any) => c.data.name)).toEqual(['Secret A']);
  });
});

describe('sync functions', () => {
  it('refuses a save based on old records, and changes nothing', async () => {
    const r = await push(full(A), 1, [client('c2', 'Two')]); expect(r).toBe(2);
    await expect(push(full(A), 1, [client('c3', 'Late')])).rejects.toThrow(/revision_conflict/);
    expect((await pull(full(A))).changes).toHaveLength(2);
  });
  it('does not apply a repeated operation twice', async () => {
    const o = op(); expect(await push(full(A), 2, [client('c4', 'Once')], [], o)).toBe(3); expect(await push(full(A), 2, [client('c4', 'Once')], [], o)).toBe(3);
    expect((await pull(full(A))).revision).toBe(3);
  });
  it('saves all or nothing, and reports deletions to other devices', async () => {
    await expect(push(full(A), 3, [client('c5', 'Good'), { section: 'clients', data: { name: 'No ID' } }])).rejects.toThrow();
    expect((await pull(full(A), 3)).changes).toEqual([]);
    expect(await push(full(A), 3, [], [{ section: 'clients', id: 'c4' }])).toBe(4);
    expect((await pull(full(A), 3)).changes).toEqual([{ section: 'clients', id: 'c4', data: null }]);
  });
  it('refuses an outdated app version, and replaces everything on restore', async () => {
    await expect(push(full(A), 4, [], [], op(), false, 1)).rejects.toThrow(/version_mismatch/);
    expect(await push(full(A), 4, [client('c9', 'Only')], [], op(), true)).toBe(5);
    const all = (await pull(full(A))).changes; expect(all.filter((c: any) => c.data).map((c: any) => c.id)).toEqual(['c9']); expect(all).toHaveLength(4);
  });
});
