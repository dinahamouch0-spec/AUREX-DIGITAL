/** Two devices, sign-out, retries, backups and upgrades. Everything here is invented and lives in memory. */
import Dexie from 'dexie';
import { beforeEach, describe, expect, it } from 'vitest';
import { createDatabase } from '../cloud/database.mjs';
import { demo } from '../e2e/demo.mjs';
import { CloudRepository, diskName } from '@/cloud/repository';
import { DexieRepository } from '@/data/repository';
import { merge } from '@/data/merge';
import { closeWorkspace, commit, getData, loadApp, onClash, onMerged, refresh, restoreBackup, setRepository, startWorkspace, useApp, versionsOf, type Clash } from '@/data/store';
import { deletionImpact, edit, moveDeal, patch, remove, save } from '@/data/actions';
import { newerThan, parseBackup, serialize, serializeBusiness } from '@/data/backup';
import { publicSeed } from '@/data/seed';
import { totals } from '@/domain/finance';
import { make, newId, PERSONAL, SCHEMAS, TABLES, type Data } from '@/domain/schema';

const wait = (ms = 0) => new Promise((r) => setTimeout(r, ms));
let n = 0, user = '', db: any, asked: Clash[], merged: string[], answer = false;
const claims = () => ({ sub: user, aal: 'aal2' });
/** Speaks to the real setup.sql. `hold` delays the next answer until released; `drop` loses it after saving. */
let hold: Promise<void> | null = null, drop = 0;
const api = {
  rpc: (fn: string, a: any) => ({ abortSignal: async () => {
    const q = fn === 'sync_pull' ? ['select public.sync_pull($1) as r', [a.since]] : ['select public.sync_push($1,$2,$3,$4,$5,$6) as r', [a.expected, a.operation, a.version, JSON.stringify(a.puts), JSON.stringify(a.dels), a.replace_all]];
    try { const r = await db.as(claims(), q[0], q[1]); if (hold) await hold; if (drop > 0 && fn === 'sync_push') { drop--; return { data: null, error: { message: 'Failed to fetch' }, status: 0 }; } return { data: r[0]?.r ?? null, error: null, status: 200 }; } catch (e: any) { return { data: null, error: { message: e.message, code: e.code }, status: 409 }; }
  } }),
};
const cloudRepo = (keep = true) => new CloudRepository(api as never, user, { online() {}, signedOut() {} }, 1, keep);
let repo: CloudRepository;
/** A save made by another device, straight through the same function the app uses. */
async function other(changes: { put?: Partial<Record<keyof Data, any[]>>; del?: [string, string][] }) {
  const rev = Number((await db.as(claims(), 'select revision from public.workspace'))[0].revision), at = new Date(Date.now() + 1000).toISOString();
  const puts = Object.entries(changes.put ?? {}).flatMap(([section, xs]) => xs!.map((data) => ({ section, data: { ...data, updatedAt: at } })));
  await db.as(claims(), 'select public.sync_push($1,$2,2,$3,$4,false)', [rev, crypto.randomUUID(), JSON.stringify(puts), JSON.stringify((changes.del ?? []).map(([section, id]) => ({ section, id })))]);
}
const stored = async (section: string) => (await db.as(claims(), 'select data from public.records where section=$1 and data is not null', [section])).map((r: any) => r.data);

beforeEach(async () => {
  db ??= await createDatabase();
  user = `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`; await db.addUser(user);
  hold = null; drop = 0; asked = []; merged = []; answer = false;
  onClash(async (c) => { asked.push(c); return answer; }); onMerged((x) => { merged.push(x); });
  repo = cloudRepo(); setRepository(repo); await startWorkspace(publicSeed());
}, 30000);
const client = async (v: object = {}) => (await save('clients', { name: 'QA client', ...v } as never)).record;

describe('two edits of one record', () => {
  const base = { id: 'a', updatedAt: '1', name: 'A', notes: '', nested: { x: 1, y: 1 }, list: [{ id: '1', done: false }, { id: '2', done: false }] };
  it('combines different fields, nested values and list items', () => {
    const r = merge(base, { ...base, name: 'B', nested: { x: 2, y: 1 }, list: [{ id: '1', done: true }, { id: '2', done: false }, { id: '3', done: false }] }, { ...base, updatedAt: '2', notes: 'n', nested: { x: 1, y: 5 }, list: [{ id: '1', done: false }, { id: '2', done: true }] });
    expect(r.clashes).toEqual([]); expect(r.record).toMatchObject({ updatedAt: '2', name: 'B', notes: 'n', nested: { x: 2, y: 5 }, list: [{ id: '1', done: true }, { id: '2', done: true }, { id: '3' }] });
  });
  it('reports a clash when both changed the same thing, or one removed what the other edited', () => {
    expect(merge(base, { ...base, name: 'B' }, { ...base, name: 'C' }).clashes).toEqual(['name']);
    expect(merge(base, { ...base, list: [base.list[0]] }, { ...base, list: [base.list[0], { id: '2', done: true }] }).clashes).toEqual(['list']);
    expect(merge(base, { ...base, list: [base.list[0]] }, { ...base, notes: 'n' })).toMatchObject({ clashes: [], record: { notes: 'n', list: [{ id: '1' }] } });
  });
  it('never asks about quick changes made on this same device, but still asks when another device is involved', async () => {
    const c = await client(); await Promise.all([patch('clients', c, { notes: 'one' }), patch('clients', c, { notes: 'two' })]);
    expect(asked).toEqual([]); expect(merged).toEqual([]); expect((await stored('clients'))[0].notes).toBe('two');
    const now = getData().clients[0]; await patch('clients', now, { notes: 'three' }); await other({ put: { clients: [{ ...getData().clients[0], notes: 'elsewhere' }] } });
    await expect(patch('clients', now, { notes: 'four' })).rejects.toThrow(); expect(asked.map((x) => x.kind)).toEqual(['edited']); expect((await stored('clients'))[0].notes).toBe('elsewhere');
  });
  it('keeps both devices’ work without asking when they changed different fields', async () => {
    const c = await client(); await other({ put: { clients: [{ ...c, phone: '123' }] } });
    await save('clients', { ...c, notes: 'mine' });
    expect((await stored('clients'))[0]).toMatchObject({ phone: '123', notes: 'mine' }); expect(asked).toEqual([]); expect(merged).toEqual(['QA client']);
  });
  it('asks when both changed the same field, and never saves over it uninvited', async () => {
    const c = await client(); await other({ put: { clients: [{ ...c, notes: 'theirs' }] } });
    await expect(save('clients', { ...c, notes: 'mine' })).rejects.toThrow(/Kept the version/);
    expect(asked).toMatchObject([{ kind: 'edited', fields: ['notes'] }]); expect((await stored('clients'))[0].notes).toBe('theirs');
    answer = true; await save('clients', { ...c, notes: 'mine' }); expect((await stored('clients'))[0].notes).toBe('mine');
  });
  it('keeps two quick changes made from the same screen before it has redrawn', async () => {
    const { record: p } = await save('projects', { name: 'QA', deliverables: [{ id: '1', title: 'a', done: false }, { id: '2', title: 'b', done: false }] } as never);
    const tick = (i: string) => patch('projects', p, { deliverables: p.deliverables.map((x) => (x.id === i ? { ...x, done: true } : x)) });
    await Promise.all([tick('1'), tick('2')]);
    expect(getData().projects[0].deliverables.map((x) => x.done)).toEqual([true, true]); expect(asked).toEqual([]);
  });
  it('does not combine money into something the rules forbid', async () => {
    const c = await client(), inv = (await save('invoices', { number: 'Q-1', clientId: c.id, state: 'Issued', issueDate: '2027-03-15', items: [{ id: '1', description: 'x', quantity: 1, unitCents: 5000 }] } as never)).record;
    await other({ put: { transactions: [make('transactions', { type: 'Income', date: '2027-03-15', category: 'Deposit', amountCents: 5000, clientId: c.id, invoiceId: inv.id })] } });
    await expect(save('transactions', { type: 'Income', date: '2027-03-15', category: 'Deposit', amountCents: 5000, clientId: c.id, invoiceId: inv.id } as never)).rejects.toThrow(/still due/);
    expect(await stored('transactions')).toHaveLength(1);
  });
  it('counts boxes ticked on two devices the same day, on one page for that day', async () => {
    const tick = (k: 'fajr' | 'dhuhr') => edit('days', 'day_2027-03-15', { date: '2027-03-15' }, (x) => ({ prayers: { ...x.prayers, [k]: true } }));
    await other({ put: { days: [make('days', { id: 'day_2027-03-15', date: '2027-03-15', prayers: { fajr: true } } as never)] } }); await tick('dhuhr');
    expect(await stored('days')).toMatchObject([{ prayers: { fajr: true, dhuhr: true, asr: false } }]); expect(asked).toEqual([]);
  });
});

describe('deleting', () => {
  it('never discards a version newer than the one that was confirmed', async () => {
    const c = await client(), seen = versionsOf(deletionImpact('clients', c.id).changes);
    await other({ put: { clients: [{ ...c, notes: 'New work' }] } });
    await expect(remove('clients', c.id, seen)).rejects.toThrow(/Nothing was deleted/); expect(asked).toMatchObject([{ kind: 'deleting', name: 'QA client' }]);
    expect((await stored('clients'))[0].notes).toBe('New work');
    // The same, when the change had already arrived here while the question was open.
    asked = []; await expect(remove('clients', c.id, seen)).rejects.toThrow(/Nothing was deleted/); expect(asked).toHaveLength(1);
    answer = true; await remove('clients', c.id, seen); expect(await stored('clients')).toEqual([]);
  });
  it('asks before taking along linked records that were added since', async () => {
    const c = await client(), seen = versionsOf(deletionImpact('clients', c.id).changes);
    await other({ put: { communications: [make('communications', { clientId: c.id, date: '2027-03-15', summary: 'Important call' })] } });
    await expect(remove('clients', c.id, seen)).rejects.toThrow(/Nothing was deleted/); expect(asked).toMatchObject([{ kind: 'deleting', table: 'communications' }]); expect(await stored('communications')).toHaveLength(1);
  });
  it('stops if a payment arrived for it, and says so if it is already gone', async () => {
    const c = await client(), seen = versionsOf(deletionImpact('clients', c.id).changes);
    await other({ put: { transactions: [make('transactions', { type: 'Income', date: '2027-03-15', category: 'Deposit', amountCents: 100, clientId: c.id })] } });
    await expect(remove('clients', c.id, seen)).rejects.toThrow(/1 transaction/);
    const e = await client({ name: 'Gone' }); await other({ del: [['clients', e.id]] }); await expect(remove('clients', e.id)).rejects.toThrow(/already deleted/);
  });
  it('asks before an edit brings back something deleted elsewhere', async () => {
    const c = await client(); await other({ del: [['clients', c.id]] });
    await expect(save('clients', { ...c, notes: 'x' })).rejects.toThrow(/Left it deleted/); expect(asked).toMatchObject([{ kind: 'deleted' }]); expect(await stored('clients')).toEqual([]);
  });
});

describe('undo', () => {
  it('reverses only its own change when the record has moved on', async () => {
    const c = await client(), { undo } = await save('clients', { ...c, notes: 'Mine' });
    await other({ put: { clients: [{ ...getData().clients[0], phone: '555' }] } }); await undo();
    expect((await stored('clients'))[0]).toMatchObject({ notes: '', phone: '555' });
  });
  it('brings back a deleted record without asking, and will not delete one edited since', async () => {
    const c = await client(); const back = await remove('clients', c.id); await back(); expect(await stored('clients')).toHaveLength(1); expect(asked).toEqual([]);
    const { undo, record } = await save('clients', { name: 'Second' } as never); await other({ put: { clients: [{ ...record, notes: 'kept' }] } });
    await expect(undo()).rejects.toThrow(/Nothing was deleted/); expect(await stored('clients')).toHaveLength(2);
  });
});

describe('payments', () => {
  it('are stored once when the answer is lost, whichever device saves next', async () => {
    drop = 1; await save('transactions', { type: 'Income', date: '2027-03-15', category: 'Deposit', amountCents: 5000 } as never);
    expect(await stored('transactions')).toHaveLength(1);
  });
  it('are stored once when the same form is sent again', async () => {
    const id = newId('tra'), form = { id, type: 'Income', date: '2027-03-15', category: 'Deposit', amountCents: 5000 } as never;
    drop = 3; await expect(save('transactions', form)).rejects.toThrow(/connection dropped/); await save('transactions', form); await Promise.allSettled([save('transactions', form), save('transactions', form)]);
    expect(await stored('transactions')).toHaveLength(1); expect(totals(getData().transactions).revenue).toBe(5000);
  });
});

describe('signing out', () => {
  it('stops a load in progress from bringing records back, in memory or on disk', async () => {
    await client(); let release!: () => void; hold = new Promise<void>((r) => { release = r; });
    const pending = refresh(); await wait(30); closeWorkspace(); await repo.forget(); release(); await pending; await wait(20);
    expect(useApp.getState().status).toBe('loading'); expect(getData().clients).toEqual([]); expect(await Dexie.exists(diskName(user))).toBe(false);
  });
  it('gives a save in progress nowhere to show its result, and refuses later ones', async () => {
    let release!: () => void; hold = new Promise<void>((r) => { release = r; });
    const pending = client(); await wait(30); closeWorkspace(); await repo.forget(); release(); await expect(pending).rejects.toThrow(/signed out/);
    expect(getData().clients).toEqual([]); expect(await Dexie.exists(diskName(user))).toBe(false); await expect(client()).rejects.toThrow(/signed out/);
  });
  it('keeps the next account apart from the last one', async () => {
    await client({ name: 'First account' }); const undo = (await save('clients', { name: 'Later undone' } as never)).undo; closeWorkspace(); await repo.forget();
    user = `00000000-0000-4000-9000-${String(++n).padStart(12, '0')}`; await db.addUser(user); setRepository(cloudRepo()); await loadApp();
    expect(useApp.getState().status).toBe('setup'); await startWorkspace(publicSeed()); expect(getData().clients).toEqual([]);
    await undo().catch(() => {}); expect(await stored('clients')).toEqual([]);
  });
  it('writes nothing to the device in online-only mode', async () => {
    const mine = cloudRepo(false); await repo.forget(); setRepository(mine); await loadApp(); await client(); await refresh();
    expect(getData().clients).toHaveLength(1); expect(await Dexie.exists(diskName(user))).toBe(false);
  });
});

describe('upgrading from version 1', () => {
  it('opens every older record unchanged, with the new fields at their defaults', () => {
    const file = demo(), p = parseBackup(JSON.stringify(file)); expect(p.errors).toEqual([]);
    for (const t of Object.keys(file.data) as (keyof Data)[]) (p.data![t] as object[]).forEach((r, i) => expect(r).toMatchObject(file.data[t][i]));
    expect(p.data!.settings[0].personal.enabled).toBe(false); expect(p.data!.deals[0].stageSince).toBe('');
  });
  it('fetches again when an older app skipped the newer sections', async () => {
    await other({ put: { templates: [make('templates', { name: 'T', body: 'x' })] } });
    // What version 1 leaves behind: a revision, but no templates.
    const disk = new DexieRepository(diskName(user)); await disk.advance({ changes: {}, from: await disk.revision(), to: 2, version: 2 });
    const raw = new Dexie(diskName(user)); await raw.open(); await raw.table('kv').put({ key: 'known', value: '1:clients' }); raw.close();
    setRepository(cloudRepo()); await loadApp(); expect(getData().templates).toHaveLength(1);
  });
  it('adds tables to an older database on the device without touching its records', async () => {
    const old = new Dexie('v1-disk'), v1 = TABLES.filter((t) => !['templates', 'closings', 'plans', 'days', 'subjects', 'study', 'workouts'].includes(t));
    old.version(1).stores({ ...Object.fromEntries(v1.map((t) => [t, 'id'])), kv: 'key', snapshots: '++id' });
    const { data } = demo(); for (const t of Object.keys(data)) await old.table(t).bulkAdd(data[t]); await old.table('kv').put({ key: 'schemaVersion', value: 2 }); old.close();
    setRepository(new DexieRepository('v1-disk')); await loadApp();
    expect(useApp.getState().status).toBe('ready'); expect(getData().clients).toHaveLength(data.clients.length); expect(getData().transactions[0]).toMatchObject(data.transactions[0]);
  });
});

describe('backups', () => {
  it('counts what a restore would lose', async () => {
    const old = serialize(getData()); await wait(5); await client(); expect(newerThan(parseBackup(old).exportedAt, getData())).toBe(1); expect(newerThan(new Date(Date.now() + 1000).toISOString(), getData())).toBe(0);
  });
  it('are refused when another device has saved something this one has not seen', async () => {
    const file = serialize(getData()); await other({ put: { clients: [make('clients', { name: 'Unseen' })] } });
    await expect(restoreBackup(file)).rejects.toThrow(/nothing was replaced/); expect(await stored('clients')).toHaveLength(1);
  });
  it('for business only leave out everything personal, and cannot replace a workspace', async () => {
    await edit('days', 'day_2027-03-15', { date: '2027-03-15' }, () => ({ reflection: 'PRIVATE-1' }));
    await save('savings', { kind: 'Opening balance', date: '2027-03-01', amountCents: 5, note: 'PRIVATE-2' } as never); await save('tasks', { title: 'PRIVATE-3', area: 'Personal' } as never);
    await save('goals', { name: 'PRIVATE-4', category: 'Personal', target: 1 } as never); await save('workouts', { name: 'PRIVATE-5', date: '2027-03-15' } as never); await save('subjects', { name: 'PRIVATE-6' } as never);
    const s = getData().settings[0]; await save('settings', { ...s, vehicle: { ...s.vehicle, motivation: 'PRIVATE-7' }, personal: { ...s.personal, title: 'PRIVATE-8' } }); const t = await save('tasks', { title: 'PRIVATE-9', area: 'Personal' } as never); await remove('tasks', t.record.id);
    await client({ name: 'Business client' }); const file = serializeBusiness(getData());
    expect(file).toContain('Business client'); expect(file).not.toMatch(/PRIVATE/); for (const p of PERSONAL) expect(JSON.parse(file).data).not.toHaveProperty(p);
    expect(parseBackup(file).errors[0]).toMatch(/business-only/);
  });
});

it('records when a deal entered its stage, and only then', async () => {
  const { record } = await save('deals', { title: 'QA' } as never); expect(record.stageSince).toBe('2027-03-15');
  await commit({ put: { deals: [{ ...record, stageSince: '2027-03-01' }] } }); await save('deals', { ...getData().deals[0], nextAction: 'Call' }); expect(getData().deals[0].stageSince).toBe('2027-03-01');
  await moveDeal(getData().deals[0], 'Contacted'); expect(getData().deals[0].stageSince).toBe('2027-03-15');
});
it('has a label and a schema for every section', () => { expect(TABLES).toHaveLength(Object.keys(SCHEMAS).length); });
