import { describe, expect, it } from 'vitest';
import { centsToInput, fmtMoney, fmtPct, lineTotal, parseMoney, percentOf, ratio } from '@/domain/money';
import { addMonths, dayIn, endOfMonth, monthsBetween, startOfWeek } from '@/domain/dates';
import { emptyData, isRealDay, make, type Data } from '@/domain/schema';
import { invoiceTotals, invoiceView, monthly, nextInvoiceNumber, projectMoney, receivables, recurringExpenses, totals, upcomingPayments } from '@/domain/finance';
import { funnel, pipelineStats, weightedValue } from '@/domain/sales';
import { scoreJob, upworkStats } from '@/domain/upwork';
import { annualGoal, goalProgress } from '@/domain/goals';
import { projectCompletion, savedInMonth, savingsBalance, scenarios } from '@/domain/savings';
import { businessStats, nextOccurrence, reminders, suggestPriorities } from '@/domain/work';

const tx = (v: object) => make('transactions', { type: 'Income', date: '2027-03-10', amountCents: 1000, category: 'Deposit', ...v });
const data = (v: Partial<Data>): Data => ({ ...emptyData(), settings: [make('settings', { id: 'app', homeCountry: 'Lebanon' })], ...v });

describe('money', () => {
  it('parses what people type, exactly', () => {
    expect(['50', '$1,250.5', '0.10', '.5', '19.99', '1,000,000'].map(parseMoney)).toEqual([5000, 125050, 10, 50, 1999, 100000000]);
    expect(['', 'abc', '-5', '1.234', '1e5', '1,00', '.', 'NaN'].map(parseMoney)).toEqual(Array(8).fill(null));
  });
  it('round-trips and avoids float drift', () => {
    for (const c of [0, 1, 10, 99, 100, 1999, 123456]) expect(parseMoney(centsToInput(c))).toBe(c);
    expect(lineTotal(3, 1999)).toBe(5997);
    expect(lineTotal(1.005, 10000)).toBe(10050);
    expect(percentOf(1005, 10)).toBe(101);
  });
  it('never shows NaN or Infinity', () => {
    expect(ratio(1, 0)).toBeNull();
    expect(fmtPct(ratio(0, 0))).toBe('—');
    expect(fmtMoney(5000)).toBe('$50.00');
  });
});

describe('dates', () => {
  it('uses the business timezone for today', () => expect(dayIn(new Date('2026-12-31T22:30:00Z'), 'Asia/Beirut')).toBe('2027-01-01'));
  it('handles month ends, weeks and impossible days', () => {
    expect(addMonths('2027-01-31', 1)).toBe('2027-02-28');
    expect(endOfMonth('2028-02-10')).toBe('2028-02-29');
    expect(startOfWeek('2027-03-14')).toBe('2027-03-08');
    expect(monthsBetween('2026-11-20', '2027-02-01')).toEqual(['2026-11', '2026-12', '2027-01', '2027-02']);
    expect(isRealDay('2027-02-30')).toBe(false);
  });
});

describe('finance', () => {
  it('counts only completed money, and ignores transfers', () => {
    const t = totals([
      tx({ amountCents: 5000 }), tx({ amountCents: 9900, status: 'Pending' }), tx({ amountCents: 9900, status: 'Cancelled' }),
      tx({ type: 'Refund', category: 'Refund', amountCents: 500 }), tx({ type: 'Expense', category: 'Advertising', amountCents: 1000 }),
      tx({ type: 'Transfer', category: 'Internal transfer', amountCents: 100000 }),
    ]);
    expect(t).toEqual({ revenue: 4500, expenses: 1000, profit: 3500, refunds: 500 });
  });
  it('derives invoice totals and status', () => {
    const inv = make('invoices', { number: 'A-1', state: 'Issued', dueDate: '2027-03-20', items: [{ id: '1', description: 'x', quantity: 2, unitCents: 2500 }], discountCents: 500, taxPercent: 10 });
    expect(invoiceTotals(inv)).toEqual({ subtotal: 5000, discount: 500, tax: 450, total: 4950 });
    expect(invoiceView(inv, []).status).toBe('Issued');
    expect(invoiceView(inv, [tx({ invoiceId: inv.id })])).toMatchObject({ status: 'Partially Paid', balance: 3950 });
    expect(invoiceView(inv, [tx({ invoiceId: inv.id, amountCents: 4950 })]).status).toBe('Paid');
    expect(invoiceView({ ...inv, dueDate: '2027-03-14' }, []).status).toBe('Overdue');
    expect(nextInvoiceNumber('A', [make('invoices', { number: 'A-2027-0007' })])).toBe('A-2027-0008');
  });
  it('separates confirmed from conditional receivables without counting an invoice twice', () => {
    const p = make('projects', { name: 'P', agreedCents: 5000 });
    const inv = make('invoices', { number: '1', projectId: p.id, state: 'Issued', items: [{ id: '1', description: 'x', quantity: 1, unitCents: 2000 }] });
    expect(receivables(data({ projects: [p] }))).toEqual({ confirmed: 0, conditional: 5000 });
    expect(receivables(data({ projects: [p], invoices: [inv] }))).toEqual({ confirmed: 2000, conditional: 3000 });
    expect(receivables(data({ projects: [{ ...p, agreement: 'Confirmed' }], invoices: [inv] }))).toEqual({ confirmed: 5000, conditional: 0 });
    expect(projectMoney(p, [tx({ projectId: p.id, amountCents: 5000 })])).toMatchObject({ outstanding: 0, paid: true });
  });
  it('fills empty months with zeros', () => expect(monthly([tx({})], '2027-01-01', '2027-03-31').map((m) => m.revenue)).toEqual([0, 0, 1000]));
  it('normalises recurring costs using the latest entry', () => {
    const e = (date: string, amountCents: number, recurrence: string) => tx({ type: 'Expense', category: 'Software subscriptions', description: recurrence, date, amountCents, recurrence });
    expect(recurringExpenses([e('2027-01-01', 1000, 'Monthly'), e('2027-02-01', 1200, 'Monthly'), e('2027-01-01', 1200, 'Yearly')]).monthly).toBe(1300);
  });
  it('settles payment schedule rows in order', () => {
    const p = make('projects', { name: 'P', agreedCents: 5000, paymentSchedule: [{ id: 'a', label: 'Deposit', amountCents: 2500, dueDate: '' }, { id: 'b', label: 'Final', amountCents: 2500, dueDate: '' }] });
    expect(upcomingPayments(data({ projects: [p], transactions: [tx({ projectId: p.id, amountCents: 3000 })] })).map((x) => x.amount)).toEqual([2000]);
  });
});

describe('sales', () => {
  const deal = (v: object) => make('deals', { title: 'D', estimatedCents: 10000, ...v });
  it('weights by stage unless overridden, and handles no closed deals', () => {
    expect(weightedValue(deal({ stage: 'Proposal Sent' }))).toBe(5000);
    expect(weightedValue(deal({ probability: 10, agreedCents: 5000 }))).toBe(500);
    expect(pipelineStats([deal({})])).toMatchObject({ pipeline: 10000, conversion: null, average: null });
    expect(pipelineStats([deal({ stage: 'Won' }), deal({ stage: 'Lost' })])).toMatchObject({ pipeline: 0, conversion: 50, wonValue: 10000 });
  });
  it('builds a funnel that never widens', () => {
    const c = funnel([deal({}), deal({ stage: 'Interested' }), deal({ stage: 'Won' }), deal({ stage: 'Lost' })]).map((x) => x.count);
    expect(c[0]).toBe(4);
    expect(c.every((n, i) => i === 0 || n <= c[i - 1])).toBe(true);
  });
});

describe('upwork', () => {
  it('reports unknown rates as unknown', () => expect(upworkStats(data({}))).toMatchObject({ balance: 0, viewRate: null, winRate: null, roi: null, acquisitionCost: null }));
  it('balances Connects and computes ROI from linked transactions', () => {
    const j = make('upworkJobs', { title: 'J', status: 'Hired', connectsSpent: 16 });
    const s = upworkStats(data({
      upworkJobs: [j], connects: [make('connects', { count: 60, costCents: 1000, date: '2027-03-01' })],
      transactions: [tx({ upworkJobId: j.id, amountCents: 5000 }), tx({ type: 'Expense', category: 'Upwork fees', upworkJobId: j.id, amountCents: 500 })],
    }));
    expect(s).toMatchObject({ balance: 44, net: 4500, winRate: 100, roi: 350 });
  });
  it('scores only what is known', () => {
    const blank = { budgetCents: null, paymentVerified: 'Unknown' as const, hireRate: null, clientRating: null, proposalsCount: null, relevance: null, complexity: null, connectsRequired: null };
    expect(scoreJob(blank)).toMatchObject({ score: null, coverage: 0 });
    expect(scoreJob({ ...blank, relevance: 5, budgetCents: 25000 })).toMatchObject({ score: 75, coverage: 40 });
  });
});

describe('goals and savings', () => {
  it('measures revenue goals inside their own dates', () => {
    const g = make('goals', { name: 'G', metric: 'Revenue in period', target: 10000, startDate: '2027-01-01', deadline: '2027-12-31', isAnnualTarget: true });
    const d = data({ goals: [g], transactions: [tx({ date: '2026-12-31' }), tx({ date: '2027-01-01', amountCents: 2500 })] });
    expect(goalProgress(g, d)).toMatchObject({ current: 2500, pct: 25, reached: false });
    expect(annualGoal(d, '2026-12-31')?.id).toBe(g.id);
  });
  it('counts only clients abroad as international', () => {
    const [a, b] = [make('clients', { name: 'A', country: 'Lebanon' }), make('clients', { name: 'B', country: 'UAE' })];
    const g = make('goals', { name: 'G', metric: 'International client revenue', target: 10000 });
    const d = data({ clients: [a, b], transactions: [tx({ clientId: a.id, amountCents: 99999 }), tx({ clientId: b.id, amountCents: 4000 })] });
    expect(goalProgress(g, d).current).toBe(4000);
  });
  it('keeps the opening balance out of monthly contributions', () => {
    const xs = [make('savings', { kind: 'Opening balance', date: '2027-03-01', amountCents: 30000 }), make('savings', { date: '2027-03-02', amountCents: 2000 }), make('savings', { kind: 'Withdrawal', date: '2027-03-03', amountCents: 500 })];
    expect(savingsBalance(xs)).toBe(31500);
    expect(savedInMonth(xs)).toBe(1500);
  });
  it('projects completion, or admits it cannot', () => {
    expect(projectCompletion(10000, 0)).toBeNull();
    expect(projectCompletion(10000, 3000)).toEqual({ months: 4, date: '2027-07-15' });
    const v = { ...make('settings', { id: 'app' }).vehicle, targetCents: 100000, incomeScenarios: [{ id: 'a', label: 'x', incomeCents: 50000, savePercent: 20 }] };
    expect(scenarios(v, 0)[0]).toMatchObject({ monthly: 10000, result: { months: 10 } });
  });
});

describe('work', () => {
  it('schedules recurring tasks past missed dates', () => {
    expect(nextOccurrence('2027-03-15', 'Daily')).toBe('2027-03-16');
    expect(nextOccurrence('2027-02-01', 'Weekly')).toBe('2027-03-22');
    expect(nextOccurrence('2027-01-31', 'Monthly')).toBe('2027-03-31');
  });
  it('suggests overdue work first', () => {
    const t = (title: string, dueDate: string, priority = 'Low') => make('tasks', { title, dueDate, priority: priority as 'Low' });
    expect(suggestPriorities([t('later', '2027-04-01', 'Urgent'), t('today', '2027-03-15'), t('late', '2027-03-01')]).map((x) => x.title)).toEqual(['late', 'today', 'later']);
  });
  it('raises reminders and handles empty business stats', () => {
    const d = data({ projects: [make('projects', { name: 'P', deadline: '2027-03-18' })], tasks: [make('tasks', { title: 'T', dueDate: '2027-03-15' })] });
    expect(reminders(d).map((r) => r.detail)).toEqual(['Task due today', 'Deadline in 3 days']);
    expect(businessStats(data({}), '', '')).toMatchObject({ cac: null, avgDays: null });
  });
});
