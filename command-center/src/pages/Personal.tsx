import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { BookOpen, ChevronLeft, ChevronRight, Dumbbell, GraduationCap, Moon, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useData, useSettings } from '@/data/store';
import { edit, patch, save } from '@/data/actions';
import { PRAYERS, WEEKDAYS } from '@/domain/constants';
import { addDays, addMonths, fmtDay, fmtDayShort, fmtLong, fmtMonth, monthOf, startOfWeek, today } from '@/domain/dates';
import { dayId, fmtMinutes, monthGrid, nextExams, percentScore, personalBests, prayed, recorded, spaceTitle, volume, weekdayOf } from '@/domain/personal';
import { newId, type Day, type Settings, type Study, type Workout } from '@/domain/schema';
import { byUrgency } from '@/domain/work';
import { act } from '@/lib/files';
import { openForm } from '@/ui/state';
import { confirmDelete } from '@/entities/dialogs';
import { Badge, Button, Card, Empty, IconButton, LinkButton, Modal, Row, Stats, Tabs, cx } from '@/ui/kit';
import { SavedText } from '@/ui/SavedText';
import { Due, TaskList } from './shared';
import { PlanCard } from './plans';

const NAMES = { fajr: 'Fajr', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha' } as const;
type View = 'today' | 'deen' | 'education' | 'physique' | 'review';
const Check = ({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) => <label className="flex min-h-12 cursor-pointer items-center gap-3 border-t first:border-t-0"><input type="checkbox" className="size-5.5 shrink-0 accent-(--gold)" checked={on} onChange={onClick} /><span dir="auto" className="min-w-0 break-words">{label}</span></label>;
const useDay = (date: string) => { const day = useData().days.find((x) => x.id === dayId(date)); return { day, write: (f: (r: Day) => Partial<Day>) => act(() => edit('days', dayId(date), { date }, f)) }; };

export default function Personal() {
  const s = useSettings(), me = s.personal, [params, setParams] = useSearchParams();
  if (!me.enabled) return <Card tone="quiet"><Empty icon={Moon} title="Your personal space is off" body="It keeps faith, study and training apart from the business. Nothing in it appears in invoices, reports or business exports." action={<Button variant="primary" onClick={() => act(() => patch('settings', s, { personal: { ...me, enabled: true } }), 'Personal space is on')}>Turn it on</Button>} /></Card>;
  const tabs = ([['today', 'Today', true], ['deen', 'Deen', me.deen], ['education', 'Education', me.education], ['physique', 'Physique', me.physique], ['review', 'Review', true]] as const).filter((t) => t[2]).map(([id, label]) => ({ id: id as View, label }));
  const view = tabs.find((t) => t.id === params.get('view'))?.id ?? 'today';
  return <div className="space-y-4">
    <header className="pb-1"><p className="text-[clamp(24px,7vw,36px)] font-semibold leading-tight tracking-[-0.025em] text-champagne">{spaceTitle(s)}</p><p className="mt-1 text-mute">Private to you, and never part of business exports or reports.</p></header>
    <Tabs label="Section" value={view} onChange={(v) => setParams(v === 'today' ? {} : { view: v }, { replace: true })} options={tabs} />
    {view === 'today' && <Today s={s} />}{view === 'deen' && <Deen />}{view === 'education' && <Education />}{view === 'physique' && <Physique s={s} />}{view === 'review' && <ReviewView s={s} />}
  </div>;
}

function Today({ s }: { s: Settings }) {
  const d = useData(), now = today(), me = s.personal, [date, setDate] = useState(now), { day, write } = useDay(date);
  const [managing, setManaging] = useState(false), exams = nextExams(d.study, now), study = d.study.filter((x) => x.kind !== 'Exam' && !x.done && x.date && x.date <= addDays(now, 2)).sort((a, b) => a.date.localeCompare(b.date));
  const chosen = d.reviews.find((r) => r.date === now)?.priorityTaskIds ?? [], tasks = d.tasks.filter((t) => t.status !== 'Done' && (chosen.includes(t.id) || t.area === 'Personal')).sort((a, b) => Number(chosen.includes(b.id)) - Number(chosen.includes(a.id)) || byUrgency(a, b)).slice(0, 6);
  const workouts = d.workouts.filter((w) => w.date === date), planned = me.week[weekdayOf(date)];
  return <>
    <div className="flex items-center justify-between rounded-2xl border bg-card px-1.5 py-1 shadow-(--lift)"><IconButton label="Day before" icon={ChevronLeft} onClick={() => setDate(addDays(date, -1))} /><p className="text-center font-medium" aria-live="polite">{fmtLong(date)}{date !== now && <button type="button" className="ml-2 min-h-8 text-[13px] text-gold-ink underline underline-offset-4" onClick={() => setDate(now)}>Go to today</button>}</p><IconButton label="Day after" icon={ChevronRight} disabled={date >= now} onClick={() => setDate(addDays(date, 1))} /></div>
    <div key={date} className="grid items-start gap-4 md:grid-cols-2">
      <Card title="Checklist" action={<Button size="sm" icon={Pencil} onClick={() => setManaging(true)}>Edit list</Button>}>
        {me.daily.length ? me.daily.map((x) => <Check key={x.id} label={x.title} on={!!day?.done.includes(x.id)} onClick={() => { const on = !day?.done.includes(x.id); void write((r) => ({ done: on ? [...new Set([...r.done, x.id])] : r.done.filter((y) => y !== x.id) })); }} />) : <Empty compact title="Your list is empty" body="Add the things you want to see each day. Skipping one is never counted against you." />}
      </Card>
      {me.deen && <Card title="Prayers" sub="Tick what you want to remember"><Prayers day={day} write={write} /></Card>}
      {me.physique && <Card title="Training" action={<Badge tone={day?.rest ? 'ok' : 'neutral'}>{day?.rest ? 'Rest day' : planned || 'Nothing planned'}</Badge>}>{workouts.length ? <ul>{workouts.map((w) => <li key={w.id} className="flex justify-between border-t py-2.5 first:border-t-0"><span dir="auto">{w.name}</span><Badge>{w.status}</Badge></li>)}</ul> : <p className="text-mute">{day?.rest ? 'Resting is part of training.' : 'No workout logged.'}</p>}<div className="mt-3 flex flex-wrap gap-2"><Button size="sm" aria-pressed={!!day?.rest} onClick={() => { const rest = !day?.rest; void write(() => ({ rest })); }}>{day?.rest ? 'Not a rest day' : 'Mark as rest day'}</Button><LinkButton size="sm" to="/personal?view=physique">Workouts</LinkButton></div></Card>}
      {me.education && <Card title="Study and exams" flush action={<Button size="sm" icon={Plus} onClick={() => openForm('study')}>Add</Button>}>{exams.length || study.length ? <ul className="border-t">{[...study, ...exams.slice(0, 3)].map((x) => <StudyRow key={x.id} x={x} />)}</ul> : <Empty compact title="Nothing due" />}</Card>}
      <Card title="Priorities" sub="From Founder Mode and your personal tasks" flush action={<Button size="sm" icon={Plus} onClick={() => openForm('tasks', { defaults: { area: 'Personal' } })}>Add</Button>}><TaskList tasks={tasks} empty="Nothing chosen for today" /></Card>
      <Card title="Notes"><SavedText hideLabel label="Notes for the day" rows={5} value={day?.notes ?? ''} onSave={(notes) => write(() => ({ notes }))} placeholder="Anything on your mind" /></Card>
    </div>
    <DailyList open={managing} onClose={() => setManaging(false)} s={s} />
  </>;
}
function DailyList({ open, onClose, s }: { open: boolean; onClose: () => void; s: Settings }) {
  const [t, setT] = useState(''), me = s.personal, write = (daily: Settings['personal']['daily']) => act(() => patch('settings', s, { personal: { ...me, daily } }));
  return <Modal open={open} onClose={onClose} title="Daily checklist" sub="Up to 20 lines. Days you skip are simply left blank." footer={<Button variant="primary" onClick={onClose}>Done</Button>}>
    <ul>{me.daily.map((x) => <li key={x.id} className="flex min-h-11 items-center justify-between border-b"><span dir="auto" className="min-w-0 break-words">{x.title}</span><IconButton label={`Remove ${x.title}`} icon={X} onClick={() => write(me.daily.filter((y) => y.id !== x.id))} /></li>)}</ul>
    {me.daily.length < 20 && <form className="mt-3 flex gap-2" onSubmit={async (e) => { e.preventDefault(); const title = t.trim(); if (title && await write([...me.daily, { id: newId('h'), title }])) setT(''); }}><input dir="auto" className="input" aria-label="New line" placeholder="Such as read for 20 minutes" value={t} onChange={(e) => setT(e.target.value)} /><Button type="submit">Add</Button></form>}</Modal>;
}

type Write = ReturnType<typeof useDay>['write'];
const Prayers = ({ day, write }: { day?: Day; write: Write }) => <div className="grid grid-cols-5 gap-1.5">{PRAYERS.map((p) => { const on = !!day?.prayers[p]; return <button key={p} type="button" role="checkbox" aria-checked={on} aria-label={NAMES[p]} onClick={() => write((r) => ({ prayers: { ...r.prayers, [p]: !on } }))} className={cx('flex min-h-18 min-w-0 flex-col items-center justify-center gap-2 rounded-xl border text-[13px] max-[350px]:text-[12px] max-[350px]:tracking-tight transition-colors', on ? 'border-gold bg-gold/12 font-medium' : 'border-line-2 text-mute')}><span className={cx('size-3 rounded-full border-2', on ? 'border-gold bg-gold' : 'border-line-2')} aria-hidden />{NAMES[p]}</button>; })}</div>;

function Deen() {
  const d = useData(), now = today(), [month, setMonth] = useState(monthOf(now)), [date, setDate] = useState(now), { day, write } = useDay(date);
  const by = new Map(d.days.map((x) => [x.date, x]));
  return <div className="grid items-start gap-4 lg:grid-cols-2">
    <Card title={date === now ? 'Today' : fmtDay(date)}><div key={date}><Prayers day={day} write={write} />
      <div className="mt-4 border-t"><Check label="Quran" on={!!day?.quran} onClick={() => { const quran = !day?.quran; void write(() => ({ quran })); }} /><Check label="Morning adhkar" on={!!day?.adhkarMorning} onClick={() => { const adhkarMorning = !day?.adhkarMorning; void write(() => ({ adhkarMorning })); }} /><Check label="Evening adhkar" on={!!day?.adhkarEvening} onClick={() => { const adhkarEvening = !day?.adhkarEvening; void write(() => ({ adhkarEvening })); }} /></div>
      <div className="mt-3 space-y-3.5"><SavedText label="Quran reading, optional" rows={2} value={day?.quranNote ?? ''} onSave={(quranNote) => write(() => ({ quranNote }))} placeholder="Surah or pages" /><SavedText label="Reflection" rows={4} value={day?.reflection ?? ''} onSave={(reflection) => write(() => ({ reflection }))} /></div></div></Card>
    <Card title={fmtMonth(month)} action={<span className="flex"><IconButton label="Month before" icon={ChevronLeft} onClick={() => setMonth(monthOf(addMonths(`${month}-01`, -1)))} /><IconButton label="Month after" icon={ChevronRight} disabled={month >= monthOf(now)} onClick={() => setMonth(monthOf(addMonths(`${month}-01`, 1)))} /></span>}>
      <table className="w-full table-fixed text-center"><thead><tr>{WEEKDAYS.map((w) => <th key={w} className="pb-1 text-[13px] font-normal text-mute"><abbr title={w} className="no-underline">{w.slice(0, 2)}</abbr></th>)}</tr></thead><tbody>{monthGrid(month).map((row, i) => <tr key={i}>{row.map((x, n) => <td key={n} className="p-0.5">{x && <button type="button" disabled={x > now} aria-pressed={x === date} aria-label={`${fmtDay(x)}${by.has(x) ? `, ${prayed(by.get(x))} prayers noted` : ''}`} onClick={() => setDate(x)} className={cx('flex min-h-12 w-full flex-col items-center justify-center gap-1 rounded-lg disabled:opacity-35', x === date ? 'bg-gold/15 ring-1 ring-gold' : 'hover:bg-raise')}><span className="num text-[14px]">{+x.slice(8)}</span><span className="flex h-1 gap-0.5" aria-hidden>{PRAYERS.filter((p) => by.get(x)?.prayers[p]).map((p) => <span key={p} className="size-1 rounded-full bg-gold" />)}</span></button>}</td>)}</tr>)}</tbody></table>
      <p className="mt-3 text-[13px] text-mute">Each dot is a prayer you noted. An empty day only means nothing was written down.</p></Card>
    <Card title="Reflections" className="lg:col-span-2" flush>{d.days.some((x) => x.reflection) ? <ul className="border-t">{[...d.days].filter((x) => x.reflection).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30).map((x) => <li key={x.id} className="border-t px-4 py-3 first:border-t-0 md:px-5"><p className="text-[13px] text-mute">{fmtDay(x.date)}</p><p dir="auto" className="whitespace-pre-wrap break-words">{x.reflection}</p></li>)}</ul> : <Empty compact icon={BookOpen} title="No reflections written yet" />}</Card>
  </div>;
}

function StudyRow({ x }: { x: Study }) {
  const d = useData(), sub = [x.kind, d.subjects.find((s) => s.id === x.subjectId)?.name, x.time, x.minutes && `${x.minutes} minutes`].filter(Boolean).join(', '), score = percentScore(x);
  return <li className="flex items-center gap-2 border-t pl-2 pr-1.5 first:border-t-0"><label className="grid size-11 shrink-0 cursor-pointer place-items-center"><input type="checkbox" aria-label={`Complete ${x.title}`} className="size-5 accent-(--gold)" checked={x.done} onChange={() => act(() => patch('study', x, { done: !x.done }))} /></label><button type="button" onClick={() => openForm('study', { id: x.id })} className="min-h-12 min-w-0 flex-1 py-1.5 text-left"><span dir="auto" className={cx('block truncate font-medium', x.done && 'text-mute')}>{x.title}</span><span className="block truncate text-[13px] text-mute">{sub}</span></button><span className="shrink-0 text-right text-[13px]">{score != null ? <span className="num text-[15px] font-medium">{Math.round(score)}%</span> : <Due date={x.date} done={x.done} short />}</span><IconButton label={`Delete ${x.title}`} icon={Trash2} size={15} onClick={() => confirmDelete('study', x.id)} /></li>;
}
function Education() {
  const d = useData(), now = today(), exams = nextExams(d.study, now), open = d.study.filter((x) => x.kind !== 'Exam' && !x.done).sort((a, b) => (a.date || '9').localeCompare(b.date || '9')), done = d.study.filter((x) => x.done || (x.kind === 'Exam' && x.date < now)).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 25);
  const week = startOfWeek(now), days = Array.from({ length: 7 }, (_, i) => addDays(week, i)), subjects = d.subjects.filter((s) => !s.archived);
  const add = (kind: Study['kind']) => openForm('study', { defaults: { kind } });
  return <div className="space-y-4">
    <div className="flex flex-wrap gap-2"><Button variant="primary" icon={Plus} onClick={() => add('Study task')}>Study task</Button><Button icon={Plus} onClick={() => add('Exam')}>Exam</Button><Button icon={Plus} onClick={() => add('Revision')}>Revision</Button><Button icon={Plus} onClick={() => openForm('subjects')}>Subject</Button></div>
    {exams[0] && <Card tone="hero"><p className="text-[14px] text-mute">Next exam</p><p dir="auto" className="mt-1 break-words text-[26px] font-semibold tracking-tight">{exams[0].title}</p><p className="mt-1"><Due date={exams[0].date} />{exams[0].time && `, ${exams[0].time}`}</p></Card>}
    {subjects.length ? <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{subjects.map((s) => { const xs = d.study.filter((x) => x.subjectId === s.id), scores = xs.map(percentScore).filter((x) => x != null), work = xs.filter((x) => x.kind !== 'Exam'); return <li key={s.id}><Card className="h-full" title={<span dir="auto">{s.name}</span>} action={<span className="flex"><IconButton label={`Edit ${s.name}`} icon={Pencil} size={15} onClick={() => openForm('subjects', { id: s.id })} /><IconButton label={`Delete ${s.name}`} icon={Trash2} size={15} onClick={() => confirmDelete('subjects', s.id)} /></span>}>{s.target && <p dir="auto" className="mb-3 text-mute">{s.target}</p>}<dl className="grid grid-cols-2 gap-3"><div><dt className="text-[13px] text-mute">Work done</dt><dd className="figure text-[22px]">{work.filter((x) => x.done).length} of {work.length}</dd></div><div><dt className="text-[13px] text-mute">Average result</dt><dd className="figure text-[22px]">{scores.length ? `${Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)}%` : '—'}</dd></div></dl></Card></li>; })}</ul> : <Card tone="quiet"><Empty icon={GraduationCap} title="Add your subjects" body="Study tasks, exams and results can then be grouped under them." action={<Button onClick={() => openForm('subjects')}>Add subject</Button>} /></Card>}
    <Card title="This week" flush><ol className="grid md:grid-cols-7">{days.map((x) => { const xs = d.study.filter((s) => s.date === x); return <li key={x} className={cx('flex gap-3 border-t px-4 py-2.5 md:min-h-32 md:flex-col md:gap-1.5 md:border-l md:px-3 md:first:border-l-0', x === now && 'bg-gold/8')}><span className={cx('w-16 shrink-0 text-[13px]', x === now ? 'font-semibold' : 'text-mute')}>{WEEKDAYS[weekdayOf(x)].slice(0, 3)} {+x.slice(8)}</span><span className="min-w-0 flex-1 space-y-1">{xs.length ? xs.map((s) => <button key={s.id} type="button" onClick={() => openForm('study', { id: s.id })} className={cx('block w-full truncate text-left text-[14px] hover:underline max-md:min-h-8', s.done && 'text-mute line-through')}>{s.title}</button>) : <span className="text-[13px] text-mute">Free</span>}</span></li>; })}</ol></Card>
    <div className="grid items-start gap-4 md:grid-cols-2"><Card title="To study" flush>{open.length ? <ul className="border-t">{open.map((x) => <StudyRow key={x.id} x={x} />)}</ul> : <Empty compact title="No study tasks waiting" />}</Card><Card title="Exams" flush>{exams.length ? <ul className="border-t">{exams.map((x) => <StudyRow key={x.id} x={x} />)}</ul> : <Empty compact title="No exams ahead" />}</Card><Card title="Done and results" className="md:col-span-2" flush>{done.length ? <ul className="border-t">{done.map((x) => <StudyRow key={x.id} x={x} />)}</ul> : <Empty compact title="Finished work and exam results appear here" />}</Card></div>
  </div>;
}

function Physique({ s }: { s: Settings }) {
  const d = useData(), now = today(), me = s.personal, { day, write } = useDay(now), [open, setOpen] = useState<Workout | 'new' | null>(null), [planning, setPlanning] = useState(false);
  const list = [...d.workouts].sort((a, b) => b.date.localeCompare(a.date)), bests = personalBests(d.workouts), week = startOfWeek(now), r = recorded(d, week, addDays(week, 6));
  const logged = [...d.days].filter((x) => x.weightKg != null || x.sleepMinutes != null).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 14);
  return <div className="space-y-4">
    <Stats className="grid-cols-3" items={[{ label: 'Workouts this week', value: r.workouts }, { label: 'Rest days this week', value: r.rest }, { label: 'Average sleep', value: r.sleep == null ? '—' : fmtMinutes(r.sleep), sub: 'Of nights you noted' }]} />
    <Card title="Your week" flush action={<Button size="sm" icon={Pencil} onClick={() => setPlanning(true)}>Edit</Button>}><ol className="grid sm:grid-cols-7">{WEEKDAYS.map((w, i) => <li key={w} className={cx('flex justify-between gap-3 border-t px-4 py-2.5 sm:flex-col sm:justify-start sm:gap-1 sm:border-l sm:px-3 sm:first:border-l-0', i === weekdayOf(now) && 'bg-gold/8')}><span className="text-[13px] text-mute">{w.slice(0, 3)}</span><span dir="auto" className={cx('min-w-0 break-words', me.week[i] ? 'font-medium' : 'text-mute')}>{me.week[i] || 'Open'}</span></li>)}</ol></Card>
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <Card title="Workouts" flush action={<Button size="sm" variant="primary" icon={Plus} onClick={() => setOpen('new')}>Log workout</Button>}>{list.length ? <ul className="border-t">{list.slice(0, 30).map((w) => <li key={w.id} className="flex items-center border-t pr-1 first:border-t-0"><ul className="min-w-0 flex-1"><Row onClick={() => setOpen(w)} title={w.name} sub={[fmtDay(w.date), w.exercises.length && `${w.exercises.length} ${w.exercises.length === 1 ? 'exercise' : 'exercises'}`, volume(w) > 0 && `${Math.round(volume(w)).toLocaleString('en-US')} kg lifted`].filter(Boolean).join(', ')} right={<Badge>{w.status}</Badge>} /></ul><IconButton label={`Delete ${w.name}`} icon={Trash2} size={15} onClick={() => confirmDelete('workouts', w.id)} /></li>)}</ul> : <Empty compact icon={Dumbbell} title="No workouts logged yet" />}</Card>
      <Card title="Personal records" sub="Heaviest set you finished for each exercise" flush>{bests.length ? <ul className="border-t">{bests.map((b) => <Row key={b.name} title={b.name} sub={fmtDay(b.date)} right={b.weightKg ? `${b.weightKg} kg × ${b.reps}` : `${b.reps} reps`} />)}</ul> : <Empty compact title="Appears after a finished workout" />}</Card>
      <Card title="Today" sub="All optional"><div className="grid grid-cols-2 gap-3"><NumberBox label="Sleep, hours" value={day?.sleepMinutes == null ? '' : String(+(day.sleepMinutes / 60).toFixed(2))} min={0} max={24} onSave={(n) => write(() => ({ sleepMinutes: n == null ? null : Math.round(n * 60) }))} /><NumberBox label="Bodyweight, kg" value={day?.weightKg == null ? '' : String(day.weightKg)} min={20} max={400} onSave={(weightKg) => write(() => ({ weightKg }))} /></div><Check label="Rest day" on={!!day?.rest} onClick={() => { const rest = !day?.rest; void write(() => ({ rest })); }} /><SavedText label="Nutrition notes" rows={3} value={day?.nutrition ?? ''} onSave={(nutrition) => write(() => ({ nutrition }))} /></Card>
      <Card title="Sleep and bodyweight" flush>{logged.length ? <table className="report w-full"><thead><tr className="text-[13px] text-mute">{['Date', 'Sleep', 'Bodyweight'].map((h, i) => <th key={h} className={cx('px-4 py-2 font-medium', i ? 'text-right' : 'text-left')}>{h}</th>)}</tr></thead><tbody>{logged.map((x) => <tr key={x.id} className="num border-t"><td className="px-4 py-2">{fmtDayShort(x.date)}</td><td className="px-4 py-2 text-right">{x.sleepMinutes == null ? '—' : fmtMinutes(x.sleepMinutes)}</td><td className="px-4 py-2 text-right">{x.weightKg == null ? '—' : `${x.weightKg} kg`}</td></tr>)}</tbody></table> : <Empty compact title="Nothing noted yet" />}</Card>
    </div>
    {open && <WorkoutDialog w={open === 'new' ? undefined : open} name={me.week[weekdayOf(now)]} onClose={() => setOpen(null)} />}
    <WeekDialog open={planning} onClose={() => setPlanning(false)} s={s} />
  </div>;
}
function NumberBox({ label, value, min, max, onSave }: { label: string; value: string; min: number; max: number; onSave: (n: number | null) => void }) {
  const [v, setV] = useState(value), [bad, setBad] = useState(false), [was, setWas] = useState(value);
  if (was !== value) { setWas(value); setV(value); }
  return <label className="block text-[13px] font-medium">{label}<input inputMode="decimal" className="input num mt-1 font-normal" aria-invalid={bad || undefined} value={v} onChange={(e) => setV(e.target.value)} onBlur={() => { const t = v.trim().replace(',', '.'); if (!t) { setBad(false); if (value) onSave(null); return; } const n = /^\d+(\.\d+)?$/.test(t) ? +t : NaN; const ok = n >= min && n <= max; setBad(!ok); if (ok && t !== value) onSave(n); }} />{bad && <span role="alert" className="font-normal text-bad">Between {min} and {max}</span>}</label>;
}
function WeekDialog({ open, onClose, s }: { open: boolean; onClose: () => void; s: Settings }) {
  return <Modal open={open} onClose={onClose} title="Your training week" sub="Leave a day blank to keep it open" footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" type="submit" form="week">Save</Button></>}><form id="week" className="space-y-2.5" onSubmit={async (e) => { e.preventDefault(); const f = new FormData(e.currentTarget); if (await act(() => patch('settings', s, { personal: { ...s.personal, week: WEEKDAYS.map((w) => String(f.get(w)).trim().slice(0, 80)) } }), 'Week saved')) onClose(); }}>{WEEKDAYS.map((w, i) => <label key={w} className="flex items-center gap-3"><span className="w-24 shrink-0">{w}</span><input dir="auto" name={w} className="input" maxLength={80} defaultValue={s.personal.week[i]} placeholder={i === 6 ? 'Rest' : 'Such as Legs'} /></label>)}</form></Modal>;
}
type Draft = { id: string; name: string; sets: { id: string; reps: string; weight: string }[] }[];
function WorkoutDialog({ w, name, onClose }: { w?: Workout; name: string; onClose: () => void }) {
  const d = useData(), [v, set] = useState({ name: w?.name ?? name, date: w?.date ?? today(), done: w ? w.status === 'Done' : true, notes: w?.notes ?? '' }), [error, setError] = useState(''), [dirty, setDirty] = useState(false);
  const [xs, setXs] = useState<Draft>(w?.exercises.map((e) => ({ ...e, sets: e.sets.map((s) => ({ id: s.id, reps: String(s.reps), weight: String(s.weightKg) })) })) ?? []);
  const known = [...new Set(d.workouts.flatMap((x) => x.exercises.map((e) => e.name)).filter(Boolean))];
  const change = (f: (x: Draft) => Draft) => { setXs(f); setDirty(true); }, ex = (id: string, f: (e: Draft[number]) => Draft[number]) => change((x) => x.map((e) => (e.id === id ? f(e) : e)));
  const leave = () => !dirty || confirm('Close without saving this workout?');
  const store = async () => {
    const num = (t: string) => (/^\d+([.,]\d+)?$/.test(t.trim()) ? +t.trim().replace(',', '.') : t.trim() ? NaN : 0);
    const exercises = xs.filter((e) => e.name.trim()).map((e) => ({ id: e.id, name: e.name.trim(), sets: e.sets.filter((s) => s.reps.trim()).map((s) => ({ id: s.id, reps: num(s.reps), weightKg: num(s.weight) })) }));
    if (!v.name.trim()) return setError('Name the workout.');
    if (xs.some((e) => !e.name.trim() && e.sets.some((s) => s.reps.trim()))) return setError('Name every exercise that has sets.');
    if (exercises.some((e) => e.sets.some((s) => !Number.isInteger(s.reps) || s.reps > 1000 || !(s.weightKg >= 0 && s.weightKg <= 1000)))) return setError('Use whole numbers for reps, and numbers for weight.');
    if (await act(() => save('workouts', { ...(w ?? {}), name: v.name.trim(), date: v.date, status: v.done ? 'Done' : 'Planned', notes: v.notes, exercises }), 'Workout saved')) onClose();
  };
  return <Modal wide open onClose={onClose} onAttemptClose={leave} title={w ? 'Workout' : 'Log a workout'} footer={<><Button onClick={() => { if (leave()) onClose(); }}>Cancel</Button><Button variant="primary" onClick={store}>Save workout</Button></>}>
    <div className="grid gap-3 sm:grid-cols-2"><label className="text-[13px] font-medium">Workout<input dir="auto" className="input mt-1 font-normal" value={v.name} onChange={(e) => { set({ ...v, name: e.target.value }); setDirty(true); }} /></label><label className="text-[13px] font-medium">Date<input type="date" className="input mt-1 font-normal" value={v.date} onChange={(e) => { set({ ...v, date: e.target.value }); setDirty(true); }} /></label></div>
    <Check label="Finished" on={v.done} onClick={() => { set({ ...v, done: !v.done }); setDirty(true); }} />
    <datalist id="exercises">{known.map((k) => <option key={k} value={k} />)}</datalist>
    <ol className="space-y-4">{xs.map((e, n) => <li key={e.id} className="rounded-xl border bg-raise/40 p-3"><div className="flex gap-1.5"><input dir="auto" list="exercises" className="input font-medium" aria-label={`Exercise ${n + 1}`} placeholder="Exercise" value={e.name} onChange={(x) => ex(e.id, (y) => ({ ...y, name: x.target.value }))} /><IconButton label={`Remove exercise ${n + 1}`} icon={Trash2} onClick={() => change((x) => x.filter((y) => y.id !== e.id))} /></div>
      <ul className="mt-2 space-y-1.5">{e.sets.map((s, i) => <li key={s.id} className="flex items-center gap-2"><span className="num w-6 text-center text-mute">{i + 1}</span><input inputMode="numeric" className="input num min-w-0" aria-label={`Set ${i + 1} reps`} placeholder="Reps" value={s.reps} onChange={(x) => ex(e.id, (y) => ({ ...y, sets: y.sets.map((z) => (z.id === s.id ? { ...z, reps: x.target.value } : z)) }))} /><span className="text-mute" aria-hidden>×</span><input inputMode="decimal" className="input num min-w-0" aria-label={`Set ${i + 1} weight in kg`} placeholder="kg" value={s.weight} onChange={(x) => ex(e.id, (y) => ({ ...y, sets: y.sets.map((z) => (z.id === s.id ? { ...z, weight: x.target.value } : z)) }))} /><IconButton label={`Remove set ${i + 1}`} icon={X} size={15} onClick={() => ex(e.id, (y) => ({ ...y, sets: y.sets.filter((z) => z.id !== s.id) }))} /></li>)}</ul>
      <Button size="sm" className="mt-2" icon={Plus} onClick={() => ex(e.id, (y) => ({ ...y, sets: [...y.sets, { id: newId('s'), reps: y.sets.at(-1)?.reps ?? '', weight: y.sets.at(-1)?.weight ?? '' }] }))}>Add set</Button></li>)}</ol>
    <Button className="mt-3" icon={Plus} onClick={() => change((x) => [...x, { id: newId('e'), name: '', sets: [{ id: newId('s'), reps: '', weight: '' }] }])}>Add exercise</Button>
    <label className="mt-4 block text-[13px] font-medium">Notes<textarea dir="auto" rows={2} className="input mt-1 font-normal" value={v.notes} onChange={(e) => { set({ ...v, notes: e.target.value }); setDirty(true); }} /></label>{error && <p role="alert" className="mt-2 text-bad">{error}</p>}</Modal>;
}
function ReviewView({ s }: { s: Settings }) {
  const d = useData(), me = s.personal;
  const text = (from: string, to: string) => { const r = recorded(d, from, to), n = (x: number, one: string, many: string) => `${x} ${x === 1 ? one : many}`; return `Noted: ${[me.deen && n(r.prayers, 'prayer', 'prayers'), me.education && n(r.study, 'study entry done', 'study entries done'), me.physique && n(r.workouts, 'workout', 'workouts'), me.physique && n(r.rest, 'rest day', 'rest days')].filter(Boolean).join(', ') || 'nothing yet'}`; };
  const goals = d.goals.filter((g) => g.status === 'Active');
  return <div className="grid items-start gap-4 lg:grid-cols-2"><PlanCard who="me" stats={text} /><Card title="Business" sub="Your existing goals and tasks, not copies" flush>{goals.length ? <ul className="border-t">{goals.map((g) => <Row key={g.id} to="/goals" title={g.name} sub={g.category} right={g.deadline ? <Due date={g.deadline} short /> : undefined} />)}</ul> : <Empty compact title="No active goals" />}<div className="flex gap-2 border-t p-3"><LinkButton size="sm" to="/goals">Goals</LinkButton><LinkButton size="sm" to="/tasks">Tasks</LinkButton><LinkButton size="sm" to="/founder">Founder Mode</LinkButton></div></Card></div>;
}
