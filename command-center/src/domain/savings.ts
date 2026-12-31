/**
 * Personal savings. This module is deliberately blind to business data: it takes
 * only savings records, so revenue cannot leak into the balance.
 */
import type { Saving, Vehicle } from './schema';
import { addMonths, monthOf, today } from './dates';
import { percentOf, sum } from './money';
import { SAVINGS_MILESTONES } from './constants';

export const signedSaving = (s: Saving) => (s.kind === 'Withdrawal' ? -s.amountCents : s.amountCents);
export const savingsBalance = (xs: Saving[]) => sum(xs, signedSaving);

export function savingsHistory(xs: Saving[]) {
  let balance = 0;
  return [...xs].sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt))
    .map((s) => ({ date: s.date, balance: (balance += signedSaving(s)), entry: s }));
}
/** Net contributions this month. An opening balance is not a contribution. */
export const savedInMonth = (xs: Saving[], month = monthOf(today())) =>
  sum(xs.filter((s) => monthOf(s.date) === month && s.kind !== 'Opening balance'), signedSaving);

/** Months to close the gap at a steady rate. Null when the rate never gets there. */
export function projectCompletion(remaining: number, monthlyCents: number, now = today()) {
  if (remaining <= 0) return { months: 0, date: now };
  if (monthlyCents <= 0) return null;
  const months = Math.ceil(remaining / monthlyCents);
  return months > 1200 ? null : { months, date: addMonths(now, months) };
}

export function scenarios(v: Vehicle, balance: number) {
  const remaining = Math.max(0, v.targetCents - balance);
  return v.incomeScenarios.map((s) => {
    const personal = percentOf(s.incomeCents, s.savePercent);
    const monthly = personal + v.monthlyFamilyCents;
    return { ...s, monthly, result: projectCompletion(remaining, monthly) };
  });
}

/** The steps on the road: the person's own, or a spread that fits the target. The target itself is always the last. */
export function roadSteps(v: Pick<Vehicle, 'targetCents' | 'milestones'>): number[] {
  const t = v.targetCents;
  const own = v.milestones.filter((m) => !t || m < t);
  const auto = t ? [0.01, 0.05, 0.1, 0.25, 0.5, 0.75].map((k) => tidy(t * k)).filter((m) => m > 0 && m < t) : SAVINGS_MILESTONES.slice(0, 6);
  return [...new Set([...(own.length ? own : auto), ...(t ? [t] : [])])].sort((a, b) => a - b);
}
/** Rounds to a figure someone would choose, such as $500 or $12,500. */
function tidy(c: number) { const d = c / 100; if (d < 10) return 0; const k = 10 ** Math.floor(Math.log10(d)) / 4; return Math.round(d / k) * k * 100; }
/** Net contributions in each month that had any, oldest first. An opening balance is not a contribution. */
export function savedByMonth(xs: Saving[]) {
  const m = new Map<string, { month: string; personal: number; family: number; total: number }>();
  for (const s of xs) { if (s.kind === 'Opening balance') continue; const k = monthOf(s.date), r = m.get(k) ?? { month: k, personal: 0, family: 0, total: 0 }; r.total += signedSaving(s); if (s.kind === 'Family contribution') r.family += s.amountCents; else r.personal += signedSaving(s); m.set(k, r); }
  return [...m.values()].sort((a, b) => a.month.localeCompare(b.month));
}
