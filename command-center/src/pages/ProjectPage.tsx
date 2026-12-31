import { useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import { ArrowLeft, Circle, CircleCheck, ExternalLink, FolderKanban, HandCoins, LayoutTemplate, Link2, MoreHorizontal, Pencil, Plus, ReceiptText, X } from 'lucide-react';
import { useData } from '@/data/store';
import { patch } from '@/data/actions';
import { commit } from '@/data/store';
import { applyTemplate, PROJECT_TEMPLATES } from '@/domain/projectTemplates';
import { projectMoney, invoiceView } from '@/domain/finance';
import { newId, type Project } from '@/domain/schema';
import { PROJECT_STATUSES } from '@/domain/constants';
import { fmtMoney, parseMoney, sum } from '@/domain/money';
import { diffDays, fmtDay, fmtStamp, today } from '@/domain/dates';
import { byUrgency } from '@/domain/work';
import { act } from '@/lib/files';
import { openForm } from '@/ui/state';
import { Badge, Button, Card, Columns, Dl, Empty, External, ExternalButton, FilterSelect, IconButton, LinkButton, Menu, Money, Notice, Progress, Row, Stats, cx } from '@/ui/kit';
import { ClientLink, Due, TaskList } from './shared';
import { moveProject, projectMenu } from './Projects';

type ListKey = 'deliverables' | 'deliveryChecklist' | 'milestones';
export default function ProjectPage() {
  const { id = '' } = useParams();
  const d = useData();
  const p = d.projects.find((x) => x.id === id);
  if (!p) return <Empty icon={FolderKanban} title="Project not found" body="It may have been deleted." action={<LinkButton to="/projects">Back to projects</LinkButton>} />;
  const m = projectMoney(p, d.transactions);
  const set = (v: Partial<Project>, msg?: string) => act(() => patch('projects', p, v, msg));
  const tasks = d.tasks.filter((t) => t.projectId === id).sort((a, b) => Number(a.status === 'Done') - Number(b.status === 'Done') || byUrgency(a, b));
  const txns = d.transactions.filter((t) => t.projectId === id).sort((a, b) => b.date.localeCompare(a.date));
  const invoices = d.invoices.filter((i) => i.projectId === id);
  const docs = d.documents.filter((x) => !x.isTemplate && x.projectId === id);
  const log = d.activity.filter((a) => a.projectId === id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 12);
  const scheduled = sum(p.paymentSchedule, (s) => s.amountCents);
  /** Money received fills the schedule from the first date onwards. */
  const before = (s: Project['paymentSchedule'][number]) => sum(p.paymentSchedule.filter((x) => (x.dueDate || '9') < (s.dueDate || '9') || ((x.dueDate || '9') === (s.dueDate || '9') && p.paymentSchedule.indexOf(x) <= p.paymentSchedule.indexOf(s))), (x) => x.amountCents);
  const covered = (s: Project['paymentSchedule'][number]) => m.received >= before(s);
  const left = p.deadline ? diffDays(p.deadline, today()) : null;
  const revLeft = p.revisionsAllowed - p.revisions.length;

  const checklist = (key: ListKey, title: string, noun: string, dated?: boolean) => {
    const items = p[key] as { id: string; title: string; done: boolean; date?: string }[];
    const write = (next: unknown[], msg?: string) => set({ [key]: next } as Partial<Project>, msg);
    return (
      <Card title={title} sub={items.length ? `${items.filter((i) => i.done).length} of ${items.length} done` : undefined} flush>
        <ul>{items.map((i) => (
          <li key={i.id} className="flex items-center gap-1 border-t px-2">
            <button type="button" role="checkbox" aria-checked={i.done} aria-label={`Complete ${i.title}`} onClick={() => write(items.map((x) => (x.id === i.id ? { ...x, done: !x.done } : x)), `${p.name}: ${noun} ${i.done ? 'reopened' : 'completed'}: ${i.title}`)} className={cx('grid size-9 shrink-0 place-items-center rounded-md hover:bg-raise max-md:size-11', i.done ? 'text-ok' : 'text-mute')}>{i.done ? <CircleCheck size={18} aria-hidden /> : <Circle size={18} aria-hidden />}</button>
            <span className={cx('min-w-0 flex-1 break-words py-2', i.done && 'text-mute line-through')} dir="auto">{i.title}</span>
            {dated && i.date && <span className="text-[13px]"><Due date={i.date} done={i.done} short /></span>}
            <IconButton label={`Remove ${i.title}`} icon={X} size={14} onClick={() => write(items.filter((x) => x.id !== i.id))} />
          </li>))}</ul>
        <AddLine noun={noun} dated={dated} onAdd={(t, date) => write([...items, { id: newId('i'), title: t, done: false, ...(dated ? { date } : {}) }])} />
      </Card>
    );
  };
  return (
    <div className="space-y-4">
      <Link to="/projects" className="inline-flex items-center gap-1.5 text-[13px] text-mute hover:text-text"><ArrowLeft size={14} aria-hidden />Projects</Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0"><h2 className="break-words text-2xl tracking-tight" dir="auto">{p.name}</h2><p className="mt-1 text-mute"><ClientLink d={d} id={p.clientId} />, {p.service.toLowerCase()}</p></div>
        <div className="flex flex-wrap gap-2">
          <FilterSelect label="Workflow stage" value={p.status} onChange={(s) => { void moveProject(p, s); }} options={PROJECT_STATUSES} />
          {p.previewUrl && <ExternalButton size="md" href={p.previewUrl} icon={ExternalLink}>Preview</ExternalButton>}
          {p.finalUrl && <ExternalButton size="md" href={p.finalUrl} icon={ExternalLink}>Live site</ExternalButton>}
          <Button icon={Pencil} onClick={() => openForm('projects', { id })}>Edit</Button>
          <Menu label="Adds what is missing. Nothing is ticked." trigger={<Button icon={LayoutTemplate}>Use template</Button>} items={PROJECT_TEMPLATES.map((t) => ({ label: t.name, onSelect: () => { void act(() => commit((x) => { const { project, tasks } = applyTemplate(x.projects.find((y) => y.id === id)!, t, x.tasks); return { put: { projects: [project], tasks } }; }, { action: 'updated', entity: 'projects', entityId: id, projectId: id, message: `${p.name}: ${t.name} template added` }), `${t.name} template added`); } }))} />
          <Menu trigger={<IconButton label="More actions" icon={MoreHorizontal} className="border border-line-2" />} items={projectMenu(p).slice(1)} />
        </div>
      </div>
      <Card tone="hero"><div className="grid gap-x-6 gap-y-5 max-md:grid-cols-2 md:grid-cols-[1.2fr_1fr_1fr] md:items-end">
        <div className="max-md:col-span-2"><p className="text-[14px] text-mute">Work done</p><p className="figure mt-1 text-[clamp(44px,13vw,60px)] text-champagne">{p.progress}%</p><p className="mt-1.5 text-[14px]"><Badge>{p.status}</Badge></p></div>
        <div><p className="text-[14px] text-mute">Received</p><p className="figure mt-1 text-[28px]"><Money cents={m.received} /></p><p className="mt-1.5 text-[14px] text-mute">of {fmtMoney(m.agreed)} {m.conditional ? 'conditional' : 'agreed'}</p></div>
        <div><p className="text-[14px] text-mute">Deadline</p><p className={cx('figure mt-1 text-[28px]', !p.completedAt && left != null && left < 0 && 'text-bad')}>{p.completedAt ? 'Work done' : left == null ? 'Not set' : left < 0 ? `${-left} days late` : left === 0 ? 'Today' : `${left} ${left === 1 ? 'day' : 'days'}`}</p><p className="mt-1.5 text-[14px] text-mute">{p.completedAt ? `Work finished ${fmtDay(p.completedAt)}` : p.deadline ? fmtDay(p.deadline) : 'Add one under Edit'}</p></div>
      </div><div className="mt-6"><Workflow p={p} /></div></Card>
      {p.statusNote && <Notice tone="gold"><span className="text-text">{p.statusNote}</span></Notice>}

      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Work" action={<Badge tone={p.completedAt ? 'ok' : left != null && left < 0 ? 'bad' : 'gold'}>{p.completedAt ? 'Work complete' : left == null ? 'In progress' : left < 0 ? 'Past deadline' : 'In progress'}</Badge>}>
          <div className="mb-2 flex justify-between"><label htmlFor="progress">Progress</label><span className="num font-semibold">{p.progress}%</span></div>
          <ProgressSlider key={p.progress} value={p.progress} onSet={(progress) => set({ progress }, `${p.name}: progress set to ${progress}%`)} />
          <p className="mt-3 text-[13px] text-mute">{p.deadline ? <>Deadline <Due date={p.deadline} done={!!p.completedAt} /></> : 'No deadline set'}{p.completedAt && `. Completed ${fmtDay(p.completedAt)}`}</p>
          <Button size="sm" className="mt-3" onClick={() => set(p.completedAt ? { completedAt: '', ...(p.status === 'Delivered' || p.status === 'Maintenance' ? { status: 'Final Payment' } : {}) } : { completedAt: today(), progress: 100 }, `${p.name}: work ${p.completedAt ? 'reopened' : 'marked complete'}`)}>{p.completedAt ? 'Reopen work' : 'Mark work complete'}</Button>
        </Card>
        <Card title="Payment" action={m.agreed > 0 ? <Badge tone={m.paid ? 'ok' : m.conditional ? 'warn' : 'gold'}>{m.paid ? 'Fully paid' : m.conditional ? 'Conditional' : 'Balance due'}</Badge> : undefined}>
          <div className="mb-2 flex justify-between"><span>{fmtMoney(m.received)} received</span><span className="num font-semibold">{fmtMoney(m.outstanding)} {m.conditional ? 'conditional' : 'outstanding'}</span></div>
          <Progress value={m.agreed ? (m.received / m.agreed) * 100 : 0} label="Payment received" />
          <p className="mt-3 text-[13px] text-mute">{fmtMoney(m.agreed)} price, agreement {p.agreement.toLowerCase()}. Tracked separately from the work.{m.agreed > 0 && m.received > m.agreed && <span className="text-warn"> {fmtMoney(m.received - m.agreed)} more than the agreed price has been received.</span>}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" icon={HandCoins} onClick={() => openForm('transactions', { defaults: { projectId: id, clientId: p.clientId, amountCents: m.outstanding || 0, category: m.received ? 'Final payment' : 'Deposit' } })}>Record payment</Button>
            <LinkButton size="sm" icon={ReceiptText} to={`/invoices/new?client=${p.clientId}&project=${id}`}>Create invoice</LinkButton>
            {p.agreement === 'Conditional' && <Button size="sm" onClick={() => set({ agreement: 'Confirmed' }, `${p.name}: agreement confirmed`)}>Confirm agreement</Button>}
          </div>
        </Card>
      </div>
      <Stats items={[
        { label: 'Received', value: fmtMoney(m.received) }, { label: 'Project costs', value: fmtMoney(m.costs), sub: 'Expenses linked here' },
        { label: 'Project profit', value: fmtMoney(m.profit), tone: m.profit < 0 ? 'bad' : undefined },
        { label: 'Revisions', value: `${p.revisions.length} of ${p.revisionsAllowed}`, sub: revLeft < 0 ? `${-revLeft} beyond allowance` : `${revLeft} left`, tone: revLeft < 0 ? 'warn' : undefined },
      ]} />

      <Columns max={2}>
        <Card title="Tasks" flush action={<Button size="sm" icon={Plus} onClick={() => openForm('tasks', { defaults: { projectId: id, clientId: p.clientId, area: 'Project' } })}>Add task</Button>}><TaskList tasks={tasks} empty="No tasks for this project" /></Card>
        {checklist('deliverables', 'Deliverables', 'deliverable')}
        {checklist('milestones', 'Milestones', 'milestone', true)}
        {checklist('deliveryChecklist', 'Delivery checklist', 'check')}
        <Card title="Payment schedule" sub={p.paymentSchedule.length ? `${fmtMoney(scheduled)} scheduled of ${fmtMoney(p.agreedCents)}` : 'How the price is split'} flush>
          <ul>{p.paymentSchedule.map((s) => <li key={s.id} className="flex items-center gap-3 border-t py-1.5 pl-4 pr-2"><span className="min-w-0 flex-1 truncate">{s.label}</span><span className="num">{fmtMoney(s.amountCents)}</span><span className="text-[13px]">{covered(s) ? <span className="text-ok">Covered</span> : <Due date={s.dueDate} short />}</span><IconButton label={`Remove ${s.label}`} icon={X} size={14} onClick={() => set({ paymentSchedule: p.paymentSchedule.filter((x) => x.id !== s.id) })} /></li>)}</ul>
          {p.paymentSchedule.length > 0 && scheduled !== p.agreedCents && <p className="border-t px-4 py-2 text-[13px] text-warn">The schedule is {fmtMoney(Math.abs(p.agreedCents - scheduled))} {scheduled > p.agreedCents ? 'above' : 'below'} the agreed price.</p>}
          <AddLine noun="payment" dated money onAdd={(label, dueDate, amountCents) => set({ paymentSchedule: [...p.paymentSchedule, { id: newId('p'), label, dueDate, amountCents }] })} />
        </Card>
        <Card title="Revisions" sub="Each round the client asks for" flush>
          <ul>{p.revisions.map((r, i) => <li key={r.id} className="flex items-start gap-3 border-t py-2 pl-4 pr-2"><span className="num text-mute">{i + 1}</span><span className="min-w-0 flex-1"><span className="block break-words" dir="auto">{r.note}</span><span className="text-[13px] text-mute">{fmtDay(r.date)}</span></span><IconButton label={`Remove revision ${i + 1}`} icon={X} size={14} onClick={() => set({ revisions: p.revisions.filter((x) => x.id !== r.id) })} /></li>)}</ul>
          <AddLine noun="revision" onAdd={(note) => set({ revisions: [...p.revisions, { id: newId('v'), date: today(), note }] }, `${p.name}: revision ${p.revisions.length + 1} logged`)} />
        </Card>
        <Timeline p={p} />
        <Card title="Links" flush>
          <ul>{p.links.map((l) => <li key={l.id} className="flex items-center gap-2 border-t py-1.5 pl-4 pr-2"><Link2 size={15} className="shrink-0 text-mute" aria-hidden /><span className="min-w-0 flex-1 truncate"><External href={l.url}>{l.label}</External></span><IconButton label={`Remove ${l.label}`} icon={X} size={14} onClick={() => set({ links: p.links.filter((x) => x.id !== l.id) })} /></li>)}</ul>
          <AddLink onAdd={(label, url) => set({ links: [...p.links, { id: newId('l'), label, url }] })} />
        </Card>
        <Card title="Proposals and contracts" flush action={<LinkButton size="sm" icon={Plus} to={`/documents/new?kind=Proposal&client=${p.clientId}&project=${id}`}>New proposal</LinkButton>}>{docs.length ? <ul className="border-t">{docs.map((x) => <Row key={x.id} to={`/documents/${x.id}`} title={x.title} sub={x.number || x.kind} right={<Badge>{x.status}</Badge>} />)}</ul> : <Empty compact title="No documents linked" />}</Card>
        <Card title="Money" flush>{txns.length || invoices.length ? <ul className="border-t">{invoices.map((i) => { const v = invoiceView(i, d.transactions); return <Row key={i.id} to={`/invoices/${i.id}`} title={`Invoice ${i.number}`} sub={`${fmtMoney(v.balance)} balance`} right={<><Badge>{v.status}</Badge></>} />; })}{txns.map((t) => <Row key={t.id} onClick={() => openForm(t.connectsId ? 'connects' : 'transactions', { id: t.connectsId || t.id })} title={t.description || t.category} sub={`${fmtDay(t.date)}, ${t.type.toLowerCase()}, ${t.status.toLowerCase()}`} right={`${t.type === 'Income' ? '' : '−'}${fmtMoney(t.amountCents)}`} />)}</ul> : <Empty compact title="No payments, costs or invoices" />}</Card>
        <Card title="Details"><Dl items={[['Start date', p.startDate && fmtDay(p.startDate)], ['Priority', <Badge>{p.priority}</Badge>], ['Preview', <External href={p.previewUrl} />], ['Final website', <External href={p.finalUrl} />]]} />{(p.description || p.notes) && <p className="mt-3 whitespace-pre-wrap break-words border-t pt-3" dir="auto">{[p.description, p.notes].filter(Boolean).join('\n\n')}</p>}</Card>
        <Card title="Activity" flush>{log.length ? <ul className="border-t">{log.map((a) => <li key={a.id} className="border-t px-4 py-2 text-[13.5px] first:border-t-0"><span className="block break-words">{a.message}</span><span className="text-[13px] text-mute">{fmtStamp(a.createdAt)}</span></li>)}</ul> : <Empty compact title="No activity yet" />}</Card>
      </Columns>
    </div>
  );
}
/** Every date this project has, in order. */
function Timeline({ p }: { p: Project }) {
  const now = today();
  const rows = [
    p.startDate && { at: p.startDate, text: 'Started', done: p.startDate <= now }, ...p.milestones.filter((m) => m.date).map((m) => ({ at: m.date, text: m.title, done: m.done })), ...p.paymentSchedule.filter((s) => s.dueDate).map((s) => ({ at: s.dueDate, text: `Payment due: ${s.label}`, done: false, plain: true })),
    ...p.revisions.filter((r) => r.date).map((r, i) => ({ at: r.date, text: `Revision ${i + 1}: ${r.note}`, done: true })), p.deadline && { at: p.deadline, text: 'Deadline', done: !!p.completedAt }, p.completedAt && { at: p.completedAt, text: 'Work completed', done: true },
  ].filter((x) => !!x).sort((a, b) => a.at.localeCompare(b.at));
  return <Card title="Timeline" flush>{rows.length ? <ol className="mb-3 ml-6 mr-4 border-l">{rows.map((r, i) => <li key={i} className="relative py-2 pl-5"><span className={cx('absolute -left-[5.5px] top-3.5 size-2.5 rounded-full border-2 border-card', r.done ? 'bg-gold' : 'bg-line-2')} aria-hidden /><span className="flex items-baseline justify-between gap-3"><span className="min-w-0 break-words" dir="auto">{r.text}{r.done && <span className="sr-only">, done</span>}</span><span className="shrink-0 text-[13px]"><Due date={r.at} short done={r.done || 'plain' in r} /></span></span></li>)}</ol> : <Empty compact title="No dates yet" body="Add a start date, a deadline or dated milestones." />}</Card>;
}
function AddLink({ onAdd }: { onAdd: (label: string, url: string) => void }) {
  const [l, setL] = useState(''), [u, setU] = useState(''), [bad, setBad] = useState(false);
  return <form noValidate className="flex flex-wrap items-start gap-2 border-t p-2.5" onSubmit={(e) => { e.preventDefault(); const x = u.trim() && !/^https?:\/\//i.test(u.trim()) ? `https://${u.trim()}` : u.trim(); if (!/^https?:\/\/[^\s.]+\.[^\s]+$/i.test(x)) { setBad(true); return; } onAdd(l.trim() || x.replace(/^https?:\/\//, ''), x); setL(''); setU(''); setBad(false); }}>
    <input className="input min-w-28 !flex-1 !basis-28" aria-label="Link name" placeholder="Name" value={l} onChange={(e) => setL(e.target.value)} dir="auto" /><input className="input min-w-36 !flex-1 !basis-44" type="url" inputMode="url" aria-label="Link address" placeholder="https://" value={u} onChange={(e) => setU(e.target.value)} aria-invalid={bad || undefined} /><Button type="submit" className="min-h-10">Add</Button>
    {bad && <p role="alert" className="w-full text-[13px] text-bad">Enter a web address such as https://example.com</p>}</form>;
}
function Workflow({ p }: { p: Project }) {
  const at = PROJECT_STATUSES.indexOf(p.status);
  return <ol className="flex gap-1" aria-label="Workflow">{PROJECT_STATUSES.map((s, i) => <li key={s} className="min-w-0 flex-1" aria-current={i === at ? 'step' : undefined}><span className={cx('block h-1 rounded-full', i <= at ? 'bg-gold' : 'bg-line')} /><span className={cx('mt-1.5 hidden truncate text-[13px] lg:block', i === at ? 'font-semibold' : 'text-mute')}>{s}</span></li>)}</ol>;
}
function ProgressSlider({ value, onSet }: { value: number; onSet: (n: number) => void }) {
  const [v, setV] = useState(value);
  const done = () => { if (v !== value) onSet(v); };
  return <input id="progress" type="range" min={0} max={100} step={5} value={v} onChange={(e) => setV(+e.target.value)} onPointerUp={done} onKeyUp={done} onBlur={done} className="h-6 w-full accent-(--gold) max-md:h-11" aria-valuetext={`${v}%`} />;
}
function AddLine({ noun, dated, money, onAdd }: { noun: string; dated?: boolean; money?: boolean; onAdd: (title: string, date: string, cents: number) => void }): ReactNode {
  const [t, setT] = useState(''), [date, setDate] = useState(''), [amt, setAmt] = useState(''), [bad, setBad] = useState(false);
  return (
    <form className="flex flex-wrap items-start gap-2 border-t p-2.5" onSubmit={(e) => {
      e.preventDefault();
      const c = money ? parseMoney(amt) : 0;
      if (!t.trim() || c == null) { setBad(true); return; }
      onAdd(t.trim(), date, c); setT(''); setDate(''); setAmt(''); setBad(false);
    }}>
      <input className="input min-w-32 !flex-1 !basis-40" aria-label={`New ${noun}`} placeholder={`Add a ${noun}`} value={t} onChange={(e) => setT(e.target.value)} aria-invalid={bad && !t.trim() ? true : undefined} dir="auto" />
      {money && <input className="input num !w-24" inputMode="decimal" aria-label="Amount" placeholder="Amount" value={amt} onChange={(e) => setAmt(e.target.value)} aria-invalid={bad && parseMoney(amt) == null ? true : undefined} />}
      {dated && <input className="input !w-38" type="date" aria-label="Date" value={date} onChange={(e) => setDate(e.target.value)} />}
      <Button type="submit" className="min-h-10">Add</Button>
    </form>
  );
}
