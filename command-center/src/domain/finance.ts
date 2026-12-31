/**
 * Every financial figure in the application comes from this file.
 *
 *   received revenue = completed income − completed refunds
 *   net profit       = received revenue − completed business expenses
 *   outstanding      = agreed project amount − valid payments received for it
 *
 * Transfers move money between accounts and touch none of these. Savings live in
 * a different table that nothing here reads. An invoice payment IS a transaction
 * (it carries invoiceId), so there is no second copy to double-count.
 */
import type { Data, Invoice, Project, Transaction } from './schema';
import { inRange, monthOf, monthsBetween, today, addDays, addMonths, endOfMonth, startOfWeek } from './dates';
import { lineTotal, percentOf, sum } from './money';

export interface Range { from: string; to: string }
export const ALL_TIME: Range = { from: '', to: '' };

const done = (t: Transaction) => t.status === 'Completed';
export const signedRevenue = (t: Transaction) =>
  !done(t) ? 0 : t.type === 'Income' ? t.amountCents : t.type === 'Refund' ? -t.amountCents : 0;
export const expenseOf = (t: Transaction) => (done(t) && t.type === 'Expense' ? t.amountCents : 0);

export function totals(txns: Transaction[], r: Range = ALL_TIME) {
  const xs = txns.filter((t) => inRange(t.date, r.from, r.to));
  const revenue = sum(xs, signedRevenue);
  const expenses = sum(xs, expenseOf);
  return {
    revenue, expenses, profit: revenue - expenses,
    refunds: sum(xs, (t) => (done(t) && t.type === 'Refund' ? t.amountCents : 0)),
  };
}

export const receivedFor = (txns: Transaction[], key: 'projectId' | 'invoiceId' | 'clientId' | 'upworkJobId', id: string) =>
  sum(txns.filter((t) => t[key] === id), signedRevenue);
export const expensesFor = (txns: Transaction[], key: 'projectId' | 'clientId' | 'upworkJobId', id: string) =>
  sum(txns.filter((t) => t[key] === id), expenseOf);

/* ---------------------------------------------------------------- invoices */

export function invoiceTotals(inv: Pick<Invoice, 'items' | 'discountCents' | 'taxPercent'>) {
  const subtotal = sum(inv.items, (i) => lineTotal(i.quantity, i.unitCents));
  const discount = Math.min(inv.discountCents, subtotal);
  const tax = percentOf(subtotal - discount, inv.taxPercent);
  return { subtotal, discount, tax, total: subtotal - discount + tax };
}

export type InvoiceStatus = 'Draft' | 'Issued' | 'Partially Paid' | 'Paid' | 'Overdue' | 'Cancelled';

/** Paid, partially paid and overdue are facts about payments, so they are derived, never stored. */
export function invoiceView(inv: Invoice, txns: Transaction[], now = today()) {
  const t = invoiceTotals(inv);
  const received = receivedFor(txns, 'invoiceId', inv.id);
  const balance = inv.state === 'Cancelled' ? 0 : Math.max(0, t.total - received);
  let status: InvoiceStatus = inv.state;
  if (inv.state === 'Issued') {
    if (t.total > 0 && received >= t.total) status = 'Paid';
    else if (inv.dueDate && inv.dueDate < now) status = 'Overdue';
    else if (received > 0) status = 'Partially Paid';
  }
  return { ...t, received, balance, status };
}

export function nextInvoiceNumber(prefix: string, invoices: Invoice[], now = today()) {
  const head = `${prefix}-${now.slice(0, 4)}-`;
  const max = Math.max(0, ...invoices.filter((i) => i.number.startsWith(head)).map((i) => Number(i.number.slice(head.length)) || 0));
  return head + String(max + 1).padStart(4, '0');
}

/* -------------------------------------------------------------- receivables */

export function projectMoney(p: Project, txns: Transaction[]) {
  const received = receivedFor(txns, 'projectId', p.id);
  const costs = expensesFor(txns, 'projectId', p.id);
  return {
    agreed: p.agreedCents, received, costs, profit: received - costs,
    outstanding: p.agreement === 'Cancelled' ? 0 : Math.max(0, p.agreedCents - received),
    conditional: p.agreement === 'Conditional',
    paid: p.agreedCents > 0 && received >= p.agreedCents,
  };
}

/**
 * Money owed. An issued invoice makes its amount firm even on a project whose
 * agreement is still conditional; the rest of that project stays conditional.
 */
export function receivables(d: Pick<Data, 'projects' | 'invoices' | 'transactions'>) {
  const open = d.invoices.filter((i) => i.state === 'Issued');
  const bal = (i: Invoice) => invoiceView(i, d.transactions).balance;
  const known = new Set(d.projects.map((p) => p.id));
  let confirmed = sum(open.filter((i) => !known.has(i.projectId)), bal);
  let conditional = 0;
  for (const p of d.projects) {
    const m = projectMoney(p, d.transactions);
    const invoiced = sum(open.filter((i) => i.projectId === p.id), bal);
    if (p.agreement === 'Confirmed') confirmed += Math.max(m.outstanding, invoiced);
    else {
      confirmed += invoiced;
      conditional += Math.max(0, m.outstanding - invoiced);
    }
  }
  return { confirmed, conditional };
}

/* ------------------------------------------------------------------ series */

export function monthly(txns: Transaction[], from: string, to: string) {
  const rows = new Map(monthsBetween(from, to).map((m) => [m, { month: m, revenue: 0, expenses: 0, profit: 0 }]));
  for (const t of txns) {
    const r = rows.get(monthOf(t.date));
    if (!r || !inRange(t.date, from, to)) continue;
    r.revenue += signedRevenue(t);
    r.expenses += expenseOf(t);
    r.profit = r.revenue - r.expenses;
  }
  return [...rows.values()];
}

export interface Slice { key: string; label: string; value: number }
function group(txns: Transaction[], r: Range, value: (t: Transaction) => number, key: (t: Transaction) => [string, string]): Slice[] {
  const m = new Map<string, Slice>();
  for (const t of txns) {
    const v = value(t);
    if (!v || !inRange(t.date, r.from, r.to)) continue;
    const [k, label] = key(t);
    const s = m.get(k) ?? { key: k, label, value: 0 };
    s.value += v;
    m.set(k, s);
  }
  return [...m.values()].filter((s) => s.value !== 0).sort((a, b) => b.value - a.value);
}

export const revenueByClient = (d: Data, r: Range) => group(d.transactions, r, signedRevenue, (t) => {
  const c = d.clients.find((x) => x.id === t.clientId);
  return [c?.id ?? '', c?.name ?? 'No client linked'];
});
export const revenueByService = (d: Data, r: Range) => group(d.transactions, r, signedRevenue, (t) => {
  const s = d.projects.find((p) => p.id === t.projectId)?.service ?? 'Unclassified';
  return [s, s];
});
export const revenueBySource = (d: Data, r: Range) => group(d.transactions, r, signedRevenue, (t) => {
  const s = d.clients.find((c) => c.id === t.clientId)?.source ?? 'Unclassified';
  return [s, s];
});
export const expensesByCategory = (d: Data, r: Range) => group(d.transactions, r, expenseOf, (t) => [t.category, t.category]);
export const revenueByCategory = (d: Data, r: Range) => group(d.transactions, r, signedRevenue, (t) => [t.category, t.category]);

export const revenueByMethod = (d: Data, r: Range) => group(d.transactions, r, signedRevenue, (t) => [t.method, t.method]);

export function projectProfitability(d: Data, r: Range) {
  const xs = d.transactions.filter((t) => inRange(t.date, r.from, r.to));
  return d.projects.map((project) => { const revenue = receivedFor(xs, 'projectId', project.id), costs = expensesFor(xs, 'projectId', project.id); return { project, revenue, costs, profit: revenue - costs }; })
    .filter((x) => x.revenue || x.costs).sort((a, b) => b.profit - a.profit);
}
/** The figures of one month, and whether anything in them is still pending. */
export function monthFigures(d: Data, month: string) {
  const r = { from: `${month}-01`, to: endOfMonth(`${month}-01`) }, t = totals(d.transactions, r);
  return { revenueCents: t.revenue, expensesCents: t.expenses, profitCents: t.profit, refunds: t.refunds, pending: d.transactions.filter((x) => x.status === 'Pending' && inRange(x.date, r.from, r.to)).length, count: d.transactions.filter((x) => inRange(x.date, r.from, r.to)).length };
}

export function clientProfitability(d: Data, r: Range) {
  return d.clients.map((c) => {
    const xs = d.transactions.filter((t) => inRange(t.date, r.from, r.to));
    const revenue = receivedFor(xs, 'clientId', c.id);
    const costs = expensesFor(xs, 'clientId', c.id);
    return { client: c, revenue, costs, profit: revenue - costs };
  }).filter((x) => x.revenue || x.costs).sort((a, b) => b.profit - a.profit);
}

const PER_MONTH: Record<string, number> = { Daily: 365 / 12, Weekly: 52 / 12, Monthly: 1, Yearly: 1 / 12 };
/** The latest entry of each recurring expense, normalised to a month. */
export function recurringExpenses(txns: Transaction[]) {
  const latest = new Map<string, Transaction>();
  for (const t of txns) {
    if (t.type !== 'Expense' || t.recurrence === 'None' || t.status === 'Cancelled') continue;
    const k = `${t.category}|${t.description.trim().toLowerCase()}`;
    const prev = latest.get(k);
    if (!prev || t.date > prev.date) latest.set(k, t);
  }
  const items = [...latest.values()].map((t) => ({ txn: t, monthly: Math.round(t.amountCents * PER_MONTH[t.recurrence]) }));
  return { items, monthly: sum(items, (i) => i.monthly) };
}

/* ------------------------------------------------------------- upcoming */

export interface Expected { id: string; label: string; clientId: string; amount: number; due: string; to: string; conditional: boolean }
/** Expected income: open invoice balances, plus schedule rows on projects with no invoice yet. */
export function upcomingPayments(d: Data): Expected[] {
  const out: Expected[] = [];
  for (const i of d.invoices) {
    const v = invoiceView(i, d.transactions);
    if (i.state === 'Issued' && v.balance > 0) out.push({ id: i.id, label: `Invoice ${i.number}`, clientId: i.clientId, amount: v.balance, due: i.dueDate, to: `/invoices/${i.id}`, conditional: false });
  }
  for (const p of d.projects) {
    if (p.archived || p.agreement === 'Cancelled' || d.invoices.some((i) => i.projectId === p.id && i.state === 'Issued')) continue;
    const m = projectMoney(p, d.transactions);
    if (m.outstanding <= 0) continue;
    if (!p.paymentSchedule.length) {
      out.push({ id: p.id, label: p.name, clientId: p.clientId, amount: m.outstanding, due: '', to: `/projects/${p.id}`, conditional: m.conditional });
      continue;
    }
    // Money received settles schedule rows in order.
    let credit = m.received;
    for (const s of p.paymentSchedule) {
      const left = Math.max(0, s.amountCents - credit);
      credit = Math.max(0, credit - s.amountCents);
      if (left) out.push({ id: s.id, label: `${p.name}: ${s.label}`, clientId: p.clientId, amount: left, due: s.dueDate, to: `/projects/${p.id}`, conditional: m.conditional });
    }
  }
  return out.sort((a, b) => (a.due || '9').localeCompare(b.due || '9'));
}

export function presetRange(p: string, now = today()): Range {
  const y = now.slice(0, 4);
  switch (p) {
    // Whole periods, for the Overview.
    case 'thisweek': return { from: startOfWeek(now), to: addDays(startOfWeek(now), 6) };
    case 'thismonth': return { from: now.slice(0, 7) + '-01', to: endOfMonth(now) };
    case 'thisquarter': { const m = String(Math.floor((+now.slice(5, 7) - 1) / 3) * 3 + 1).padStart(2, '0'); const from = `${y}-${m}-01`; return { from, to: endOfMonth(addMonths(from, 2)) }; }
    case 'month': return { from: now.slice(0, 7) + '-01', to: now };
    case '30d': return { from: addDays(now, -29), to: now };
    case '90d': return { from: addDays(now, -89), to: now };
    case 'year': return { from: `${y}-01-01`, to: `${y}-12-31` };
    case 'lastyear': return { from: `${+y - 1}-01-01`, to: `${+y - 1}-12-31` };
    default: return ALL_TIME;
  }
}

/** The same length of time just before, so a period can be compared with something real. */
export function previousRange(p: string, now = today()): Range | null {
  const r = presetRange(p, now);
  if (p === 'thisweek') return { from: addDays(r.from, -7), to: addDays(r.to, -7) };
  if (p === 'thismonth') return { from: addMonths(r.from, -1), to: addDays(r.from, -1) };
  if (p === 'thisquarter') return { from: addMonths(r.from, -3), to: addDays(r.from, -1) };
  return p === 'year' ? presetRange('lastyear', now) : null;
}
/** Received money and expenses for each day of a short period. */
export const daily = (txns: Transaction[], r: Range) => {
  const out: { month: string; revenue: number; expenses: number; profit: number }[] = [];
  for (let d = r.from; d <= r.to && out.length < 400; d = addDays(d, 1)) { const t = totals(txns, { from: d, to: d }); out.push({ month: d, ...t }); }
  return out;
};

/** Concrete bounds for a chart when the chosen range is open-ended. */
export function chartBounds(txns: Transaction[], r: Range, now = today()): { from: string; to: string } {
  const dates = txns.map((t) => t.date).sort();
  const to = r.to || (dates.at(-1)! > now ? dates.at(-1)! : now);
  const from = r.from || (dates[0] && dates[0] < addDays(to, -330) ? dates[0] : addDays(to, -150));
  return { from, to };
}

/** Completed payments and refunds that made up what an invoice has received, oldest first. */
export const invoicePayments = (inv: Pick<Invoice, 'id'>, txns: Transaction[]) => txns.filter((t) => t.invoiceId === inv.id && t.status === 'Completed' && (t.type === 'Income' || t.type === 'Refund')).sort((a, b) => a.date.localeCompare(b.date));
