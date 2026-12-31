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

let repo: Repository = new DexieRepository();
export const setRepository = (r: Repository) => { repo = r; touched.clear(); };
export const getRepository = () => repo;

type Status = 'loading' | 'setup' | 'ready' | 'error';
interface AppState { status: Status; error: string; data: Data; saving: number; saveError: string }

export const useApp = create<AppState>(() => ({ status: 'loading', error: '', data: emptyData(), saving: 0, saveError: '' }));
export const getData = () => useApp.getState().data;
export const useData = () => useApp((s) => s.data);
export const useSettings = () => useApp((s) => s.data.settings[0]);

const channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('aurex-command-center');
channel?.addEventListener('message', () => { void refresh(); });

/** Records changed by another device or tab since this one started, so older copies of them are noticed. */
const touched = new Set<string>();
const byKey = (d: Data) => new Map<string, { id: string; updatedAt: string }>(TABLES.flatMap((t) => (d[t] as { id: string; updatedAt: string }[]).map((r) => [`${t}/${r.id}`, r] as const)));
function noteRemoteChanges(before: Data, after: Data) {
  const a = byKey(before), b = byKey(after);
  for (const [k, r] of b) if (a.get(k)?.updatedAt !== r.updatedAt) touched.add(k);
  for (const k of a.keys()) if (!b.has(k)) touched.add(k);
}
export interface Clash { table: TableName; name: string; deleted: boolean }
/** Asked when a save would replace a newer version from elsewhere. Answers true to keep this one. */
let askClash: (c: Clash) => Promise<boolean> = async () => true;
export const onClash = (f: typeof askClash) => { askClash = f; };

function show(data: Data) {
  setTimezone(data.settings[0].timezone);
  setCurrency(data.settings[0].currency);
  useApp.setState({ status: 'ready', data, error: '' });
}

export async function loadApp({ quiet = false } = {}) {
  try {
    const { data: raw, version } = await repo.load();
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
    const now = useApp.getState();
    if (now.status === 'ready') noteRemoteChanges(now.data, v.data);
    show(v.data);
  } catch (e) {
    if (quiet) throw e;
    useApp.setState({ status: 'error', error: (e as Error)?.message || 'The local database could not be opened.' });
  }
}

export async function startWorkspace(data: Data = publicSeed()) {
  await alone(() => repo.replaceAll(data, SCHEMA_VERSION));
  touched.clear();
  show(data);
  channel?.postMessage('changed');
  // Ask the browser not to evict this data under storage pressure. It may decline.
  void navigator.storage?.persist?.().catch(() => false);
}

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
  await alone(() => repo.clear());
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

/** The exact opposite of a change, used for Undo. */
function invert(data: Data, c: Changes): Changes {
  const put: Record<string, unknown[]> = {}, del: Record<string, string[]> = {};
  for (const t of TABLES) {
    const ids = [...((c.put?.[t] as { id: string }[]) ?? []).map((r) => r.id), ...(c.del?.[t] ?? [])];
    for (const id of new Set(ids)) {
      const old = (data[t] as { id: string }[]).find((r) => r.id === id);
      if (old) (put[t] ??= []).push(old); else (del[t] ??= []).push(id);
    }
  }
  return { put, del } as Changes;
}

let queue: Promise<unknown> = Promise.resolve();

export interface LogEntry { action: string; entity: string; entityId?: string; message: string; clientId?: string; projectId?: string }

/** Never replace a newer version from another device without asking. */
async function settleClashes(c: Changes, d: Data, agreed: Set<string>) {
  if (!touched.size) return;
  const now = byKey(d);
  for (const t of Object.keys(c.put ?? {}) as TableName[]) for (const r of c.put![t] as { id: string; updatedAt: string }[]) {
    const key = `${t}/${r.id}`, current = now.get(key), version = `${key}@${current?.updatedAt ?? 'deleted'}`;
    if (!touched.has(key) || current?.updatedAt === r.updatedAt || agreed.has(version)) continue;
    const x = r as Record<string, unknown>;
    if (!(await askClash({ table: t, name: String(x.name ?? x.title ?? x.number ?? x.description ?? x.company ?? ''), deleted: !current }))) throw new Error('Kept the version from your other device');
    agreed.add(version);
  }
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
export function commit(build: Changes | ((d: Data) => Changes), log?: LogEntry): Promise<() => Promise<void>> {
  const run = async () => {
    useApp.setState((s) => ({ saving: s.saving + 1 }));
    try {
      const agreed = new Set<string>();
      for (let attempt = 0; ; attempt++) {
        const before = getData();
        const changes = typeof build === 'function' ? build(before) : build;
        await settleClashes(changes, before, agreed);
        if (attempt) recheck(changes, before);
        const c: Changes = { put: { ...changes.put }, del: { ...changes.del } };
        const now = new Date().toISOString();
        for (const t of Object.keys(c.put!) as TableName[]) {
          // Validate on the way in, so no caller can store a malformed record.
          (c.put as Record<string, unknown[]>)[t] = c.put![t]!.map((r) => make(t, { ...r, updatedAt: now } as Partial<RecordOf<typeof t>>));
        }
        if (log) c.put!.activity = [...(c.put!.activity ?? []), make('activity', { ...log })];
        const undo = invert(before, c);
        try { await repo.apply(c); } catch (e) {
          if (!(e instanceof ConflictError) || attempt === 4) throw e;
          await loadApp({ quiet: true });
          if (useApp.getState().status !== 'ready') throw new Error('Your records were erased on another device');
          continue;
        }
        show(applyTo(before, c));
        // What is on screen is now the newest version of these.
        for (const t of Object.keys(c.put!) as TableName[]) for (const x of c.put![t]!) touched.delete(`${t}/${x.id}`);
        useApp.setState({ saveError: '' });
        channel?.postMessage('changed');
        return async () => { await commit(undo); };
      }
    } catch (e) {
      useApp.setState({ saveError: (e as Error).message });
      throw e;
    } finally {
      useApp.setState((s) => ({ saving: s.saving - 1 }));
    }
  };
  const p = queue.then(run, run);
  queue = p.catch(() => {});
  return p;
}
