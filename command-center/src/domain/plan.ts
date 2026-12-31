/** What-if arithmetic. Takes only what was typed in, and nothing here is ever stored as money. */
import { percentOf } from './money';

export interface PlanInput { projects: number; averageCents: number; feePercent: number; expensesCents: number; months: number; savePercent: number }
export function planMoney(p: PlanInput) {
  const revenue = Math.round(p.projects * p.averageCents), fees = percentOf(revenue, p.feePercent), profit = revenue - fees - p.expensesCents;
  const save = profit > 0 ? percentOf(profit, p.savePercent) : 0;
  return { revenue, fees, profit, save, totalRevenue: revenue * p.months, totalProfit: profit * p.months, totalSave: save * p.months };
}
/** How many average projects a month it takes to reach a profit. Null when each project earns nothing. */
export function projectsNeeded(targetCents: number, p: Pick<PlanInput, 'averageCents' | 'feePercent' | 'expensesCents'>) {
  const each = p.averageCents - percentOf(p.averageCents, p.feePercent);
  return each > 0 ? Math.max(0, Math.ceil((targetCents + p.expensesCents) / each)) : null;
}
export interface ConnectsInput { connects: number; priceEachCents: number; proposedCents: number; feePercent: number; expensesCents: number }
/** An estimate for one Upwork proposal, from the person's own figures. */
export function connectsPlan(c: ConnectsInput) {
  const cost = Math.round(c.connects * c.priceEachCents), fee = percentOf(c.proposedCents, c.feePercent);
  return { cost, fee, net: c.proposedCents - fee - c.expensesCents - cost };
}
