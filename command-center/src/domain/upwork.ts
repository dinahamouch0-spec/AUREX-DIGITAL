import type { Data, UpworkJob } from './schema';
import { monthOf, today } from './dates';
import { ratio, sum } from './money';
import { expenseOf, signedRevenue } from './finance';

const SENT = ['Submitted', 'Viewed', 'Interview', 'Offer', 'Hired', 'Rejected'];
export const wasSent = (j: UpworkJob) => SENT.includes(j.status) || (j.status === 'Archived' && !!j.submittedAt);
const viewed = (j: UpworkJob) => j.wasViewed || ['Viewed', 'Interview', 'Offer', 'Hired'].includes(j.status);
const interviewed = (j: UpworkJob) => j.interview !== 'None' || ['Interview', 'Offer', 'Hired'].includes(j.status);

export function jobMoney(d: Data, jobId: string) {
  const xs = d.transactions.filter((t) => t.upworkJobId === jobId);
  const revenue = sum(xs, signedRevenue);
  const fees = sum(xs, expenseOf);
  return { revenue, fees, net: revenue - fees };
}

export function upworkStats(d: Data) {
  const sent = d.upworkJobs.filter(wasSent);
  const purchases = d.connects.filter((c) => c.kind === 'Purchase');
  const purchased = sum(purchases, (c) => c.count);
  const adjusted = sum(d.connects.filter((c) => c.kind === 'Adjustment'), (c) => c.count);
  const spent = sum(d.upworkJobs, (j) => j.connectsSpent);
  const connectsCost = sum(purchases, (c) => c.costCents);
  const month = monthOf(today());
  const jobTx = d.transactions.filter((t) => t.upworkJobId);
  const revenue = sum(jobTx, signedRevenue);
  const fees = sum(jobTx, expenseOf);
  const hired = d.upworkJobs.filter((j) => j.status === 'Hired').length;
  const net = revenue - fees;
  return {
    purchased, spent, balance: purchased + adjusted - spent, connectsCost,
    monthCost: sum(purchases.filter((c) => monthOf(c.date) === month), (c) => c.costCents),
    proposals: sent.length, hired,
    viewRate: ratio(sent.filter(viewed).length, sent.length),
    interviewRate: ratio(sent.filter(interviewed).length, sent.length),
    winRate: ratio(hired, sent.length),
    acquisitionCost: hired ? Math.round(connectsCost / hired) : null,
    revenue, fees, net,
    /** (net earnings − Connects cost) ÷ Connects cost */
    roi: ratio(net - connectsCost, connectsCost),
  };
}

export interface ScorePart { label: string; weight: number; value: number | null; note: string }
const clamp = (n: number) => Math.max(0, Math.min(1, n));

/**
 * Decision support, not a prediction. Each factor is 0–1 and unknown factors are
 * left out of the average rather than guessed, with coverage reported alongside.
 */
export function scoreJob(j: Pick<UpworkJob, 'budgetCents' | 'paymentVerified' | 'hireRate' | 'clientRating' | 'proposalsCount' | 'relevance' | 'complexity' | 'connectsRequired'>) {
  const cred = [
    j.paymentVerified === 'Unknown' ? null : j.paymentVerified === 'Verified' ? 1 : 0,
    j.hireRate == null ? null : clamp(j.hireRate / 80),
    j.clientRating == null ? null : clamp((j.clientRating - 3) / 2),
  ].filter((x): x is number => x != null);
  const parts: ScorePart[] = [
    { label: 'Budget', weight: 20, value: j.budgetCents == null ? null : clamp(j.budgetCents / 50000), note: 'Full marks at $500 or more' },
    { label: 'Client credibility', weight: 25, value: cred.length ? sum(cred, (x) => x) / cred.length : null, note: 'Payment verification, hire rate and rating' },
    { label: 'Competition', weight: 15, value: j.proposalsCount == null ? null : clamp(1 - j.proposalsCount / 50), note: 'Fewer existing proposals is better' },
    { label: 'Relevance', weight: 20, value: j.relevance == null ? null : (j.relevance - 1) / 4, note: 'Your own rating, 1 to 5' },
    { label: 'Simplicity', weight: 10, value: j.complexity == null ? null : 1 - (j.complexity - 1) / 4, note: 'Lower complexity scores higher' },
    { label: 'Connects cost', weight: 10, value: j.connectsRequired == null ? null : clamp(1 - j.connectsRequired / 30), note: 'Fewer Connects is better' },
  ];
  const known = parts.filter((p) => p.value != null);
  const weight = sum(known, (p) => p.weight);
  return { parts, coverage: weight, score: weight ? Math.round((sum(known, (p) => p.weight * p.value!) / weight) * 100) : null };
}
