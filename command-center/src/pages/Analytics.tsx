import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { useData } from '@/data/store';
import { chartBounds, invoiceView, monthly, presetRange, projectMoney, recurringExpenses, revenueByService, revenueBySource, totals, type Range } from '@/domain/finance';
import { funnel, pipelineStats } from '@/domain/sales';
import { businessStats } from '@/domain/work';
import { upworkStats } from '@/domain/upwork';
import { addDays, addMonths, diffDays, endOfMonth, fmtDay, fmtMonth, monthOf, startOfMonth, today } from '@/domain/dates';
import { fmtMoney, fmtPct, ratio } from '@/domain/money';
import { csvMoney, toCsv } from '@/data/csv';
import { downloadCsv } from '@/lib/files';
import { Badge, Button, Card, Empty, Row, Spacer, Stats, Toolbar, cx } from '@/ui/kit';
import { Bars, ChartCard, MoneyBars, topSlices } from '@/ui/charts';
import { clientName } from './shared';
import { RangePicker, rangeText } from './Finance';

const change = (now: number, before: number) => { const r = before > 0 ? ((now - before) / before) * 100 : null; return r == null ? null : `${r >= 0 ? '+' : ''}${r.toFixed(0)}%`; };
export default function Analytics() {
  const d = useData();
  const now = today();
  const [preset, setPreset] = useState('all');
  const [range, setRange] = useState<Range>(presetRange('all'));
  const v = useMemo(() => {
    const b = chartBounds(d.transactions, range);
    const prev = range.from && range.to ? { from: addDays(range.from, -(diffDays(range.to, range.from) + 1)), to: addDays(range.from, -1) } : null;
    return { rows: monthly(d.transactions, b.from, b.to), t: totals(d.transactions, range), prev: prev && totals(d.transactions, prev), prevRange: prev, pipe: pipelineStats(d.deals, range), biz: businessStats(d, range.from, range.to), up: upworkStats(d), rec: recurringExpenses(d.transactions), service: topSlices(revenueByService(d, range)), source: topSlices(revenueBySource(d, range)) };
  }, [d, range]);
  const last = startOfMonth(addMonths(startOfMonth(now), -1));
  const cm = totals(d.transactions, { from: startOfMonth(now), to: endOfMonth(now) }), pm = totals(d.transactions, { from: last, to: endOfMonth(last) });
  const open = d.invoices.map((i) => ({ i, v: invoiceView(i, d.transactions) })).filter((x) => x.i.state === 'Issued' && x.v.balance > 0).sort((a, b) => a.i.dueDate.localeCompare(b.i.dueDate));
  const projects = d.projects.map((p) => ({ p, m: projectMoney(p, d.transactions) })).filter((x) => x.m.received || x.m.costs).sort((a, b) => b.m.profit - a.m.profit);
  const any = v.rows.some((m) => m.revenue || m.expenses);
  const growth = v.rows.map((m, i) => ({ ...m, growth: i && v.rows[i - 1].revenue > 0 ? ((m.revenue - v.rows[i - 1].revenue) / v.rows[i - 1].revenue) * 100 : null }));
  const report = () => downloadCsv(`aurex-report-${now}.csv`, toCsv<[string, string, string | number]>([
    ['Period', 'Range', rangeText(range)], ['Money', 'Received revenue', csvMoney(v.t.revenue)], ['Money', 'Expenses', csvMoney(v.t.expenses)], ['Money', 'Net profit', csvMoney(v.t.profit)],
    ['Sales', 'Won deals', v.pipe.won], ['Sales', 'Lost deals', v.pipe.lost], ['Sales', 'Conversion rate %', v.pipe.conversion?.toFixed(1) ?? 'No closed deals'], ['Sales', 'Average contract', v.pipe.average == null ? 'No won deals' : csvMoney(v.pipe.average)],
    ['Sales', 'Clients acquired', v.biz.acquired], ['Sales', 'Client acquisition cost', v.biz.cac == null ? 'No new paying clients' : csvMoney(v.biz.cac)], ['Projects', 'Average completion days', v.biz.avgDays ?? 'No completed projects'],
    ...v.service.map((x): [string, string, number | string] => ['Revenue by service', x.label, csvMoney(x.value)]), ...v.source.map((x): [string, string, number | string] => ['Revenue by channel', x.label, csvMoney(x.value)]),
    ...growth.map((m): [string, string, number | string] => ['Monthly revenue', m.month, csvMoney(m.revenue)]), ...projects.map((x): [string, string, number | string] => ['Project profit', x.p.name, csvMoney(x.m.profit)]),
  ], [['Section', (r) => r[0]], ['Measure', (r) => r[1]], ['Value', (r) => r[2]]]));
  const cmp = (label: string, a: number, b: number, upGood = true) => { const c = change(a, b); return <tr key={label} className="num border-t"><td className="px-4 py-2 font-medium">{label}</td><td className="px-4 py-2 text-right">{fmtMoney(a)}</td><td className="px-4 py-2 text-right text-mute">{fmtMoney(b)}</td><td className={cx('px-4 py-2 text-right', c && a !== b && ((a > b) === upGood ? 'text-ok' : 'text-bad'))}>{c ?? <span className="text-mute" title="There is nothing in the earlier period to compare with">No base</span>}</td></tr>; };
  return (
    <div className="space-y-4">
      <Toolbar><RangePicker {...{ preset, setPreset, range, setRange }} /><Spacer /><Button icon={Download} onClick={report}>Export report</Button></Toolbar>
      <Stats className="grid-cols-2 md:grid-cols-4" items={[
        { label: 'Received revenue', value: fmtMoney(v.t.revenue), sub: v.prev ? `${fmtMoney(v.prev.revenue)} in the period before` : rangeText(range) }, { label: 'Net profit', value: fmtMoney(v.t.profit), tone: v.t.profit < 0 ? 'bad' : undefined, sub: ratio(v.t.profit, v.t.revenue) == null ? 'No revenue in these dates' : `${fmtPct(ratio(v.t.profit, v.t.revenue))} margin` },
        { label: 'Lead conversion rate', value: fmtPct(v.pipe.conversion), sub: v.pipe.conversion == null ? 'No closed deals in these dates' : `${v.pipe.won} won, ${v.pipe.lost} lost` }, { label: 'Average contract value', value: v.pipe.average == null ? '—' : fmtMoney(v.pipe.average), sub: v.pipe.average == null ? 'No won deals' : 'Won deals' },
        { label: 'Client acquisition cost', value: v.biz.cac == null ? '—' : fmtMoney(v.biz.cac), sub: v.biz.cac == null ? `${fmtMoney(v.biz.spend)} spent, no new paying clients` : `${v.biz.acquired} new, ads and Connects` }, { label: 'Average completion time', value: v.biz.avgDays == null ? '—' : `${v.biz.avgDays} days`, sub: v.biz.avgDays == null ? 'No completed projects with a start date' : `${v.biz.completed} projects` },
        { label: 'Recurring costs', value: `${fmtMoney(v.rec.monthly)}`, sub: 'A month, at current rates' }, { label: 'Outstanding invoices', value: open.length, sub: fmtMoney(open.reduce((a, x) => a + x.v.balance, 0)) },
      ]} />
      <div className="grid gap-4 lg:grid-cols-3">
        <ChartCard className="lg:col-span-2" title="Monthly revenue growth" sub="Growth is shown only where the month before had revenue" head={['Month', 'Received', 'Expenses', 'Growth']} empty="No completed transactions in these dates." rows={any ? growth.map((m) => [fmtMonth(m.month), fmtMoney(m.revenue), fmtMoney(m.expenses), fmtPct(m.growth)]) : []}><MoneyBars rows={v.rows} both /></ChartCard>
        <Card title="This month and last" sub={`${fmtMonth(monthOf(now))} against ${fmtMonth(last)}`} flush><table className="report w-full text-[13.5px]"><thead><tr className="text-[13px] text-mute"><th /><th className="px-4 py-2 text-right font-medium">This</th><th className="px-4 py-2 text-right font-medium">Last</th><th className="px-4 py-2 text-right font-medium">Change</th></tr></thead><tbody>{cmp('Received', cm.revenue, pm.revenue)}{cmp('Expenses', cm.expenses, pm.expenses, false)}{cmp('Profit', cm.profit, pm.profit)}</tbody></table></Card>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <ChartCard title="Revenue by acquisition channel" sub="Where each paying client came from" head={['Channel', 'Received']} rows={v.source.map((x) => [x.label, fmtMoney(x.value)])} empty="Uses the source set on each paying client."><Bars rows={v.source} /></ChartCard>
        <ChartCard title="Revenue by service" head={['Service', 'Received']} rows={v.service.map((x) => [x.label, fmtMoney(x.value)])} empty="Uses the service type of each paid project."><Bars rows={v.service} /></ChartCard>
        <ChartCard title="Sales funnel" sub="All deals, by the stage they have reached" head={['Stage', 'Deals', 'Of all deals']} rows={d.deals.length ? funnel(d.deals).map((x) => [x.label, x.count, fmtPct(ratio(x.count, d.deals.length))]) : []} empty="Add deals to see where they stop."><Bars format={String} rows={funnel(d.deals).map((x) => ({ key: x.label, label: x.label, value: x.count, note: fmtPct(ratio(x.count, d.deals.length)) }))} /></ChartCard>
        <Card title="Upwork performance" sub="All time"><dl className="divide-y">{([['Proposals sent', v.up.proposals], ['View rate', fmtPct(v.up.viewRate)], ['Interview rate', fmtPct(v.up.interviewRate)], ['Win rate', fmtPct(v.up.winRate)], ['Spent on Connects', fmtMoney(v.up.connectsCost)], ['Net received', fmtMoney(v.up.net)], ['Return on Connects', fmtPct(v.up.roi)]] as const).map(([k, x]) => <div key={k} className="num flex justify-between py-2"><dt className="text-mute">{k}</dt><dd>{x}</dd></div>)}</dl>{!v.up.proposals && <p className="mt-2 text-[13px] text-mute">Rates appear after your first submitted proposal.</p>}</Card>
        <Card title="Project profitability" sub="Received minus linked costs, all time" flush>{projects.length ? <ul className="border-t">{projects.map((x) => <Row key={x.p.id} to={`/projects/${x.p.id}`} title={x.p.name} sub={`${fmtMoney(x.m.received)} received, ${fmtMoney(x.m.costs)} costs`} right={<span className={x.m.profit < 0 ? 'text-bad' : ''}>{fmtMoney(x.m.profit)}</span>} />)}</ul> : <Empty compact title="No project money yet" body="Link payments and costs to projects to compare them." />}</Card>
        <Card title="Outstanding invoices" flush>{open.length ? <ul className="border-t">{open.map((x) => <Row key={x.i.id} to={`/invoices/${x.i.id}`} title={x.i.number} sub={`${clientName(d, x.i.clientId)}${x.i.dueDate ? `, due ${fmtDay(x.i.dueDate)}` : ''}`} right={<>{fmtMoney(x.v.balance)}<span className="block"><Badge>{x.v.status}</Badge></span></>} />)}</ul> : <Empty compact title="No unpaid invoices" />}</Card>
      </div>
    </div>
  );
}
