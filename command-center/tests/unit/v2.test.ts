import { describe, expect, it } from 'vitest';
import { validateData, newerThan, serializeBusiness } from '@/data/backup';
import { make, type Data } from '@/domain/schema';
import { monthFigures, projectProfitability, revenueByMethod } from '@/domain/finance';
import { monthGrid, personalBests, recorded, spaceTitle } from '@/domain/personal';
import { connectsPlan, planMoney, projectsNeeded } from '@/domain/plan';
import { applyTemplate, PROJECT_TEMPLATES } from '@/domain/projectTemplates';
import { roadSteps, savedByMonth } from '@/domain/savings';
import { full } from '../e2e/demo.mjs';

const data = (): Data => { const v = validateData(full(new Date('2026-06-15T09:00:00Z')).data as never); expect(v.errors).toEqual([]); return v.data!; };
describe('planning arithmetic', () => {
  it('takes fees and expenses off, and never saves from a loss', () => {
    expect(planMoney({ projects: 3, averageCents: 30000, feePercent: 10, expensesCents: 5000, months: 6, savePercent: 20 })).toMatchObject({ revenue: 90000, fees: 9000, profit: 76000, save: 15200, totalProfit: 456000 });
    expect(planMoney({ projects: 0, averageCents: 30000, feePercent: 0, expensesCents: 5000, months: 2, savePercent: 50 })).toMatchObject({ profit: -5000, save: 0, totalSave: 0 });
  });
  it('rounds the number of projects up, and says when it is impossible', () => {
    expect(projectsNeeded(100000, { averageCents: 30000, feePercent: 0, expensesCents: 5000 })).toBe(4);
    expect(projectsNeeded(100000, { averageCents: 0, feePercent: 0, expensesCents: 0 })).toBeNull();
  });
  it('estimates one Upwork proposal from typed figures', () => expect(connectsPlan({ connects: 16, priceEachCents: 15, proposedCents: 30000, feePercent: 10, expensesCents: 2000 })).toEqual({ cost: 240, fee: 3000, net: 24760 }));
});
describe('finance breakdowns', () => {
  it('splits the same revenue by method and by month without losing or repeating any', () => {
    const d = data(), all = { from: '', to: '' }, total = 119000;
    expect(revenueByMethod(d, all).reduce((n, x) => n + x.value, 0)).toBe(total);
    const months = [...new Set(d.transactions.map((t) => t.date.slice(0, 7)))];
    expect(months.reduce((n, m) => n + monthFigures(d, m).revenueCents, 0)).toBe(total);
    for (const p of projectProfitability(d, all)) expect(p.profit).toBe(p.revenue - p.costs);
  });
});
describe('project templates', () => {
  it('ticks nothing, keeps what is there, and adds nothing twice', () => {
    const p = { ...make('projects', { name: 'X', status: 'Discovery' }), deliverables: [{ id: 'a', title: 'homepage', done: true }] };
    const t = PROJECT_TEMPLATES.find((x) => x.name === 'Business Website')!, one = applyTemplate(p, t, []), two = applyTemplate(one.project, t, one.tasks);
    expect(one.project.deliverables.filter((x) => x.title.toLowerCase() === 'homepage')).toEqual(p.deliverables);
    expect([...one.project.milestones, ...one.project.deliveryChecklist].some((x) => x.done)).toBe(false); expect(one.tasks.every((x) => x.status === 'To do')).toBe(true);
    expect(two.project).toEqual(one.project); expect(two.tasks).toEqual([]); expect([one.project.status, one.project.progress, one.project.agreedCents]).toEqual(['Discovery', 0, 0]);
  });
  it('covers the four kinds of work with every standard step', () => { expect(PROJECT_TEMPLATES.map((t) => t.name)).toEqual(['Landing Page', 'Business Website', 'Product Catalog', 'E-commerce Website']); for (const t of PROJECT_TEMPLATES) for (const s of ['Discovery', 'Design', 'Development', 'Testing', 'Client Review', 'Revisions', 'Delivery']) expect(t.tasks.some((x) => x.startsWith(s))).toBe(true); });
});
describe('the road to the vehicle', () => {
  it('always ends at the target, in order, whatever the target is', () => {
    for (const t of [100, 5000, 99900, 1234567, 3500000, 9999999]) { const s = roadSteps({ targetCents: t, milestones: [] }); expect(s.at(-1)).toBe(t); expect([...s].sort((a, b) => a - b)).toEqual(s); expect(new Set(s).size).toBe(s.length); expect(s.every((x) => Number.isInteger(x) && x > 0)).toBe(true); }
    expect(roadSteps({ targetCents: 100000, milestones: [50000, 20000, 500000] })).toEqual([20000, 50000, 100000]);
  });
  it('leaves opening balances out of monthly contributions', () => {
    const s = (kind: string, date: string, amountCents: number) => make('savings', { kind, date, amountCents } as never);
    expect(savedByMonth([s('Opening balance', '2026-01-01', 90000), s('Family contribution', '2026-01-05', 1000), s('Personal contribution', '2026-01-09', 2000), s('Withdrawal', '2026-02-01', 500)])).toEqual([{ month: '2026-01', personal: 2000, family: 1000, total: 3000 }, { month: '2026-02', personal: -500, family: 0, total: -500 }]);
  });
});
describe('personal space', () => {
  it('finds the best finished set, and ignores planned workouts', () => {
    const w = (status: string, reps: number, weightKg: number) => make('workouts', { date: '2026-06-01', name: 'A', status, exercises: [{ id: 'e', name: 'Squat ', sets: [{ id: 's', reps, weightKg }] }] } as never);
    expect(personalBests([w('Done', 5, 100), w('Done', 8, 100), w('Planned', 1, 300)])).toEqual([{ name: 'Squat', weightKg: 100, reps: 8, date: '2026-06-01' }]);
  });
  it('counts only what was written, and lays out every day of a month once', () => {
    expect(recorded({ days: [], study: [], workouts: [] }, '2026-06-01', '2026-06-30')).toMatchObject({ pages: 0, sleep: null });
    for (const m of ['2026-02', '2026-06', '2027-01']) { const xs = monthGrid(m).flat().filter(Boolean); expect(xs.length).toBe(new Date(Date.UTC(+m.slice(0, 4), +m.slice(5), 0)).getUTCDate()); expect(new Set(xs).size).toBe(xs.length); }
  });
  it('takes its title from the founder, unless one is chosen', () => { const s = data().settings[0]; expect(spaceTitle(s)).toBe('SAMPLE — PROJECT 2027'); expect(spaceTitle({ ...s, founder: '' })).toBe('MY — PROJECT 2027'); expect(spaceTitle({ ...s, personal: { ...s.personal, title: 'Mine' } })).toBe('Mine'); });
  it('is absent from a business export', () => { const out = JSON.parse(serializeBusiness(data())).data; for (const k of ['days', 'subjects', 'study', 'workouts', 'savings', 'plans', 'reviews']) expect(out[k]).toBeUndefined(); expect(out.settings[0].personal).toBeUndefined(); expect(out.settings[0].vehicle).toBeUndefined(); });
});
it('counts records newer than a backup, so it cannot quietly replace them', () => { const d = data(); expect(newerThan('2099-01-01T00:00:00.000Z', d)).toBe(0); expect(newerThan('2000-01-01T00:00:00.000Z', d)).toBeGreaterThan(20); });
