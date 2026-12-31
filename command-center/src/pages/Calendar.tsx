import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useData } from '@/data/store';
import { addDays, addMonths, endOfMonth, fmtDayShort, fmtLong, fmtMonth, fmtWeekday, monthOf, startOfMonth, startOfWeek, today } from '@/domain/dates';
import { calendarItems, type CalItem } from '@/domain/work';
import { openForm } from '@/ui/state';
import { Button, Card, Empty, FilterSelect, IconButton, Menu, Spacer, Tabs, Toolbar, cx, useIsMobile } from '@/ui/kit';

const KINDS = ['Task', 'Event', 'Deadline', 'Milestone', 'Invoice due', 'Follow-up', 'Deal close'];
const dot: Record<string, string> = { Task: 'bg-mute', Event: 'bg-(--c2)', Deadline: 'bg-bad', Milestone: 'bg-gold', 'Invoice due': 'bg-warn', 'Follow-up': 'bg-ok', 'Deal close': 'bg-gold' };

export default function Calendar() {
  const d = useData();
  const go = useNavigate();
  const now = today();
  const mobile = useIsMobile();
  const [view, setView] = useState<'month' | 'week' | 'agenda'>('month');
  const [at, setAt] = useState(now), [sel, setSel] = useState(now), [kind, setKind] = useState('');
  const by = useMemo(() => { const m = new Map<string, CalItem[]>(); for (const i of calendarItems(d)) if (!kind || i.kind === kind) m.set(i.date, [...(m.get(i.date) ?? []), i]); return m; }, [d, kind]);
  const open = (i: CalItem) => { if (i.kind === 'Task') openForm('tasks', { id: i.recordId }); else if (i.kind === 'Event') openForm('events', { id: i.recordId }); else go(i.to); };
  const step = (n: number) => { const x = view === 'week' ? addDays(at, 7 * n) : addMonths(startOfMonth(at), n); setAt(x); setSel(monthOf(x) === monthOf(now) && view === 'month' ? now : x); };
  const start = startOfWeek(startOfMonth(at));
  const days: string[] = [];
  for (let x = start; x <= endOfMonth(at) || days.length % 7; x = addDays(x, 1)) days.push(x);
  const week = Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(at), i));
  const agenda = [...by.entries()].filter(([x]) => x >= startOfMonth(at) && x <= endOfMonth(at)).sort(([a], [b]) => a.localeCompare(b));
  const Line = ({ i }: { i: CalItem }) => <button type="button" onClick={() => open(i)} className="flex min-h-10 w-full items-center gap-3 px-4 py-1.5 text-left hover:bg-raise focus-visible:-outline-offset-2 max-md:min-h-12"><span className={cx('size-2 shrink-0 rounded-full', dot[i.kind])} aria-hidden /><span className={cx('min-w-0 flex-1 truncate', i.done && 'text-mute line-through')}>{i.time && <span className="num mr-2 text-mute">{i.time}</span>}{i.title}</span><span className="shrink-0 text-[13px] text-mute">{i.kind}</span></button>;
  const DayCard = ({ day }: { day: string }) => <Card flush title={fmtLong(day)} action={<Menu trigger={<Button size="sm" icon={Plus}>Add</Button>} items={[{ label: 'Task', onSelect: () => openForm('tasks', { defaults: { dueDate: day } }) }, { label: 'Event', onSelect: () => openForm('events', { defaults: { date: day } }) }]} />}>{by.get(day)?.length ? <div className="border-t pb-1">{by.get(day)!.map((i) => <Line key={i.id} i={i} />)}</div> : <Empty compact title="Nothing scheduled" />}</Card>;
  return (
    <div>
      <Toolbar>
        <IconButton label="Previous" icon={ChevronLeft} className="border border-line-2" onClick={() => step(-1)} /><IconButton label="Next" icon={ChevronRight} className="border border-line-2" onClick={() => step(1)} />
        <Button onClick={() => { setAt(now); setSel(now); }}>Today</Button>
        <h2 className="px-1 text-base" aria-live="polite">{view === 'week' ? `${fmtDayShort(week[0])} to ${fmtDayShort(week[6])}` : fmtMonth(at)}</h2><Spacer />
        <FilterSelect label="Show" all="Everything" value={kind} onChange={setKind} options={KINDS} />
        <Tabs label="View" value={view} onChange={setView} options={[{ id: 'month', label: 'Month' }, { id: 'week', label: 'Week' }, { id: 'agenda', label: 'Agenda' }]} />
        <Button variant="primary" icon={Plus} onClick={() => openForm('events', { defaults: { date: sel } })}>Add event</Button>
      </Toolbar>
      {view === 'month' && <div className="grid items-start gap-4 xl:grid-cols-[1fr_320px]">
        <div className="overflow-hidden rounded-lg border bg-line">
          <div className="grid grid-cols-7 gap-px border-b bg-card text-center text-[13px] text-mute">{days.slice(0, 7).map((x) => <div key={x} className="py-2">{fmtWeekday(x)}</div>)}</div>
          <div className="grid grid-cols-7 gap-px">{days.map((day) => {
            const xs = by.get(day) ?? [], out = monthOf(day) !== monthOf(at);
            return <button key={day} type="button" onClick={() => setSel(day)} aria-pressed={sel === day} aria-label={`${fmtLong(day)}, ${xs.length} item${xs.length === 1 ? '' : 's'}`} className={cx('flex min-h-14 flex-col items-stretch gap-1 bg-card p-1.5 text-left align-top transition-colors hover:bg-raise focus-visible:-outline-offset-2 md:min-h-26', out && 'opacity-45', sel === day && '!bg-raise')}>
              <span className={cx('num grid size-6 place-items-center rounded-full text-[13px]', day === now && 'bg-gold font-semibold text-on-gold')}>{+day.slice(8)}</span>
              {mobile ? <span className="flex flex-wrap gap-0.5 pl-1">{xs.slice(0, 4).map((i) => <span key={i.id} className={cx('size-1.5 rounded-full', dot[i.kind])} />)}</span>
                : <>{xs.slice(0, 3).map((i) => <span key={i.id} className="flex items-center gap-1.5 text-[13px]"><span className={cx('size-1.5 shrink-0 rounded-full', dot[i.kind])} /><span className={cx('truncate', i.done && 'text-mute line-through')}>{i.title}</span></span>)}{xs.length > 3 && <span className="text-[13px] text-mute">{xs.length - 3} more</span>}</>}
            </button>;
          })}</div>
        </div>
        <DayCard day={sel} />
      </div>}
      {view === 'week' && <div className="grid gap-3 lg:grid-cols-2">{week.map((x) => <DayCard key={x} day={x} />)}</div>}
      {view === 'agenda' && (agenda.length ? <div className="space-y-3">{agenda.map(([x]) => <DayCard key={x} day={x} />)}</div> : <div className="rounded-2xl border bg-card shadow-(--lift)"><Empty title={`Nothing in ${fmtMonth(at)}`} body="Tasks, deadlines, follow-ups and invoice due dates appear here on their own." /></div>)}
    </div>
  );
}
