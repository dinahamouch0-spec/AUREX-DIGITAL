import { useEffect, useRef, useState } from 'react';
import { Check, Camera, CarFront, MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react';
import { useData, useSettings } from '@/data/store';
import { save } from '@/data/actions';
import { projectCompletion, roadSteps, savedByMonth, savedInMonth, savingsBalance, savingsHistory, scenarios, signedSaving } from '@/domain/savings';
import { newId, type Vehicle } from '@/domain/schema';
import { centsToInput, fmtMoney, fmtPct, parseMoney, percentOf, sum } from '@/domain/money';
import { fmtDay, fmtMonth, today } from '@/domain/dates';
import { VEHICLE_FIELDS } from '@/entities/fields';
import { FieldForm } from '@/entities/FieldForm';
import { act, pickFile } from '@/lib/files';
import { Beast } from '@/ui/Beast';
import { CropDialog } from '@/ui/CropDialog';
import { toast } from 'sonner';
import { openForm } from '@/ui/state';
import { confirmDelete } from '@/entities/dialogs';
import { Button, Card, Dl, Empty, IconButton, Menu, Modal, Money, Notice, Progress, Row, Stats, cx } from '@/ui/kit';
import { BalanceArea, Bars, ChartCard } from '@/ui/charts';

export default function BlackBeast() {
  const d = useData();
  const s = useSettings();
  const v = s.vehicle;
  const [editing, setEditing] = useState(false), [photo, setPhoto] = useState<File | null>(null);
  const bal = savingsBalance(d.savings);
  const left = Math.max(0, v.targetCents - bal);
  const pct = v.targetCents ? Math.min(100, (bal / v.targetCents) * 100) : 0;
  const month = savedInMonth(d.savings);
  const hist = savingsHistory(d.savings);
  const months = savedByMonth(d.savings);
  const plan = v.monthlyPersonalCents + v.monthlyFamilyCents;
  const eta = projectCompletion(left, plan);
  const personal = sum(d.savings.filter((x) => x.kind === 'Personal contribution'), signedSaving), family = sum(d.savings.filter((x) => x.kind === 'Family contribution'), signedSaving);
  const steps = roadSteps(v);
  const next = steps.find((m) => m > bal);
  const setVehicle = (x: Partial<Vehicle>) => save('settings', { ...s, vehicle: { ...v, ...x } });
  return (
    <div className="space-y-4">
      <section className="relative -mx-4 -mt-5 overflow-hidden bg-black text-white md:mx-0 md:mt-0 md:rounded-[22px]" aria-label="Vehicle goal">
        <div className="relative aspect-[16/11] md:aspect-[2.35/1]">
          {v.image ? <img src={v.image} alt={v.spec || v.name} className="size-full object-cover" /> : <Beast light={0.3 + 0.7 * (pct / 100)} />}
          <div className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black to-transparent md:h-3/5" />
        </div>
        <div className="absolute right-4 top-4 flex gap-2 [&_button]:!border-white/25 [&_button]:!bg-black/60 [&_button]:!text-white"><Button size="sm" icon={Camera} onClick={async () => { const f = await pickFile('image/png,image/jpeg,image/webp'); if (f) setPhoto(f); }}>{v.image ? 'Change photo' : 'Add photo'}</Button><Button size="sm" icon={Pencil} onClick={() => setEditing(true)}>Edit</Button></div>
        <div className={cx('relative -mt-8 px-5 pb-7 md:px-10 md:pb-10', v.image ? 'md:-mt-52' : 'md:-mt-12')}>
          <p className="text-[34px] font-semibold leading-none tracking-[-0.03em] md:text-[56px]">{v.name}</p>
          <p className="mt-2 text-[15px] text-[#b4b7bf]">{[v.spec, v.engine].filter(Boolean).join(', ') || 'Add the vehicle you are working towards'}</p>{v.modification && <p className="text-[14px] text-[#a5a8b1]">Possible later: {v.modification}</p>}
          <div className="mt-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-3"><p><span className="block text-[14px] text-[#a5a8b1]">Saved</span><span data-figure="saved" className="figure mt-1 block text-[clamp(40px,12vw,64px)] text-[#e4c88e]"><Money cents={bal} /></span></p><p className="num pb-1 text-[15px] text-[#b4b7bf] md:text-right">{v.targetCents ? <>of about <span className="text-white">{fmtMoney(v.targetCents, { whole: true })}</span>, {fmtPct(pct, 2)}<span className="block text-[13px]">Your estimate, not a verified price</span></> : 'No target set'}</p></div>
          <div className="mt-4 [--line:#33353b]"><Progress value={pct} label="Savings progress" /></div>
        </div>
      </section>
      <div className="flex flex-wrap items-center justify-between gap-3"><Notice tone="gold">Personal savings only. Business revenue is never added here; the balance changes when you record a contribution.</Notice><Button variant="primary" icon={Plus} onClick={() => openForm('savings')}>Add contribution</Button></div>
      <Road steps={steps} bal={bal} v={v} hist={hist} onSave={(milestones) => setVehicle({ milestones })} />
      <Stats items={[
        { label: 'Remaining', value: v.targetCents ? <Money cents={left} /> : '—', sub: 'Against the estimate' }, { label: 'Saved this month', value: fmtMoney(month), sub: plan ? `Plan is ${fmtMoney(plan)}` : 'No monthly plan set' },
        { label: 'Next milestone', value: next ? fmtMoney(next, { whole: true }) : 'All reached', sub: next ? `${fmtMoney(next - bal)} to go` : undefined }, { label: 'Estimated completion', value: eta ? (eta.months ? fmtMonth(eta.date) : 'Reached') : '—', sub: eta ? (eta.months ? `${eta.months} months at your plan` : undefined) : 'Set a monthly plan to see a date' },
      ]} />
      {photo && <CropDialog file={photo} onClose={() => setPhoto(null)} onDone={(image) => { setPhoto(null); void act(() => setVehicle({ image }), 'Photo saved'); }} />}
      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="Savings over time" head={['Date', 'Entry', 'Balance']} rows={hist.map((h) => [fmtDay(h.date), h.entry.kind, fmtMoney(h.balance)])} empty="Your first contribution starts the line."><BalanceArea rows={hist} name="Balance" /></ChartCard>
        <Card title="Savings history" sub={`${fmtMoney(personal)} personal, ${fmtMoney(family)} family contributions`} flush>{hist.length ? <ul className="max-h-72 overflow-y-auto border-t">{[...hist].reverse().map((h) => <li key={h.entry.id} className="flex items-center border-t pr-1 first:border-t-0"><ul className="min-w-0 flex-1"><Row onClick={() => openForm('savings', { id: h.entry.id })} title={h.entry.kind} sub={[fmtDay(h.date), h.entry.note].filter(Boolean).join(', ')} right={`${signedSaving(h.entry) < 0 ? '−' : '+'}${fmtMoney(h.entry.amountCents)}`} /></ul><Menu trigger={<IconButton label="Entry actions" icon={MoreHorizontal} />} items={[{ label: 'Edit', icon: Pencil, onSelect: () => openForm('savings', { id: h.entry.id }) }, { label: 'Delete', icon: Trash2, danger: true, onSelect: () => confirmDelete('savings', h.entry.id) }]} /></li>)}</ul> : <Empty compact icon={CarFront} title="Nothing saved yet" />}</Card>
        <ChartCard title="Monthly contributions" sub="Opening balances are left out" head={['Month', 'Personal', 'Family', 'Total']} rows={months.map((m) => [fmtMonth(m.month), fmtMoney(m.personal), fmtMoney(m.family), fmtMoney(m.total)])} empty="Appears after your first contribution."><Bars rows={[...months].reverse().slice(0, 8).map((m) => ({ key: m.month, label: fmtMonth(m.month), value: m.total, note: m.family ? `(${fmtMoney(m.family)} family)` : undefined }))} /></ChartCard>
        <Scenarios v={v} bal={bal} onSave={setVehicle} />
        <Card title="Cost of owning it" sub="Your estimates, separate from the purchase"><Dl items={[['Purchase budget', v.targetCents ? fmtMoney(v.targetCents) : ''], ['Maintenance reserve', v.maintenanceReserveCents ? fmtMoney(v.maintenanceReserveCents) : ''], ['Insurance per year', v.insuranceYearCents ? fmtMoney(v.insuranceYearCents) : ''], ['Fuel per month', v.fuelMonthCents ? fmtMoney(v.fuelMonthCents) : ''], ['Fuel and insurance per month', v.fuelMonthCents || v.insuranceYearCents ? fmtMoney(v.fuelMonthCents + Math.round(v.insuranceYearCents / 12)) : ''], ['Budget with reserve', v.targetCents ? fmtMoney(v.targetCents + v.maintenanceReserveCents) : '']]} /><Button size="sm" className="mt-3" onClick={() => setEditing(true)}>Edit estimates</Button></Card>
      </div>
      <section className="rounded-2xl border bg-card shadow-(--lift) px-6 py-9 text-center">{v.motivation ? <p className="mx-auto max-w-2xl whitespace-pre-wrap text-xl font-medium leading-relaxed tracking-tight" dir="auto">{v.motivation}</p> : <p className="text-mute">Write down why this matters to you.</p>}<Button size="sm" variant="ghost" className="mt-4" onClick={() => setEditing(true)}>{v.motivation ? 'Edit' : 'Write it'}</Button></section>
      <Modal wide open={editing} onClose={() => setEditing(false)} title="Edit vehicle goal" footer={<><Button onClick={() => setEditing(false)}>Cancel</Button><Button variant="primary" type="submit" form="vehicle">Save</Button></>}><FieldForm id="vehicle" fields={VEHICLE_FIELDS} initial={v} onSubmit={async (x) => { await setVehicle(x); toast.success('Vehicle goal saved'); setEditing(false); }} /></Modal>
    </div>
  );
}
function Scenarios({ v, bal, onSave }: { v: Vehicle; bal: number; onSave: (x: Partial<Vehicle>) => Promise<unknown> }) {
  const [form, setForm] = useState({ label: '', income: '', percent: '20' });
  const [bad, setBad] = useState('');
  const rows = scenarios(v, bal);
  const inc = parseMoney(form.income), pc = /^\d{1,3}(\.\d+)?$/.test(form.percent) && +form.percent <= 100 ? +form.percent : null;
  const preview = inc != null && pc != null ? projectCompletion(Math.max(0, v.targetCents - bal), percentOf(inc, pc) + v.monthlyFamilyCents) : undefined;
  return (
    <Card title="Income scenarios" sub="What if you earned this much a month, and saved part of it?" flush>
      {rows.length > 0 && <ul className="border-t">{rows.map((r) => <li key={r.id} className="flex items-center gap-2 border-t py-2 pl-4 pr-1 first:border-t-0"><span className="min-w-0 flex-1"><span className="block truncate font-medium">{r.label}</span><span className="num block text-[13px] text-mute">{r.savePercent}% of {fmtMoney(r.incomeCents, { whole: true })}{v.monthlyFamilyCents ? ' plus family' : ''}, {fmtMoney(r.monthly)} a month</span></span><span className="num text-right text-[13px]">{r.result ? r.result.months ? <>{fmtMonth(r.result.date)}<span className="block text-mute">{r.result.months} months</span></> : 'Reached' : 'Not reachable'}</span><IconButton label={`Remove ${r.label}`} icon={Trash2} size={15} onClick={() => act(() => onSave({ incomeScenarios: v.incomeScenarios.filter((x) => x.id !== r.id) }))} /></li>)}</ul>}
      {rows.length < 6 ? <form className="grid grid-cols-2 gap-2.5 border-t p-4 sm:grid-cols-[1fr_1fr_88px]" onSubmit={async (e) => {
        e.preventDefault(); if (inc == null || pc == null) { setBad('Enter a monthly income and a percentage up to 100.'); return; }
        if (await act(() => onSave({ incomeScenarios: [...v.incomeScenarios, { id: newId('s'), label: form.label.trim() || `${centsToInput(inc)} a month`, incomeCents: inc, savePercent: pc }] }), 'Scenario added')) { setForm({ label: '', income: '', percent: form.percent }); setBad(''); }
      }}>
        <label className="text-[13px] max-sm:col-span-2">Name<input className="input mt-1" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} placeholder="Optional" /></label><label className="text-[13px]">Monthly income<input className="input num mt-1" inputMode="decimal" value={form.income} onChange={(e) => setForm({ ...form, income: e.target.value })} /></label><label className="text-[13px]">Saved %<input className="input num mt-1" inputMode="decimal" value={form.percent} onChange={(e) => setForm({ ...form, percent: e.target.value })} /></label>
        <div className="col-span-2 flex flex-wrap items-center justify-between gap-2 sm:col-span-3"><p className={cx('text-[13px]', bad ? 'text-bad' : 'text-mute')} aria-live="polite">{bad || (preview ? (preview.months ? `Reaches the target in ${preview.months} months, ${fmtMonth(preview.date)}` : 'Target already reached') : preview === null ? 'This would not reach the target' : `Projections start from today, ${fmtDay(today())}`)}</p><Button type="submit" size="sm">Add scenario</Button></div>
      </form> : <p className="border-t p-4 text-[13px] text-mute">Six scenarios is the limit. Remove one to add another.</p>}
    </Card>
  );
}

/** Each step with the day it was really reached. A step lights up only when a recorded contribution crosses it. */
function Road({ steps, bal, v, hist, onSave }: { steps: number[]; bal: number; v: Vehicle; hist: ReturnType<typeof savingsHistory>; onSave: (m: number[]) => Promise<unknown> }) {
  const next = steps.find((m) => m > bal), [open, setOpen] = useState<number | null>(null), [editing, setEditing] = useState(false), [text, setText] = useState('');
  const was = useRef(bal), [lit, setLit] = useState<number[]>([]);
  useEffect(() => {
    const crossed = steps.filter((m) => m > was.current && m <= bal); was.current = bal;
    if (!crossed.length) return;
    setLit(crossed); toast.success(`${fmtMoney(crossed.at(-1)!, { whole: true })} reached`, { description: crossed.at(-1) === v.targetCents ? 'The whole road, from contributions you recorded.' : 'One more step on the road.' });
    const t = setTimeout(() => setLit([]), 2200); return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bal]);
  const at = open ?? next ?? steps.at(-1)!, day = hist.find((h) => h.balance >= at)?.date, to = Math.max(0, at - bal), when = projectCompletion(to, v.monthlyPersonalCents + v.monthlyFamilyCents);
  const parse = () => text.split(/[\n;]+/).map((x) => x.trim()).filter(Boolean).map(parseMoney);
  return (
    <Card title="ROAD TO SRT" sub={v.milestones.length ? 'Your own steps' : 'Steps worked out from your target'} action={<Button size="sm" icon={Pencil} onClick={() => { setText(v.milestones.map(centsToInput).join('\n')); setEditing(true); }}>Edit steps</Button>}>
      {!steps.length ? <Empty compact icon={CarFront} title="Set a target to draw the road" /> : <>
        <ol className="-mx-4 flex overflow-x-auto px-4 pb-2 pt-3 [scrollbar-width:none] md:-mx-5 md:px-5">{steps.map((m, i) => { const on = bal >= m, from = steps[i - 1] ?? 0, part = on ? 100 : Math.max(0, Math.min(100, ((bal - from) / (m - from)) * 100)); return (
          <li key={m} className="flex min-w-27 flex-1 flex-col items-stretch"><span className="flex items-center"><span className="h-[3px] flex-1 overflow-hidden rounded-full bg-line"><span className="block h-full bg-gold transition-[width] duration-700" style={{ width: `${part}%` }} /></span>
            <button type="button" aria-pressed={at === m} aria-label={`${fmtMoney(m, { whole: true })}, ${on ? 'reached' : 'not reached yet'}`} onClick={() => setOpen(m)} className={cx('grid size-11 shrink-0 place-items-center rounded-full')}><span className={cx('grid size-7 place-items-center rounded-full border-2 transition', on ? 'border-gold bg-gold text-on-gold' : m === next ? 'border-gold text-gold-ink' : 'border-line-2 text-mute', at === m && 'ring-2 ring-gold/40 ring-offset-2 ring-offset-card', lit.includes(m) && 'animate-glow')}>{on ? <Check size={15} strokeWidth={3} aria-hidden /> : m === v.targetCents ? <CarFront size={14} aria-hidden /> : <span className="size-1.5 rounded-full bg-current" />}</span></button></span>
            <span className={cx('num pr-1.5 text-right text-[14px] font-medium', !on && m !== next && 'text-mute')}>{fmtMoney(m, { whole: true })}</span></li>); })}</ol>
        <p className="mt-2 text-[14.5px]" aria-live="polite"><strong>{fmtMoney(at, { whole: true })}{at === v.targetCents && ', the target'}.</strong> <span className="text-mute">{to === 0 ? (day ? `Reached on ${fmtDay(day)}.` : 'Reached.') : `${fmtMoney(to)} to go${when?.months ? `, about ${fmtMonth(when.date)} at your monthly plan` : ''}.`}</span></p></>}
      <Modal open={editing} onClose={() => setEditing(false)} title="Steps on the road" sub="One amount per line. The target is always the last step." footer={<><Button onClick={async () => { if (await act(() => onSave([]), 'Steps follow the target again')) setEditing(false); }}>Use automatic steps</Button><Button variant="primary" onClick={async () => { const xs = parse(); if (xs.some((x) => x == null || x <= 0) || xs.length > 12) { toast.error('Enter up to 12 amounts above zero, one on each line.'); return; } if (await act(() => onSave([...new Set(xs as number[])].sort((a, b) => a - b)), 'Steps saved')) setEditing(false); }}>Save</Button></>}><label className="block text-[13px] font-medium">Amounts<textarea rows={6} inputMode="decimal" className="input num mt-1 font-normal" value={text} onChange={(e) => setText(e.target.value)} placeholder={'500\n2500\n10000'} /></label></Modal>
    </Card>
  );
}
