import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { ArrowDownLeft, ArrowRightLeft, ArrowUpRight, Download, MoreHorizontal, Pencil, Plus, Printer, Trash2, Undo2, Wallet } from 'lucide-react';
import { useData, useSettings } from '@/data/store';
import { PAYMENT_METHODS, TXN_CATEGORIES, TXN_STATUSES, TXN_TYPES } from '@/domain/constants';
import { chartBounds, clientProfitability, expensesByCategory, invoiceView, monthly, presetRange, receivables, monthFigures, projectProfitability, recurringExpenses, revenueByMethod, revenueByCategory, revenueByClient, revenueByService, totals, type Range } from '@/domain/finance';
import type { Transaction } from '@/domain/schema';
import { fmtDay, fmtMonth, inRange, monthOf, monthsBetween, today } from '@/domain/dates';
import { currencySign, fmtExact, fmtMoney, parseMoney, percentOf, sum } from '@/domain/money';
import { planMoney, projectsNeeded } from '@/domain/plan';
import { savedInMonth } from '@/domain/savings';
import { patch, save } from '@/data/actions';
import { csvMoney, toCsv } from '@/data/csv';
import { act, downloadCsv } from '@/lib/files';
import { openForm } from '@/ui/state';
import { confirmDelete } from '@/entities/dialogs';
import { Badge, Button, Card, Empty, FilterSelect, IconButton, Menu, Mark, Money, Notice, SearchInput, Spacer, Stats, Tabs, Toolbar, cx } from '@/ui/kit';
import { DataTable } from '@/ui/DataTable';
import { Bars, ChartCard, MoneyBars, topSlices } from '@/ui/charts';
import { clientName, projectName } from './shared';

export const PRESETS = [{ id: 'all', label: 'All time' }, { id: 'month', label: 'This month' }, { id: '30d', label: 'Last 30 days' }, { id: '90d', label: 'Last 90 days' }, { id: 'year', label: 'This year' }, { id: 'lastyear', label: 'Last year' }, { id: 'custom', label: 'Custom dates' }];
export function RangePicker({ preset, setPreset, range, setRange }: { preset: string; setPreset: (p: string) => void; range: Range; setRange: (r: Range) => void }) {
  const bad = !!range.from && !!range.to && range.to < range.from;
  return <>
    <FilterSelect label="Date range" value={preset} onChange={(p) => { setPreset(p); if (p !== 'custom') setRange(presetRange(p)); }} options={PRESETS} />
    {preset === 'custom' && <><input type="date" aria-label="From" className="input !w-40 !min-h-9 !py-1" value={range.from} max={range.to || undefined} onChange={(e) => setRange({ ...range, from: e.target.value })} /><input type="date" aria-label="To" aria-invalid={bad || undefined} className="input !w-40 !min-h-9 !py-1" value={range.to} min={range.from || undefined} onChange={(e) => setRange({ ...range, to: e.target.value })} />{bad && <span role="alert" className="text-[13px] text-bad">The end is before the start</span>}</>}
  </>;
}
export const rangeText = (r: Range) => (!r.from && !r.to ? 'All time' : `${r.from ? fmtDay(r.from) : 'Start'} to ${r.to ? fmtDay(r.to) : 'today'}`);
const editTxn = (t: Transaction) => openForm(t.connectsId ? 'connects' : 'transactions', { id: t.connectsId || t.id });

export default function Finance() {
  const d = useData();
  const [params, setParams] = useSearchParams();
  const view = (['reports', 'closing', 'planner', 'summary'] as const).find((x) => x === params.get('view')) ?? 'ledger';
  const setView = (v: string) => setParams(v === 'ledger' ? {} : { view: v }, { replace: true });
  const ranged = view !== 'closing' && view !== 'planner';
  const [preset, setPreset] = useState('all');
  const [range, setRange] = useState<Range>(presetRange('all'));
  const [q, setQ] = useState(''), [type, setType] = useState(''), [cat, setCat] = useState(''), [status, setStatus] = useState(''), [method, setMethod] = useState('');
  const t = totals(d.transactions, range);
  const r = receivables(d);
  const list = useMemo(() => { const s = q.trim().toLowerCase(); return d.transactions.filter((x) => inRange(x.date, range.from, range.to) && (!type || x.type === type) && (!cat || x.category === cat) && (!status || x.status === status) && (!method || x.method === method) && (!s || [x.description, x.category, clientName(d, x.clientId), projectName(d, x.projectId)].some((y) => y.toLowerCase().includes(s)))); }, [d, q, type, cat, status, method, range]);
  const pending = sum(d.invoices.filter((i) => i.state === 'Issued'), (i) => invoiceView(i, d.transactions).balance);
  const icon = { Income: ArrowDownLeft, Refund: Undo2, Expense: ArrowUpRight, Transfer: ArrowRightLeft };
  const add = (defaults: Record<string, unknown>) => openForm('transactions', { defaults });
  const exportCsv = () => downloadCsv(`aurex-transactions-${today()}.csv`, toCsv([...list].sort((a, b) => a.date.localeCompare(b.date)), [['Date', (x) => x.date], ['Type', (x) => x.type], ['Status', (x) => x.status], ['Category', (x) => x.category], ['Description', (x) => x.description], ['Client', (x) => clientName(d, x.clientId)], ['Project', (x) => projectName(d, x.projectId)], ['Invoice', (x) => d.invoices.find((i) => i.id === x.invoiceId)?.number ?? ''], ['Method', (x) => x.method], ['Amount', (x) => csvMoney(x.amountCents)], ['Counted as revenue', (x) => csvMoney(x.status !== 'Completed' ? 0 : x.type === 'Income' ? x.amountCents : x.type === 'Refund' ? -x.amountCents : 0)], ['Counted as expense', (x) => csvMoney(x.status === 'Completed' && x.type === 'Expense' ? x.amountCents : 0)]]));
  return (
    <div className="space-y-4">
      <Tabs label="Section" value={view} onChange={setView} options={[{ id: 'ledger', label: 'Transactions' }, { id: 'reports', label: 'Reports' }, { id: 'closing', label: 'Monthly closing' }, { id: 'planner', label: 'Planner' }, { id: 'summary', label: 'Printable summary' }]} />
      {ranged && <><Toolbar>
        <RangePicker {...{ preset, setPreset, range, setRange }} /><Spacer />
        <Menu trigger={<Button variant="primary" icon={Plus}>Record</Button>} items={[
          { label: 'Payment received', icon: ArrowDownLeft, onSelect: () => add({}) }, { label: 'Business expense', icon: ArrowUpRight, onSelect: () => add({ type: 'Expense', category: 'Software subscriptions', method: 'Other' }) },
          { label: 'Refund', icon: Undo2, onSelect: () => add({ type: 'Refund', category: 'Refund' }) }, { label: 'Internal transfer', icon: ArrowRightLeft, onSelect: () => add({ type: 'Transfer', category: 'Internal transfer' }) },
        ]} />
      </Toolbar>
      <Card tone="hero"><dl className="grid gap-x-6 gap-y-5 max-md:grid-cols-2 md:grid-cols-[1.3fr_1fr_1fr] md:gap-x-10">
        {([['Received revenue', t.revenue, t.refunds ? `After ${fmtMoney(t.refunds)} refunded` : rangeText(range)], ['Business expenses', t.expenses, rangeText(range)], ['Net profit', t.profit, 'Received minus expenses']] as const).map(([l, c, note], i) => <div key={l} className={i ? '' : 'max-md:col-span-2'}><dt className="text-[14px] text-mute">{l}</dt><dd className={cx('figure mt-1.5', i ? 'text-[26px] md:text-[30px]' : 'text-[clamp(36px,11vw,50px)] text-champagne', i === 2 && c < 0 && 'text-bad')}><Money cents={c} /></dd><dd className="mt-1.5 text-[13px] text-mute">{note}</dd></div>)}
      </dl></Card>
      <Stats className="grid-cols-2" items={[{ label: 'Outstanding now', value: fmtMoney(r.confirmed), sub: r.conditional ? `Plus ${fmtMoney(r.conditional)} conditional` : 'Confirmed work' }, { label: 'Unpaid invoices', value: fmtMoney(pending), sub: 'Part of outstanding' }]} /></>}
      {view === 'ledger' && <div>
        <Toolbar><SearchInput value={q} onChange={setQ} placeholder="Search transactions" /><FilterSelect label="Type" all="All types" value={type} onChange={setType} options={TXN_TYPES} /><FilterSelect label="Category" all="All categories" value={cat} onChange={setCat} options={TXN_CATEGORIES} /><FilterSelect label="Status" all="Any status" value={status} onChange={setStatus} options={TXN_STATUSES} /><FilterSelect label="Method" all="All methods" value={method} onChange={setMethod} options={PAYMENT_METHODS} /><Spacer /><Button icon={Download} disabled={!list.length} onClick={exportCsv}>Export CSV</Button></Toolbar>
        <DataTable caption="Transactions" rows={list} initialSort={['date', -1]} onOpen={editTxn}
          empty={d.transactions.length ? <Empty icon={Wallet} title="No transactions match" body="Widen the dates or clear a filter." /> : <Empty icon={Wallet} title="No transactions yet" body="Record a payment when money arrives, or an expense when money leaves." action={<Button variant="primary" onClick={() => add({})}>Record payment</Button>} />}
          actions={(x) => <Menu trigger={<IconButton label="Transaction actions" icon={MoreHorizontal} />} items={[{ label: 'Edit', icon: Pencil, onSelect: () => editTxn(x) }, { label: 'Delete', icon: Trash2, danger: true, onSelect: () => confirmDelete('transactions', x.id) }]} />}
          cols={[
            { key: 'desc', label: 'Transaction', sort: (x) => (x.description || x.category).toLowerCase(), cell: (x) => { const I = icon[x.type]; return <span className="flex items-center gap-3"><I size={16} className="shrink-0 text-mute" aria-hidden /><span className="min-w-0"><span className="block truncate">{x.description || x.category}</span><span className="block truncate text-[13px] font-normal text-mute">{x.type === 'Transfer' ? `${x.fromAccount} to ${x.toAccount}` : [x.type, x.description && x.category, clientName(d, x.clientId)].filter(Boolean).join(', ')}</span></span></span>; } },
            { key: 'date', label: 'Date', cell: (x) => fmtDay(x.date), sort: (x) => x.date }, { key: 'method', label: 'Method', wide: true, cell: (x) => (x.type === 'Transfer' ? '—' : x.method), sort: (x) => x.method },
            { key: 'status', label: 'Status', cell: (x) => <Badge>{x.status}</Badge>, sort: (x) => x.status },
            { key: 'amount', label: 'Amount', right: true, sort: (x) => (x.type === 'Expense' || x.type === 'Refund' ? -1 : 1) * x.amountCents, cell: (x) => <span className={x.status !== 'Completed' ? 'text-mute' : x.type === 'Income' ? 'text-ok' : ''}>{x.type === 'Income' ? '+' : x.type === 'Transfer' ? '' : '−'}{fmtMoney(x.amountCents)}</span> },
          ]} />
      </div>}
      {view === 'reports' && <Reports range={range} />}
      {view === 'closing' && <Closing />}
      {view === 'planner' && <Planner />}
      {view === 'summary' && <Summary range={range} />}
    </div>
  );
}
function Reports({ range }: { range: Range }) {
  const d = useData();
  const b = chartBounds(d.transactions, range);
  const rows = monthly(d.transactions, b.from, b.to);
  const any = rows.some((m) => m.revenue || m.expenses);
  const years = [...new Set(d.transactions.map((t) => t.date.slice(0, 4)))].sort().reverse();
  const rec = recurringExpenses(d.transactions);
  const chart = (title: string, sub: string, xs: { key: string; label: string; value: number }[], empty: string) => { const y = topSlices(xs); return <ChartCard title={title} sub={sub} head={[title, 'Amount']} rows={y.map((x) => [x.label, fmtMoney(x.value)])} empty={empty}><Bars rows={y} /></ChartCard>; };
  const profit = clientProfitability(d, range), projects = projectProfitability(d, range);
  return <div className="space-y-4">
    <ChartCard title="Monthly report" sub={rangeText(range)} head={['Month', 'Received', 'Expenses', 'Profit']} rows={any ? rows.map((m) => [fmtMonth(m.month), fmtMoney(m.revenue), fmtMoney(m.expenses), fmtMoney(m.profit)]) : []} empty="No completed transactions in these dates."><MoneyBars rows={rows} both /></ChartCard>
    <div className="grid gap-4 md:grid-cols-2">
      {chart('Revenue by client', 'Payments minus refunds', revenueByClient(d, range), 'No revenue in these dates.')}
      {chart('Revenue by service', 'From the linked project', revenueByService(d, range), 'No revenue in these dates.')}
      {chart('Revenue by category', 'Deposits, final payments and more', revenueByCategory(d, range), 'No revenue in these dates.')}
      {chart('Revenue by payment method', 'How the money arrived', revenueByMethod(d, range), 'No revenue in these dates.')}
      {chart('Expenses by category', 'Completed costs', expensesByCategory(d, range), 'No expenses in these dates.')}
      <Card title="Annual report" flush>{years.length ? <table className="report w-full"><thead><tr className="text-[13px] text-mute"><th className="px-4 py-2 text-left font-medium">Year</th>{['Received', 'Expenses', 'Profit'].map((h) => <th key={h} className="px-4 py-2 text-right font-medium">{h}</th>)}</tr></thead><tbody>{years.map((y) => { const t = totals(d.transactions, { from: `${y}-01-01`, to: `${y}-12-31` }); return <tr key={y} className="num border-t"><td className="px-4 py-2 font-medium">{y}</td>{[t.revenue, t.expenses, t.profit].map((v, i) => <td key={i} className="px-4 py-2 text-right">{fmtMoney(v)}</td>)}</tr>; })}</tbody></table> : <Empty compact title="No years to report yet" />}</Card>
      <Card title="Client profitability" sub="Received minus costs linked to the client" flush>{profit.length ? <table className="report w-full"><thead><tr className="text-[13px] text-mute"><th className="px-4 py-2 text-left font-medium">Client</th>{['Received', 'Costs', 'Profit'].map((h) => <th key={h} className="px-4 py-2 text-right font-medium">{h}</th>)}</tr></thead><tbody>{profit.map((p) => <tr key={p.client.id} className="num border-t"><td className="max-w-40 truncate px-4 py-2 font-medium">{p.client.name}</td>{[p.revenue, p.costs, p.profit].map((v, i) => <td key={i} className="px-4 py-2 text-right">{fmtMoney(v)}</td>)}</tr>)}</tbody></table> : <Empty compact title="No client payments or costs in these dates" />}</Card>
      <Card title="Project profitability" sub="Received minus costs linked to the project" flush>{projects.length ? <table className="report w-full"><thead><tr className="text-[13px] text-mute"><th className="px-4 py-2 text-left font-medium">Project</th>{['Received', 'Costs', 'Profit'].map((h) => <th key={h} className="px-4 py-2 text-right font-medium">{h}</th>)}</tr></thead><tbody>{projects.map((p) => <tr key={p.project.id} className="num border-t"><td className="max-w-40 truncate px-4 py-2 font-medium">{p.project.name}</td>{[p.revenue, p.costs, p.profit].map((v, i) => <td key={i} className="px-4 py-2 text-right">{fmtMoney(v)}</td>)}</tr>)}</tbody></table> : <Empty compact title="No project payments or costs in these dates" />}</Card>
      <Card title="Recurring costs" sub={rec.items.length ? `About ${fmtMoney(rec.monthly)} a month` : undefined} flush>{rec.items.length ? <ul>{rec.items.map(({ txn, monthly: m }) => <li key={txn.id} className="flex justify-between gap-3 border-t px-4 py-2.5"><span>{txn.description || txn.category}<span className="block text-[13px] text-mute">{fmtMoney(txn.amountCents)} {txn.recurrence.toLowerCase()}, last {fmtDay(txn.date)}</span></span><span className="num">{fmtMoney(m)} a month</span></li>)}</ul> : <Empty compact title="No recurring costs" body="Mark an expense as recurring to see your monthly commitment." />}</Card>
    </div>
  </div>;
}
/** A look back at one month. Closing keeps a copy of the figures, and later corrections are pointed out, not hidden. */
function Closing() {
  const d = useData(), now = today(), dates = d.transactions.map((t) => t.date).sort();
  const months = monthsBetween(dates[0] && dates[0] < now ? dates[0] : now, now).reverse();
  const [month, setMonth] = useState(months[1] ?? months[0]);
  const f = monthFigures(d, month), done = d.closings.find((c) => c.month === month), r = receivables(d);
  const moved = done && (done.revenueCents !== f.revenueCents || done.expensesCents !== f.expensesCents);
  const [notes, setNotes] = useState<string | null>(null), text = notes ?? done?.notes ?? '';
  const figures = { revenueCents: f.revenueCents, expensesCents: f.expensesCents, profitCents: f.profitCents, outstandingCents: r.confirmed, conditionalCents: r.conditional, closedOn: now };
  const close = async () => { if (await act(() => save('closings', { ...(done ?? { id: `clo_${month}`, month }), ...figures, notes: text }), `${fmtMonth(month)} closed`)) setNotes(null); };
  return <div className="grid items-start gap-4 lg:grid-cols-[1.4fr_1fr]">
    <Card title={fmtMonth(month)} sub={done ? `Closed on ${fmtDay(done.closedOn)}` : month === monthOf(now) ? 'This month is not over yet' : 'Not closed yet'} action={<FilterSelect label="Month" value={month} onChange={(m) => { setMonth(m); setNotes(null); }} options={months.map((m) => ({ id: m, label: fmtMonth(m) }))} />}>
      <dl className="divide-y">{([['Received revenue', f.revenueCents], ['Business expenses', f.expensesCents], ['Net profit', f.profitCents]] as const).map(([k, v]) => <div key={k} className="flex items-baseline justify-between gap-3 py-3"><dt className="text-mute">{k}</dt><dd className={cx('figure text-[24px]', v < 0 && 'text-bad')}>{fmtMoney(v)}</dd></div>)}</dl>
      <div className="space-y-2.5">{f.pending > 0 && <Notice tone="warn">{f.pending} pending {f.pending === 1 ? 'transaction is' : 'transactions are'} not counted. Complete or cancel {f.pending === 1 ? 'it' : 'them'} before closing.</Notice>}
        {moved && <Notice tone="warn">The records changed after closing. It was closed at {fmtMoney(done.revenueCents)} received and {fmtMoney(done.expensesCents)} spent.</Notice>}
        {!f.count && <Notice>No transactions in this month.</Notice>}</div>
      <label className="mt-4 block text-[13px] font-medium">What to remember about this month<textarea dir="auto" rows={3} className="input mt-1 font-normal" value={text} onChange={(e) => setNotes(e.target.value)} /></label>
      <div className="mt-3 flex flex-wrap justify-end gap-2">{done && notes !== null && !moved && <Button onClick={async () => { if (await act(() => patch('closings', done, { notes: text }), 'Note saved')) setNotes(null); }}>Save note</Button>}<Button variant="primary" onClick={close}>{done ? 'Close again with today’s figures' : 'Close month'}</Button></div>
      <p className="mt-3 text-[13px] text-mute">Closing keeps a copy for comparison. It does not lock or change any transaction.</p>
    </Card>
    <Card title="Closed months" flush>{d.closings.length ? <ul className="border-t">{[...d.closings].sort((a, b) => b.month.localeCompare(a.month)).map((c) => <li key={c.id} className="flex items-center border-t pr-1 first:border-t-0"><button type="button" onClick={() => { setMonth(c.month); setNotes(null); }} className="flex min-h-13 flex-1 items-center justify-between gap-3 px-4 py-2 text-left hover:bg-raise md:px-5"><span className="font-medium">{fmtMonth(c.month)}<span className="block text-[13px] font-normal text-mute">{fmtMoney(c.outstandingCents)} outstanding when closed</span></span><span className="num text-right">{fmtMoney(c.profitCents)}<span className="block text-[13px] text-mute">net profit</span></span></button><IconButton label={`Delete closing for ${fmtMonth(c.month)}`} icon={Trash2} size={15} onClick={() => confirmDelete('closings', c.id)} /></li>)}</ul> : <Empty compact title="No months closed yet" body="Close a month once its payments and costs are complete." />}</Card>
  </div>;
}

/** Hypothetical figures only. Nothing typed here is saved or counted. */
function Planner() {
  const d = useData(), s = useSettings(), month = monthOf(today());
  const [v, set] = useState({ projects: '3', average: '300', fee: '0', expenses: '50', months: '6', save: '20', target: '1000' });
  const n = (x: string, max: number) => (/^\d+(\.\d+)?$/.test(x.trim()) && +x <= max ? +x : null);
  const input = { projects: n(v.projects, 999), averageCents: parseMoney(v.average), feePercent: n(v.fee, 100), expensesCents: parseMoney(v.expenses), months: n(v.months, 120), savePercent: n(v.save, 100) };
  const ok = Object.values(input).every((x) => x != null), p = ok ? planMoney(input as never) : null, target = parseMoney(v.target), need = ok && target != null ? projectsNeeded(target, input as never) : null;
  const field = (k: keyof typeof v, label: string, money?: boolean) => <label className="block text-[13px] font-medium">{label}<span className="relative mt-1 block">{money && <span className="pointer-events-none absolute inset-y-0 left-3 grid place-items-center font-normal text-mute" aria-hidden>{currencySign()}</span>}<input inputMode="decimal" className={cx('input num font-normal', money && '!pl-7')} value={v[k]} onChange={(e) => set({ ...v, [k]: e.target.value })} /></span></label>;
  const profit = monthFigures(d, month).profitCents, saved = savedInMonth(d.savings, month), pc = input.savePercent ?? 0, suggest = profit > 0 ? percentOf(profit, pc) : 0;
  return <div className="space-y-4"><Notice tone="gold">A calculator. Nothing here is saved, and none of it counts as revenue, expenses or savings.</Notice>
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <Card title="What if" sub="Change any figure"><div className="grid grid-cols-2 gap-3.5">{field('projects', 'Projects a month')}{field('average', 'Average price', true)}{field('fee', 'Platform fees %')}{field('expenses', 'Monthly expenses', true)}{field('months', 'For how many months')}{field('save', 'Share of profit to save %')}</div></Card>
      <Card tone="hero" title="Hypothetical result">{p ? <><p className="text-[14px] text-mute">Profit a month</p><p className={cx('figure mt-1 text-[44px]', p.profit < 0 ? 'text-bad' : 'text-champagne')}>{fmtMoney(p.profit)}</p><dl className="mt-4 divide-y">{([['Revenue a month', p.revenue], ['Platform fees', p.fees], [`Revenue over ${v.months} months`, p.totalRevenue], [`Profit over ${v.months} months`, p.totalProfit], [`Saved over ${v.months} months at ${v.save}%`, p.totalSave]] as const).map(([k, c]) => <div key={k} className="flex justify-between gap-3 py-2.5"><dt className="text-mute">{k}</dt><dd className="num font-medium">{fmtMoney(c)}</dd></div>)}</dl></> : <p className="text-mute">Enter a number in every box to see the result.</p>}</Card>
      <Card title="Work back from a goal"><div className="max-w-xs">{field('target', 'Profit wanted each month', true)}</div><p className="mt-3">{need == null ? 'Enter the figures above first.' : <><strong>{need} {need === 1 ? 'project' : 'projects'} a month</strong> at {fmtMoney(input.averageCents ?? 0)} each, after fees and expenses.</>}</p></Card>
      <Card title="Savings suggestion" sub={`From ${fmtMonth(month)}’s real profit of ${fmtMoney(profit)}`}><p>{suggest > 0 ? <>{pc}% would be <strong className="num">{fmtMoney(suggest)}</strong>. You have saved {fmtMoney(saved)} this month.</> : 'There is no profit this month to set aside yet.'}</p><p className="mt-1 text-[13px] text-mute">Only a suggestion. Nothing moves unless you record a contribution to {s.vehicle.name}.</p>{suggest > 0 && <Button size="sm" className="mt-3" onClick={() => openForm('savings', { defaults: { amountCents: suggest } })}>Review a contribution</Button>}</Card>
    </div></div>;
}
function Summary({ range }: { range: Range }) {
  const d = useData();
  const s = useSettings();
  const t = totals(d.transactions, range);
  const r = receivables(d);
  const b = chartBounds(d.transactions, range);
  const rows = monthly(d.transactions, b.from, b.to).filter((m) => m.revenue || m.expenses);
  const Table = ({ title, items }: { title: string; items: { label: string; value: number }[] }) => <section className="mt-6"><h3 className="mb-1 text-[14px]">{title}</h3>{items.length ? <table className="w-full"><tbody>{items.map((i) => <tr key={i.label} className="border-t"><td className="py-1.5">{i.label}</td><td className="num py-1.5 text-right">{fmtExact(i.value)}</td></tr>)}</tbody></table> : <p className="border-t py-1.5 text-[#64666e]">None in these dates</p>}</section>;
  return <div>
    <Toolbar><Button icon={Printer} onClick={() => print()}>Print or save as PDF</Button></Toolbar>
    <article className="paper mx-auto max-w-[210mm] rounded-lg border p-6 md:p-12">
      <header className="flex items-start justify-between border-b pb-4"><div className="flex items-center gap-3"><Mark className="h-6 text-[#9e7c37]" /><div><p className="text-[15px] font-semibold">{s.company}</p><p className="text-[#64666e]">Financial summary</p></div></div><p className="text-right text-[#64666e]">{rangeText(range)}<br />Prepared {fmtDay(today())}</p></header>
      <Table title="Result" items={[{ label: 'Received revenue, after refunds', value: t.revenue }, { label: 'Business expenses', value: t.expenses }, { label: 'Net business profit', value: t.profit }]} />
      <Table title="Money owed today" items={[{ label: 'Outstanding on confirmed work', value: r.confirmed }, { label: 'Conditional on agreement', value: r.conditional }]} />
      <Table title="Revenue by client" items={revenueByClient(d, range)} /><Table title="Expenses by category" items={expensesByCategory(d, range)} />
      <section className="mt-6"><h3 className="mb-1 text-[14px]">By month</h3>{rows.length ? <table className="w-full"><thead><tr className="text-[#64666e]"><th className="py-1 text-left font-normal">Month</th>{['Received', 'Expenses', 'Profit'].map((h) => <th key={h} className="py-1 text-right font-normal">{h}</th>)}</tr></thead><tbody>{rows.map((m) => <tr key={m.month} className="num border-t"><td className="py-1.5">{fmtMonth(m.month)}</td>{[m.revenue, m.expenses, m.profit].map((v, i) => <td key={i} className="py-1.5 text-right">{fmtExact(v)}</td>)}</tr>)}</tbody></table> : <p className="border-t py-1.5 text-[#64666e]">No activity in these dates</p>}</section>
      <p className="mt-8 text-[11.5px] text-[#64666e]">Internal record from entries made in AUREX Command Center. Not an audited statement. Personal savings are excluded.</p>
    </article>
  </div>;
}
