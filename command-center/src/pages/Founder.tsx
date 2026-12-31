import { useState } from 'react';
import { Check, Plus, Target } from 'lucide-react';
import { useData } from '@/data/store';
import { patch, save } from '@/data/actions';
import { act } from '@/lib/files';
import { openForm } from '@/ui/state';
import { Button, Card, Empty, Row, cx } from '@/ui/kit';
import { addDays, fmtLong, today } from '@/domain/dates';
import { byUrgency, calendarItems, followUps, suggestPriorities } from '@/domain/work';
import type { Review } from '@/domain/schema';
import { Due, TaskList, TaskRow } from './shared';

export default function Founder() {
  const d = useData();
  const now = today();
  const review = d.reviews.find((r) => r.date === now);
  const [picking, setPicking] = useState(false);
  const write = (v: Partial<Review>, msg?: string) => act(() => (review ? patch('reviews', review, v) : save('reviews', { date: now, ...v })), msg);
  const ids = review?.priorityTaskIds.filter((id) => d.tasks.some((t) => t.id === id)) ?? [];
  const open = d.tasks.filter((t) => t.status !== 'Done').sort(byUrgency);
  const top = ids.length ? ids.map((id) => d.tasks.find((t) => t.id === id)!) : suggestPriorities(d.tasks);
  const soon = open.filter((t) => !t.dueDate || t.dueDate <= addDays(now, 7));
  const fu = followUps(d).filter((f) => f.date <= addDays(now, 3));
  const deadlines = calendarItems(d).filter((c) => !c.done && ['Deadline', 'Milestone', 'Invoice due', 'Deal close'].includes(c.kind) && c.date <= addDays(now, 14));
  const doneToday = d.tasks.filter((t) => t.completedAt === now);
  const log = d.activity.filter((a) => a.createdAt >= addDays(now, -1) && +new Date(a.createdAt) > Date.now() - 864e5).length;

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <p className="text-mute">{fmtLong(now)}</p>
      <Card title={<span className="text-lg">Three things that matter today</span>} sub={ids.length ? undefined : top.length ? 'Suggested. Choose your own to lock them in.' : undefined} flush action={open.length > 0 && <Button size="sm" icon={picking ? Check : Target} onClick={() => setPicking(!picking)}>{picking ? 'Done' : 'Choose'}</Button>}>
        {picking ? (
          <div className="border-t p-2"><p className="px-2 py-1 text-[13px] text-mute">{ids.length} of 3 chosen</p><ul>{open.map((t) => { const on = ids.includes(t.id); return <li key={t.id}><button type="button" aria-pressed={on} disabled={!on && ids.length >= 3} onClick={() => write({ priorityTaskIds: on ? ids.filter((x) => x !== t.id) : [...ids, t.id] })} className="flex min-h-11 w-full items-center gap-3 rounded-md px-2 text-left hover:bg-raise disabled:opacity-40"><span className={cx('grid size-5 place-items-center rounded border', on ? 'border-gold bg-gold text-on-gold' : 'border-line-2')}>{on && <Check size={14} aria-hidden />}</span><span className="min-w-0 flex-1 truncate">{t.title}</span><span className="text-[13px]"><Due date={t.dueDate} short /></span></button></li>; })}</ul></div>
        ) : top.length ? (
          <ol className="border-t">{top.map((t, i) => <li key={t.id} className="flex items-center border-t first:border-t-0"><span className="num w-12 shrink-0 text-center text-2xl font-semibold text-gold-ink" aria-hidden>{i + 1}</span><ul className="min-w-0 flex-1"><TaskRow task={t} /></ul></li>)}</ol>
        ) : <Empty compact title="No open tasks" body="Add what matters most, then choose up to three." action={<Button variant="primary" icon={Plus} onClick={() => openForm('tasks')}>Add task</Button>} />}
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Sales actions" sub="Tasks and follow-ups" flush action={<Button size="sm" icon={Plus} onClick={() => openForm('tasks', { defaults: { area: 'Sales' } })}>Add</Button>}>
          {fu.length > 0 && <ul className="border-t">{fu.map((f) => <Row key={f.kind + f.id} to={f.to} title={f.title} sub={f.sub} right={<Due date={f.date} short />} />)}</ul>}
          {(soon.some((t) => t.area === 'Sales') || !fu.length) && <TaskList tasks={soon.filter((t) => t.area === 'Sales')} empty="No sales actions this week" />}
        </Card>
        <Card title="Project tasks" flush action={<Button size="sm" icon={Plus} onClick={() => openForm('tasks', { defaults: { area: 'Project' } })}>Add</Button>}><TaskList tasks={soon.filter((t) => t.area === 'Project')} empty="No project tasks this week" /></Card>
        <Card title="Administrative tasks" flush action={<Button size="sm" icon={Plus} onClick={() => openForm('tasks')}>Add</Button>}><TaskList tasks={soon.filter((t) => t.area === 'Administrative' || t.area === 'Personal')} empty="No administrative tasks this week" /></Card>
        <Card title="Upcoming deadlines" sub="Next 14 days" flush>{deadlines.length ? <ul className="border-t">{deadlines.map((c) => <Row key={c.id} to={c.to} title={c.title} sub={c.kind} right={<Due date={c.date} short />} />)}</ul> : <Empty compact title="No deadlines in the next 14 days" />}</Card>
      </div>
      <DayReview key={review?.id ?? now} review={review} stats={`${doneToday.length} task${doneToday.length === 1 ? '' : 's'} completed today, ${log} change${log === 1 ? '' : 's'} recorded in the last 24 hours`} onSave={(v) => write(v, 'Review saved')} />
      <PastReviews reviews={d.reviews.filter((r) => r.date !== now && r.closed)} />
    </div>
  );
}
function DayReview({ review, stats, onSave }: { review?: Review; stats: string; onSave: (v: Partial<Review>) => void }) {
  const [v, set] = useState({ wins: review?.wins ?? '', blockers: review?.blockers ?? '', tomorrow: review?.tomorrow ?? '', energy: review?.energy ?? null as number | null });
  return (
    <Card title="End-of-day review" sub={stats}>
      <form className="grid gap-4 md:grid-cols-3" onSubmit={(e) => { e.preventDefault(); onSave({ ...v, closed: true }); }}>
        {([['wins', 'What moved forward'], ['blockers', 'What got in the way'], ['tomorrow', 'First thing tomorrow']] as const).map(([k, label]) => <label key={k} className="block text-[13px] font-medium">{label}<textarea dir="auto" rows={4} className="input mt-1 font-normal" value={v[k]} onChange={(e) => set({ ...v, [k]: e.target.value })} /></label>)}
        <fieldset className="flex flex-wrap items-center gap-1.5 md:col-span-2"><legend className="mb-1 text-[13px] font-medium">Energy, 1 low to 5 high</legend>{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" aria-pressed={v.energy === n} onClick={() => set({ ...v, energy: v.energy === n ? null : n })} className={cx('num size-10 rounded-md border max-md:size-11', v.energy === n ? 'border-gold bg-gold font-semibold text-on-gold' : 'border-line-2 text-mute hover:text-text')}>{n}</button>)}</fieldset>
        <div className="flex items-end justify-end"><Button type="submit" variant="primary">{review?.closed ? 'Update review' : 'Close the day'}</Button></div>
      </form>
    </Card>
  );
}
function PastReviews({ reviews }: { reviews: Review[] }) {
  if (!reviews.length) return null;
  return <Card title="Earlier reviews" flush><ul className="border-t">{[...reviews].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 14).map((r) => <li key={r.id} className="border-t first:border-t-0"><details><summary className="min-h-11 px-4 py-2.5 font-medium hover:bg-raise">{fmtLong(r.date)}{r.energy && <span className="text-mute">, energy {r.energy}</span>}</summary><dl className="grid gap-3 px-4 pb-4 text-[13.5px] md:grid-cols-3">{([['Moved forward', r.wins], ['In the way', r.blockers], ['Next', r.tomorrow]] as const).map(([k, t]) => <div key={k}><dt className="text-mute">{k}</dt><dd className="whitespace-pre-wrap break-words" dir="auto">{t || 'Nothing noted'}</dd></div>)}</dl></details></li>)}</ul></Card>;
}
