import type { Data, Goal } from './schema';
import { monthly, receivedFor, totals } from './finance';
import { inRange, monthsBetween, today } from './dates';

export const isMoneyGoal = (g: Pick<Goal, 'metric'>) => g.metric !== 'Manual quantity';
export const isAutomatic = (g: Pick<Goal, 'metric'>) => !g.metric.startsWith('Manual');

export function goalProgress(g: Goal, d: Data) {
  const from = g.startDate, to = g.deadline;
  let current = 0;
  if (g.metric === 'Revenue in period') current = totals(d.transactions, { from, to }).revenue;
  else if (g.metric === 'Best month revenue') {
    const dates = d.transactions.map((t) => t.date).sort();
    const a = from || dates[0], b = to || dates.at(-1);
    if (a && b && monthsBetween(a, b).length) current = Math.max(0, ...monthly(d.transactions, a, b).map((m) => m.revenue));
  } else if (g.metric === 'Largest confirmed project') {
    current = Math.max(0, ...d.projects.filter((p) => p.agreement === 'Confirmed').map((p) => p.agreedCents));
  } else if (g.metric === 'International client revenue') {
    const home = (d.settings[0]?.homeCountry ?? '').trim().toLowerCase();
    const abroad = d.clients.filter((c) => c.country.trim() && c.country.trim().toLowerCase() !== home);
    const tx = d.transactions.filter((t) => (!from && !to) || inRange(t.date, from, to));
    current = home ? Math.max(0, ...abroad.map((c) => receivedFor(tx, 'clientId', c.id))) : 0;
  } else current = [...g.history].sort((a, b) => a.date.localeCompare(b.date)).at(-1)?.value ?? 0;
  const pct = Math.max(0, Math.min(100, (current / g.target) * 100));
  return { current, pct, reached: current >= g.target, remaining: Math.max(0, g.target - current) };
}

/** The annual target whose period covers today, else the next one to start. */
export function annualGoal(d: Data, now = today()): Goal | undefined {
  const xs = d.goals.filter((g) => g.isAnnualTarget && g.status !== 'Abandoned').sort((a, b) => a.startDate.localeCompare(b.startDate));
  return xs.find((g) => inRange(now, g.startDate, g.deadline)) ?? xs.find((g) => g.startDate > now) ?? xs.at(-1);
}
