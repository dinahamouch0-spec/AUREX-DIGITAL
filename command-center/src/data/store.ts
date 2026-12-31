/** Central application state: an in-memory mirror of the repository. */
import { create } from 'zustand';
import { emptyData, make, SCHEMA_VERSION, TABLES, type Data, type RecordOf, type TableName } from '@/domain/schema';
import { setCurrency } from '@/domain/money';
import { setTimezone } from '@/domain/dates';
import { DexieRepository, type Changes, type Repository } from './repository';
import { migrate } from './migrations';
import { parseBackup, serialize, validateData } from './backup';
import { publicSeed } from './seed';

let repo: Repository = new DexieRepository();
export const setRepository = (r: Repository) => { repo = r; };
export const getRepository = () => repo;

type Status = 'loading' | 'setup' | 'ready' | 'error';
interface AppState { status: Status; error: string; data: Data; saving: number; saveError: string }

export const useApp = create<AppState>(() => ({ status: 'loading', error: '', data: emptyData(), saving: 0, saveError: '' }));
export const getData = () => useApp.getState().data;
export const useData = () => useApp((s) => s.data);
export const useSettings = () => useApp((s) => s.data.settings[0]);

const channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('aurex-command-center');
channel?.addEventListener('message', () => { void loadApp(); });

function show(data: Data) {
  setTimezone(data.settings[0].timezone);
  setCurrency(data.settings[0].currency);
  useApp.setState({ status: 'ready', data, error: '' });
}

export async function loadApp() {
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
    show(v.data);
  } catch (e) {
    useApp.setState({ status: 'error', error: (e as Error)?.message || 'The local database could not be opened.' });
  }
}

export async function startWorkspace(data: Data = publicSeed()) {
  await repo.replaceAll(data, SCHEMA_VERSION);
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
  await repo.clear();
  useApp.setState({ status: 'setup', data: emptyData() });
  channel?.postMessage('changed');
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

/**
 * The only write path. Changes are stored first, then shown, so the screen never
 * claims something was saved when it was not. Resolves to an undo function.
 */
export function commit(build: Changes | ((d: Data) => Changes), log?: LogEntry): Promise<() => Promise<void>> {
  const run = async () => {
    useApp.setState((s) => ({ saving: s.saving + 1 }));
    try {
      const before = getData();
      const changes = typeof build === 'function' ? build(before) : build;
      const c: Changes = { put: { ...changes.put }, del: { ...changes.del } };
      const now = new Date().toISOString();
      for (const t of Object.keys(c.put!) as TableName[]) {
        // Validate on the way in, so no caller can store a malformed record.
        (c.put as Record<string, unknown[]>)[t] = c.put![t]!.map((r) => make(t, { ...r, updatedAt: now } as Partial<RecordOf<typeof t>>));
      }
      if (log) c.put!.activity = [...(c.put!.activity ?? []), make('activity', { ...log })];
      const undo = invert(before, c);
      await repo.apply(c);
      const after = applyTo(before, c);
      show(after);
      useApp.setState({ saveError: '' });
      channel?.postMessage('changed');
      return async () => { await commit(undo); };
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
