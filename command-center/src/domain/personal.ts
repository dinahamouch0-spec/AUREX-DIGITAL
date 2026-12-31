/** Personal space. Counts only what was ticked or typed, and never turns a blank into a judgement. */
import type { Day, Settings, Study, Workout } from './schema';
import { PRAYERS } from './constants';
import { addDays, diffDays, inRange, startOfWeek } from './dates';

export const dayId = (date: string) => `day_${date}`;
export const weekdayOf = (date: string) => diffDays(date, startOfWeek(date));
export const prayed = (d?: Day) => (d ? PRAYERS.filter((p) => d.prayers[p]).length : 0);

/** Best set for each exercise from finished workouts: the most weight, then the most reps at that weight. */
export function personalBests(xs: Workout[]) {
  const best = new Map<string, { name: string; weightKg: number; reps: number; date: string }>();
  for (const w of [...xs].filter((x) => x.status === 'Done').sort((a, b) => a.date.localeCompare(b.date))) for (const e of w.exercises) {
    const k = e.name.trim().toLowerCase(); if (!k) continue;
    for (const s of e.sets) { const b = best.get(k); if (s.reps > 0 && (!b || s.weightKg > b.weightKg || (s.weightKg === b.weightKg && s.reps > b.reps))) best.set(k, { name: e.name.trim(), weightKg: s.weightKg, reps: s.reps, date: w.date }); }
  }
  return [...best.values()].sort((a, b) => a.name.localeCompare(b.name));
}
export const volume = (w: Workout) => w.exercises.reduce((n, e) => n + e.sets.reduce((m, s) => m + s.reps * s.weightKg, 0), 0);
export const percentScore = (s: Pick<Study, 'score' | 'outOf'>) => (s.score != null && s.outOf ? (s.score / s.outOf) * 100 : null);
export const nextExams = (xs: Study[], now: string) => xs.filter((s) => s.kind === 'Exam' && !s.done && s.date >= now).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));

/** What was recorded in a period. Days without a page are simply not in it. */
export function recorded(d: { days: Day[]; study: Study[]; workouts: Workout[] }, from: string, to: string) {
  const days = d.days.filter((x) => inRange(x.date, from, to)), slept = days.filter((x) => x.sleepMinutes != null);
  return {
    pages: days.length, prayers: days.reduce((n, x) => n + prayed(x), 0), quran: days.filter((x) => x.quran).length, rest: days.filter((x) => x.rest).length,
    study: d.study.filter((x) => x.done && inRange(x.date, from, to)).length, workouts: d.workouts.filter((x) => x.status === 'Done' && inRange(x.date, from, to)).length,
    sleep: slept.length ? Math.round(slept.reduce((n, x) => n + x.sleepMinutes!, 0) / slept.length) : null,
  };
}
/** The weeks of a month as rows of seven dates, Monday first, with blanks outside the month. */
export function monthGrid(month: string): string[][] {
  const first = `${month}-01`, rows: string[][] = [];
  for (let d = startOfWeek(first); d.slice(0, 7) <= month; d = addDays(d, 7)) rows.push(Array.from({ length: 7 }, (_, i) => { const x = addDays(d, i); return x.slice(0, 7) === month ? x : ''; }));
  return rows;
}
export const fmtMinutes = (m: number) => `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`;
export const spaceTitle = (s: Settings) => s.personal.title || `${s.founder.trim().split(/\s+/)[0].toUpperCase() || 'MY'} — PROJECT 2027`;
