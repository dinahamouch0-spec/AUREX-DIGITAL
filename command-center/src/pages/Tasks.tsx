import { useMemo, useState } from 'react';
import { Archive, CalendarDays, Focus, ListTodo, Plus, Repeat, UserCheck } from 'lucide-react';
import { useData } from '@/data/store';
import { patch } from '@/data/actions';
import { PRIORITIES, TASK_AREAS } from '@/domain/constants';
import { addDays, endOfMonth, fmtDayShort, fmtWeekday, startOfWeek, today } from '@/domain/dates';
import { byUrgency, followUps } from '@/domain/work';
import type { Task } from '@/domain/schema';
import { act } from '@/lib/files';
import { openForm } from '@/ui/state';
import { Button, Card, Empty, FilterSelect, LinkButton, Row, SearchInput, Spacer, Tabs, Toolbar, cx } from '@/ui/kit';
import { Due, TaskList } from './shared';

type View = 'today' | 'week' | 'month' | 'recurring' | 'followups' | 'done';
export default function Tasks() {
  const d = useData();
  const now = today();
  const [view, setView] = useState<View>('today');
  const [q, setQ] = useState(''), [area, setArea] = useState(''), [priority, setPriority] = useState('');
  const list = useMemo(() => { const s = q.trim().toLowerCase(); return d.tasks.filter((t) => (!area || t.area === area) && (!priority || t.priority === priority) && (!s || t.title.toLowerCase().includes(s) || t.notes.toLowerCase().includes(s))).sort(byUrgency); }, [d.tasks, q, area, priority]);
  const open = list.filter((t) => t.status !== 'Done');
  const week = Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(now), i));
  const fu = followUps(d);
  const add = (dueDate = now) => openForm('tasks', { defaults: { dueDate } });
  const Group = ({ title, tasks, empty, always }: { title: string; tasks: Task[]; empty?: string; always?: boolean }) => tasks.length || always ? <Card title={title} sub={tasks.length ? `${tasks.length} task${tasks.length === 1 ? '' : 's'}` : undefined} flush><TaskList tasks={tasks} empty={empty ?? 'Nothing here'} /></Card> : null;

  return (
    <div>
      <Toolbar>
        <Tabs<View> label="Plan" value={view} onChange={setView} options={[{ id: 'today', label: 'Daily', icon: ListTodo }, { id: 'week', label: 'Weekly', icon: CalendarDays }, { id: 'month', label: 'Monthly', icon: CalendarDays }, { id: 'recurring', label: 'Recurring', icon: Repeat }, { id: 'followups', label: 'Follow-ups', icon: UserCheck }, { id: 'done', label: 'Completed', icon: Archive }]} />
        <Spacer /><LinkButton to="/founder" icon={Focus}>Founder Mode</LinkButton><Button variant="primary" icon={Plus} onClick={() => add()}>Add task</Button>
      </Toolbar>
      {view !== 'followups' && <Toolbar><SearchInput value={q} onChange={setQ} placeholder="Search tasks" /><FilterSelect label="Area" all="All areas" value={area} onChange={setArea} options={TASK_AREAS} /><FilterSelect label="Priority" all="All priorities" value={priority} onChange={setPriority} options={PRIORITIES} /></Toolbar>}
      <div className="space-y-4">
        {view === 'today' && <>
          <Group title="Overdue" tasks={open.filter((t) => t.dueDate && t.dueDate < now)} />
          <Group title="Today" always tasks={open.filter((t) => t.dueDate === now)} empty="Nothing due today" />
          <Group title="Next 7 days" tasks={open.filter((t) => t.dueDate > now && t.dueDate <= addDays(now, 7))} />
          <Group title="Later" tasks={open.filter((t) => t.dueDate > addDays(now, 7))} />
          <Group title="No date" tasks={open.filter((t) => !t.dueDate)} />
        </>}
        {view === 'week' && <>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">{week.map((day) => {
            const xs = list.filter((t) => t.dueDate === day);
            return <Card key={day} className={cx(day === now && '!border-gold')} title={<>{fmtWeekday(day)} <span className="font-normal text-mute">{fmtDayShort(day)}</span></>} flush action={<Button size="sm" variant="ghost" icon={Plus} aria-label={`Add task on ${fmtDayShort(day)}`} onClick={() => add(day)} />}>{xs.length ? <TaskList hideDate tasks={xs} empty="" /> : <p className="px-4 pb-4 text-[13px] text-mute">{day === now ? 'Nothing planned today' : 'Nothing planned'}</p>}</Card>;
          })}</div>
          {open.some((t) => !t.dueDate) && <Card title="Unplanned" sub="Give these a day this week" flush><ul>{open.filter((t) => !t.dueDate).map((t) => <li key={t.id} className="flex flex-wrap items-center gap-2 border-t px-4 py-2"><span className="min-w-40 flex-1 truncate">{t.title}</span><FilterSelect label={`Plan ${t.title}`} all="Choose a day" value="" onChange={(x) => { void act(() => patch('tasks', t, { dueDate: x }), 'Task planned'); }} options={week.filter((w) => w >= now).map((w) => ({ id: w, label: `${fmtWeekday(w)} ${fmtDayShort(w)}` }))} /></li>)}</ul></Card>}
        </>}
        {view === 'month' && (() => {
          const end = endOfMonth(now), weeks: [string, string][] = [];
          for (let a = startOfWeek(now); a <= end; a = addDays(a, 7)) weeks.push([a, addDays(a, 6)]);
          return <>{weeks.map(([a, b]) => <Group key={a} always title={`${fmtDayShort(a)} to ${fmtDayShort(b)}`} tasks={list.filter((t) => t.dueDate >= a && t.dueDate <= b)} empty="Nothing planned this week" />)}</>;
        })()}
        {view === 'recurring' && <Group always title="Recurring tasks" tasks={open.filter((t) => t.recurrence !== 'None')} empty="No recurring tasks. Set “Repeats” when you add a task." />}
        {view === 'done' && <Group always title="Completed" tasks={list.filter((t) => t.status === 'Done').sort((a, b) => b.completedAt.localeCompare(a.completedAt))} empty="Completed tasks are kept here" />}
        {view === 'followups' && <Card title="Follow-up queue" sub="Dates set on clients and open deals" flush>{fu.length ? <ul className="border-t">{fu.map((f) => <Row key={f.kind + f.id} to={f.to} title={f.title} sub={f.sub} right={<Due date={f.date} />} />)}</ul> : <Empty compact title="No follow-ups scheduled" body="Set a follow-up date on a client or a deal and it joins this queue." />}</Card>}
      </div>
    </div>
  );
}
