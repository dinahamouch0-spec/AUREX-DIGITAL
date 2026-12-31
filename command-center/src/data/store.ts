/** Central application state: an in-memory mirror of the repository. */
import { create } from 'zustand';
import { emptyData, make, SCHEMA_VERSION, TABLES, type Data, type RecordOf, type TableName } from '@/domain/schema';
import { setCurrency } from '@/domain/money';
import { setTimezone } from '@/domain/dates';
import { ConflictError, DexieRepository, type Changes, type Repository } from './repository';
import { checkRules } from './rules';
import { migrate } from './migrations';
import { parseBackup, REFS, serialize, validateData } from './backup';
import { publicSeed } from './seed';
import { merge, same } from './merge';

let repo: Repository = new DexieRepository();
/** Rises whenever the workspace is switched or closed, so work started before that can never show its result. */
let era = 0;
export const setRepository = (r: Repository) => { era++; repo = r; past.clear(); gone.clear(); own.clear(); };
export const getRepository = () => repo;

type Status = 'loading' | 'setup' | 'ready' | 'error';
interface AppState { status: Status; error: string; data: Data; saving: number; saveError: string }

export const useApp = create<AppState>(() => ({ status: 'loading', error: '', data: emptyData(), saving: 0, saveError: '' }));
export const getData = () => useApp.getState().data;
export const useData = () => useApp((s) => s.data);
export const useSettings = () => useApp((s) => s.data.settings[0]);

const channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('aurex-command-center');
channel?.addEventListener('message', () => { void refresh(); });

type Rec = { id: string; createdAt: string; updatedAt: string };
const rows = (d: Data, t: TableName) => d[t] as unknown as Rec[];
/**
 * Earlier versions of records this tab has shown, so an edit that began on one can be combined with what
 * has happened since. `gone` holds records that were removed while the app was open.
 */
const past = new Map<string, Rec>(), gone = new Map<string, Rec>();
const KEEP_PAST = 600;
/** For each version this tab saved, the version it replaced. Quick taps on a slow connection are one person's work, not a disagreement. */
const own = new Map<string, string>();
function onlyMine(key: string, from: string, to: string) {
  let at: string | undefined = to;
  while (at && at !== from) at = own.get(`${key}@${at}`);
  return at === from;
}
function remember(before: Data, after: Data) {
  for (const t of TABLES) {
    if (before[t] === after[t]) continue;
    const next = new Map(rows(after, t).map((r) => [r.id, r]));
    for (const r of rows(before, t)) {
      const key = `${t}/${r.id}`, n = next.get(r.id);
      if (n?.updatedAt === r.updatedAt) continue;
      past.set(`${key}@${r.updatedAt}`, r);
      if (n) gone.delete(key); else gone.set(key, r);
    }
    for (const id of next.keys()) gone.delete(`${t}/${id}`);
  }
  for (const k of past.keys()) { if (past.size <= KEEP_PAST) break; past.delete(k); }
}
/** Which version of each record someone was looking at when they decided to delete it. */
export type Seen = Record<string, string>;
export const versionsOf = (c: Changes, d: Data = getData()): Seen => Object.fromEntries((Object.keys(c.del ?? {}) as TableName[]).flatMap((t) => c.del![t]!.flatMap((id) => { const r = rows(d, t).find((x) => x.id === id); return r ? [[`${t}/${id}`, r.updatedAt]] : []; })));

export interface Clash { kind: 'edited' | 'deleted' | 'deleting'; table: TableName; name: string; fields: string[] }
/** Asked when a save or a deletion would discard newer work from elsewhere. Answers true to go ahead anyway. */
let askClash: (c: Clash) => Promise<boolean> = async () => false;
export const onClash = (f: typeof askClash) => { askClash = f; };
/** Told when two edits of one record were combined without a question. */
let onCombined: (name: string) => void = () => {};
export const onMerged = (f: typeof onCombined) => { onCombined = f; };
const nameOf = (r: unknown) => { const x = r as Record<string, unknown>; return String(x.name ?? x.title ?? x.number ?? x.description ?? x.company ?? x.summary ?? '').slice(0, 120); };

function show(data: Data) {
  setTimezone(data.settings[0].timezone);
  setCurrency(data.settings[0].currency);
  useApp.setState({ status: 'ready', data, error: '' });
}

export async function loadApp({ quiet = false } = {}) {
  const mine = era;
  try {
    const { data: raw, version } = await repo.load();
    if (mine !== era) return;
    if (version == null) { useApp.setState({ status: 'setup' }); return; }
    if (version > SCHEMA_VERSION) throw new Error('This data was saved by a newer version of the app. Reload to update.');
    let next = raw;
    if (version < SCHEMA_VERSION) {
      // Keep the pre-upgrade data so an update can never silently lose it.
      await repo.saveSnapshot({ at: new Date().toISOString(), reason: `Before upgrade from data version ${version}`, payload: JSON.stringify({ app: 'aurex-command-center', schemaVersion: version, data: raw }) });
      next = migrate(raw, version);
    }
    const v = validateData(next);
    if (!v.data) throw new Error(`Stored data failed validation: ${v.errors[0]}`);
    if (version < SCHEMA_VERSION) await repo.replaceAll(v.data, SCHEMA_VERSION);
    if (mine !== era) return;
    const now = useApp.getState();
    if (now.status === 'ready') remember(now.data, v.data);
    show(v.data);
  } catch (e) {
    if (mine !== era) return;
    if (quiet) throw e;
    useApp.setState({ status: 'error', error: (e as Error)?.message || 'The local database could not be opened.' });
  }
}

export async function startWorkspace(data: Data = publicSeed()) {
  const mine = era;
  await alone(() => repo.replaceAll(data, SCHEMA_VERSION));
  if (mine !== era) return;
  past.clear(); gone.clear(); own.clear();
  show(data);
  channel?.postMessage('changed');
  // Ask the browser not to evict this data under storage pressure. It may decline.
  void navigator.storage?.persist?.().catch(() => false);
}

/** Drop everything in memory. Called for every kind of sign-out; anything still running finishes into nothing. */
export function closeWorkspace() {
  setRepository(closed);
  queue = Promise.resolve();
  useApp.setState({ status: 'loading', data: emptyData(), error: '', saveError: '', saving: 0 });
}
const refuse = async (): Promise<never> => { throw new Error('You have signed out'); };
const closed: Repository = { load: refuse, apply: refuse, replaceAll: refuse, saveSnapshot: refuse, listSnapshots: async () => [], clear: refuse };

export async function restoreBackup(text: string) {
  const p = parseBackup(text);
  if (!p.ok || !p.data) throw new Error(p.errors[0]);
  if (useApp.getState().status === 'ready') await snapshot('Before restoring a backup');
  await startWorkspace(p.data);
}
export const snapshot = (reason: string) =>
  repo.saveSnapshot({ at: new Date().toISOString(), reason, payload: serialize(getData()) });

export async function resetWorkspace() {
  await snapshot('Before reset');
  const mine = era;
  await alone(() => repo.clear());
  if (mine !== era) return;
  useApp.setState({ status: 'setup', data: emptyData() });
  channel?.postMessage('changed');
}

/** Replacing everything waits for saves in progress, and is never done over records this device has not seen. */
async function alone(run: () => Promise<void>) {
  const p = queue.then(run);
  queue = p.catch(() => {});
  try { await p; } catch (e) {
    if (!(e instanceof ConflictError)) throw e;
    await refresh();
    throw new Error('Your records changed on another device. They are now up to date, and nothing was replaced. Try again if you still want to');
  }
}

/** Pick up changes from other tabs and devices, after any save in progress. */
export function refresh(): Promise<void> {
  const p = queue.then(() => loadApp({ quiet: useApp.getState().status === 'ready' }));
  queue = p.catch(() => {});
  return queue as Promise<void>;
}

/* ------------------------------------------------------------------ writes */

function applyTo(data: Data, c: Changes): Data {
  const next = { ...data } as Record<string, { id: string }[]>;
  for (const t of TABLES) {
    const put = c.put?.[t] as { id: string }[] | undefined;
    const del = c.del?.[t];
    if (!put && !del) continue;
    const m = new Map(next[t].map((r) => [r.id, r]));
    del?.forEach((id) => m.delete(id));
    put?.forEach((r) => m.set(r.id, r));
    next[t] = [...m.values()];
  }
  return next as unknown as Data;
}

/** Timestamps identify versions, so two saves in one millisecond still need different ones. */
let last = 0;
const stamp = () => new Date(last = Math.max(Date.now(), last + 1)).toISOString();

/** The exact opposite of a change, used for Undo. Old values carry the version they replace, so later edits survive. */
function invert(data: Data, c: Changes, version: string): Changes {
  const put: Record<string, unknown[]> = {}, del: Record<string, string[]> = {};
  for (const t of TABLES) {
    const ids = [...((c.put?.[t] as { id: string }[]) ?? []).map((r) => r.id), ...(c.del?.[t] ?? [])];
    for (const id of new Set(ids)) {
      const old = (data[t] as unknown as Rec[]).find((r) => r.id === id);
      if (old) (put[t] ??= []).push(c.del?.[t]?.includes(id) ? old : { ...old, updatedAt: version }); else (del[t] ??= []).push(id);
    }
  }
  return { put, del, restore: true } as Changes;
}

let queue: Promise<unknown> = Promise.resolve();
/** Browsers that support it ask before closing while a save is still on its way. iPhones do not. */
if (typeof window !== 'undefined') window.addEventListener('beforeunload', (e) => { if (useApp.getState().saving) e.preventDefault(); });

export interface LogEntry { action: string; entity: string; entityId?: string; message: string; clientId?: string; projectId?: string }

/** The same form sent twice, for example after an answer was lost, is not a disagreement. */
const alike = (t: TableName, a: Rec, b: Rec) => same(make(t, { ...a, createdAt: b.createdAt, updatedAt: b.updatedAt } as never), b);
const DECLINED = { edited: 'Kept the version from your other device', deleted: 'Left it deleted', deleting: 'Nothing was deleted. The newer version was kept' };
/**
 * Bring changes up to date with what is stored now. An edit that began on an older version is combined
 * with the newer one; if both changed the same thing, or it was deleted, the person decides. A deletion
 * covers only the versions they saw when they confirmed it.
 */
async function settle(c: Changes, d: Data, agreed: Set<string>, seen?: Seen): Promise<{ changes: Changes; combined: string[] }> {
  const put: Record<string, unknown[]> = {}, combined: string[] = [];
  const ask = async (x: Clash, version: string) => {
    if (agreed.has(version)) return;
    if (!(await askClash(x))) throw new Error(DECLINED[x.kind]);
    agreed.add(version);
  };
  for (const t of Object.keys(c.put ?? {}) as TableName[]) {
    const now = new Map(rows(d, t).map((r) => [r.id, r]));
    put[t] = [];
    for (const r of c.put![t] as unknown as Rec[]) {
      const key = `${t}/${r.id}`, current = now.get(r.id), base = past.get(`${key}@${r.updatedAt}`);
      if (!current) {
        const was = gone.get(key);
        if (was && !c.restore) await ask({ kind: 'deleted', table: t, name: nameOf(r), fields: [] }, `${key}@deleted`);
        put[t].push(r);
      } else if (current.updatedAt === r.updatedAt) put[t].push(r);
      else {
        const m = base ? merge(base, r, current) : { record: alike(t, r, current) ? current : r, clashes: alike(t, r, current) ? [] : ['record'] };
        const mine = !c.restore && onlyMine(key, r.updatedAt, current.updatedAt);
        if (m.clashes.length && !mine) await ask({ kind: 'edited', table: t, name: nameOf(current), fields: m.clashes }, `${key}@${current.updatedAt}`);
        else if (base && !mine) combined.push(nameOf(current));
        put[t].push(m.record);
      }
    }
  }
  if (seen) for (const t of Object.keys(c.del ?? {}) as TableName[]) for (const id of c.del![t]!) {
    const key = `${t}/${id}`, current = rows(d, t).find((r) => r.id === id);
    if (current && seen[key] !== current.updatedAt) await ask({ kind: 'deleting', table: t, name: nameOf(current), fields: [] }, `${key}@${current.updatedAt}`);
  }
  return { changes: { ...c, put: put as Changes['put'] }, combined };
}
/** The rules passed against older records, so check them again against the newest ones. */
function recheck(c: Changes, d: Data) {
  const next = applyTo(d, c);
  for (const t of Object.keys(c.put ?? {}) as TableName[]) for (const r of c.put![t]!) {
    const problem = Object.values(checkRules(t, r as RecordOf<typeof t>, d))[0];
    if (problem) throw new Error(`Your records changed on another device. ${problem}`);
    for (const [from, field, to] of REFS) {
      const id = from === t && (r as unknown as Record<string, string>)[field];
      if (id && !(next[to] as { id: string }[]).some((x) => x.id === id)) throw new Error('A linked record was deleted on another device');
    }
  }
}

/**
 * The only write path. Changes are stored first, then shown, so the screen never
 * claims something was saved when it was not. Resolves to an undo function.
 */
export function commit(build: Changes | ((d: Data) => Changes), log?: LogEntry, seen?: Seen): Promise<() => Promise<void>> {
  const mine = era;
  const current = () => { if (mine !== era) throw new Error('You have signed out, so this was not saved'); };
  const run = async () => {
    current();
    useApp.setState((s) => ({ saving: s.saving + 1 }));
    try {
      const agreed = new Set<string>();
      // Made once, so a save that has to be repeated is not logged twice.
      const entry = log && make('activity', { ...log });
      for (let attempt = 0; ; attempt++) {
        const before = getData();
        const { changes, combined } = await settle(typeof build === 'function' ? build(before) : build, before, agreed, seen);
        current();
        // A question may have been on screen for a while; other tabs can have saved meanwhile.
        if (getData() !== before) { attempt--; continue; }
        if (attempt || combined.length) recheck(changes, before);
        const c: Changes = { put: { ...changes.put }, del: { ...changes.del } };
        const now = stamp();
        for (const t of Object.keys(c.put!) as TableName[]) {
          // Validate on the way in, so no caller can store a malformed record.
          (c.put as Record<string, unknown[]>)[t] = c.put![t]!.map((r) => make(t, { ...r, updatedAt: now } as Partial<RecordOf<typeof t>>));
        }
        if (entry) c.put!.activity = [...(c.put!.activity ?? []), entry];
        const undo = invert(before, c, now);
        try { await repo.apply(c); } catch (e) {
          current();
          if (!(e instanceof ConflictError) || attempt === 4) throw e;
          await loadApp({ quiet: true });
          current();
          if (useApp.getState().status !== 'ready') throw new Error('Your records were erased on another device');
          continue;
        }
        current();
        const after = applyTo(before, c);
        remember(before, after);
        for (const t of Object.keys(c.put!) as TableName[]) for (const r of c.put![t] as unknown as Rec[]) { const old = rows(before, t).find((x) => x.id === r.id); if (old) own.set(`${t}/${r.id}@${now}`, old.updatedAt); }
        for (const k of own.keys()) { if (own.size <= KEEP_PAST) break; own.delete(k); }
        show(after);
        useApp.setState({ saveError: '' });
        channel?.postMessage('changed');
        for (const name of combined) onCombined(name);
        return async () => { await commit(undo, undefined, versionsOf(undo, after)); };
      }
    } catch (e) {
      if (mine === era) useApp.setState({ saveError: (e as Error).message });
      throw e;
    } finally {
      if (mine === era) useApp.setState((s) => ({ saving: s.saving - 1 }));
    }
  };
  const p = queue.then(run, run);
  queue = p.catch(() => {});
  return p;
}
