/**
 * Records in Supabase, with a copy in this browser for fast starts and reading offline, unless this device is online-only.
 * The server decides: nothing counts as saved until it has answered.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { SCHEMA_VERSION, TABLES, type Data, type RecordOf, type TableName } from '@/domain/schema';
import { ClosedError, ConflictError, DexieRepository, MemoryCopy, type Changes, type LocalCopy, type Repository, type Snapshot } from '@/data/repository';

interface Pulled { revision: number; schemaVersion: number | null; changes: { section: string; id: string; data: unknown }[] }
export interface CloudEvents { online(ok: boolean): void; signedOut(): void }

const OFFLINE = 'You are offline, so this was not saved. Your records can still be read';
const UNSURE = 'The connection dropped while saving. Check whether this change appears before entering it again';
type Failure = { message: string; code?: string };
/** PostgREST and Postgres errors carry a code; a request that never got an answer does not. */
const noAnswer = (e: Failure, status: number) => !status || status >= 502 || (!e.code && /fetch|network|load failed|timeout|abort/i.test(e.message));

export const diskName = (user: string) => `aurex-cloud-${user}`;
export class CloudRepository implements Repository {
  private cache: LocalCopy;
  private ended = new AbortController();
  /** The revision this tab is showing. Every save is based on it. */
  private shown = 0;
  constructor(private api: SupabaseClient, user: string, private on: CloudEvents, private wait = 700, keepCopy = true) { this.cache = keepCopy ? new DexieRepository(diskName(user)) : new MemoryCopy(); }

  /** End this session's work: stop requests in progress, and ignore any answer that still arrives. */
  close() { this.ended.abort(); }
  private alive() { if (this.ended.signal.aborted) throw new ClosedError(); }

  private fail(e: Failure, status: number): Error {
    if (status === 401 || e.code === '42501' || e.code?.startsWith('PGRST3')) { this.on.signedOut(); return new Error('Your sign-in has expired. Sign in again'); }
    return new Error(e.message);
  }

  async load(): ReturnType<Repository['load']> {
    this.alive();
    const since = await this.cache.revision();
    const { data, error, status } = await this.api.rpc('sync_pull', { since }).abortSignal(this.ended.signal);
    this.alive();
    if (error) {
      if (!noAnswer(error, status)) throw this.fail(error, status);
      this.on.online(false);
      if (!(await this.cache.readable())) throw new Error('Connect to the internet to load your records.');
    } else {
      this.on.online(true);
      const p = data as Pulled | null;
      if (!p) { if (since) await this.cache.advance({ changes: {}, from: 0, to: 0, version: null, reset: true }); this.shown = 0; return { data: {}, version: null }; }
      // The server was restored to an earlier state: its picture wins, so start over.
      if (p.revision < since) { await this.cache.advance({ changes: {}, from: 0, to: 0, version: null, reset: true }); return this.load(); }
      const put: Record<string, unknown[]> = {}, del: Record<string, string[]> = {};
      for (const c of p.changes) if ((TABLES as string[]).includes(c.section)) { if (c.data) (put[c.section] ??= []).push(c.data); else (del[c.section] ??= []).push(c.id); }
      await this.cache.advance({ changes: { put, del } as Changes, from: since, to: p.revision, version: p.schemaVersion });
    }
    this.alive();
    this.shown = await this.cache.revision();
    const local = await this.cache.load();
    // A workspace that has been emptied has nothing to open, so it starts again from the setup screen.
    return Object.values(local.data).some((rows) => rows?.length) ? local : { data: {}, version: null };
  }

  private async push(changes: Changes, replace: boolean, version: number | null = SCHEMA_VERSION) {
    this.alive();
    if (typeof navigator !== 'undefined' && navigator.onLine === false) { this.on.online(false); throw new Error(OFFLINE); }
    const from = this.shown;
    const body = {
      expected: from, operation: crypto.randomUUID(), version, replace_all: replace,
      puts: Object.entries(changes.put ?? {}).flatMap(([section, rows]) => (rows as unknown[]).map((data) => ({ section, data }))),
      dels: Object.entries(changes.del ?? {}).flatMap(([section, ids]) => (ids as string[]).map((id) => ({ section, id }))),
    };
    for (let attempt = 0; ; attempt++) {
      const { data, error, status } = await this.api.rpc('sync_push', body).abortSignal(this.ended.signal);
      this.alive();
      if (!error) {
        this.on.online(true);
        const to = Number(data);
        await this.cache.advance({ changes, from: replace ? 0 : from, to, version, reset: replace });
        this.shown = to;
        return;
      }
      if (error.message.includes('revision_conflict')) throw new ConflictError('Another device saved first');
      if (error.message.includes('version_mismatch')) throw new Error('Your records use a different app version. Reload the app to update');
      if (error.message.includes('too_large')) throw new Error('This is too much to save at once. Use smaller images');
      if (!noAnswer(error, status)) throw this.fail(error, status);
      // The same operation ID is sent again, so a save whose answer was lost is never applied twice.
      if (attempt === 2) { this.on.online(false); throw new Error(UNSURE); }
      await new Promise((r) => setTimeout(r, this.wait * 2 ** attempt));
      this.alive();
    }
  }
  async apply(changes: Changes) {
    if (Object.values({ ...changes.put, ...changes.del }).some((x) => x?.length)) await this.push(changes, false);
  }
  replaceAll(data: Data, version: number) {
    const put = Object.fromEntries(TABLES.map((t) => [t, data[t]])) as { [T in TableName]: RecordOf<T>[] };
    return this.push({ put }, true, version);
  }
  clear() { return this.push({}, true, null); }

  // Safety copies stay on the device that made them.
  saveSnapshot(s: Snapshot) { return this.cache.saveSnapshot(s); }
  listSnapshots() { return this.cache.listSnapshots(); }
  /** Remove every trace of the records from this browser. */
  async forget() { this.close(); await this.cache.destroy(); }
}
