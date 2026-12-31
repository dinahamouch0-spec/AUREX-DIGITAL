/**
 * Personal savings. This module is deliberately blind to business data: it takes
 * only savings records, so revenue cannot leak into the balance.
 */
import type { Saving, Vehicle } from './schema';
import { addMonths, monthOf, today } from './dates';
import { percentOf, sum } from './money';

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
