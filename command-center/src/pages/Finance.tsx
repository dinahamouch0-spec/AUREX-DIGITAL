import { useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowRightLeft, ArrowUpRight, Download, MoreHorizontal, Pencil, Plus, Printer, Trash2, Undo2, Wallet } from 'lucide-react';
import { useData, useSettings } from '@/data/store';
import { PAYMENT_METHODS, TXN_CATEGORIES, TXN_STATUSES, TXN_TYPES } from '@/domain/constants';
import { chartBounds, clientProfitability, expensesByCategory, invoiceView, monthly, presetRange, receivables, recurringExpenses, revenueByCategory, revenueByClient, revenueByService, totals, type Range } from '@/domain/finance';
import type { Transaction } from '@/domain/schema';
import { fmtDay, fmtMonth, inRange, today } from '@/domain/dates';
import { fmtMoney, sum } from '@/domain/money';
import { csvMoney, toCsv } from '@/data/csv';
import { downloadCsv } from '@/lib/files';
import { openForm } from '@/ui/state';
import { confirmDelete } from '@/entities/dialogs';
import { Badge, Button, Card, Empty, FilterSelect, IconButton, Menu, Mark, SearchInput, Spacer, Stats, Tabs, Toolbar } from '@/ui/kit';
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
  const [view, setView] = useState<'ledger' | 'reports' | 'summary'>('ledger');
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
      <Toolbar>
        <Tabs label="Section" value={view} onChange={setView} options={[{ id: 'ledger', label: 'Transactions' }, { id: 'reports', label: 'Reports' }, { id: 'summary', label: 'Printable summary' }]} />
        <RangePicker {...{ preset, setPreset, range, setRange }} /><Spacer />
        <Menu trigger={<Button variant="primary" icon={Plus}>Record</Button>} items={[
          { label: 'Payment received', icon: ArrowDownLeft, onSelect: () => add({}) }, { label: 'Business expense', icon: ArrowUpRight, onSelect: () => add({ type: 'Expense', category: 'Software subscriptions', method: 'Other' }) },
          { label: 'Refund', icon: Undo2, onSelect: () => add({ type: 'Refund', category: 'Refund' }) }, { label: 'Internal transfer', icon: ArrowRightLeft, onSelect: () => add({ type: 'Transfer', category: 'Internal transfer' }) },
        ]} />
      </Toolbar>
      <Stats className="grid-cols-2 md:grid-cols-3 xl:grid-cols-5" items={[
        { label: 'Received revenue', value: fmtMoney(t.revenue), sub: t.refunds ? `After ${fmtMoney(t.refunds)} refunded` : rangeText(range) }, { label: 'Business expenses', value: fmtMoney(t.expenses), sub: rangeText(range) },
        { label: 'Net profit', value: fmtMoney(t.profit), sub: 'Received minus expenses', tone: t.profit < 0 ? 'bad' : undefined },
        { label: 'Outstanding now', value: fmtMoney(r.confirmed), sub: r.conditional ? `Plus ${fmtMoney(r.conditional)} conditional` : 'Confirmed work' }, { label: 'Unpaid invoices', value: fmtMoney(pending), sub: 'Part of outstanding' },
      ]} />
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
  const profit = clientProfitability(d, range);
  return <div className="space-y-4">
    <ChartCard title="Monthly report" sub={rangeText(range)} head={['Month', 'Received', 'Expenses', 'Profit']} rows={any ? rows.map((m) => [fmtMonth(m.month), fmtMoney(m.revenue), fmtMoney(m.expenses), fmtMoney(m.profit)]) : []} empty="No completed transactions in these dates."><MoneyBars rows={rows} both /></ChartCard>
    <div className="grid gap-4 md:grid-cols-2">
      {chart('Revenue by client', 'Payments minus refunds', revenueByClient(d, range), 'No revenue in these dates.')}
      {chart('Revenue by service', 'From the linked project', revenueByService(d, range), 'No revenue in these dates.')}
      {chart('Revenue by category', 'Deposits, final payments and more', revenueByCategory(d, range), 'No revenue in these dates.')}
      {chart('Expenses by category', 'Completed costs', expensesByCategory(d, range), 'No expenses in these dates.')}
      <Card title="Annual report" flush>{years.length ? <table className="report w-full"><thead><tr className="text-[13px] text-mute"><th className="px-4 py-2 text-left font-medium">Year</th>{['Received', 'Expenses', 'Profit'].map((h) => <th key={h} className="px-4 py-2 text-right font-medium">{h}</th>)}</tr></thead><tbody>{years.map((y) => { const t = totals(d.transactions, { from: `${y}-01-01`, to: `${y}-12-31` }); return <tr key={y} className="num border-t"><td className="px-4 py-2 font-medium">{y}</td>{[t.revenue, t.expenses, t.profit].map((v, i) => <td key={i} className="px-4 py-2 text-right">{fmtMoney(v)}</td>)}</tr>; })}</tbody></table> : <Empty compact title="No years to report yet" />}</Card>
      <Card title="Client profitability" sub="Received minus costs linked to the client" flush>{profit.length ? <table className="report w-full"><thead><tr className="text-[13px] text-mute"><th className="px-4 py-2 text-left font-medium">Client</th>{['Received', 'Costs', 'Profit'].map((h) => <th key={h} className="px-4 py-2 text-right font-medium">{h}</th>)}</tr></thead><tbody>{profit.map((p) => <tr key={p.client.id} className="num border-t"><td className="max-w-40 truncate px-4 py-2 font-medium">{p.client.name}</td>{[p.revenue, p.costs, p.profit].map((v, i) => <td key={i} className="px-4 py-2 text-right">{fmtMoney(v)}</td>)}</tr>)}</tbody></table> : <Empty compact title="No client payments or costs in these dates" />}</Card>
      <Card title="Recurring costs" sub={rec.items.length ? `About ${fmtMoney(rec.monthly)} a month` : undefined} className="md:col-span-2" flush>{rec.items.length ? <ul>{rec.items.map(({ txn, monthly: m }) => <li key={txn.id} className="flex justify-between gap-3 border-t px-4 py-2.5"><span>{txn.description || txn.category}<span className="block text-[13px] text-mute">{fmtMoney(txn.amountCents)} {txn.recurrence.toLowerCase()}, last {fmtDay(txn.date)}</span></span><span className="num">{fmtMoney(m)} a month</span></li>)}</ul> : <Empty compact title="No recurring costs" body="Mark an expense as recurring to see your monthly commitment." />}</Card>
    </div>
  </div>;
}
function Summary({ range }: { range: Range }) {
  const d = useData();
  const s = useSettings();
  const t = totals(d.transactions, range);
  const r = receivables(d);
  const b = chartBounds(d.transactions, range);
  const rows = monthly(d.transactions, b.from, b.to).filter((m) => m.revenue || m.expenses);
  const Table = ({ title, items }: { title: string; items: { label: string; value: number }[] }) => <section className="mt-6"><h3 className="mb-1 text-[14px]">{title}</h3>{items.length ? <table className="w-full"><tbody>{items.map((i) => <tr key={i.label} className="border-t"><td className="py-1.5">{i.label}</td><td className="num py-1.5 text-right">{fmtMoney(i.value)}</td></tr>)}</tbody></table> : <p className="border-t py-1.5 text-[#64666e]">None in these dates</p>}</section>;
  return <div>
    <Toolbar><Button icon={Printer} onClick={() => print()}>Print or save as PDF</Button></Toolbar>
    <article className="paper mx-auto max-w-[210mm] rounded-lg border p-6 md:p-12">
      <header className="flex items-start justify-between border-b pb-4"><div className="flex items-center gap-3"><Mark className="h-6 text-[#9e7c37]" /><div><p className="text-[15px] font-semibold">{s.company}</p><p className="text-[#64666e]">Financial summary</p></div></div><p className="text-right text-[#64666e]">{rangeText(range)}<br />Prepared {fmtDay(today())}</p></header>
      <Table title="Result" items={[{ label: 'Received revenue, after refunds', value: t.revenue }, { label: 'Business expenses', value: t.expenses }, { label: 'Net business profit', value: t.profit }]} />
      <Table title="Money owed today" items={[{ label: 'Outstanding on confirmed work', value: r.confirmed }, { label: 'Conditional on agreement', value: r.conditional }]} />
      <Table title="Revenue by client" items={revenueByClient(d, range)} /><Table title="Expenses by category" items={expensesByCategory(d, range)} />
      <section className="mt-6"><h3 className="mb-1 text-[14px]">By month</h3>{rows.length ? <table className="w-full"><thead><tr className="text-[#64666e]"><th className="py-1 text-left font-normal">Month</th>{['Received', 'Expenses', 'Profit'].map((h) => <th key={h} className="py-1 text-right font-normal">{h}</th>)}</tr></thead><tbody>{rows.map((m) => <tr key={m.month} className="num border-t"><td className="py-1.5">{fmtMonth(m.month)}</td>{[m.revenue, m.expenses, m.profit].map((v, i) => <td key={i} className="py-1.5 text-right">{fmtMoney(v)}</td>)}</tr>)}</tbody></table> : <p className="border-t py-1.5 text-[#64666e]">No activity in these dates</p>}</section>
      <p className="mt-8 text-[11.5px] text-[#64666e]">Internal record from entries made in AUREX Command Center. Not an audited statement. Personal savings are excluded.</p>
    </article>
  </div>;
}
