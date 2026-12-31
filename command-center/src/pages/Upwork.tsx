import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { patch } from '@/data/actions';
import { act } from '@/lib/files';
import { connectsPlan } from '@/domain/plan';
import { TemplateLibrary } from './messages';
import { Briefcase, Download, ExternalLink, HandCoins, MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react';
import { useData, useSettings } from '@/data/store';
import { UPWORK_STATUSES, VERIFICATION } from '@/domain/constants';
import { jobMoney, scoreJob, upworkStats } from '@/domain/upwork';
import { newId, type Settings, type UpworkJob } from '@/domain/schema';
import { currencySign, centsToInput, fmtMoney, fmtPct, parseMoney } from '@/domain/money';
import { fmtDay, today } from '@/domain/dates';
import { csvMoney, toCsv } from '@/data/csv';
import { downloadCsv } from '@/lib/files';
import { openForm } from '@/ui/state';
import { confirmDelete } from '@/entities/dialogs';
import { Badge, Button, Card, Empty, ExternalButton, FilterSelect, IconButton, Menu, Modal, Notice, Progress, SearchInput, Spacer, Stats, Tabs, Toolbar, cx } from '@/ui/kit';
import { DataTable } from '@/ui/DataTable';

export default function Upwork() {
  const d = useData();
  const s = upworkStats(d);
  const budget = useSettings().connectsBudgetCents;
  const [params, setParams] = useSearchParams();
  const view = (['connects', 'score', 'calculator', 'templates', 'catalog'] as const).find((x) => x === params.get('view')) ?? 'jobs';
  const setView = (v: string) => setParams(v === 'jobs' ? {} : { view: v }, { replace: true });
  const [q, setQ] = useState(''), [status, setStatus] = useState('');
  const [open, setOpen] = useState('');
  const t = q.trim().toLowerCase();
  const list = d.upworkJobs.filter((j) => (status ? j.status === status : j.status !== 'Archived') && (!t || j.title.toLowerCase().includes(t) || j.clientCountry.toLowerCase().includes(t)));
  const earn = (j: UpworkJob) => openForm('transactions', { defaults: { type: 'Income', method: 'Upwork', category: 'Milestone payment', upworkJobId: j.id, description: j.title } });
  const fee = (j: UpworkJob) => openForm('transactions', { defaults: { type: 'Expense', method: 'Upwork', category: 'Upwork fees', upworkJobId: j.id, description: `Upwork fee: ${j.title}` } });
  const job = d.upworkJobs.find((j) => j.id === open);
  return (
    <div className="space-y-4">
      <Tabs label="Section" value={view} onChange={setView} options={[{ id: 'jobs', label: 'Jobs and proposals' }, { id: 'connects', label: 'Connects' }, { id: 'score', label: 'Job score' }, { id: 'calculator', label: 'Calculator' }, { id: 'templates', label: 'Templates' }, { id: 'catalog', label: 'Project Catalog' }]} />
      {view === 'jobs' && <Stats className="grid-cols-2 md:grid-cols-3 xl:grid-cols-6" items={[
        { label: 'Proposals sent', value: s.proposals }, { label: 'View rate', value: fmtPct(s.viewRate) }, { label: 'Interview rate', value: fmtPct(s.interviewRate) }, { label: 'Win rate', value: fmtPct(s.winRate), sub: `${s.hired} hired` }, { label: 'Net received', value: fmtMoney(s.net), sub: 'Revenue minus fees' }, { label: 'Platform fees', value: fmtMoney(s.fees), sub: 'As recorded' },
      ]} />}
      {view === 'connects' && <Stats className="grid-cols-2 md:grid-cols-3 xl:grid-cols-6" items={[
        { label: 'Connects balance', value: s.balance, sub: s.purchased ? `${s.purchased} bought, ${s.spent} spent` : 'None purchased yet', tone: s.balance < 0 ? 'bad' : undefined }, { label: 'Connects this month', value: fmtMoney(s.monthCost), sub: budget ? `Planned budget ${fmtMoney(budget)}` : 'No budget set', tone: budget && s.monthCost > budget ? 'warn' : undefined }, { label: 'Spent on Connects', value: fmtMoney(s.connectsCost), sub: 'All time' }, { label: 'Acquisition cost', value: s.acquisitionCost == null ? '—' : fmtMoney(s.acquisitionCost), sub: 'Connects cost per hire' }, { label: 'Revenue generated', value: fmtMoney(s.revenue), sub: 'Received, before fees' }, { label: 'Return on Connects', value: fmtPct(s.roi), sub: s.roi == null ? 'Needs Connects spending' : 'After all costs' },
      ]} />}
      <Toolbar>
        {view === 'jobs' && <><SearchInput value={q} onChange={setQ} placeholder="Search jobs" /><FilterSelect label="Status" all="All current" value={status} onChange={setStatus} options={UPWORK_STATUSES} /></>}<Spacer />
        {view === 'jobs' && <IconButton label="Export jobs as CSV" icon={Download} className="border border-line-2" disabled={!list.length} onClick={() => downloadCsv(`aurex-upwork-${today()}.csv`, toCsv(list, [['Job', (j) => j.title], ['Link', (j) => j.jobUrl], ['Status', (j) => j.status], ['Submitted', (j) => j.submittedAt], ['Budget', (j) => csvMoney(j.budgetCents)], ['Proposed', (j) => csvMoney(j.proposedCents)], ['Connects spent', (j) => j.connectsSpent], ['Contract', (j) => csvMoney(j.contractCents)], ['Received', (j) => csvMoney(jobMoney(d, j.id).revenue)], ['Fees', (j) => csvMoney(jobMoney(d, j.id).fees)], ['Net', (j) => csvMoney(jobMoney(d, j.id).net)]]))} />}
        {view === 'connects' && <Button variant="primary" icon={Plus} onClick={() => openForm('connects')}>Record purchase</Button>}{view === 'jobs' && <Button variant="primary" icon={Plus} onClick={() => openForm('upworkJobs')}>Add job</Button>}
      </Toolbar>
      {view === 'jobs' && <DataTable caption="Upwork jobs" rows={list} onOpen={(j) => setOpen(j.id)} initialSort={['score', -1]}
        empty={<Empty icon={Briefcase} title={d.upworkJobs.length ? 'No jobs match' : 'No jobs saved yet'} body={d.upworkJobs.length ? undefined : 'Copy in the details of a job you are considering and compare its score before spending Connects.'} action={!d.upworkJobs.length && <Button variant="primary" icon={Plus} onClick={() => openForm('upworkJobs')}>Add job</Button>} />}
        actions={(j) => <Menu trigger={<IconButton label={`Actions for ${j.title}`} icon={MoreHorizontal} />} items={[{ label: 'Edit', icon: Pencil, onSelect: () => openForm('upworkJobs', { id: j.id }) }, { label: 'Record earnings', icon: HandCoins, onSelect: () => earn(j) }, null, { label: 'Delete', icon: Trash2, danger: true, onSelect: () => confirmDelete('upworkJobs', j.id) }]} />}
        cols={[
          { key: 'title', label: 'Job', cell: (j) => <><span className="block truncate">{j.title}</span><span className="block text-[13px] font-normal text-mute">{[j.clientCountry, j.paymentVerified !== 'Unknown' && `payment ${j.paymentVerified.toLowerCase()}`].filter(Boolean).join(', ')}</span></>, sort: (j) => j.title.toLowerCase() },
          { key: 'score', label: 'Score', cell: (j) => { const x = scoreJob(j); return x.score == null ? <span className="text-mute">Not rated</span> : <>{x.score} <span className="text-mute">/ 100</span></>; }, sort: (j) => scoreJob(j).score ?? '' },
          { key: 'status', label: 'Status', cell: (j) => <Badge>{j.status}</Badge>, sort: (j) => UPWORK_STATUSES.indexOf(j.status) }, { key: 'budget', label: 'Budget', right: true, cell: (j) => (j.budgetCents == null ? '—' : fmtMoney(j.budgetCents)), sort: (j) => j.budgetCents ?? '' },
          { key: 'c', label: 'Connects', right: true, wide: true, cell: (j) => j.connectsSpent, sort: (j) => j.connectsSpent }, { key: 'net', label: 'Net received', right: true, cell: (j) => fmtMoney(jobMoney(d, j.id).net), sort: (j) => jobMoney(d, j.id).net },
        ]} />}
      {view === 'connects' && <>
        {budget > 0 && <Card title="Monthly budget" sub="A plan. It becomes an expense only when you record a purchase."><div className="num mb-2 flex justify-between"><span>{fmtMoney(s.monthCost)} spent this month</span><span className="text-mute">{fmtMoney(budget)} planned</span></div><Progress value={(s.monthCost / budget) * 100} label="Connects budget used" /></Card>}
        <DataTable caption="Connects" rows={d.connects} onOpen={(c) => openForm('connects', { id: c.id })} initialSort={['date', -1]} empty={<Empty icon={Briefcase} title="No Connects purchased yet" body="Record a purchase to start the balance. Connects spent are taken from each job." action={<Button variant="primary" onClick={() => openForm('connects')}>Record purchase</Button>} />}
          actions={(c) => <IconButton label="Delete entry" icon={Trash2} onClick={() => confirmDelete('connects', c.id)} />}
          cols={[{ key: 'kind', label: 'Entry', cell: (c) => <>{c.kind}<span className="block text-[13px] font-normal text-mute">{c.notes}</span></> }, { key: 'date', label: 'Date', cell: (c) => fmtDay(c.date), sort: (c) => c.date }, { key: 'count', label: 'Connects', right: true, cell: (c) => c.count, sort: (c) => c.count }, { key: 'cost', label: 'Cost', right: true, cell: (c) => fmtMoney(c.costCents), sort: (c) => c.costCents }]} />
      </>}
      {view === 'score' && <Scorer />}
      {view === 'calculator' && <Calculator />}
      {view === 'templates' && <TemplateLibrary kind="Upwork proposal" />}
      {view === 'catalog' && <Catalog />}
      <Notice>Everything here is typed in by you. The app does not connect to Upwork, read its pages, or send proposals.</Notice>
      <Modal wide open={!!job} onClose={() => setOpen('')} title={job?.title ?? ''} sub={job?.status} footer={job && <>{job.jobUrl && <ExternalButton size="md" href={job.jobUrl} icon={ExternalLink}>Open job</ExternalButton>}<Button onClick={() => { setOpen(''); fee(job); }}>Record fee</Button><Button onClick={() => { setOpen(''); earn(job); }}>Record earnings</Button><Button variant="primary" icon={Pencil} onClick={() => { setOpen(''); openForm('upworkJobs', { id: job.id }); }}>Edit</Button></>}>
        {job && <div className="space-y-5">
          <Stats items={[{ label: 'Contract value', value: job.contractCents == null ? '—' : fmtMoney(job.contractCents), sub: 'Agreed' }, { label: 'Received', value: fmtMoney(jobMoney(d, job.id).revenue) }, { label: 'Actual fees', value: fmtMoney(jobMoney(d, job.id).fees) }, { label: 'Net received', value: fmtMoney(jobMoney(d, job.id).net) }]} />
          <Card tone="hero"><ScoreView j={job} /><Facts j={job} /></Card>
          {job.coverLetter && <div><h3 className="mb-1">Cover letter</h3><p className="whitespace-pre-wrap break-words rounded-md border bg-card p-3" dir="auto">{job.coverLetter}</p></div>}{job.notes && <div><h3 className="mb-1">Notes</h3><p className="whitespace-pre-wrap break-words" dir="auto">{job.notes}</p></div>}
        </div>}
      </Modal>
    </div>
  );
}
type Scored = Parameters<typeof scoreJob>[0];
function ScoreView({ j }: { j: Scored }) {
  const s = scoreJob(j);
  return <div><div className="mb-5"><span className="figure text-[60px] text-champagne">{s.score ?? '—'}</span><span className="ml-3 text-mute">{s.score == null ? 'Add at least one detail to get a score' : `out of 100, from ${s.coverage}% of the factors`}</span></div>
    <ul className="space-y-2.5">{s.parts.map((p) => <li key={p.label}><div className="mb-1 flex justify-between gap-3 text-[13px]"><span>{p.label} <span className="text-mute">({p.weight}% weight). {p.note}</span></span><span className="num shrink-0">{p.value == null ? <span className="text-mute">Unknown</span> : Math.round(p.value * 100)}</span></div><Progress value={(p.value ?? 0) * 100} label={p.label} /></li>)}</ul>
    <p className="mt-3 text-[13px] text-mute">A way to compare jobs, not a chance of winning. Unknown factors are left out.</p></div>;
}
function Scorer() {
  const [v, set] = useState<Record<string, string>>({ paymentVerified: 'Unknown' });
  const n = (k: string, max: number) => { const x = v[k]?.trim(); return x && /^\d+(\.\d+)?$/.test(x) && +x <= max ? +x : null; };
  const j: Scored = { budgetCents: parseMoney(v.budget ?? ''), paymentVerified: v.paymentVerified as Scored['paymentVerified'], hireRate: n('hireRate', 100), clientRating: n('rating', 5), proposalsCount: n('proposals', 9999), connectsRequired: n('connects', 999), relevance: n('relevance', 5) || null, complexity: n('complexity', 5) || null };
  const input = (k: string, label: string) => <label className="text-[13px] font-medium">{label}<input className="input num mt-1 font-normal" inputMode="decimal" value={v[k] ?? ''} onChange={(e) => set({ ...v, [k]: e.target.value })} /></label>;
  return <div className="grid gap-4 lg:grid-cols-2"><Card title="Job details"><div className="grid grid-cols-2 gap-3.5">{input('budget', 'Budget ($)')}<label className="text-[13px] font-medium">Payment verification<select className="input mt-1 font-normal" value={v.paymentVerified} onChange={(e) => set({ ...v, paymentVerified: e.target.value })}>{VERIFICATION.map((x) => <option key={x}>{x}</option>)}</select></label>{input('hireRate', 'Hire rate %')}{input('rating', 'Client rating (0 to 5)')}{input('proposals', 'Proposals already sent')}{input('connects', 'Connects required')}{input('relevance', 'Relevance (1 to 5)')}{input('complexity', 'Complexity (1 to 5)')}</div>
    <Button className="mt-4" icon={Plus} onClick={() => openForm('upworkJobs', { defaults: { ...j, budgetCents: j.budgetCents } })}>Save as a job</Button></Card><Card tone="hero" title="Evaluation"><ScoreView j={j} /></Card></div>;
}

/** What was copied from the job post, said plainly. Missing details say so. */
function Facts({ j }: { j: UpworkJob }) {
  const x: [string, string][] = [['Advertised budget', j.budgetCents == null ? 'Not noted' : fmtMoney(j.budgetCents)], ['Your price', j.proposedCents == null ? 'Not noted' : fmtMoney(j.proposedCents)], ['Payment method', j.paymentVerified === 'Unknown' ? 'Not noted' : j.paymentVerified], ['Client rating', j.clientRating == null ? 'Not noted' : `${j.clientRating} of 5`], ['Hire rate', j.hireRate == null ? 'Not noted' : `${j.hireRate}%`], ['Proposals already sent', j.proposalsCount == null ? 'Not noted' : String(j.proposalsCount)], ['Connects', `${j.connectsSpent} spent${j.connectsRequired == null ? '' : ` of ${j.connectsRequired} required`}`], ['Interview', j.interview]];
  return <dl className="mt-5 grid grid-cols-2 gap-x-5 gap-y-3 border-t pt-4 sm:grid-cols-4">{x.map(([k, v]) => <div key={k}><dt className="text-[13px] text-mute">{k}</dt><dd className="num font-medium">{v}</dd></div>)}</dl>;
}
/** What one proposal could cost and return, from your own figures. No Upwork price or fee is built in. */
function Calculator() {
  const s = useSettings();
  const [v, set] = useState({ connects: '', price: s.connectPriceCents == null ? '' : centsToInput(s.connectPriceCents), proposed: '', fee: s.platformFeePercent == null ? '' : String(s.platformFeePercent), expenses: '0' });
  const n = (x: string, max: number) => (/^\d+(\.\d+)?$/.test(x.trim()) && +x <= max ? +x : null);
  const c = { connects: n(v.connects, 999), priceEachCents: parseMoney(v.price), proposedCents: parseMoney(v.proposed), feePercent: n(v.fee, 100), expensesCents: parseMoney(v.expenses) };
  const ok = Object.values(c).every((x) => x != null), p = ok ? connectsPlan(c as never) : null;
  const field = (k: keyof typeof v, label: string, money?: boolean, hint?: string) => <label className="block text-[13px] font-medium">{label}<span className="relative mt-1 block">{money && <span className="pointer-events-none absolute inset-y-0 left-3 grid place-items-center font-normal text-mute" aria-hidden>{currencySign()}</span>}<input inputMode="decimal" className={cx('input num font-normal', money && '!pl-7')} value={v[k]} onChange={(e) => set({ ...v, [k]: e.target.value })} /></span>{hint && <span className="mt-1 block font-normal text-mute">{hint}</span>}</label>;
  const changed = c.priceEachCents !== s.connectPriceCents || c.feePercent !== s.platformFeePercent;
  return <div className="grid items-start gap-4 lg:grid-cols-2">
    <Card title="Your figures" sub="Check the current Connects price and fee on Upwork first"><div className="grid grid-cols-2 gap-3.5">{field('connects', 'Connects for this job')}{field('price', 'Price of one Connect', true)}{field('proposed', 'Proposed value', true)}{field('fee', 'Platform fee %')}{field('expenses', 'Other expenses', true)}</div>{changed && c.priceEachCents != null && c.feePercent != null && <Button size="sm" className="mt-4" onClick={() => act(() => patch('settings', s, { connectPriceCents: c.priceEachCents, platformFeePercent: c.feePercent }), 'Remembered for next time')}>Remember the price and fee</Button>}</Card>
    <Card tone="hero" title="Estimate" sub="If the job is won and paid in full">{p ? <><p className="text-[14px] text-mute">Estimated net</p><p className={cx('figure mt-1 text-[48px]', p.net < 0 ? 'text-bad' : 'text-champagne')}>{fmtMoney(p.net)}</p><dl className="mt-4 divide-y">{([['Proposed value', c.proposedCents!], ['Platform fee', -p.fee], ['Other expenses', -c.expensesCents!], ['Connects cost', -p.cost]] as const).map(([k, x]) => <div key={k} className="flex justify-between py-2.5"><dt className="text-mute">{k}</dt><dd className="num font-medium">{fmtMoney(x)}</dd></div>)}</dl><p className="mt-3 text-[13px] text-mute">The Connects are spent whether or not you win: {fmtMoney(p.cost)} is at risk. Nothing here is recorded.</p></> : <p className="text-mute">Fill in every box to see the estimate.</p>}</Card>
  </div>;
}
type Offer = Settings['catalog'][number];
/** Planning for Upwork's Project Catalog. Publishing is done on Upwork, by you. */
function Catalog() {
  const s = useSettings(), [edit, setEdit] = useState<Offer | null>(null), [price, setPrice] = useState(''), [bad, setBad] = useState('');
  const open = (o: Offer) => { setEdit(o); setPrice(centsToInput(o.fromCents)); setBad(''); };
  const save = async () => { const c = parseMoney(price); if (!edit!.name.trim() || c == null) { setBad('Enter a name and a price.'); return; } const o = { ...edit!, name: edit!.name.trim(), fromCents: c }; const list = s.catalog.some((x) => x.id === o.id) ? s.catalog.map((x) => (x.id === o.id ? o : x)) : [...s.catalog, o]; if (await act(() => patch('settings', s, { catalog: list }), 'Catalog plan saved')) setEdit(null); };
  return <div className="space-y-4"><div className="flex flex-wrap items-center justify-between gap-3"><p className="text-mute">Your planned offers and starting prices.</p><Button variant="primary" icon={Plus} onClick={() => open({ id: newId('cat'), name: '', fromCents: 0, scope: '' })}>Add offer</Button></div>
    {s.catalog.length ? <ul className="grid gap-4 md:grid-cols-3">{s.catalog.map((o) => <li key={o.id}><Card className="h-full"><p className="font-medium">{o.name}</p><p className="mt-3"><span className="text-[13px] text-mute">From </span><span className="figure text-[34px]">{fmtMoney(o.fromCents, { whole: true })}</span></p><p dir="auto" className="mt-3 min-h-10 whitespace-pre-wrap break-words text-[14px] text-mute">{o.scope || 'No scope written yet.'}</p><div className="mt-4 flex gap-2"><Button size="sm" icon={Pencil} onClick={() => open(o)}>Edit</Button><Button size="sm" variant="ghost" onClick={() => act(() => patch('settings', s, { catalog: s.catalog.filter((x) => x.id !== o.id) }), `${o.name} removed`)}>Remove</Button></div></Card></li>)}</ul> : <Card tone="quiet"><Empty icon={Briefcase} title="No offers planned" /></Card>}
    <Modal open={!!edit} onClose={() => setEdit(null)} title="Catalog offer" footer={<><Button onClick={() => setEdit(null)}>Cancel</Button><Button variant="primary" onClick={save}>Save offer</Button></>}>{edit && <div className="space-y-3.5"><label className="block text-[13px] font-medium">Offer<input className="input mt-1 font-normal" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></label><label className="block text-[13px] font-medium">Starting price ($)<input inputMode="decimal" className="input num mt-1 font-normal" value={price} onChange={(e) => setPrice(e.target.value)} /></label><label className="block text-[13px] font-medium">What is included<textarea dir="auto" rows={4} className="input mt-1 font-normal" value={edit.scope} onChange={(e) => setEdit({ ...edit, scope: e.target.value })} /></label>{bad && <p role="alert" className="text-bad">{bad}</p>}</div>}</Modal>
  </div>;
}
