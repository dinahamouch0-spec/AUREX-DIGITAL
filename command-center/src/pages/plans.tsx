import { useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useData } from '@/data/store';
import { edit } from '@/data/actions';
import { newId, type Plan } from '@/domain/schema';
import { addDays, addMonths, endOfMonth, fmtDayShort, fmtMonth, startOfMonth, startOfWeek, today } from '@/domain/dates';
import { act } from '@/lib/files';
import { Button, Card, IconButton, Tabs, cx } from '@/ui/kit';
import { SavedText } from '@/ui/SavedText';

/** A week or month at a time: a focus, a few aims, and a look back. Business and personal plans are kept apart. */
export function PlanCard({ who, stats }: { who: 'work' | 'me'; stats?: (from: string, to: string) => string }) {
  const d = useData(), now = today();
  const [period, setPeriod] = useState<Plan['period']>('Week'), [at, setAt] = useState(now), [aim, setAim] = useState('');
  const start = period === 'Week' ? startOfWeek(at) : startOfMonth(at), end = period === 'Week' ? addDays(start, 6) : endOfMonth(start);
  const id = `plan_${who}_${period.toLowerCase()}_${start}`, p = d.plans.find((x) => x.id === id);
  const write = (f: (x: Plan) => Partial<Plan>) => act(() => edit('plans', id, { period, start }, f));
  const step = (n: number) => setAt(period === 'Week' ? addDays(start, 7 * n) : addMonths(start, n));
  const current = start === (period === 'Week' ? startOfWeek(now) : startOfMonth(now));
  return (
    <Card title={period === 'Week' ? 'Weekly plan' : 'Monthly plan'} sub={stats?.(start, end)} action={<Tabs label="Plan period" value={period} onChange={(x) => { setPeriod(x); setAt(now); }} options={[{ id: 'Week', label: 'Week' }, { id: 'Month', label: 'Month' }]} />}>
      <div className="mb-3 flex items-center justify-between"><IconButton label="Earlier" icon={ChevronLeft} onClick={() => step(-1)} /><p className="font-medium" aria-live="polite">{period === 'Week' ? `${fmtDayShort(start)} to ${fmtDayShort(end)}` : fmtMonth(start)}{current && <span className="font-normal text-mute">, now</span>}</p><IconButton label="Later" icon={ChevronRight} onClick={() => step(1)} /></div>
      <div key={id} className="space-y-4">
        <SavedText label="Focus" rows={2} value={p?.focus ?? ''} onSave={(focus) => write(() => ({ focus }))} />
        <div><p className="text-[13px] font-medium">Aims</p><ul>{p?.goals.map((g) => <li key={g.id} className="flex items-center gap-2 border-b"><label className="flex min-h-11 min-w-0 flex-1 items-center gap-3"><input type="checkbox" className="size-5 shrink-0 accent-(--gold)" checked={g.done} onChange={() => write((x) => ({ goals: x.goals.map((y) => (y.id === g.id ? { ...y, done: !g.done } : y)) }))} /><span dir="auto" className={cx('min-w-0 break-words', g.done && 'text-mute line-through')}>{g.title}</span></label><IconButton label={`Remove ${g.title}`} icon={X} size={14} onClick={() => write((x) => ({ goals: x.goals.filter((y) => y.id !== g.id) }))} /></li>)}</ul>
          <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); const title = aim.trim(); if (!title) return; setAim(''); void write((x) => ({ goals: [...x.goals, { id: newId('g'), title, done: false }] })); }}><input dir="auto" className="input" aria-label="New aim" placeholder="Add an aim" value={aim} onChange={(e) => setAim(e.target.value)} /><Button type="submit">Add</Button></form></div>
        <SavedText label="Looking back" value={p?.review ?? ''} onSave={(review) => write(() => ({ review }))} placeholder="What worked, and what to change" />
      </div>
    </Card>
  );
}
