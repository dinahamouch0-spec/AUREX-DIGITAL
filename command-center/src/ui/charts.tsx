import { useState, type ReactNode } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BarChart3, Table2 } from 'lucide-react';
import { Card, Empty, IconButton } from './kit';
import { fmtCompact, fmtMoney, isMasked } from '@/domain/money';
import { fmtDay, fmtDayShort, fmtMonth, fmtMonthShort } from '@/domain/dates';

/** Every chart offers its numbers as a table, and an honest empty state. */
export function ChartCard({ title, sub, head, rows, empty, children, className }: { title: string; sub?: string; head: string[]; rows: (string | number)[][]; empty: string; children: ReactNode; className?: string }) {
  const [table, setTable] = useState(false);
  return (
    <Card title={title} sub={sub} className={className} action={rows.length > 0 && <IconButton label={table ? `Show ${title} as a chart` : `Show ${title} as a table`} icon={table ? BarChart3 : Table2} onClick={() => setTable(!table)} />}>
      {!rows.length ? <Empty compact icon={BarChart3} title="Nothing to chart yet" body={empty} /> : table ? (
        <div className="max-h-72 overflow-auto"><table className="w-full text-[13px]"><thead><tr className="text-mute">{head.map((h, i) => <th key={h} className={`py-1.5 font-medium ${i ? 'text-right' : 'text-left'}`}>{h}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i} className="border-t">{r.map((c, j) => <td key={j} className={`num py-1.5 ${j ? 'text-right' : ''}`}>{c}</td>)}</tr>)}</tbody></table></div>
      ) : children}
    </Card>
  );
}
const axis = { tick: { fill: 'var(--mute)', fontSize: 12 }, axisLine: false, tickLine: false } as const;

function Tip({ active, payload, label, names, title }: { active?: boolean; payload?: readonly { dataKey?: unknown; value?: unknown; color?: string; fill?: string }[]; label?: unknown; names: Record<string, string>; title: (l: string) => string }) {
  if (!active || !payload?.length) return null;
  return <div className="rounded-md border border-line-2 bg-panel px-3 py-2 text-[13px] shadow-(--shadow)"><p className="mb-1 text-mute">{title(String(label))}</p>{payload.map((p) => <p key={String(p.dataKey)} className="num flex items-center gap-2"><span className="size-2 rounded-[2px]" style={{ background: `var(${p.dataKey === 'expenses' ? '--c2' : '--c1'})` }} /><strong className="font-semibold">{fmtMoney(Number(p.value))}</strong><span className="text-mute">{names[String(p.dataKey)]}</span></p>)}</div>;
}
interface Month { month: string; revenue: number; expenses: number; profit: number }
export function MoneyBars({ rows, both, height = 230, days }: { rows: Month[]; both?: boolean; height?: number; /** Each row is a day, not a month. */ days?: boolean }) {
  const names = { revenue: 'Received', expenses: 'Expenses' };
  return (
    <div>
      {both && <ul className="mb-2 flex gap-4 text-[13px] text-mute">{([['--c1', 'Received'], ['--c2', 'Expenses']] as const).map(([c, l]) => <li key={l} className="flex items-center gap-1.5"><span className="size-2.5 rounded-[2px]" style={{ background: `var(${c})` }} />{l}</li>)}</ul>}
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={rows} margin={{ top: 8, right: 4, left: 0, bottom: 0 }} barGap={2} accessibilityLayer>
          <CartesianGrid vertical={false} stroke="var(--line)" />
          <XAxis dataKey="month" tickFormatter={days ? fmtDayShort : fmtMonthShort} {...axis} minTickGap={14} />
          <YAxis tickFormatter={(v: number) => (isMasked() ? '' : fmtCompact(v))} width={52} {...axis} />
          <Tooltip cursor={{ fill: 'var(--raise)' }} content={(p) => <Tip {...p} names={names} title={days ? fmtDay : fmtMonth} />} />
          <ReferenceLine y={0} stroke="var(--line-2)" />
          <Bar dataKey="revenue" fill="var(--c1)" radius={[4, 4, 0, 0]} maxBarSize={22} isAnimationActive={false} />
          {both && <Bar dataKey="expenses" fill="var(--c2)" radius={[4, 4, 0, 0]} maxBarSize={22} isAnimationActive={false} />}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
/** Profit above or below zero. */
export function ProfitBars({ rows, height = 200 }: { rows: Month[]; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={rows} margin={{ top: 8, right: 4, left: 0, bottom: 0 }} accessibilityLayer>
        <CartesianGrid vertical={false} stroke="var(--line)" />
        <XAxis dataKey="month" tickFormatter={fmtMonthShort} {...axis} minTickGap={14} />
        <YAxis tickFormatter={(v: number) => (isMasked() ? '' : fmtCompact(v))} width={52} {...axis} />
        <Tooltip cursor={{ fill: 'var(--raise)' }} content={(p) => <Tip {...p} names={{ profit: 'Net profit' }} title={fmtMonth} />} />
        <ReferenceLine y={0} stroke="var(--line-2)" />
        <Bar dataKey="profit" radius={[4, 4, 0, 0]} maxBarSize={22} isAnimationActive={false} fill="var(--c1)" />
      </BarChart>
    </ResponsiveContainer>
  );
}
export function BalanceArea({ rows, name, height = 230 }: { rows: { date: string; balance: number }[]; name: string; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={rows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} accessibilityLayer>
        <CartesianGrid vertical={false} stroke="var(--line)" />
        <XAxis dataKey="date" tickFormatter={(d) => fmtDay(d).slice(0, -5)} {...axis} minTickGap={28} />
        <YAxis tickFormatter={(v: number) => (isMasked() ? '' : fmtCompact(v))} width={52} {...axis} />
        <Tooltip cursor={{ stroke: 'var(--line-2)' }} content={(p) => <Tip {...p} names={{ balance: name }} title={fmtDay} />} />
        <Area dataKey="balance" type="stepAfter" stroke="var(--c1)" strokeWidth={2} fill="var(--c1)" fillOpacity={0.12} isAnimationActive={false} dot={{ r: 4, fill: 'var(--c1)', stroke: 'var(--card)', strokeWidth: 2 }} />
      </AreaChart>
    </ResponsiveContainer>
  );
}
/** Ranked bars with their values written out, so no axis is needed. */
export function Bars({ rows, format = fmtMoney }: { rows: { key: string; label: string; value: number; note?: string }[]; format?: (n: number) => string }) {
  const max = Math.max(1, ...rows.map((r) => Math.abs(r.value)));
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => (
        <li key={r.key}>
          <div className="mb-1 flex justify-between gap-3 text-[13px]"><span className="truncate">{r.label}</span><span className="num shrink-0">{format(r.value)}{r.note && <span className="text-mute"> {r.note}</span>}</span></div>
          <div className="h-2 rounded-r bg-raise"><div className="h-full rounded-r transition-[width] duration-500" style={{ width: `${(Math.abs(r.value) / max) * 100}%`, background: r.value < 0 ? 'var(--bad)' : 'var(--c1)' }} /></div>
        </li>
      ))}
    </ul>
  );
}
export const topSlices = <T extends { key: string; label: string; value: number }>(xs: T[], n = 6) =>
  xs.length <= n ? xs : [...xs.slice(0, n - 1), { key: '_rest', label: `Other (${xs.length - n + 1})`, value: xs.slice(n - 1).reduce((a, x) => a + x.value, 0) }];
