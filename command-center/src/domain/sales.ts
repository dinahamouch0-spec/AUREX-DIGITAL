import type { Data, Deal } from './schema';
import { DEAL_STAGES, STAGE_PROBABILITY } from './constants';
import { ratio, sum } from './money';
import { addDays, dayIn, diffDays, inRange, today } from './dates';
import { followUps } from './work';
import { receivables, totals, type Range, ALL_TIME } from './finance';

export const isOpen = (d: Deal) => d.stage !== 'Won' && d.stage !== 'Lost';
/** Agreed value once there is one, otherwise the estimate. */
export const dealValue = (d: Deal) => d.agreedCents ?? d.estimatedCents;
export const probabilityOf = (d: Deal) => d.probability ?? STAGE_PROBABILITY[d.stage];
export const weightedValue = (d: Deal) => Math.round((dealValue(d) * probabilityOf(d)) / 100);

export function pipelineStats(deals: Deal[], r: Range = ALL_TIME) {
  const open = deals.filter(isOpen);
  const closed = deals.filter((d) => !isOpen(d) && (r === ALL_TIME || inRange(d.closedAt, r.from, r.to)));
  const won = closed.filter((d) => d.stage === 'Won');
  const lost = closed.filter((d) => d.stage === 'Lost');
  return {
    open: open.length, pipeline: sum(open, dealValue), weighted: sum(open, weightedValue),
    won: won.length, wonValue: sum(won, dealValue), lost: lost.length, lostValue: sum(lost, dealValue),
    conversion: ratio(won.length, closed.length),
    average: won.length ? Math.round(sum(won, dealValue) / won.length) : null,
  };
}

/**
 * Snapshot funnel: how many deals are at, or have passed, each step. Lost deals
 * are counted once at the top because the stage they were lost from is not stored.
 */
export function funnel(deals: Deal[]) {
  const steps = DEAL_STAGES.filter((s) => s !== 'Lost');
  return steps.map((label, i) => ({
    label,
    count: i === 0 ? deals.length : deals.filter((d) => d.stage !== 'Lost' && steps.indexOf(d.stage) >= i).length,
  }));
}

export const byStage = (deals: Deal[]) => DEAL_STAGES.map((stage) => {
  const xs = deals.filter((d) => d.stage === stage);
  return { stage, count: xs.length, value: sum(xs, dealValue) };
});

/** The four kinds of money that must never be confused with one another. */
export function moneyLadder(d: Data) {
  const { confirmed, conditional } = receivables(d);
  return {
    potential: sum(d.deals.filter(isOpen), dealValue),
    agreed: sum(d.projects.filter((p) => p.agreement === 'Confirmed'), (p) => p.agreedCents),
    outstanding: confirmed, conditional,
    received: totals(d.transactions).revenue,
  };
}

/** Days in the current stage. Deals from before version 2.0 are counted from when they were added, until they next move. */
export const daysInStage = (x: Deal, now = today()) => Math.max(0, diffDays(now, x.stageSince || dayIn(new Date(x.createdAt))));
export const STALE_AFTER = 14;
export const isStale = (x: Deal, now = today()) => isOpen(x) && daysInStage(x, now) >= STALE_AFTER;

export interface SalesAction { key: string; kind: 'deal' | 'client'; id: string; clientId: string; title: string; why: string; date: string; group: 'Due now' | 'Coming up' | 'Needs a next step' }
/** What selling needs today: promises that are due, then open deals nobody has planned a next step for. */
export function salesQueue(d: Data, now = today()): SalesAction[] {
  const planned = followUps(d);
  const out: SalesAction[] = planned.filter((f) => f.date <= addDays(now, 7)).map((f) => ({ key: f.kind + f.id, kind: f.kind, id: f.id, clientId: f.clientId, title: f.title, why: f.sub, date: f.date, group: f.date <= now ? 'Due now' : 'Coming up' }));
  const deals = d.deals.filter((x) => isOpen(x) && (!x.followUp || (isStale(x, now) && x.followUp > addDays(now, 7)))).sort((a, b) => dealValue(b) * probabilityOf(b) - dealValue(a) * probabilityOf(a));
  for (const x of deals) out.push({ key: 'n' + x.id, kind: 'deal', id: x.id, clientId: x.clientId, title: x.title, why: isStale(x, now) ? `${daysInStage(x, now)} days in ${x.stage}` : 'No follow-up date', date: '', group: 'Needs a next step' });
  return out;
}
