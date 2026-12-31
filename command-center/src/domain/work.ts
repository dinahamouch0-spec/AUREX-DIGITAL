import type { Data, Task } from './schema';
import { addDays, addMonths, diffDays, today } from './dates';
import { invoiceView } from './finance';
import { isOpen } from './sales';
import { PRIORITIES } from './constants';

export const isActiveProject = (p: Data['projects'][number]) => !p.archived && p.agreement !== 'Cancelled' && p.status !== 'Delivered';
export const isActiveClient = (c: Data['clients'][number]) => !c.archived && c.status === 'Active client';

export function nextOccurrence(due: string, r: Task['recurrence'], now = today()): string {
  const step = (d: string, n: number) =>
    r === 'Daily' ? addDays(d, n) : r === 'Weekly' ? addDays(d, 7 * n) : addMonths(d, r === 'Monthly' ? n : 12 * n);
  const from = due || now;
  // Skip occurrences already missed, counting from the original date so a task due on the 31st stays on month-ends.
  for (let n = 1; n < 5000; n++) { const d = step(from, n); if (d > now || n === 4999) return d; }
  return step(from, 1);
}

export const byUrgency = (a: Task, b: Task) =>
  (a.dueDate || '9').localeCompare(b.dueDate || '9') || PRIORITIES.indexOf(b.priority) - PRIORITIES.indexOf(a.priority);

/** Overdue first, then due today, then highest priority. */
export function suggestPriorities(tasks: Task[], now = today()): Task[] {
  const rank = (t: Task) => (t.dueDate && t.dueDate < now ? 0 : t.dueDate === now ? 1 : 2) * 10 - PRIORITIES.indexOf(t.priority);
  return tasks.filter((t) => t.status !== 'Done').sort((a, b) => rank(a) - rank(b) || byUrgency(a, b)).slice(0, 3);
}

export interface FollowUp { id: string; title: string; sub: string; date: string; to: string; kind: 'client' | 'deal'; clientId: string }
export function followUps(d: Data): FollowUp[] {
  const name = (id: string) => d.clients.find((c) => c.id === id)?.name ?? '';
  return [
    ...d.clients.filter((c) => !c.archived && c.nextFollowUp).map((c): FollowUp => ({ id: c.id, title: c.name, sub: 'Client follow-up', date: c.nextFollowUp, to: `/clients/${c.id}`, kind: 'client', clientId: c.id })),
    ...d.deals.filter((x) => isOpen(x) && x.followUp).map((x): FollowUp => ({ id: x.id, title: x.nextAction || `Follow up: ${x.title}`, sub: name(x.clientId) || 'Deal', date: x.followUp, to: `/pipeline?deal=${x.id}`, kind: 'deal', clientId: x.clientId })),
  ].sort((a, b) => a.date.localeCompare(b.date));
}

export interface CalItem { id: string; date: string; time?: string; title: string; kind: 'Task' | 'Event' | 'Deadline' | 'Milestone' | 'Invoice due' | 'Follow-up' | 'Deal close'; to: string; done?: boolean; recordId: string }
export function calendarItems(d: Data): CalItem[] {
  const out: CalItem[] = [];
  for (const t of d.tasks) if (t.dueDate) out.push({ id: 't' + t.id, recordId: t.id, date: t.dueDate, title: t.title, kind: 'Task', to: '/tasks', done: t.status === 'Done' });
  for (const e of d.events) out.push({ id: 'e' + e.id, recordId: e.id, date: e.date, time: e.time, title: e.title, kind: 'Event', to: '/calendar' });
  for (const p of d.projects) {
    if (p.archived) continue;
    if (p.deadline) out.push({ id: 'p' + p.id, recordId: p.id, date: p.deadline, title: p.name, kind: 'Deadline', to: `/projects/${p.id}`, done: !!p.completedAt });
    for (const m of p.milestones) if (m.date) out.push({ id: 'm' + m.id, recordId: p.id, date: m.date, title: `${p.name}: ${m.title}`, kind: 'Milestone', to: `/projects/${p.id}`, done: m.done });
  }
  for (const i of d.invoices) if (i.state === 'Issued' && i.dueDate) out.push({ id: 'i' + i.id, recordId: i.id, date: i.dueDate, title: i.number, kind: 'Invoice due', to: `/invoices/${i.id}`, done: invoiceView(i, d.transactions).balance === 0 });
  for (const f of followUps(d)) out.push({ id: 'f' + f.id, recordId: f.id, date: f.date, title: f.title, kind: 'Follow-up', to: f.to });
  for (const x of d.deals) if (isOpen(x) && x.expectedClose) out.push({ id: 'd' + x.id, recordId: x.id, date: x.expectedClose, title: x.title, kind: 'Deal close', to: `/pipeline?deal=${x.id}` });
  return out.sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? '').localeCompare(b.time ?? ''));
}

export interface Reminder { key: string; title: string; detail: string; to: string; tone: 'danger' | 'warning' | 'info' }
/** In-app reminders, worked out while the app is open. Nothing is pushed to a device. */
export function reminders(d: Data, now = today()): Reminder[] {
  const out: Reminder[] = [];
  for (const i of d.invoices) {
    const v = invoiceView(i, d.transactions, now);
    if (v.status === 'Overdue') out.push({ key: `inv:${i.id}:${i.dueDate}`, title: `Invoice ${i.number} is overdue`, detail: `Due ${-diffDays(i.dueDate, now)} days ago`, to: `/invoices/${i.id}`, tone: 'danger' });
  }
  for (const t of d.tasks) {
    if (t.status === 'Done' || !t.dueDate || t.dueDate > now) continue;
    out.push({ key: `task:${t.id}:${t.dueDate}:${t.dueDate < now}`, title: t.title, detail: t.dueDate < now ? 'Task overdue' : 'Task due today', to: '/tasks', tone: t.dueDate < now ? 'danger' : 'warning' });
  }
  for (const p of d.projects) {
    if (!isActiveProject(p) || !p.deadline || p.completedAt) continue;
    const n = diffDays(p.deadline, now);
    if (n <= 7) out.push({ key: `proj:${p.id}:${p.deadline}:${n < 0}`, title: p.name, detail: n < 0 ? `Deadline passed ${-n} days ago` : n === 0 ? 'Deadline today' : `Deadline in ${n} days`, to: `/projects/${p.id}`, tone: n < 0 ? 'danger' : 'warning' });
  }
  for (const f of followUps(d)) if (f.date <= now) out.push({ key: `fu:${f.id}:${f.date}`, title: f.title, detail: f.date < now ? 'Follow-up overdue' : 'Follow-up due today', to: f.to, tone: 'warning' });
  const last = d.settings[0]?.lastBackupAt;
  const has = d.clients.length + d.transactions.length + d.savings.length > 0;
  if (has && (!last || Date.now() - +new Date(last) > 7 * 864e5)) out.push({ key: `backup:${last || 'never'}:${now}`, title: 'Export a backup', detail: last ? 'Last backup is over 7 days old' : 'No backup has been exported yet', to: '/settings', tone: 'info' });
  return out;
}

export function businessStats(d: Data, from: string, to: string) {
  const firstPaid = new Map<string, string>();
  for (const t of d.transactions) {
    if (t.type !== 'Income' || t.status !== 'Completed' || !t.clientId) continue;
    const f = firstPaid.get(t.clientId);
    if (!f || t.date < f) firstPaid.set(t.clientId, t.date);
  }
  const within = (x: string) => !!x && (!from || x >= from) && (!to || x <= to);
  const acquired = [...firstPaid.values()].filter(within).length;
  const spend = d.transactions.filter((t) => t.type === 'Expense' && t.status === 'Completed' && ['Advertising', 'Connects purchase'].includes(t.category) && within(t.date)).reduce((a, t) => a + t.amountCents, 0);
  const finished = d.projects.filter((p) => p.completedAt && p.startDate && within(p.completedAt));
  return {
    acquired, spend, cac: acquired ? Math.round(spend / acquired) : null,
    completed: finished.length,
    avgDays: finished.length ? Math.round(finished.reduce((a, p) => a + diffDays(p.completedAt, p.startDate), 0) / finished.length) : null,
  };
}
