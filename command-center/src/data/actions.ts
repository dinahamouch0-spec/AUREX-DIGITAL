/** Business operations. Each one is a single atomic commit, however many records it touches. */
import { make, newId, SCHEMAS, type Client, type ConnectsEntry, type Data, type Deal, type Project, type RecordOf, type TableName, type Task, type Transaction } from '@/domain/schema';
import type { DealStage } from '@/domain/constants';
import { today } from '@/domain/dates';
import { dealValue } from '@/domain/sales';
import { nextOccurrence } from '@/domain/work';
import { receivedFor } from '@/domain/finance';
import { checkRules, type Errors } from './rules';
import { commit, getData, versionsOf, type Seen } from './store';
import type { Changes } from './repository';
import { REFS } from './backup';

export const LABELS: Record<TableName, string> = {
  clients: 'Client', communications: 'Contact entry', deals: 'Deal', projects: 'Project', tasks: 'Task', events: 'Event',
  transactions: 'Transaction', invoices: 'Invoice', documents: 'Document', upworkJobs: 'Upwork job', connects: 'Connects entry',
  portfolio: 'Portfolio item', goals: 'Goal', savings: 'Savings entry', reviews: 'Daily review', activity: 'Activity', settings: 'Settings',
  templates: 'Template', closings: 'Monthly closing', plans: 'Plan', days: 'Day', subjects: 'Subject', study: 'Study entry', workouts: 'Workout',
};
export const titleOf = (r: Record<string, unknown>) => String(r.name ?? r.title ?? r.number ?? r.description ?? r.summary ?? r.note ?? '').slice(0, 120);

export class ValidationError extends Error {
  constructor(public errors: Errors) { super(Object.values(errors)[0] ?? 'Check the highlighted fields'); }
}

export function validate<T extends TableName>(table: T, record: unknown, d: Data = getData()): { record?: RecordOf<T>; errors: Errors } {
  const r = SCHEMAS[table].safeParse(record);
  if (!r.success) {
    const errors: Errors = {};
    for (const i of r.error.issues) errors[String(i.path[0] ?? 'form')] ??= i.message;
    return { errors };
  }
  return { record: r.data as RecordOf<T>, errors: checkRules(table, r.data as RecordOf<T>, d) };
}

/** Links and side records that must move together with the record being saved. */
function withEffects(table: TableName, rec: RecordOf<TableName>, d: Data): Changes {
  const put = { [table]: [rec] } as Record<string, unknown[]>;
  const del: Record<string, string[]> = {};
  if (table === 'clients') {
    const c = rec as Client;
    if (!c.code) {
      const max = Math.max(0, ...d.clients.map((x) => Number(/^CL-(\d+)$/.exec(x.code)?.[1] ?? 0)));
      put.clients = [{ ...c, code: `CL-${String(max + 1).padStart(3, '0')}` }];
    }
  }
  if (table === 'transactions') {
    const t = { ...(rec as Transaction) };
    if (t.type === 'Refund') t.category = 'Refund';
    if (t.type === 'Transfer') Object.assign(t, { category: 'Internal transfer', clientId: '', projectId: '', invoiceId: '', upworkJobId: '' });
    else Object.assign(t, { fromAccount: '', toAccount: '' });
    if (t.type === 'Expense') t.invoiceId = '';
    const inv = d.invoices.find((i) => i.id === t.invoiceId);
    if (inv) { t.clientId ||= inv.clientId; t.projectId ||= inv.projectId; }
    const p = d.projects.find((x) => x.id === t.projectId);
    if (p) t.clientId ||= p.clientId;
    put.transactions = [t];
  }
  if (table === 'invoices') {
    // Payments follow the invoice if its client or project is corrected later.
    const i = rec as RecordOf<'invoices'>;
    const old = d.invoices.find((x) => x.id === i.id);
    if (old && (old.clientId !== i.clientId || old.projectId !== i.projectId)) {
      const linked = d.transactions.filter((t) => t.invoiceId === i.id);
      if (linked.length) put.transactions = linked.map((t) => ({ ...t, clientId: i.clientId, projectId: i.projectId }));
    }
  }
  if (table === 'connects') {
    // A paid purchase is one business expense, kept in step with this entry.
    const c = rec as ConnectsEntry;
    const old = d.transactions.find((t) => t.connectsId === c.id);
    if (c.kind === 'Purchase' && c.costCents > 0) {
      put.transactions = [make('transactions', {
        ...(old ?? {}), type: 'Expense', status: 'Completed', category: 'Connects purchase', method: 'Upwork',
        date: c.date, amountCents: c.costCents, description: `${c.count} Upwork Connects`, connectsId: c.id,
      })];
    } else if (old) del.transactions = [old.id];
  }
  if (table === 'communications') {
    const m = rec as RecordOf<'communications'>;
    const c = d.clients.find((x) => x.id === m.clientId);
    if (c && m.date > c.lastContact) put.clients = [{ ...c, lastContact: m.date }];
  }
  if (table === 'deals') put.deals = [closeDates(rec as Deal, d.deals.find((x) => x.id === rec.id))];
  if (table === 'projects') {
    const p = { ...(rec as Project) };
    const finished = p.status === 'Delivered' || p.status === 'Maintenance';
    if (finished && !p.completedAt) p.completedAt = today();
    put.projects = [p];
  }
  return { put, del } as Changes;
}
const closeDates = (d: Deal, old?: Deal): Deal => {
  const closed = d.stage === 'Won' || d.stage === 'Lost';
  return { ...d, stageSince: old && old.stage === d.stage ? d.stageSince : today(), closedAt: closed ? d.closedAt || today() : '', lossReason: d.stage === 'Lost' ? d.lossReason : '' };
};

const links = (table: TableName, r: Record<string, unknown>) => ({
  clientId: table === 'clients' ? String(r.id) : String(r.clientId ?? ''),
  projectId: table === 'projects' ? String(r.id) : String(r.projectId ?? ''),
});

export async function save<T extends TableName>(table: T, input: Partial<RecordOf<T>> & Record<string, unknown>) {
  const now = new Date().toISOString();
  const isNew = !(getData()[table] as { id: string }[]).some((x) => x.id === input.id);
  const draft = isNew ? { id: newId(table.slice(0, 3)), ...input, createdAt: now, updatedAt: now } : input;
  const normal = table === 'transactions' && (draft as unknown as Transaction).type === 'Refund' ? { ...draft, category: 'Refund' }
    : table === 'transactions' && (draft as unknown as Transaction).type === 'Transfer' ? { ...draft, category: 'Internal transfer' } : draft;
  const { record, errors } = validate(table, normal);
  if (!record || Object.keys(errors).length) throw new ValidationError(errors);
  const undo = await commit((d) => withEffects(table, record, d), {
    action: isNew ? 'created' : 'updated', entity: table, entityId: record.id,
    message: `${LABELS[table]} ${isNew ? 'added' : 'updated'}${titleOf(record) ? `: ${titleOf(record)}` : ''}`, ...links(table, record),
  });
  return { record: (getData()[table] as RecordOf<T>[]).find((x) => x.id === record.id)!, undo, isNew };
}

/* ---------------------------------------------------------------- deletion */

export interface Impact { blocked?: string; effects: string[]; changes: Changes }

/** Work out what deleting a record would touch, so the dialog can say so before it happens. */
export function deletionImpact(table: TableName, id: string, d: Data = getData()): Impact {
  const effects: string[] = [];
  const del: Record<string, string[]> = { [table]: [id] };
  const put: Record<string, unknown[]> = {};
  const count = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`;

  if (table === 'clients' || table === 'projects') {
    const f = table === 'clients' ? 'clientId' : 'projectId';
    const tx = d.transactions.filter((t) => t[f] === id).length, inv = d.invoices.filter((i) => i[f] === id).length;
    if (tx || inv) return { blocked: `It has ${[tx && count(tx, 'transaction'), inv && count(inv, 'invoice')].filter(Boolean).join(' and ')}. Archive it instead, so your financial history stays complete.`, effects, changes: {} };
  }
  if (table === 'invoices') {
    if (receivedFor(d.transactions, 'invoiceId', id) > 0) return { blocked: 'Payments are recorded against it. Delete or refund those first.', effects, changes: {} };
  }
  if (table === 'transactions') {
    const t = d.transactions.find((x) => x.id === id);
    if (t?.connectsId) {
      del.connects = [t.connectsId];
      effects.push('The matching Connects purchase in Upwork Center is deleted too.');
    }
    if (t?.type === 'Income') {
      const rest = d.transactions.filter((x) => x.id !== id);
      if (t.invoiceId && receivedFor(rest, 'invoiceId', t.invoiceId) < 0) return { blocked: 'A refund depends on this payment. Delete the refund first.', effects, changes: {} };
    }
  }
  if (table === 'connects') {
    const t = d.transactions.find((x) => x.connectsId === id);
    if (t) { del.transactions = [t.id]; effects.push('The matching business expense in Finance is deleted too.'); }
  }
  if (table === 'clients') {
    const c = d.communications.filter((x) => x.clientId === id);
    if (c.length) { del.communications = c.map((x) => x.id); effects.push(`${count(c.length, 'contact history entry', 'contact history entries')} will be deleted.`); }
  }
  // Everything else that points here is kept and unlinked.
  for (const [t, f, target] of REFS) {
    if (target !== table) continue;
    const gone = new Set(del[t] ?? []);
    const rows = (d[t] as unknown as Record<string, unknown>[]).filter((x) => x[f] === id && !gone.has(x.id as string));
    if (!rows.length) continue;
    const list = (put[t] ??= []);
    for (const r of rows) {
      const i = list.findIndex((x) => (x as { id: unknown }).id === r.id);
      if (i >= 0) list[i] = { ...(list[i] as object), [f]: '' }; else list.push({ ...r, [f]: '' });
    }
    effects.push(`${count(rows.length, LABELS[t].toLowerCase())} will be kept but no longer linked.`);
  }
  return { effects, changes: { put, del } as Changes };
}

/** `seen` is what the person was shown when they confirmed. Anything newer is asked about, never deleted quietly. */
export async function remove(table: TableName, id: string, seen: Seen = versionsOf(deletionImpact(table, id).changes)) {
  const rec = (getData()[table] as unknown as Record<string, unknown>[]).find((x) => x.id === id);
  if (!rec) throw new Error('That record no longer exists.');
  const i = deletionImpact(table, id);
  if (i.blocked) throw new Error(i.blocked);
  return commit((d) => {
    if (!(d[table] as { id: string }[]).some((x) => x.id === id)) throw new Error('It was already deleted on another device');
    const now = deletionImpact(table, id, d);
    if (now.blocked) throw new Error(now.blocked);
    return now.changes;
  }, {
    action: 'deleted', entity: table, message: `${LABELS[table]} deleted${titleOf(rec) ? `: ${titleOf(rec)}` : ''}`,
    ...(table === 'clients' ? {} : { clientId: String(rec.clientId ?? '') }), ...(table === 'projects' ? {} : { projectId: String(rec.projectId ?? '') }),
  }, seen);
}

/* --------------------------------------------------------------- workflows */

/** Moving a deal never records revenue. Winning one confirms its linked project. */
export async function moveDeal(deal: Deal, stage: DealStage, lossReason = '') {
  const linked = getData().projects.find((p) => p.id === deal.projectId);
  const confirms = stage === 'Won' && linked?.agreement === 'Conditional';
  const undo = await commit({
    put: {
      deals: [closeDates({ ...deal, stage, lossReason: lossReason || deal.lossReason, closedAt: '' }, deal)],
      ...(confirms ? { projects: [{ ...linked, agreement: 'Confirmed' as const, agreedCents: deal.agreedCents ?? linked.agreedCents }] } : {}),
    },
  }, { action: 'moved', entity: 'deals', entityId: deal.id, message: `${deal.title}: ${deal.stage} to ${stage}`, clientId: deal.clientId, projectId: deal.projectId });
  return { undo, confirmed: confirms ? linked.name : '' };
}

export async function projectFromDeal(deal: Deal) {
  const p = make('projects', {
    name: deal.title, clientId: deal.clientId, service: deal.service, agreedCents: dealValue(deal), priority: deal.priority,
    agreement: deal.stage === 'Won' || deal.stage === 'Deposit Received' ? 'Confirmed' : 'Conditional',
  });
  await commit({ put: { projects: [p], deals: [{ ...deal, projectId: p.id }] } }, { action: 'created', entity: 'projects', entityId: p.id, message: `Project created from deal: ${p.name}`, clientId: p.clientId, projectId: p.id });
  return p;
}

/** Completing a recurring task schedules the next one; reopening it takes that one back. */
export async function toggleTask(t: Task) {
  const done = t.status !== 'Done';
  return commit((d) => {
    if (done) {
      if (t.recurrence === 'None') return { put: { tasks: [{ ...t, status: 'Done', completedAt: today() }] } };
      const { id: _id, createdAt: _created, updatedAt: _updated, ...rest } = t;
      const next = make('tasks', { ...rest, status: 'To do', completedAt: '', nextTaskId: '', dueDate: nextOccurrence(t.dueDate, t.recurrence) });
      return { put: { tasks: [{ ...t, status: 'Done', completedAt: today(), nextTaskId: next.id }, next] } };
    }
    const next = d.tasks.find((x) => x.id === t.nextTaskId);
    return { put: { tasks: [{ ...t, status: 'To do', completedAt: '', nextTaskId: '' }] }, ...(next && next.status !== 'Done' ? { del: { tasks: [next.id] } } : {}) };
  }, { action: done ? 'completed' : 'reopened', entity: 'tasks', entityId: t.id, message: `Task ${done ? 'completed' : 'reopened'}: ${t.title}`, clientId: t.clientId, projectId: t.projectId });
}

/**
 * Change a record that is found by its meaning, such as today's page, creating it the first time. The change is
 * worked out from the newest version each time, so two devices ticking different boxes both count.
 */
export function edit<T extends TableName>(table: T, id: string, fresh: Partial<RecordOf<T>>, change: (r: RecordOf<T>) => Partial<RecordOf<T>>, message?: string) {
  return commit((d) => {
    const now = (d[table] as RecordOf<T>[]).find((x) => x.id === id) ?? make(table, { ...fresh, id } as never);
    const { record, errors } = validate(table, { ...now, ...change(now) }, d);
    if (!record || Object.keys(errors).length) throw new ValidationError(errors);
    return withEffects(table, record, d);
  }, message ? { action: 'updated', entity: table, entityId: id, message } : undefined);
}

/** Quiet update: saves fields without adding noise to the activity log. */
export async function patch<T extends TableName>(table: T, rec: RecordOf<T>, values: Partial<RecordOf<T>>, message?: string) {
  const { record, errors } = validate(table, { ...rec, ...values });
  if (!record || Object.keys(errors).length) throw new ValidationError(errors);
  return commit((d) => withEffects(table, record, d), message ? { action: 'updated', entity: table, entityId: record.id, message, ...links(table, record) } : undefined);
}
