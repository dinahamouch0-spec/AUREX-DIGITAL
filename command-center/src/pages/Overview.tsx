import { useMemo, useState, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { ArrowDown, ArrowUp, CalendarClock, Eye, EyeOff, Focus, FolderKanban, Kanban, PhoneCall, Plus, ReceiptText, SlidersHorizontal, Target } from 'lucide-react';
import { isCloud } from '@/cloud/config';
import { useCloud } from '@/cloud/state';
import { useApp, useData, useSettings } from '@/data/store';
import { edit } from '@/data/actions';
import { Badge, Button, Card, Columns, Empty, IconButton, LinkButton, Modal, Money, Progress, Row, Tabs, cx } from '@/ui/kit';
import { Bars, ChartCard, MoneyBars, ProfitBars, topSlices } from '@/ui/charts';
import { chartBounds, daily, monthly, presetRange, previousRange, projectMoney, revenueByClient, revenueByService, totals, upcomingPayments } from '@/domain/finance';
import { byStage, dealValue, funnel, isOpen, moneyLadder, probabilityOf } from '@/domain/sales';
import { annualGoal, goalProgress, isMoneyGoal } from '@/domain/goals';
import { followUps, isActiveProject, suggestPriorities } from '@/domain/work';
import { addDays, addMonths, fmtDay, fmtLong, fmtMonth, fmtStamp, startOfMonth, today } from '@/domain/dates';
import { fmtMoney, fmtPct } from '@/domain/money';
import type { Data } from '@/domain/schema';
import { act } from '@/lib/files';
import { openForm, setPrefs, useUi } from '@/ui/state';
import { clientName, Due, TaskRow } from './shared';

const PERIODS = [{ id: 'thisweek', label: 'Week', was: 'Last week' }, { id: 'thismonth', label: 'Month', was: 'Last month' }, { id: 'thisquarter', label: 'Quarter', was: 'Last quarter' }, { id: 'year', label: 'Year', was: 'Last year' }, { id: 'all', label: 'All', was: '' }] as const;
type Period = (typeof PERIODS)[number]['id'];
const SPAN: Record<Period, string> = { thisweek: 'This week', thismonth: 'This month', thisquarter: 'This quarter', year: 'This year', all: 'All time' };

/** Every part of this page below the money. The order here is the starting order. */
const PARTS = [
  ['priorities', 'Today’s priorities'], ['followups', 'Follow-ups due'], ['payments', 'Upcoming payments'], ['projects', 'Active projects'], ['deals', 'Pending deals'], ['deadlines', 'Project deadlines'],
  ['goal', 'Annual goal'], ['profit', 'Monthly profit'], ['activity', 'Recent activity'], ['clients', 'Revenue by client'], ['services', 'Revenue by service'], ['stages', 'Pipeline by stage'], ['funnel', 'Lead conversion funnel'],
] as const;
type Part = (typeof PARTS)[number][0];
const NAMES = Object.fromEntries(PARTS) as Record<Part, string>;
/** The saved order, with parts added in later versions at the end. */
const arrange = (order: string[]): Part[] => [...new Set([...order.filter((x): x is Part => x in NAMES), ...PARTS.map(([id]) => id)])];

const greeting = (h = new Date().getHours()) => (h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening');

export default function Overview() {
  const d = useData(), s = useSettings(), now = today();
  const [period, setPeriod] = useState<Period>('thismonth');
  const [editing, setEditing] = useState(false), [q, setQ] = useSearchParams(), customizing = editing || q.has('customize');
  const parts = arrange(s.dashboard.order).filter((x) => !s.dashboard.hidden.includes(x));
  return (
    <div className="space-y-4 md:space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
        <div className="min-w-0">
          <p className="text-[24px] font-semibold leading-tight tracking-[-0.025em] md:text-[30px]">{greeting()}{s.founder && `, ${s.founder}`}</p>
          <p className="mt-1 text-mute">{s.company}, {fmtLong(now)}</p>
          <SyncLine />
        </div>
        <div className="flex gap-2 max-md:w-full max-md:*:flex-1"><LinkButton to="/founder" icon={Focus}>Founder Mode</LinkButton><Button icon={SlidersHorizontal} onClick={() => setEditing(true)}>Customize</Button></div>
      </header>
      <Hero d={d} period={period} setPeriod={setPeriod} />
      <Columns>{parts.map((id) => <PartView key={id} id={id} d={d} now={now} period={period} />)}</Columns>
      {!parts.length && <Card tone="quiet"><Empty compact title="Every section is hidden" action={<Button onClick={() => setEditing(true)}>Customize</Button>} /></Card>}
      <Customize open={customizing} onClose={() => { setEditing(false); if (q.has('customize')) setQ({}, { replace: true }); }} />
    </div>
  );
}

function SyncLine() {
  const { online, syncedAt } = useCloud(), saving = useApp((x) => x.saving);
  const [tone, text] = !isCloud ? ['bg-mute', 'Stored in this browser only'] : !online ? ['bg-warn', 'Offline, reading the last loaded copy'] : saving ? ['bg-gold', 'Saving'] : ['bg-ok', syncedAt ? `Synced ${fmtStamp(syncedAt).split(', ').at(-1)}` : 'Connecting'];
  return <p className="mt-1 flex items-center gap-2 text-[13.5px] text-mute" role="status"><span className={cx('size-1.5 rounded-full', tone)} aria-hidden />{text}</p>;
}

/** What was received in the chosen period, beside where the rest of the money stands today. */
function Hero({ d, period, setPeriod }: { d: Data; period: Period; setPeriod: (p: Period) => void }) {
  const masked = useUi((x) => x.masked);
  const p = PERIODS.find((x) => x.id === period)!;
  const v = useMemo(() => {
    const r = presetRange(period), prev = previousRange(period), t = totals(d.transactions, r);
    const short = period === 'thisweek' || period === 'thismonth', b = chartBounds(d.transactions, r);
    const inPeriod = d.transactions.some((x) => x.status === 'Completed' && x.type !== 'Transfer' && (!r.from || (x.date >= r.from && x.date <= r.to)));
    return { t, prev: prev && totals(d.transactions, prev), short, rows: short ? daily(d.transactions, r) : monthly(d.transactions, period === 'all' ? b.from : r.from, period === 'all' ? b.to : r.to), inPeriod };
  }, [d, period]);
  const l = useMemo(() => moneyLadder(d), [d]);
  const today_ = [
    { label: 'Outstanding', note: l.conditional ? `Confirmed. Plus ${fmtMoney(l.conditional)} conditional on agreement` : 'Owed on confirmed work', cents: l.outstanding, to: '/invoices' },
    { label: 'Agreed', note: 'Confirmed contracts, all time', cents: l.agreed, to: '/projects' },
    { label: 'Potential', note: 'Open deals, not yet agreed', cents: l.potential, to: '/pipeline' },
  ];
  return (
    <Card tone="hero" className="overflow-hidden">
      <div className="-m-4 grid md:-m-5 lg:grid-cols-[1.55fr_1fr]">
        <div className="min-w-0 p-4 md:p-6">
          <div className="flex items-center justify-between gap-2"><Tabs label="Period" value={period} onChange={setPeriod} options={[...PERIODS]} /><IconButton label={masked ? 'Show amounts' : 'Hide amounts'} aria-pressed={masked} icon={masked ? EyeOff : Eye} onClick={() => setPrefs({ masked: !masked })} /></div>
          <p className="mt-5 text-[15px] text-mute">Received revenue, {SPAN[period].toLowerCase()}</p>
          <p data-figure="received" className="figure mt-1 text-[clamp(42px,13.5vw,68px)] text-champagne"><Money cents={v.t.revenue} /></p>
          {v.prev && <p className="mt-2 text-[14px] text-mute">{p.was}: <span className="num text-text">{fmtMoney(v.prev.revenue)}</span></p>}
          <dl className="mt-5 flex flex-wrap gap-x-10 gap-y-3">
            <Link to="/finance"><dt className="text-[14px] text-mute">Net profit</dt><dd data-figure="profit" className={cx('figure mt-1 text-[26px]', v.t.profit < 0 && 'text-bad')}><Money cents={v.t.profit} /></dd></Link>
            <Link to="/finance"><dt className="text-[14px] text-mute">Expenses</dt><dd data-figure="expenses" className="figure mt-1 text-[26px]"><Money cents={v.t.expenses} /></dd></Link>
          </dl>
          <div className="mt-5">{v.inPeriod ? <MoneyBars rows={v.rows} both height={168} days={v.short} /> : <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-line-2 px-4 py-4"><p className="text-[14px] text-mute">No money moved in this period.</p><Button size="sm" icon={Plus} onClick={() => openForm('transactions')}>Record payment</Button></div>}</div>
        </div>
        <dl className="flex flex-col divide-y border-t bg-[#00000026] [[data-theme=light]_&]:bg-transparent lg:border-l lg:border-t-0" aria-label="Where the rest of the money stands today">
          {today_.map((x) => <Link key={x.label} to={x.to} className="flex flex-1 items-center justify-between gap-4 px-4 py-4 transition-colors hover:bg-raise/60 focus-visible:-outline-offset-2 md:px-6"><dt className="min-w-0 text-[15px] font-medium">{x.label}<span className="block text-[13px] font-normal text-mute">{x.note}</span></dt><dd className="figure shrink-0 text-[24px] md:text-[28px]"><Money cents={x.cents} /></dd></Link>)}
        </dl>
      </div>
    </Card>
  );
}

function PartView({ id, d, now, period }: { id: Part; d: Data; now: string; period: Period }) {
  const go = useNavigate(), range = presetRange(period);
  const list = (items: ReactNode[], empty: ReactNode) => (items.length ? <ul className="border-t">{items}</ul> : empty);
  switch (id) {
    case 'priorities': {
      const chosen = d.reviews.find((r) => r.date === now)?.priorityTaskIds.map((x) => d.tasks.find((t) => t.id === x)).filter((t) => t != null) ?? [];
      const top = chosen.length ? chosen : suggestPriorities(d.tasks);
      const open = d.tasks.filter((t) => t.status !== 'Done'), late = open.filter((t) => t.dueDate && t.dueDate < now).length, due = open.filter((t) => t.dueDate === now).length;
      return <Card flush title="Today’s priorities" sub={!top.length ? undefined : `${chosen.length ? 'Chosen in Founder Mode' : 'Suggested by date and priority'}. ${due} due today, ${late} overdue`} action={<LinkButton to="/tasks" variant="ghost" size="sm">All tasks</LinkButton>}>{top.length ? <ul className="border-t py-1">{top.map((t) => <TaskRow key={t.id} task={t} />)}</ul> : <Empty compact icon={Target} title="No open tasks" action={<Button size="sm" icon={Plus} onClick={() => openForm('tasks')}>Add task</Button>} />}</Card>;
    }
    case 'followups': {
      const xs = followUps(d), soon = xs.filter((f) => f.date <= addDays(now, 7));
      return <Card flush title="Follow-ups due" sub="Overdue and the next 7 days" action={<LinkButton to="/pipeline?view=today" variant="ghost" size="sm">Sales today</LinkButton>}>{list(soon.slice(0, 5).map((f) => <Row key={f.kind + f.id} to={f.to} title={f.title} sub={f.sub} right={<Due date={f.date} short />} />), <Empty compact icon={PhoneCall} title={xs.length ? 'Nothing due this week' : 'No follow-ups planned'} body={xs.length ? `The next one is on ${fmtDay(xs[0].date)}.` : 'Set a follow-up date on a client or a deal.'} />)}</Card>;
    }
    case 'payments': {
      const xs = upcomingPayments(d);
      return <Card flush title="Upcoming payments" sub="Expected, not received">{list(xs.slice(0, 5).map((p) => <Row key={p.id} to={p.to} title={p.label} sub={clientName(d, p.clientId)} right={<><span className="font-medium">{fmtMoney(p.amount)}</span><span className="block">{p.conditional ? <span className="text-warn">Conditional</span> : <Due date={p.due} short />}</span></>} />), <Empty compact icon={ReceiptText} title="No payments expected" action={<Button size="sm" icon={Plus} onClick={() => go('/invoices/new')}>Create invoice</Button>} />)}</Card>;
    }
    case 'projects': {
      const xs = d.projects.filter(isActiveProject);
      return <Card flush title="Active projects" action={xs.length > 4 && <LinkButton to="/projects" variant="ghost" size="sm">All {xs.length}</LinkButton>}>{list(xs.slice(0, 4).map((p) => { const m = projectMoney(p, d.transactions); return <li key={p.id} className="border-t first:border-t-0"><Link to={`/projects/${p.id}`} className="block px-4 py-3 transition-colors hover:bg-raise focus-visible:-outline-offset-2 md:px-5"><span className="flex justify-between gap-3"><span className="min-w-0"><span className="block truncate font-medium">{p.name}</span><span className="block truncate text-[13px] text-mute">{clientName(d, p.clientId) || p.service}</span></span><span className="shrink-0 text-right text-[13px]"><Badge>{p.status}</Badge>{p.deadline && !p.completedAt && <span className="block"><Due date={p.deadline} short /></span>}</span></span><span className="mt-2.5 flex items-center gap-3"><span className="flex-1"><Progress value={p.progress} label={`${p.name}, work done`} /></span><span className="num text-[13px] text-mute">{p.progress}%</span></span>{p.agreedCents > 0 && <span className="num mt-1.5 block text-[13px] text-mute">{fmtMoney(m.received)} received of {fmtMoney(p.agreedCents)}{m.conditional && ', conditional'}</span>}</Link></li>; }), <Empty compact icon={FolderKanban} title="No active projects" action={<Button size="sm" icon={Plus} onClick={() => openForm('projects')}>Add project</Button>} />)}</Card>;
    }
    case 'deals': {
      const xs = d.deals.filter(isOpen).sort((a, b) => dealValue(b) * probabilityOf(b) - dealValue(a) * probabilityOf(a));
      return <Card flush title="Pending deals" sub={xs.length ? 'Most likely value first' : undefined} action={xs.length > 0 && <LinkButton to="/pipeline" variant="ghost" size="sm">All {xs.length}</LinkButton>}>{list(xs.slice(0, 5).map((x) => <Row key={x.id} onClick={() => openForm('deals', { id: x.id })} title={x.title} sub={x.nextAction || clientName(d, x.clientId)} right={<><span className="font-medium">{fmtMoney(dealValue(x))}</span><span className="block text-mute">{x.stage}</span></>} />), <Empty compact icon={Kanban} title="No open deals" action={<Button size="sm" icon={Plus} onClick={() => openForm('deals')}>Add lead</Button>} />)}</Card>;
    }
    case 'deadlines': {
      const xs = d.projects.filter((p) => isActiveProject(p) && p.deadline && !p.completedAt && p.deadline <= addDays(now, 30)).sort((a, b) => a.deadline.localeCompare(b.deadline));
      return <Card flush title="Project deadlines" sub="Overdue and the next 30 days">{list(xs.slice(0, 5).map((p) => <Row key={p.id} to={`/projects/${p.id}`} title={p.name} sub={clientName(d, p.clientId)} right={<Due date={p.deadline} short />} />), <Empty compact icon={CalendarClock} title="No deadlines in the next 30 days" action={<LinkButton size="sm" to="/calendar">Open calendar</LinkButton>} />)}</Card>;
    }
    case 'goal': {
      const g = annualGoal(d), p = g && goalProgress(g, d), show = (n: number) => (g && isMoneyGoal(g) ? fmtMoney(n, { whole: true }) : String(n));
      return <Card title="Annual goal" sub={g?.name}>{g && p ? <><p className="flex flex-wrap items-baseline gap-x-2"><span className="figure text-[30px]">{show(p.current)}</span><span className="text-mute">of {show(g.target)}</span></p><div className="mt-3"><Progress value={p.pct} label={g.name} /></div><p className="mt-2.5 text-[14px] text-mute">{fmtPct(p.pct)}. {p.reached ? 'Target reached.' : `${show(p.remaining)} to go`}{g.deadline && !p.reached && ` by ${fmtDay(g.deadline)}`}</p></> : <Empty compact icon={Target} title="No annual target" action={<Button size="sm" icon={Plus} onClick={() => openForm('goals', { defaults: { isAnnualTarget: true } })}>Set a target</Button>} />}</Card>;
    }
    case 'profit': {
      const b = chartBounds(d.transactions, { from: '', to: '' }), from = [addMonths(startOfMonth(now), -5), startOfMonth(b.from)].sort().at(-1)!, rows = monthly(d.transactions, from, now);
      return <ChartCard title="Monthly profit" sub="Received minus expenses" head={['Month', 'Net profit']} empty="Profit appears once a payment or an expense is recorded." rows={rows.some((m) => m.revenue || m.expenses) ? rows.map((m) => [fmtMonth(m.month), fmtMoney(m.profit)]) : []}><ProfitBars rows={rows} /></ChartCard>;
    }
    case 'activity': return <Card flush title="Recent activity">{list([...d.activity].filter((a) => !['days', 'subjects', 'study', 'workouts'].includes(a.entity)).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6).map((a) => <li key={a.id} className="border-t px-4 py-2.5 first:border-t-0 md:px-5"><span className="block break-words">{a.message}</span><span className="text-[13px] text-mute">{fmtStamp(a.createdAt)}</span></li>), <Empty compact title="No activity yet" body="Changes you make are listed here." />)}</Card>;
    case 'clients': { const xs = topSlices(revenueByClient(d, range)); return <ChartCard title="Revenue by client" sub={SPAN[period]} head={['Client', 'Received']} empty="No client payments in this period." rows={xs.map((x) => [x.label, fmtMoney(x.value)])}><Bars rows={xs} /></ChartCard>; }
    case 'services': { const xs = topSlices(revenueByService(d, range)); return <ChartCard title="Revenue by service" sub={SPAN[period]} head={['Service', 'Received']} empty="Uses the service type of each paid project." rows={xs.map((x) => [x.label, fmtMoney(x.value)])}><Bars rows={xs} /></ChartCard>; }
    case 'stages': { const xs = byStage(d.deals.filter(isOpen)).filter((x) => x.count); return <ChartCard title="Pipeline by stage" sub="Potential value, not revenue" head={['Stage', 'Deals', 'Value']} empty="Stages appear when they hold a deal." rows={xs.map((x) => [x.stage, x.count, fmtMoney(x.value)])}><Bars rows={xs.map((x) => ({ key: x.stage, label: x.stage, value: x.value, note: `(${x.count})` }))} /></ChartCard>; }
    case 'funnel': return <ChartCard title="Lead conversion funnel" sub="Deals that are at or past each stage" head={['Stage', 'Deals']} empty="Add your first lead to start the funnel." rows={d.deals.length ? funnel(d.deals).map((x) => [x.label, x.count]) : []}><Bars rows={funnel(d.deals).map((x) => ({ key: x.label, label: x.label, value: x.count }))} format={String} /></ChartCard>;
  }
}

/** Order and visibility, saved with the workspace so every device shows the same page. */
function Customize({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = useSettings(), order = arrange(s.dashboard.order), hidden = s.dashboard.hidden;
  const write = (f: (now: typeof s.dashboard) => Partial<typeof s.dashboard>) => act(() => edit('settings', s.id, {}, (now) => ({ dashboard: { ...now.dashboard, ...f(now.dashboard) } })));
  const move = (i: number, by: number) => { const x = [...order]; [x[i], x[i + by]] = [x[i + by], x[i]]; void write(() => ({ order: x })); };
  return (
    <Modal open={open} onClose={onClose} title="Customize the Overview" sub="The money summary always stays at the top" footer={<><Button onClick={() => write(() => ({ order: [], hidden: [] }))}>Reset</Button><Button variant="primary" onClick={onClose}>Done</Button></>}>
      <ul className="-mx-2">{order.map((id, i) => (
        <li key={id} className="flex items-center gap-1 border-t px-2 first:border-t-0">
          <label className="flex min-h-12 min-w-0 flex-1 items-center gap-3"><input type="checkbox" className="size-5 accent-(--gold)" checked={!hidden.includes(id)} onChange={(e) => { const on = e.target.checked; void write((now) => ({ hidden: on ? now.hidden.filter((x) => x !== id) : [...now.hidden.filter((x) => x !== id), id] })); }} /><span className={hidden.includes(id) ? 'text-mute' : ''}>{NAMES[id]}</span></label>
          <IconButton label={`Move ${NAMES[id]} up`} icon={ArrowUp} disabled={i === 0} onClick={() => move(i, -1)} /><IconButton label={`Move ${NAMES[id]} down`} icon={ArrowDown} disabled={i === order.length - 1} onClick={() => move(i, 1)} />
        </li>))}</ul>
    </Modal>
  );
}
