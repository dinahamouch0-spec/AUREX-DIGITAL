import { Fragment, useMemo } from 'react';
import { Link, useNavigate } from 'react-router';
import { Focus, FolderKanban, Kanban, Plus, ReceiptText } from 'lucide-react';
import { useData, useSettings } from '@/data/store';
import { Badge, Button, Card, Empty, LinkButton, Progress, Row, Stats, Mark, cx } from '@/ui/kit';
import { Bars, ChartCard, MoneyBars, topSlices } from '@/ui/charts';
import { ALL_TIME, chartBounds, monthly, projectMoney, revenueByClient, revenueByService, totals, upcomingPayments } from '@/domain/finance';
import { byStage, dealValue, funnel, isOpen, moneyLadder, pipelineStats, probabilityOf } from '@/domain/sales';
import { annualGoal, goalProgress } from '@/domain/goals';
import { isActiveClient, isActiveProject, suggestPriorities } from '@/domain/work';
import { addDays, addMonths, endOfMonth, fmtDay, fmtLong, fmtMonth, fmtStamp, monthOf, startOfMonth, today } from '@/domain/dates';
import { fmtMoney, fmtPct } from '@/domain/money';
import { quickActions } from '@/layout/quick';
import { openForm } from '@/ui/state';
import { clientName, Due, TaskRow } from './shared';

export default function Overview() {
  const d = useData();
  const s = useSettings();
  const go = useNavigate();
  const now = today();
  const v = useMemo(() => {
    const open = d.tasks.filter((t) => t.status !== 'Done');
    const bounds = chartBounds(d.transactions, ALL_TIME);
    const from = [addMonths(startOfMonth(now), -5), startOfMonth(bounds.from)].sort().at(-1)!;
    return {
      ladder: moneyLadder(d), all: totals(d.transactions), month: totals(d.transactions, { from: startOfMonth(now), to: endOfMonth(now) }),
      pipe: pipelineStats(d.deals), open, due: open.filter((t) => t.dueDate === now), late: open.filter((t) => t.dueDate && t.dueDate < now),
      series: monthly(d.transactions, from, bounds.to), goal: annualGoal(d),
      deadlines: d.projects.filter((p) => isActiveProject(p) && p.deadline && !p.completedAt && p.deadline <= addDays(now, 30)).sort((a, b) => a.deadline.localeCompare(b.deadline)),
      payments: upcomingPayments(d).slice(0, 5), active: d.projects.filter(isActiveProject),
    };
  }, [d, now]);
  const moneyMoved = d.transactions.some((t) => t.status === 'Completed' && t.type !== 'Transfer');
  const chosen = d.reviews.find((r) => r.date === now)?.priorityTaskIds.map((id) => d.tasks.find((t) => t.id === id)).filter((t) => t != null) ?? [];
  const top = chosen.length ? chosen : suggestPriorities(d.tasks);
  const deals = d.deals.filter(isOpen).sort((a, b) => dealValue(b) * probabilityOf(b) - dealValue(a) * probabilityOf(a)).slice(0, 5);
  const gp = v.goal && goalProgress(v.goal, d);
  const stages = byStage(d.deals.filter(isOpen)).filter((x) => x.count);
  const clients = topSlices(revenueByClient(d, ALL_TIME)), services = topSlices(revenueByService(d, ALL_TIME));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><p className="text-xl font-semibold tracking-tight">{s.founder ? `Welcome, ${s.founder}` : s.company}</p><p className="text-mute xl:hidden">{fmtLong(now)}</p></div>
        <LinkButton to="/founder" icon={Focus}>Founder Mode</LinkButton>
      </div>

      <Ladder l={v.ladder} />
      <Stats className="grid-cols-2 md:grid-cols-3 xl:grid-cols-5" items={[
        { label: 'Net business profit', value: fmtMoney(v.all.profit), sub: 'Received minus expenses', tone: v.all.profit < 0 ? 'bad' : undefined, to: '/finance' },
        { label: 'Business expenses', value: fmtMoney(v.all.expenses), to: '/finance' },
        { label: `Received in ${fmtMonth(monthOf(now)).split(' ')[0]}`, value: fmtMoney(v.month.revenue), to: '/finance' },
        { label: 'Active clients', value: d.clients.filter(isActiveClient).length, to: '/clients' },
        { label: 'Active projects', value: v.active.length, to: '/projects' },
        { label: 'Pending deals', value: v.pipe.open, to: '/pipeline' },
        { label: 'Weighted pipeline', value: fmtMoney(v.pipe.weighted), sub: 'Value × probability', to: '/pipeline' },
        { label: 'Tasks due today', value: v.due.length, to: '/tasks' },
        { label: 'Overdue tasks', value: v.late.length, tone: v.late.length ? 'bad' : undefined, to: '/tasks' },
        { label: 'Deadlines in 30 days', value: v.deadlines.length, to: '/calendar' },
      ]} />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2" flush title="Today’s priorities" sub={chosen.length ? 'Chosen in Founder Mode' : top.length ? 'Suggested from due dates and priority' : undefined} action={<Button size="sm" icon={Plus} onClick={() => openForm('tasks')}>Add task</Button>}>
          {top.length ? <ul className="pb-1">{top.map((t) => <TaskRow key={t.id} task={t} />)}</ul> : <Empty compact title="Nothing on today’s list" body="Add the one task that would move the business forward." />}
        </Card>
        <Card title="Annual target" action={<Link to="/goals" className="text-[13px] text-gold-ink hover:underline">All goals</Link>}>
          {v.goal && gp ? <div>
            <p className="text-mute">{v.goal.name}</p>
            <p className="num mt-2 text-2xl font-semibold tracking-tight">{fmtMoney(gp.current)} <span className="text-base font-normal text-mute">of {fmtMoney(v.goal.target, { whole: true })}</span></p>
            <div className="my-3"><Progress value={gp.pct} label={v.goal.name} /></div>
            <p className="num text-[13px] text-mute">{v.goal.startDate > now ? `Starts counting on ${fmtDay(v.goal.startDate)}` : `${fmtPct(gp.pct, 1)} reached, ${fmtMoney(gp.remaining)} to go`}</p>
          </div> : <Empty compact title="No annual target set" body="Mark a revenue goal as the annual target to follow it here." action={<Button size="sm" onClick={() => openForm('goals', { defaults: { metric: 'Revenue in period', isAnnualTarget: true, startDate: `${now.slice(0, 4)}-01-01`, deadline: `${now.slice(0, 4)}-12-31` } })}>Set a target</Button>} />}
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <ChartCard className="lg:col-span-2" title="Revenue and expenses" sub="Completed payments and costs by month" head={['Month', 'Received', 'Expenses', 'Profit']} empty="Record a payment or an expense and the months fill in." rows={moneyMoved ? v.series.map((m) => [fmtMonth(m.month), fmtMoney(m.revenue), fmtMoney(m.expenses), fmtMoney(m.profit)]) : []}><MoneyBars rows={v.series} both /></ChartCard>
        <Card title="Quick actions" flush><ul className="grid grid-cols-2 gap-px border-t bg-line">{quickActions(go).map((a) => <li key={a.label}><button type="button" onClick={a.onSelect} className="flex min-h-15 w-full items-center gap-2.5 bg-card px-4 text-left text-[13.5px] font-medium transition-colors hover:bg-raise focus-visible:-outline-offset-2"><a.icon size={16} className="shrink-0 text-gold-ink" aria-hidden />{a.label}</button></li>)}</ul></Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card flush title="Active projects" action={<Link to="/projects" className="text-[13px] text-gold-ink hover:underline">All projects</Link>}>
          {v.active.length ? <ul className="border-t">{v.active.slice(0, 5).map((p) => { const m = projectMoney(p, d.transactions); return <Row key={p.id} to={`/projects/${p.id}`} title={p.name} sub={p.statusNote || clientName(d, p.clientId)} right={<><Badge>{p.status}</Badge><span className="block text-mute">{m.outstanding ? `${fmtMoney(m.outstanding)} ${m.conditional ? 'conditional' : 'due'}` : m.paid ? 'Paid' : 'No price set'}</span></>} />; })}</ul> : <Empty compact icon={FolderKanban} title="No active projects" />}
        </Card>
        <Card flush title="Sales opportunities" action={<Link to="/pipeline" className="text-[13px] text-gold-ink hover:underline">Open pipeline</Link>}>
          {deals.length ? <ul className="border-t">{deals.map((x) => <Row key={x.id} onClick={() => openForm('deals', { id: x.id })} title={x.title} sub={x.nextAction || clientName(d, x.clientId)} right={<>{fmtMoney(dealValue(x))}<span className="block text-mute">{x.stage}</span></>} />)}</ul> : <Empty compact icon={Kanban} title="No open deals" action={<Button size="sm" icon={Plus} onClick={() => openForm('deals')}>Add lead</Button>} />}
        </Card>
        <Card flush title="Upcoming payments" sub="Expected, not received">
          {v.payments.length ? <ul className="border-t">{v.payments.map((p) => <Row key={p.id} to={p.to} title={p.label} sub={clientName(d, p.clientId)} right={<>{fmtMoney(p.amount)}<span className="block">{p.conditional ? <span className="text-warn">Conditional</span> : <Due date={p.due} short />}</span></>} />)}</ul> : <Empty compact icon={ReceiptText} title="No payments expected" />}
        </Card>
        <Card flush title="Project deadlines" sub="Next 30 days and overdue">
          {v.deadlines.length ? <ul className="border-t">{v.deadlines.slice(0, 5).map((p) => <Row key={p.id} to={`/projects/${p.id}`} title={p.name} sub={clientName(d, p.clientId)} right={<Due date={p.deadline} short />} />)}</ul> : <Empty compact title="No deadlines in the next 30 days" />}
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <ChartCard title="Monthly revenue" head={['Month', 'Received']} empty="Revenue appears once a payment is completed." rows={v.series.some((m) => m.revenue) ? v.series.map((m) => [fmtMonth(m.month), fmtMoney(m.revenue)]) : []}><MoneyBars rows={v.series} height={200} /></ChartCard>
        <ChartCard title="Revenue by client" head={['Client', 'Received']} empty="Link payments to clients to compare them." rows={clients.map((x) => [x.label, fmtMoney(x.value)])}><Bars rows={clients} /></ChartCard>
        <ChartCard title="Revenue by service" head={['Service', 'Received']} empty="Uses the service type of each paid project." rows={services.map((x) => [x.label, fmtMoney(x.value)])}><Bars rows={services} /></ChartCard>
        <ChartCard title="Lead conversion funnel" sub="Deals that are at or past each stage" head={['Stage', 'Deals']} empty="Add your first lead to start the funnel." rows={d.deals.length ? funnel(d.deals).map((x) => [x.label, x.count]) : []}><Bars rows={funnel(d.deals).map((x) => ({ key: x.label, label: x.label, value: x.count }))} format={String} /></ChartCard>
        <ChartCard title="Pipeline by stage" sub="Potential value, not revenue" head={['Stage', 'Deals', 'Value']} empty="Stages appear when they hold a deal." rows={stages.map((x) => [x.stage, x.count, fmtMoney(x.value)])}><Bars rows={stages.map((x) => ({ key: x.stage, label: x.stage, value: x.value, note: `(${x.count})` }))} /></ChartCard>
        <Card flush title="Recent activity">
          {d.activity.length ? <ul className="border-t">{[...d.activity].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 7).map((a) => <li key={a.id} className="border-t px-4 py-2 text-[13.5px] first:border-t-0"><span className="block break-words">{a.message}</span><span className="text-[12.5px] text-mute">{fmtStamp(a.createdAt)}</span></li>)}</ul> : <Empty compact title="No activity yet" body="Changes you make are listed here." />}
        </Card>
      </div>
    </div>
  );
}

/** The four kinds of money, in the order they turn into one another. */
export function Ladder({ l }: { l: ReturnType<typeof moneyLadder> }) {
  const steps = [
    { label: 'Potential', value: l.potential, note: 'Open deals, not yet agreed', to: '/pipeline' },
    { label: 'Agreed', value: l.agreed, note: 'Confirmed contracts', to: '/projects' },
    { label: 'Outstanding', value: l.outstanding, note: l.conditional ? `Plus ${fmtMoney(l.conditional)} conditional on agreement` : 'Owed on confirmed work', to: '/invoices' },
    { label: 'Received', value: l.received, note: 'Total revenue, in hand', to: '/finance', gold: true },
  ];
  return (
    <section aria-label="Where the money stands" className="grid rounded-lg border bg-card md:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1.15fr]">
      {steps.map((x, i) => (
        <Fragment key={x.label}>
          {i > 0 && <span className="hidden place-items-center md:grid" aria-hidden><Mark className="h-3.5 rotate-90 text-line-2" /></span>}
          <Link to={x.to} className={cx('flex items-baseline justify-between gap-3 border-t px-5 py-3.5 transition-colors first:border-t-0 hover:bg-raise focus-visible:-outline-offset-2 md:block md:border-t-0 md:py-5')}>
            <span className="text-[13.5px] text-mute">{x.label}<span className="block text-[12.5px] md:hidden">{x.note}</span></span>
            <span className={cx('num block shrink-0 text-xl font-semibold tracking-tight md:mt-1 md:text-[26px] md:leading-8', x.gold && 'text-gold-ink')}>{fmtMoney(x.value)}</span>
            <span className="mt-1 hidden text-[12.5px] text-mute md:block">{x.note}</span>
          </Link>
        </Fragment>
      ))}
    </section>
  );
}
