import { PERSONAL, SCHEMAS, SCHEMA_VERSION, TABLES, emptyData, type Data } from '@/domain/schema';
import { migrate, type Raw } from './migrations';

export const APP_ID = 'aurex-command-center';

export function serialize(data: Data): string {
  return JSON.stringify({ app: APP_ID, schemaVersion: SCHEMA_VERSION, exportedAt: new Date().toISOString(), data }, null, 2);
}

export const BUSINESS_ID = 'aurex-business-export';
/**
 * A copy for an accountant or a partner. Personal sections, the vehicle goal, personal tasks and goals, and
 * the activity they left behind are taken out. It is marked so it can never replace a full workspace.
 */
export function serializeBusiness(data: Data): string {
  const personalTasks = new Set(data.tasks.filter((t) => t.area === 'Personal').map((t) => t.id)), personalGoals = new Set(data.goals.filter((g) => g.category === 'Personal').map((g) => g.id));
  const out = Object.fromEntries(TABLES.filter((t) => !PERSONAL.includes(t)).map((t) => [t, data[t]])) as Partial<Data>;
  out.tasks = data.tasks.filter((t) => !personalTasks.has(t.id));
  out.goals = data.goals.filter((g) => !personalGoals.has(g.id));
  out.activity = data.activity.filter((a) => !(PERSONAL as string[]).includes(a.entity) && !(a.entity === 'tasks' && (personalTasks.has(a.entityId) || !data.tasks.some((t) => t.id === a.entityId))) && !(a.entity === 'goals' && (personalGoals.has(a.entityId) || !data.goals.some((g) => g.id === a.entityId))));
  out.settings = data.settings.map(({ vehicle: _v, personal: _p, planTemplate: _t, ...s }) => s) as unknown as Data['settings'];
  return JSON.stringify({ app: BUSINESS_ID, schemaVersion: SCHEMA_VERSION, exportedAt: new Date().toISOString(), data: out }, null, 2);
}
/** Records here that were added or changed after a backup was made, and would be lost by restoring it. */
export function newerThan(exportedAt: string, d: Data): number {
  return exportedAt ? TABLES.filter((t) => t !== 'activity' && t !== 'settings').reduce((n, t) => n + (d[t] as { updatedAt: string }[]).filter((r) => r.updatedAt > exportedAt).length, 0) : TABLES.reduce((n, t) => n + d[t].length, 0);
}

export interface Parsed { ok: boolean; data?: Data; errors: string[]; warnings: string[]; exportedAt: string; counts: Record<string, number> }

/** Which field of which table points at which other table. */
export const REFS: [keyof Data, string, keyof Data][] = [
  ['communications', 'clientId', 'clients'], ['deals', 'clientId', 'clients'], ['deals', 'projectId', 'projects'],
  ['projects', 'clientId', 'clients'], ['tasks', 'clientId', 'clients'], ['tasks', 'projectId', 'projects'], ['tasks', 'dealId', 'deals'],
  ['events', 'clientId', 'clients'], ['events', 'projectId', 'projects'],
  ['transactions', 'clientId', 'clients'], ['transactions', 'projectId', 'projects'], ['transactions', 'invoiceId', 'invoices'],
  ['transactions', 'upworkJobId', 'upworkJobs'], ['transactions', 'connectsId', 'connects'],
  ['invoices', 'clientId', 'clients'], ['invoices', 'projectId', 'projects'],
  ['documents', 'clientId', 'clients'], ['documents', 'projectId', 'projects'], ['documents', 'dealId', 'deals'], ['study', 'subjectId', 'subjects'],
];

/** Validate raw tables record by record. Nothing is accepted unless everything is valid. */
export function validateData(raw: Raw): Pick<Parsed, 'data' | 'errors' | 'warnings' | 'counts'> {
  const errors: string[] = [], warnings: string[] = [], counts: Record<string, number> = {};
  const data = emptyData() as unknown as Record<string, unknown[]>;
  for (const k of Object.keys(raw)) if (!(TABLES as string[]).includes(k)) warnings.push(`Ignored unknown section "${k}".`);
  for (const t of TABLES) {
    const rows = raw[t] ?? [];
    if (!Array.isArray(rows)) { errors.push(`Section "${t}" is not a list.`); continue; }
    const seen = new Set<string>();
    rows.forEach((row, i) => {
      const r = SCHEMAS[t].safeParse(row);
      if (!r.success) {
        const e = r.error.issues[0];
        errors.push(`${t}, record ${i + 1}: ${e.path.join('.') || 'record'}: ${e.message}`);
      } else if (seen.has(r.data.id)) errors.push(`${t}: duplicate ID "${r.data.id}".`);
      else { seen.add(r.data.id); data[t].push(r.data); }
    });
    counts[t] = data[t].length;
  }
  if (data.settings.length !== 1 && !errors.length) errors.push('The file must contain exactly one settings record.');
  const numbers = (data.invoices as Data['invoices']).map((i) => i.number.toLowerCase());
  if (new Set(numbers).size !== numbers.length) errors.push('Two invoices share the same number.');
  for (const [t, f, target] of REFS) {
    const ids = new Set((data[target] as { id: string }[]).map((x) => x.id));
    const broken = (data[t] as Record<string, unknown>[]).filter((x) => x[f] && !ids.has(x[f] as string)).length;
    if (broken) warnings.push(`${broken} ${t} record(s) point to a missing ${target} record.`);
  }
  return { data: errors.length ? undefined : (data as unknown as Data), errors, warnings, counts };
}

export function parseBackup(text: string): Parsed {
  const fail = (e: string): Parsed => ({ ok: false, errors: [e], warnings: [], exportedAt: '', counts: {} });
  let j: { app?: unknown; schemaVersion?: unknown; exportedAt?: unknown; data?: unknown };
  try { j = JSON.parse(text); } catch { return fail('This file is not valid JSON.'); }
  if (j?.app === BUSINESS_ID) return fail('This is a business-only copy for sharing. It leaves out personal records, so it cannot replace your workspace.');
  if (!j || typeof j !== 'object' || j.app !== APP_ID) return fail('This is not an AUREX Command Center backup.');
  if (!Number.isInteger(j.schemaVersion) || (j.schemaVersion as number) < 1) return fail('The backup has no valid schema version.');
  if ((j.schemaVersion as number) > SCHEMA_VERSION) return fail('This backup was made by a newer version of the app. Update the app first.');
  if (!j.data || typeof j.data !== 'object' || Array.isArray(j.data)) return fail('The backup contains no data section.');
  try {
    const v = validateData(migrate(j.data as Raw, j.schemaVersion as number));
    return { ok: !v.errors.length, ...v, exportedAt: typeof j.exportedAt === 'string' ? j.exportedAt : '' };
  } catch (e) { return fail((e as Error).message); }
}
