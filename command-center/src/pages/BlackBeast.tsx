import { useState } from 'react';
import { Check, CarFront, MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react';
import { useData, useSettings } from '@/data/store';
import { save } from '@/data/actions';
import { SAVINGS_MILESTONES } from '@/domain/constants';
import { projectCompletion, savedInMonth, savingsBalance, savingsHistory, scenarios, signedSaving } from '@/domain/savings';
import { newId, type Vehicle } from '@/domain/schema';
import { centsToInput, fmtMoney, fmtPct, parseMoney, percentOf, sum } from '@/domain/money';
import { fmtDay, fmtMonth, today } from '@/domain/dates';
import { VEHICLE_FIELDS } from '@/entities/fields';
import { FieldForm } from '@/entities/FieldForm';
import { act } from '@/lib/files';
import { toast } from 'sonner';
import { openForm } from '@/ui/state';
import { confirmDelete } from '@/entities/dialogs';
import { Button, Card, Dl, Empty, IconButton, Menu, Modal, Notice, Progress, Row, Stats, cx } from '@/ui/kit';
import { BalanceArea, ChartCard } from '@/ui/charts';

export default function BlackBeast() {
  const d = useData();
  const s = useSettings();
  const v = s.vehicle;
  const [editing, setEditing] = useState(false);
  const bal = savingsBalance(d.savings);
  const left = Math.max(0, v.targetCents - bal);
  const pct = v.targetCents ? Math.min(100, (bal / v.targetCents) * 100) : 0;
  const month = savedInMonth(d.savings);
  const hist = savingsHistory(d.savings);
  const plan = v.monthlyPersonalCents + v.monthlyFamilyCents;
  const eta = projectCompletion(left, plan);
  const personal = sum(d.savings.filter((x) => x.kind === 'Personal contribution'), signedSaving), family = sum(d.savings.filter((x) => x.kind === 'Family contribution'), signedSaving);
  const steps = [...new Set([...SAVINGS_MILESTONES.filter((m) => !v.targetCents || m < v.targetCents), ...(v.targetCents ? [v.targetCents] : [])])];
  const next = steps.find((m) => m > bal);
  const setVehicle = (x: Partial<Vehicle>) => save('settings', { ...s, vehicle: { ...v, ...x } });
  return (
    <div className="space-y-4">
      <section className="relative -mx-4 -mt-5 overflow-hidden bg-black text-white md:mx-0 md:mt-0 md:rounded-xl" aria-label="Vehicle goal">
        <div className="relative aspect-[4/3] md:aspect-[21/9]">
          {v.image ? <><img src={v.image} alt={v.spec || v.name} className="size-full object-cover" /><div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" /></> : <><Beast light={0.45 + 0.55 * (pct / 100)} /><div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black via-black/70 to-transparent" /></>}
        </div>
        <Button size="sm" icon={Pencil} onClick={() => setEditing(true)} className="!absolute right-4 top-4 !border-white/25 !bg-black/60 !text-white hover:!bg-black">Edit</Button>
        <div className="relative -mt-14 px-5 pb-6 md:-mt-32 md:flex md:items-end md:justify-between md:gap-10 md:px-9 md:pb-8">
          <div className="min-w-0"><p className="text-[28px] font-semibold leading-tight tracking-tight md:text-[40px]">{v.name}</p><p className="mt-1 text-[#a5a8b1]">{[v.spec, v.engine].filter(Boolean).join(', ') || 'Add the vehicle you are working towards'}</p>{v.modification && <p className="text-[13px] text-[#a5a8b1]">Possible later: {v.modification}</p>}</div>
          <div className="mt-5 md:mt-0 md:w-96"><p className="num flex items-baseline justify-between"><span className="text-3xl font-semibold tracking-tight text-[#d9bd85]">{fmtMoney(bal)}</span><span className="text-[#a5a8b1]">{v.targetCents ? `of about ${fmtMoney(v.targetCents, { whole: true })}` : 'No target set'}</span></p><div className="mt-3 [--line:#33353b]"><Progress value={pct} label="Savings progress" /></div><p className="num mt-2 text-[13px] text-[#a5a8b1]">{fmtPct(pct, 2)} saved. {v.targetCents ? 'The target is your estimate, not a verified price.' : ''}</p></div>
        </div>
      </section>
      <div className="flex flex-wrap items-center justify-between gap-3"><Notice tone="gold">Personal savings only. Business revenue is never added here; the balance changes when you record a contribution.</Notice><Button variant="primary" icon={Plus} onClick={() => openForm('savings')}>Add contribution</Button></div>
      <Stats items={[
        { label: 'Remaining', value: v.targetCents ? fmtMoney(left) : '—', sub: 'Against the estimate' }, { label: 'Saved this month', value: fmtMoney(month), sub: plan ? `Plan is ${fmtMoney(plan)}` : 'No monthly plan set' },
        { label: 'Next milestone', value: next ? fmtMoney(next, { whole: true }) : 'All reached', sub: next ? `${fmtMoney(next - bal)} to go` : undefined }, { label: 'Projected completion', value: eta ? (eta.months ? fmtMonth(eta.date) : 'Reached') : '—', sub: eta ? (eta.months ? `${eta.months} months at your plan` : undefined) : 'Set a monthly plan to see a date' },
      ]} />
      <Card title="Milestones"><ol className="grid grid-cols-2 gap-x-6 sm:grid-cols-4 xl:grid-cols-8">{steps.map((m) => { const on = bal >= m; return <li key={m} className={cx('flex items-center gap-2.5 border-t py-2.5', m === next && '!border-gold')}><span className={cx('grid size-5 shrink-0 place-items-center rounded-full border', on ? 'border-gold bg-gold text-on-gold' : 'border-line-2')}>{on && <Check size={12} aria-label="Reached" />}</span><span className={cx('num font-medium', !on && m !== next && 'text-mute')}>{fmtMoney(m, { whole: true })}</span></li>; })}</ol></Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="Savings over time" head={['Date', 'Entry', 'Balance']} rows={hist.map((h) => [fmtDay(h.date), h.entry.kind, fmtMoney(h.balance)])} empty="Your first contribution starts the line."><BalanceArea rows={hist} name="Balance" /></ChartCard>
        <Card title="Savings history" sub={`${fmtMoney(personal)} personal, ${fmtMoney(family)} family contributions`} flush>{hist.length ? <ul className="max-h-72 overflow-y-auto border-t">{[...hist].reverse().map((h) => <li key={h.entry.id} className="flex items-center border-t pr-1 first:border-t-0"><ul className="min-w-0 flex-1"><Row onClick={() => openForm('savings', { id: h.entry.id })} title={h.entry.kind} sub={[fmtDay(h.date), h.entry.note].filter(Boolean).join(', ')} right={`${signedSaving(h.entry) < 0 ? '−' : '+'}${fmtMoney(h.entry.amountCents)}`} /></ul><Menu trigger={<IconButton label="Entry actions" icon={MoreHorizontal} />} items={[{ label: 'Edit', icon: Pencil, onSelect: () => openForm('savings', { id: h.entry.id }) }, { label: 'Delete', icon: Trash2, danger: true, onSelect: () => confirmDelete('savings', h.entry.id) }]} /></li>)}</ul> : <Empty compact icon={CarFront} title="Nothing saved yet" />}</Card>
        <Scenarios v={v} bal={bal} onSave={setVehicle} />
        <Card title="Cost of owning it" sub="Your estimates, separate from the purchase"><Dl items={[['Purchase budget', v.targetCents ? fmtMoney(v.targetCents) : ''], ['Maintenance reserve', v.maintenanceReserveCents ? fmtMoney(v.maintenanceReserveCents) : ''], ['Insurance per year', v.insuranceYearCents ? fmtMoney(v.insuranceYearCents) : ''], ['Fuel per month', v.fuelMonthCents ? fmtMoney(v.fuelMonthCents) : ''], ['Fuel and insurance per month', v.fuelMonthCents || v.insuranceYearCents ? fmtMoney(v.fuelMonthCents + Math.round(v.insuranceYearCents / 12)) : ''], ['Budget with reserve', v.targetCents ? fmtMoney(v.targetCents + v.maintenanceReserveCents) : '']]} /><Button size="sm" className="mt-3" onClick={() => setEditing(true)}>Edit estimates</Button></Card>
      </div>
      <section className="rounded-lg border bg-card px-6 py-9 text-center">{v.motivation ? <p className="mx-auto max-w-2xl whitespace-pre-wrap text-xl font-medium leading-relaxed tracking-tight" dir="auto">{v.motivation}</p> : <p className="text-mute">Write down why this matters to you.</p>}<Button size="sm" variant="ghost" className="mt-4" onClick={() => setEditing(true)}>{v.motivation ? 'Edit' : 'Write it'}</Button></section>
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
/** An original illustration, not a photo of the vehicle. The headlights brighten as savings grow. */
function Beast({ light }: { light: number }) {
  const slots = [0, 1, 2, 3, 4, 5, 6];
  const half = (
    <g>
      <path d="M600 92H452C436 92 424 98 415 110L352 198L262 214C246 217 236 226 234 242L226 330L232 412H600" fill="url(#body)" stroke="#3a3d45" strokeWidth="1.5" />
      <path d="M600 106H458C445 106 437 110 430 120L379 194H600Z" fill="#07080a" stroke="#24262b" />
      <path d="M352 198L600 190M300 209L420 206L470 236H600" fill="none" stroke="#4a4e58" strokeWidth="1.2" />
      <path d="M352 196L316 172C308 168 296 170 292 178L288 194C290 202 300 204 312 203Z" fill="#0d0e11" stroke="#33363d" />
      <path d="M240 330L262 344H452L470 372H600M250 396H440L462 376" fill="none" stroke="#30333a" strokeWidth="1.5" />
      <path d="M262 352H438L452 388H270Z" fill="#050607" stroke="#24262b" />
      <path d="M236 412L240 452C241 460 246 464 254 464H316C324 464 328 460 329 452L332 412Z" fill="#040506" stroke="#1d1f23" />
      <path d="M252 246L430 244L418 292L262 290C254 290 250 285 250 278Z" fill="#0a0b0e" stroke="#50545e" strokeWidth="1.2" />
      <g style={{ opacity: light }}><path d="M259 283V253H424" fill="none" stroke="#fff4dc" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /><circle cx="300" cy="271" r="10" fill="#fff8ea" /><circle cx="350" cy="271" r="10" fill="#fff8ea" /><rect x="280" y="364" width="72" height="5" rx="2.5" fill="#ffe9bd" /></g>
    </g>
  );
  return (
    <svg viewBox="0 0 1200 520" preserveAspectRatio="xMidYMid slice" className="size-full" role="img" aria-label="Illustration of a black SUV from the front, headlights on">
      <defs>
        <linearGradient id="body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#23252b" /><stop offset=".3" stopColor="#111215" /><stop offset="1" stopColor="#060708" /></linearGradient>
        <radialGradient id="glow"><stop offset="0" stopColor="#ffe7b8" stopOpacity=".95" /><stop offset=".25" stopColor="#e8c27c" stopOpacity=".34" /><stop offset="1" stopColor="#c6a76b" stopOpacity="0" /></radialGradient>
        <linearGradient id="rim" x1="0" x2="1"><stop offset="0" stopColor="#c6a76b" stopOpacity="0" /><stop offset=".5" stopColor="#f0d9a8" /><stop offset="1" stopColor="#c6a76b" stopOpacity="0" /></linearGradient>
      </defs>
      <rect width="1200" height="520" fill="#000" />
      <ellipse cx="600" cy="468" rx="560" ry="34" fill="#c6a76b" opacity={0.05 + 0.13 * light} />
      {half}<g transform="matrix(-1 0 0 1 1200 0)">{half}</g>
      <path d="M452 91H748" stroke="url(#rim)" strokeWidth="2.5" />
      {slots.map((i) => <rect key={i} x={479 + i * 36} y="246" width="26" height="66" rx="8" fill="#020303" stroke="#5b606b" strokeWidth="1.3" />)}
      <g style={{ opacity: light }}><ellipse cx="335" cy="270" rx="290" ry="165" fill="url(#glow)" /><ellipse cx="865" cy="270" rx="290" ry="165" fill="url(#glow)" /></g>
    </svg>
  );
}
