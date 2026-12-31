import { Link } from 'react-router';
import { Circle, CircleCheck, Pencil } from 'lucide-react';
import type { Data, Task } from '@/domain/schema';
import { fmtDay, fmtDayShort, relative, today } from '@/domain/dates';
import { toggleTask } from '@/data/actions';
import { act } from '@/lib/files';
import { openForm } from '@/ui/state';
import { Badge, Empty, IconButton, cx } from '@/ui/kit';
import { useData } from '@/data/store';

/** Personal records stay out of business activity lists. */
export const PRIVATE = new Set<string>(['days', 'subjects', 'study', 'workouts']);
export const clientName = (d: Data, id: string) => d.clients.find((c) => c.id === id)?.name ?? '';
export const projectName = (d: Data, id: string) => d.projects.find((p) => p.id === id)?.name ?? '';
export const ClientLink = ({ d, id }: { d: Data; id: string }) => { const n = clientName(d, id); return n ? <Link to={`/clients/${id}`} className="underline-offset-4 hover:underline">{n}</Link> : <span className="text-mute">None</span>; };

/** A date that says when it is late. `done` turns the warning off. */
export function Due({ date, done, short }: { date: string; done?: boolean; short?: boolean }) {
  if (!date) return <span className="text-mute">No date</span>;
  const late = !done && date < today(), now = !done && date === today();
  return <span className={cx('whitespace-nowrap', late && 'text-bad', now && 'text-warn')} title={fmtDay(date)}>{(short ? fmtDayShort : fmtDay)(date)}{!done && <span className={late || now ? '' : 'text-mute'}>, {relative(date).toLowerCase()}</span>}</span>;
}

export function TaskRow({ task: t, hideDate }: { task: Task; hideDate?: boolean }) {
  const d = useData();
  const done = t.status === 'Done';
  const ctx = [projectName(d, t.projectId) || clientName(d, t.clientId), t.recurrence !== 'None' ? `Repeats ${t.recurrence.toLowerCase()}` : ''].filter(Boolean).join(', ');
  return (
    <li className="flex items-center gap-1 border-t px-2 py-1 first:border-t-0">
      <button type="button" role="checkbox" aria-checked={done} aria-label={`Complete ${t.title}`} onClick={() => act(() => toggleTask(t), done ? 'Task reopened' : t.recurrence !== 'None' ? 'Task completed, next one scheduled' : 'Task completed')} className={cx('grid size-9 shrink-0 place-items-center rounded-md hover:bg-raise max-md:size-11', done ? 'text-ok' : 'text-mute hover:text-gold-ink')}>{done ? <CircleCheck size={19} aria-hidden /> : <Circle size={19} aria-hidden />}</button>
      <button type="button" onClick={() => openForm('tasks', { id: t.id })} className="min-w-0 flex-1 py-1.5 text-left"><span className={cx('block truncate font-medium', done && 'text-mute line-through')}>{t.title}</span>{ctx && <span className="block truncate text-[13px] text-mute">{ctx}</span>}</button>
      <span className="flex shrink-0 flex-col items-end gap-0.5 pr-2 text-[13px] sm:flex-row sm:items-center sm:gap-4">{(t.priority === 'High' || t.priority === 'Urgent') && <Badge>{t.priority}</Badge>}{!hideDate && <Due date={t.dueDate} done={done} short />}</span>
    </li>
  );
}
export const TaskList = ({ tasks, empty, body, hideDate }: { tasks: Task[]; empty: string; body?: string; hideDate?: boolean }) =>
  tasks.length ? <ul className="py-1">{tasks.map((t) => <TaskRow key={t.id} task={t} hideDate={hideDate} />)}</ul> : <Empty compact title={empty} body={body} />;
export const EditIcon = ({ onClick, label }: { onClick: () => void; label: string }) => <IconButton label={label} icon={Pencil} size={15} onClick={onClick} />;
