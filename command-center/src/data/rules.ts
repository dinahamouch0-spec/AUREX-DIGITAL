/** Rules that need more than one record to check. Field-level rules live in schema.ts. */
import type { Data, RecordOf, TableName } from '@/domain/schema';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '@/domain/constants';
import { invoiceTotals, invoiceView, receivedFor } from '@/domain/finance';
import { fmtExact as fmtMoney } from '@/domain/money';
import { savingsBalance } from '@/domain/savings';

export type Errors = Record<string, string>;

const order = (a: string, b: string, field: string, msg: string): Errors => (a && b && b < a ? { [field]: msg } : {});

const rules: { [T in TableName]?: (r: RecordOf<T>, d: Data) => Errors } = {
  transactions(t, d) {
    const e: Errors = {};
    const others = d.transactions.filter((x) => x.id !== t.id);
    if (t.type === 'Income' && !(INCOME_CATEGORIES as readonly string[]).includes(t.category)) e.category = 'Choose an income category';
    if (t.type === 'Expense' && !(EXPENSE_CATEGORIES as readonly string[]).includes(t.category)) e.category = 'Choose an expense category';
    if (t.type === 'Transfer') {
      if (!t.fromAccount.trim()) e.fromAccount = 'Name the account the money left';
      if (!t.toAccount.trim()) e.toAccount = 'Name the account it went to';
      else if (t.fromAccount.trim().toLowerCase() === t.toAccount.trim().toLowerCase()) e.toAccount = 'Choose two different accounts';
    }
    const inv = d.invoices.find((i) => i.id === t.invoiceId);
    if (inv && (t.type === 'Income' || t.type === 'Refund')) {
      if (inv.state !== 'Issued') e.invoiceId = `Invoice ${inv.number} is ${inv.state.toLowerCase()}. Issue it before recording payments.`;
      if (inv.clientId && t.clientId && inv.clientId !== t.clientId) e.clientId = 'This invoice belongs to a different client';
      if (inv.projectId && t.projectId && inv.projectId !== t.projectId) e.projectId = 'This invoice belongs to a different project';
      if (t.type === 'Income' && t.status !== 'Cancelled') {
        const { balance } = invoiceView(inv, others);
        if (t.amountCents > balance) e.amountCents = `Only ${fmtMoney(balance)} is still due on this invoice`;
      }
    }
    if (t.type === 'Refund' && t.status === 'Completed') {
      const received = inv ? receivedFor(others, 'invoiceId', inv.id)
        : t.projectId ? receivedFor(others, 'projectId', t.projectId)
        : t.clientId ? receivedFor(others, 'clientId', t.clientId) : null;
      if (received == null) e.clientId = 'Choose who was refunded';
      else if (t.amountCents > received) e.amountCents = `Only ${fmtMoney(Math.max(0, received))} has been received`;
    }
    return e;
  },
  invoices(i, d) {
    const e: Errors = order(i.issueDate, i.dueDate, 'dueDate', 'Due date is before the issue date');
    if (d.invoices.some((x) => x.id !== i.id && x.number.trim().toLowerCase() === i.number.trim().toLowerCase())) e.number = 'This invoice number is already used';
    const t = invoiceTotals(i);
    const received = receivedFor(d.transactions, 'invoiceId', i.id);
    if (i.discountCents > t.subtotal) e.discountCents = 'Discount is larger than the subtotal';
    if (i.state === 'Issued') {
      if (!i.clientId) e.clientId = 'Choose a client before issuing';
      if (t.total <= 0) e.items = 'Add at least one item with a price before issuing';
      else if (i.items.some((x) => !x.description.trim())) e.items = 'Describe every item before issuing';
      if (!i.issueDate) e.issueDate = 'Issue date is required';
      if (received > t.total) e.items = `${fmtMoney(received)} has already been received, more than this total`;
    } else if (received > 0) e.state = `${fmtMoney(received)} has been received. Refund or unlink it first.`;
    return e;
  },
  projects: (p) => ({ ...order(p.startDate, p.deadline, 'deadline', 'Deadline is before the start date'), ...order(p.startDate, p.completedAt, 'completedAt', 'Completion is before the start date') }),
  goals: (g) => order(g.startDate, g.deadline, 'deadline', 'Deadline is before the start date'),
  documents: (x): Errors => ({ ...order(x.date, x.validUntil, 'validUntil', 'Validity ends before the document date'), ...(x.depositCents > x.priceCents ? { depositCents: 'Deposit is larger than the price' } : {}) }),
  savings(s, d): Errors {
    if (s.kind !== 'Withdrawal') return {};
    const bal = savingsBalance(d.savings.filter((x) => x.id !== s.id));
    return s.amountCents > bal ? { amountCents: `Only ${fmtMoney(bal)} is saved` } : {};
  },
  connects: (c): Errors => (c.kind === 'Purchase' && c.count <= 0 ? { count: 'Enter how many Connects were bought' } : c.count === 0 ? { count: 'Enter a number other than zero' } : !c.date ? { date: 'Date is required' } : {}),
};

export function checkRules<T extends TableName>(table: T, record: RecordOf<T>, d: Data): Errors {
  return (rules[table] as ((r: RecordOf<T>, d: Data) => Errors) | undefined)?.(record, d) ?? {};
}
