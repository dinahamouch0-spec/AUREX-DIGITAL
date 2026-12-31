import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { ArrowDown, ArrowLeft, ArrowUp, Copy, Download, FileSignature, MoreHorizontal, Plus, Printer, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useData, useSettings } from '@/data/store';
import { save, ValidationError } from '@/data/actions';
import { DOC_KINDS, DOC_STATUSES } from '@/domain/constants';
import { make, newId, type BizDocument, type Data } from '@/domain/schema';
import { centsToInput, fmtExact as fmtMoney, parseMoney } from '@/domain/money';
import { addDays, fmtDay, today } from '@/domain/dates';
import { dealValue } from '@/domain/sales';
import { documentPdf } from '@/lib/pdf';
import { act } from '@/lib/files';
import { confirmDelete } from '@/entities/dialogs';
import { Badge, Button, Card, Empty, Field, IconButton, LinkButton, Menu, Spacer, Toolbar } from '@/ui/kit';
import { useLeaveGuard } from '@/ui/useLeaveGuard';
import { PaperHead } from './InvoicePage';

function fresh(d: Data, q: URLSearchParams): BizDocument {
  const kind = q.get('kind') === 'Agreement' ? 'Agreement' : 'Proposal';
  const src = d.documents.find((x) => x.id === q.get('copy')) ?? d.documents.find((x) => x.isTemplate && x.kind === kind);
  const sections = src?.sections.map((s) => ({ ...s, id: newId('s') })) ?? [];
  const isTemplate = q.get('template') === '1';
  return make('documents', { kind: src?.kind ?? kind, title: src?.title ?? `Website ${kind.toLowerCase()}`, isTemplate, sections, date: isTemplate ? '' : today(), validUntil: isTemplate || (src?.kind ?? kind) !== 'Proposal' ? '' : addDays(today(), 14), clientId: src?.clientId || q.get('client') || '', projectId: d.projects.some((p) => p.id === q.get('project')) ? q.get('project')! : '', priceCents: src?.priceCents ?? 0, depositCents: src?.depositCents ?? 0 });
}
export default function DocumentPage() {
  const { id = '' } = useParams();
  const [q] = useSearchParams();
  const d = useData();
  const stored = d.documents.find((x) => x.id === id);
  if (id !== 'new' && !stored) return <Empty icon={FileSignature} title="Document not found" action={<LinkButton to="/documents">Back to documents</LinkButton>} />;
  return <Editor key={id + q.toString()} stored={stored} />;
}
function Editor({ stored }: { stored?: BizDocument }) {
  const d = useData();
  const s = useSettings();
  const go = useNavigate();
  const [q] = useSearchParams();
  const [x, setX] = useState<BizDocument>(() => stored ?? fresh(d, q));
  const [price, setPrice] = useState(centsToInput(x.priceCents)), [deposit, setDeposit] = useState(centsToInput(x.depositCents));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [dirty, setDirty] = useState(!stored);
  useLeaveGuard(dirty && !!stored);
  // Show a newer version when nothing is being typed. Otherwise keep the typing, and sort it out on saving.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (stored && !dirty) { setX(stored); setPrice(centsToInput(stored.priceCents)); setDeposit(centsToInput(stored.depositCents)); } }, [stored?.updatedAt, dirty]);
  const set = (p: Partial<BizDocument>) => { setX((o) => ({ ...o, ...p })); setDirty(true); setErrors({}); };
  const live = { ...x, priceCents: parseMoney(price) ?? 0, depositCents: parseMoney(deposit) ?? 0 };
  const client = d.clients.find((c) => c.id === x.clientId);
  const gaps = [...x.sections.map((c) => c.body), ...x.sections.map((c) => c.heading)].join('\n').match(/\[[^\]\n]+\]/g)?.length ?? 0;
  async function store() {
    const bad: Record<string, string> = {};
    if (price.trim() && parseMoney(price) == null) bad.priceCents = 'Enter an amount'; if (deposit.trim() && parseMoney(deposit) == null) bad.depositCents = 'Enter an amount';
    if (Object.keys(bad).length) { setErrors(bad); return; }
    try { const { record } = await save('documents', live); toast.success(x.isTemplate ? 'Template saved' : 'Document saved'); setDirty(false); if (!stored) go(`/documents/${record.id}`, { replace: true }); }
    catch (e) { if (e instanceof ValidationError) setErrors(e.errors); toast.error((e as Error).message); }
  }
  const sec = (i: number, p: Partial<BizDocument['sections'][number]>) => set({ sections: x.sections.map((c, n) => (n === i ? { ...c, ...p } : c)) });
  const shift = (i: number, by: number) => { const a = [...x.sections]; [a[i], a[i + by]] = [a[i + by], a[i]]; set({ sections: a }); };
  const text = (k: 'title' | 'number' | 'date' | 'validUntil', label: string, type = 'text') => <Field label={label} error={errors[k]}>{(p) => <input {...p} type={type} className="input" dir={type === 'text' ? 'auto' : undefined} value={x[k]} onChange={(e) => set({ [k]: e.target.value })} />}</Field>;
  const amount = (label: string, k: string, v: string, f: (s: string) => void) => <Field label={label} error={errors[k]}>{(p) => <input {...p} inputMode="decimal" className="input num" placeholder="0" value={v} onChange={(e) => { f(e.target.value); setDirty(true); setErrors({}); }} />}</Field>;
  return (
    <div>
      <Toolbar>
        <Link to="/documents" className="inline-flex items-center gap-1.5 text-[13px] text-mute hover:text-text"><ArrowLeft size={14} aria-hidden />Documents</Link><span className="ml-2"><Badge tone="gold">{x.isTemplate ? `${x.kind} template` : x.status}</Badge></span>{dirty && <span className="text-[13px] text-warn">Not saved</span>}<Spacer />
        {!x.isTemplate && <><Button icon={Printer} onClick={() => print()}>Print</Button><Button icon={Download} onClick={() => act(() => Promise.resolve(documentPdf(live, client, s)))}>Download PDF</Button></>}
        {stored && <Menu trigger={<IconButton label="More document actions" icon={MoreHorizontal} className="border border-line-2" />} items={[{ label: x.isTemplate ? 'Use template' : 'Duplicate', icon: Copy, onSelect: () => { go(`/documents/new?copy=${stored.id}`); } }, null, { label: 'Delete', icon: Trash2, danger: true, onSelect: () => confirmDelete('documents', stored.id, () => { go('/documents'); }) }]} />}
        <Button variant="primary" disabled={!dirty} onClick={store}>Save</Button>
      </Toolbar>
      {gaps > 0 && !x.isTemplate && <p className="mb-3 text-[13.5px] text-warn">{gaps} placeholder{gaps === 1 ? '' : 's'} in [brackets] still to fill in before you send this.</p>}
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,480px)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-4">
          <Card title="Details"><div className="grid gap-3.5 sm:grid-cols-2">
            <div className="sm:col-span-2">{text('title', 'Title')}</div>
            <Field label="Type">{(p) => <select {...p} className="input" value={x.kind} onChange={(e) => set({ kind: e.target.value as BizDocument['kind'] })}>{DOC_KINDS.map((k) => <option key={k}>{k}</option>)}</select>}</Field>
            {!x.isTemplate && <>
              <Field label="Status">{(p) => <select {...p} className="input" value={x.status} onChange={(e) => set({ status: e.target.value as BizDocument['status'] })}>{DOC_STATUSES.map((k) => <option key={k}>{k}</option>)}</select>}</Field>
              <Field label="Client">{(p) => <select {...p} className="input" value={x.clientId} onChange={(e) => set({ clientId: e.target.value })}><option value="">None</option>{d.clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>}</Field>
              <Field label="Deal" hint="Fills in the client and price">{(p) => <select {...p} className="input" value={x.dealId} onChange={(e) => { const l = d.deals.find((y) => y.id === e.target.value); if (l) setPrice(centsToInput(dealValue(l))); set({ dealId: e.target.value, ...(l ? { clientId: l.clientId } : {}) }); }}><option value="">None</option>{d.deals.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select>}</Field>
              {text('number', 'Reference, optional')}{text('date', 'Date', 'date')}{text('validUntil', 'Valid until', 'date')}
            </>}
            {amount('Price', 'priceCents', price, setPrice)}{amount('Deposit', 'depositCents', deposit, setDeposit)}
          </div></Card>
          <Card title="Sections"><div className="space-y-4">{x.sections.map((c, i) => <div key={c.id} className="border-b pb-4"><div className="mb-1.5 flex gap-1"><input className="input font-medium" aria-label={`Section ${i + 1} heading`} value={c.heading} onChange={(e) => sec(i, { heading: e.target.value })} dir="auto" /><IconButton label="Move up" icon={ArrowUp} size={15} disabled={!i} onClick={() => shift(i, -1)} /><IconButton label="Move down" icon={ArrowDown} size={15} disabled={i === x.sections.length - 1} onClick={() => shift(i, 1)} /><IconButton label={`Remove ${c.heading}`} icon={Trash2} size={15} onClick={() => set({ sections: x.sections.filter((y) => y.id !== c.id) })} /></div><textarea className="input" aria-label={`${c.heading} text`} rows={Math.min(9, 2 + c.body.split('\n').length)} value={c.body} onChange={(e) => sec(i, { body: e.target.value })} dir="auto" /></div>)}</div><Button size="sm" icon={Plus} className="mt-3" onClick={() => set({ sections: [...x.sections, { id: newId('s'), heading: 'New section', body: '' }] })}>Add section</Button></Card>
        </div>
        <article className="paper mx-auto w-full max-w-[210mm] rounded-lg border p-5 md:p-12 xl:min-h-[270mm]" aria-label="Document preview">
          <PaperHead s={s} title={x.kind} sub={x.number || (x.date ? fmtDay(x.date) : 'Draft')} />
          <h2 className="mt-7 text-2xl tracking-tight" dir="auto">{x.title}</h2>
          <p className="mt-1 text-[#64666e]">{[client && `Prepared for ${client.name}`, x.date && fmtDay(x.date), x.validUntil && `valid until ${fmtDay(x.validUntil)}`].filter(Boolean).join(', ')}</p>
          {live.priceCents > 0 && <dl className="mt-5 flex gap-12"><div><dt className="text-[#64666e]">Price</dt><dd className="num text-lg font-semibold">{fmtMoney(live.priceCents)}</dd></div>{live.depositCents > 0 && <div><dt className="text-[#64666e]">Deposit</dt><dd className="num text-lg font-semibold">{fmtMoney(live.depositCents)}</dd></div>}</dl>}
          {x.sections.map((c) => <section key={c.id} className="mt-6"><h3 className="text-[14px]" dir="auto">{c.heading}</h3><p className="mt-1 whitespace-pre-wrap break-words" dir="auto">{c.body}</p></section>)}
          {x.kind === 'Agreement' && <section className="mt-20 grid grid-cols-2 gap-12">{[client?.name ?? 'Client', s.company].map((n) => <div key={n} className="border-t !border-[#64666e] pt-2"><p className="font-medium">{n}</p><p className="text-[#64666e]">Name, signature and date</p></div>)}</section>}
        </article>
      </div>
    </div>
  );
}
