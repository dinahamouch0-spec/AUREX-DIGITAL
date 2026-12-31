import { useState } from 'react';
import { Check, Goal as GoalIcon, MoreHorizontal, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useData } from '@/data/store';
import { patch } from '@/data/actions';
import { GOAL_CATEGORIES } from '@/domain/constants';
import { goalProgress, isAutomatic, isMoneyGoal } from '@/domain/goals';
import { newId, type Goal } from '@/domain/schema';
import { fmtMoney, fmtPct, parseMoney } from '@/domain/money';
import { fmtDay, today } from '@/domain/dates';
import { act } from '@/lib/files';
import { openForm } from '@/ui/state';
import { confirmDelete } from '@/entities/dialogs';
import { Badge, Button, Card, Empty, FilterSelect, IconButton, Menu, Progress, Spacer, Tabs, Toolbar, cx } from '@/ui/kit';

export default function Goals() {
  const d = useData();
  const [cat, setCat] = useState(''), [view, setView] = useState<'current' | 'closed'>('current');
  const isClosed = (g: Goal) => g.status === 'Achieved' || g.status === 'Abandoned';
  const list = d.goals.filter((g) => isClosed(g) === (view === 'closed') && (!cat || g.category === cat)).sort((a, b) => Number(b.isAnnualTarget) - Number(a.isAnnualTarget) || (a.deadline || '9').localeCompare(b.deadline || '9'));
  return (
    <div>
      <Toolbar><Tabs label="Show" value={view} onChange={setView} options={[{ id: 'current', label: 'Current' }, { id: 'closed', label: 'Closed' }]} /><FilterSelect label="Category" all="All categories" value={cat} onChange={setCat} options={GOAL_CATEGORIES} /><Spacer /><Button variant="primary" icon={Plus} onClick={() => openForm('goals')}>Add goal</Button></Toolbar>
      {list.length ? <div className="grid items-start gap-4 md:grid-cols-2">{list.map((g) => <GoalCard key={g.id} g={g} />)}</div> : <div className="rounded-2xl border bg-card shadow-(--lift)"><Empty icon={GoalIcon} title={view === 'closed' ? 'No closed goals' : 'No goals here yet'} body={view === 'closed' ? undefined : 'Revenue goals follow your received payments. Others you update yourself.'} action={view === 'current' && <Button variant="primary" icon={Plus} onClick={() => openForm('goals')}>Add goal</Button>} /></div>}
    </div>
  );
}
function GoalCard({ g }: { g: Goal }) {
  const d = useData();
  const p = goalProgress(g, d);
  const money = isMoneyGoal(g), show = (n: number) => (money ? fmtMoney(n, { whole: true }) : String(n));
  const [val, setVal] = useState(''), [ms, setMs] = useState(''), [bad, setBad] = useState(false);
  const now = today();
  const state = p.reached ? 'Target reached' : g.startDate > now ? `Starts ${fmtDay(g.startDate)}` : g.deadline && g.deadline < now ? 'Deadline passed' : g.deadline ? `Until ${fmtDay(g.deadline)}` : 'No deadline';
  return (
    <Card title={<span dir="auto">{g.name}</span>} sub={`${g.category}. ${state}`} action={<Menu trigger={<IconButton label={`Actions for ${g.name}`} icon={MoreHorizontal} />} items={[{ label: 'Edit', icon: Pencil, onSelect: () => openForm('goals', { id: g.id }) }, { label: g.status === 'Achieved' ? 'Reopen' : 'Mark achieved', icon: Check, onSelect: () => { void act(() => patch('goals', g, { status: g.status === 'Achieved' ? 'Active' : 'Achieved' }, `Goal ${g.status === 'Achieved' ? 'reopened' : 'achieved'}: ${g.name}`), 'Goal updated'); } }, null, { label: 'Delete', icon: Trash2, danger: true, onSelect: () => confirmDelete('goals', g.id) }]} />}>
      <p className="num text-2xl font-semibold tracking-tight">{show(p.current)} <span className="text-base font-normal text-mute">of {show(g.target)}</span></p>
      <div className="my-3"><Progress value={p.pct} label={g.name} /></div>
      <p className="flex justify-between text-[13px] text-mute"><span>{isAutomatic(g) ? `Calculated: ${g.metric.toLowerCase()}` : 'Updated by you'}</span><span className="num">{fmtPct(p.pct, p.pct && p.pct < 10 ? 1 : 0)}</span></p>
      {!isAutomatic(g) && <form className="mt-3 flex gap-2" onSubmit={async (e) => { e.preventDefault(); const n = money ? parseMoney(val) : /^\d+$/.test(val.trim()) ? +val : null; if (n == null) { setBad(true); return; } if (await act(() => patch('goals', g, { history: [...g.history, { id: newId('h'), date: now, value: n, note: '' }] }, `${g.name}: progress ${show(n)}`), 'Progress recorded')) setVal(''); }}><input className="input num" inputMode="decimal" aria-label="New total" placeholder="New total so far" aria-invalid={bad || undefined} value={val} onChange={(e) => { setVal(e.target.value); setBad(false); }} /><Button type="submit" className="min-h-10">Update</Button></form>}
      <details className="mt-3 border-t pt-2"><summary className="py-1.5 text-[13px] text-mute">Milestones and history</summary>
        <ul className="mt-1">{g.milestones.map((m) => <li key={m.id} className="flex items-center gap-2"><label className={cx('flex min-h-9 min-w-0 flex-1 items-center gap-2.5', m.done && 'text-mute line-through')}><input type="checkbox" className="size-4 accent-(--gold)" checked={m.done} onChange={() => act(() => patch('goals', g, { milestones: g.milestones.map((x) => (x.id === m.id ? { ...x, done: !x.done } : x)) }))} /><span className="truncate">{m.title}</span></label><IconButton label={`Remove ${m.title}`} icon={X} size={14} onClick={() => act(() => patch('goals', g, { milestones: g.milestones.filter((x) => x.id !== m.id) }))} /></li>)}</ul>
        <form className="mt-1 flex gap-2" onSubmit={async (e) => { e.preventDefault(); if (ms.trim() && await act(() => patch('goals', g, { milestones: [...g.milestones, { id: newId('m'), title: ms.trim(), done: false }] }))) setMs(''); }}><input className="input" aria-label="New milestone" placeholder="Add a milestone" value={ms} onChange={(e) => setMs(e.target.value)} /><Button type="submit" className="min-h-10">Add</Button></form>
        {g.history.length > 0 && <ul className="mt-3 text-[13px]">{[...g.history].reverse().map((h) => <li key={h.id} className="num flex justify-between border-t py-1.5"><span className="text-mute">{fmtDay(h.date)}</span>{show(h.value)}</li>)}</ul>}
        {g.notes && <p className="mt-2 whitespace-pre-wrap text-[13.5px]" dir="auto">{g.notes}</p>}
      </details>
      {p.reached && g.status === 'Active' && <Badge tone="ok">Target reached</Badge>}
    </Card>
  );
}
