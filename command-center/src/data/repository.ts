/**
 * Persistence boundary. The rest of the app knows only the Repository interface,
 * so the Supabase implementation (cloud/repository.ts) replaces Dexie without
 * touching pages or calculations (see docs/ARCHITECTURE.md).
 */
import Dexie, { type Table } from 'dexie';
import { TABLES, type Data, type RecordOf, type TableName } from '@/domain/schema';

export interface Changes {
  put?: { [T in TableName]?: RecordOf<T>[] };
  del?: { [T in TableName]?: string[] };
}
/** Another device saved first. Load its changes, check again, then retry. */
export class ConflictError extends Error {}
export interface Snapshot { id?: number; at: string; reason: string; payload: string }

export interface Repository {
  load(): Promise<{ data: Record<string, unknown[]>; version: number | null }>;
  /** All-or-nothing: either every change is stored or none is. */
  apply(changes: Changes): Promise<void>;
  replaceAll(data: Data, version: number): Promise<void>;
  saveSnapshot(s: Snapshot): Promise<void>;
  listSnapshots(): Promise<Snapshot[]>;
  clear(): Promise<void>;
}

/** The local copy of a synced workspace: the changes, and which revision they lead from and to. */
export interface CacheStep { changes: Changes; from: number; to: number; version: number | null; reset?: boolean }

const KEEP_SNAPSHOTS = 5;

export class DexieRepository implements Repository {
  private db: Dexie;
  constructor(name = 'aurex-command-center') {
    this.db = new Dexie(name);
    // Table layout version. Record shapes are versioned separately in migrations.ts.
    this.db.version(1).stores({ ...Object.fromEntries(TABLES.map((t) => [t, 'id'])), kv: 'key', snapshots: '++id' });
  }
  private t(name: string) { return this.db.table(name) as Table; }
  private all() { return [...TABLES, 'kv'].map((t) => this.t(t)); }

  async load() {
    return this.db.transaction('r', this.all(), async () => {
      const data: Record<string, unknown[]> = {};
      for (const t of TABLES) data[t] = await this.t(t).toArray();
      const v = await this.t('kv').get('schemaVersion');
      return { data, version: (v?.value as number) ?? null };
    });
  }
  async apply({ put = {}, del = {} }: Changes) {
    const names = [...new Set([...Object.keys(put), ...Object.keys(del)])];
    if (!names.length) return;
    await this.db.transaction('rw', names.map((n) => this.t(n)), async () => {
      for (const [n, ids] of Object.entries(del)) await this.t(n).bulkDelete(ids);
      for (const [n, rows] of Object.entries(put)) await this.t(n).bulkPut(rows);
    });
  }
  async replaceAll(data: Data, version: number) {
    await this.db.transaction('rw', this.all(), async () => {
      for (const t of TABLES) { await this.t(t).clear(); await this.t(t).bulkAdd(data[t]); }
      await this.t('kv').put({ key: 'schemaVersion', value: version });
    });
  }
  async revision() { return ((await this.t('kv').get('revision'))?.value as number) ?? 0; }
  /** Move the local copy forward. Steps from another tab that arrive out of order are ignored, or force a full reload. */
  async advance({ changes: { put = {}, del = {} }, from, to, version, reset }: CacheStep) {
    await this.db.transaction('rw', this.all(), async () => {
      const have = reset ? 0 : await this.revision();
      if (!reset && have >= to) return;
      if (have < from) { await this.t('kv').put({ key: 'revision', value: 0 }); return; }
      if (reset) for (const t of TABLES) await this.t(t).clear();
      for (const [n, ids] of Object.entries(del)) await this.t(n).bulkDelete(ids);
      for (const [n, rows] of Object.entries(put)) await this.t(n).bulkPut(rows);
      await this.t('kv').bulkPut([{ key: 'revision', value: to }, { key: 'schemaVersion', value: version }]);
    });
  }
  async destroy() { await this.db.delete(); }
  async saveSnapshot(s: Snapshot) {
    await this.t('snapshots').add(s);
    const keys = await this.t('snapshots').orderBy('id').primaryKeys();
    await this.t('snapshots').bulkDelete(keys.slice(0, Math.max(0, keys.length - KEEP_SNAPSHOTS)));
  }
  async listSnapshots() { return (await this.t('snapshots').orderBy('id').reverse().toArray()) as Snapshot[]; }
  async clear() {
    await this.db.transaction('rw', this.all(), async () => { for (const t of this.all()) await t.clear(); });
  }
  close() { this.db.close(); }
}
