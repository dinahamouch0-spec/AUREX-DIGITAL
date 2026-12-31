/** Day arithmetic on 'YYYY-MM-DD' strings. "Today" is always the business timezone's today. */
let tz = 'Asia/Beirut';
export const setTimezone = (t: string) => { tz = t; };

let clock: () => Date = () => new Date();
/** Tests only. */
export const setClock = (f: () => Date) => { clock = f; };

export function dayIn(date: Date, zone = tz): string {
  const p = new Intl.DateTimeFormat('en-US', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date);
  const g = (t: string) => p.find((x) => x.type === t)!.value;
  return `${g('year')}-${g('month')}-${g('day')}`;
}
export const today = () => dayIn(clock());

const utc = (d: string) => new Date(d + 'T00:00:00Z');
const iso = (d: Date) => d.toISOString().slice(0, 10);

export const addDays = (d: string, n: number) => { const x = utc(d); x.setUTCDate(x.getUTCDate() + n); return iso(x); };
export function addMonths(d: string, n: number) {
  const [y, m, dd] = d.split('-').map(Number);
  const last = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate();
  return iso(new Date(Date.UTC(y, m - 1 + n, Math.min(dd, last))));
}
export const diffDays = (a: string, b: string) => Math.round((+utc(a) - +utc(b)) / 864e5);
export const monthOf = (d: string) => d.slice(0, 7);
export const startOfMonth = (d: string) => d.slice(0, 7) + '-01';
export const endOfMonth = (d: string) => addDays(addMonths(startOfMonth(d), 1), -1);
/** Weeks start on Monday. */
export const startOfWeek = (d: string) => addDays(d, -((utc(d).getUTCDay() + 6) % 7));

export function monthsBetween(from: string, to: string): string[] {
  const out: string[] = [];
  for (let d = startOfMonth(from); d <= to && out.length < 600; d = addMonths(d, 1)) out.push(monthOf(d));
  return out;
}
export const inRange = (d: string, from: string, to: string) => d !== '' && (!from || d >= from) && (!to || d <= to);

const f = (o: Intl.DateTimeFormatOptions) => (d: string) => (d ? new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...o }).format(utc(d.slice(0, 10))) : '—');
export const fmtDay = f({ day: 'numeric', month: 'short', year: 'numeric' });
export const fmtDayShort = f({ day: 'numeric', month: 'short' });
export const fmtLong = f({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
export const fmtWeekday = f({ weekday: 'short' });
export const fmtMonth = (m: string) => f({ month: 'long', year: 'numeric' })(m.slice(0, 7) + '-01');
export const fmtMonthShort = (m: string) => f({ month: 'short', year: '2-digit' })(m.slice(0, 7) + '-01');

export function relative(d: string, from = today()): string {
  if (!d) return '';
  const n = diffDays(d, from);
  if (n === 0) return 'Today';
  if (n === 1) return 'Tomorrow';
  if (n === -1) return 'Yesterday';
  return n > 0 ? `in ${n} days` : `${-n} days ago`;
}
export const fmtStamp = (s: string) => (s ? new Intl.DateTimeFormat('en-GB', { timeZone: tz, day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(s)) : '—');
