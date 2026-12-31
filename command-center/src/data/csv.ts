import { clientSchema, make, type Client } from '@/domain/schema';
import { CLIENT_STATUSES, PRIORITIES, SOURCES } from '@/domain/constants';
import { today } from '@/domain/dates';

/** Text starting with a formula character is quoted so spreadsheets never execute it. */
const guard = (v: unknown) => {
  const s = String(v ?? '');
  return typeof v === 'string' && /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
};
const cell = (v: unknown) => { const s = guard(v); return /[",\n\r]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s; };

export type Column<T> = [string, (row: T) => string | number | null | undefined];
export const toCsv = <T,>(rows: T[], cols: Column<T>[]) =>
  '\uFEFF' + [cols.map((c) => cell(c[0])), ...rows.map((r) => cols.map((c) => cell(c[1](r))))].map((r) => r.join(',')).join('\r\n');

/** Cents as an exact decimal number for spreadsheets. */
export const csvMoney = (c: number | null) => (c == null ? '' : Number((c / 100).toFixed(2)));

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cur = '', q = false;
  const s = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (q) {
      if (ch === '"') { if (s[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === ',') { row.push(cur); cur = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && s[i + 1] === '\n') i++;
      row.push(cur); rows.push(row); row = []; cur = '';
    } else cur += ch;
  }
  if (q) throw new Error('The file has an unclosed quote.');
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim()));
}

const FIELDS: [keyof Client, string[]][] = [
  ['name', ['business name', 'company', 'company or business name', 'name', 'client']],
  ['contact', ['contact person', 'contact', 'contact name']], ['email', ['email', 'e-mail']], ['phone', ['phone', 'telephone']],
  ['whatsapp', ['whatsapp']], ['instagram', ['instagram']], ['website', ['website', 'url']], ['country', ['country']],
  ['industry', ['industry']], ['source', ['source', 'acquisition source']], ['status', ['status']], ['priority', ['priority']],
  ['dateAdded', ['date added']], ['lastContact', ['last contact']], ['nextFollowUp', ['next follow-up']], ['notes', ['notes']],
];
export const CLIENT_COLUMNS: Column<Client>[] = [['Client ID', (c) => c.code], ...FIELDS.map(([k, n]): Column<Client> => [n[0][0].toUpperCase() + n[0].slice(1), (c) => c[k] as string])];

const norm = (s: string) => s.trim().toLowerCase();
const digits = (s: string) => s.replace(/\D/g, '').replace(/^00/, '');

export function findDuplicate(c: Pick<Client, 'name' | 'email' | 'phone' | 'whatsapp'> & { id?: string }, all: Client[]): Client | undefined {
  const phones = [c.phone, c.whatsapp].map(digits).filter((p) => p.length >= 7);
  return all.find((o) => o.id !== c.id && (
    norm(o.name) === norm(c.name) || (!!c.email && norm(o.email) === norm(c.email)) ||
    [o.phone, o.whatsapp].map(digits).some((p) => p.length >= 7 && phones.includes(p))));
}

export interface ImportRow { line: number; client?: Client; error?: string; duplicateOf?: string }
export function readClientsCsv(text: string, existing: Client[]): ImportRow[] {
  const [head, ...rows] = parseCsv(text);
  if (!head) throw new Error('The file is empty.');
  const map = head.map((h) => FIELDS.find(([, names]) => names.includes(norm(h)))?.[0]);
  if (!map.includes('name')) throw new Error('No "Business name" column was found.');
  const pick = (opts: readonly string[], v: string) => opts.find((o) => norm(o) === norm(v));
  const seen = [...existing];
  return rows.map((r, i) => {
    const line = i + 2;
    const v: Record<string, string> = {};
    map.forEach((k, c) => { if (k) v[k] = (r[c] ?? '').trim().replace(/^'(?=[=+\-@])/, ''); });
    for (const [k, opts] of [['status', CLIENT_STATUSES], ['priority', PRIORITIES], ['source', SOURCES]] as const) {
      if (!v[k]) { delete v[k]; continue; }
      const m = pick(opts, v[k]);
      if (!m) return { line, error: `Unknown ${k} "${v[k]}"` };
      v[k] = m;
    }
    try {
      const client = make('clients', { dateAdded: today(), ...v, ...(v.dateAdded ? {} : { dateAdded: today() }) });
      const dup = findDuplicate(client, seen);
      if (!dup) seen.push(client);
      return { line, client, duplicateOf: dup?.name };
    } catch (e) {
      const issue = clientSchema.safeParse({ id: 'x', createdAt: '', updatedAt: '', ...v }).error?.issues[0];
      return { line, error: issue ? `${issue.path.join('.')}: ${issue.message}` : (e as Error).message };
    }
  });
}
