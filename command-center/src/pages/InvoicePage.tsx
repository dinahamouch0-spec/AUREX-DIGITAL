import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { ArrowLeft, Copy, Download, HandCoins, MoreHorizontal, Plus, Printer, ReceiptText, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useData, useSettings } from '@/data/store';
import { save, ValidationError } from '@/data/actions';
import { INVOICE_STATES } from '@/domain/constants';
import { invoicePayments, invoiceView, nextInvoiceNumber, projectMoney } from '@/domain/finance';
import { make, newId, type Client, type Data, type Invoice, type Settings, type Transaction } from '@/domain/schema';
import { centsToInput, fmtExact as fmtMoney, lineTotal, parseMoney } from '@/domain/money';
import { addDays, fmtDay, today } from '@/domain/dates';
import { invoicePdf } from '@/lib/pdf';
import { act } from '@/lib/files';
import { openForm } from '@/ui/state';
import { confirmDelete } from '@/entities/dialogs';
import { Badge, Button, Card, Empty, Field, IconButton, LinkButton, Mark, Menu, Row, Toolbar, Spacer } from '@/ui/kit';
import { useLeaveGuard } from '@/ui/useLeaveGuard';
import { payInvoice } from './Invoices';

/** An invoice being typed: numbers stay as text until saved. */
interface Draft extends Omit<Invoice, 'items' | 'discountCents' | 'taxPercent'> { items: { id: string; description: string; quantity: string; price: string }[]; discount: string; tax: string }
const toDraft = (i: Invoice): Draft => ({ ...i, items: i.items.map((x) => ({ id: x.id, description: x.description, quantity: String(x.quantity), price: x.unitCents ? centsToInput(x.unitCents) : '' })), discount: i.discountCents ? centsToInput(i.discountCents) : '', tax: i.taxPercent ? String(i.taxPercent) : '' });
const num = (s: string) => (/^\d+(\.\d{1,3})?$/.test(s.trim()) ? Number(s) : null);
function fromDraft(x: Draft): { invoice: Invoice; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  const { discount, tax, ...rest } = x;
  const items = x.items.map((i) => { const q = num(i.quantity), p = parseMoney(i.price || '0'); if (!q) errors.items = 'Each quantity must be a number above zero'; else if (p == null) errors.items = 'Each price must be an amount such as 250 or 99.50'; return { id: i.id, description: i.description, quantity: q || 1, unitCents: p ?? 0 }; });
  const d = discount.trim() ? parseMoney(discount) : 0, t = tax.trim() ? num(tax) : 0;
  if (d == null) errors.discountCents = 'Enter an amount'; if (t == null || t > 100) errors.taxPercent = 'Enter 0 to 100';
  return { invoice: { ...rest, items, discountCents: d ?? 0, taxPercent: t != null && t <= 100 ? t : 0 }, errors };
}
function fresh(d: Data, s: Settings, q: URLSearchParams): Invoice {
  const copy = d.invoices.find((i) => i.id === q.get('copy'));
  const base = { number: nextInvoiceNumber(s.invoicePrefix, d.invoices), issueDate: today(), dueDate: addDays(today(), 14), state: 'Draft' as const };
  if (copy) return make('invoices', { ...base, clientId: copy.clientId, projectId: copy.projectId, items: copy.items.map((i) => ({ ...i, id: newId('i') })), discountCents: copy.discountCents, taxPercent: copy.taxPercent, paymentInstructions: copy.paymentInstructions, notes: copy.notes });
  const p = d.projects.find((x) => x.id === q.get('project'));
  const invoiced = p ? d.invoices.filter((i) => i.projectId === p.id && i.state === 'Issued').reduce((a, i) => a + invoiceView(i, d.transactions).balance, 0) : 0;
  return make('invoices', { ...base, clientId: q.get('client') || p?.clientId || '', projectId: p?.id ?? '', paymentInstructions: s.paymentInstructions, items: [{ id: newId('i'), description: p?.name ?? '', quantity: 1, unitCents: p ? Math.max(0, projectMoney(p, d.transactions).outstanding - invoiced) : 0 }] });
}

export default function InvoicePage() {
  const { id = '' } = useParams();
  const [q] = useSearchParams();
  const d = useData();
  const stored = d.invoices.find((i) => i.id === id);
  if (id !== 'new' && !stored) return <Empty icon={ReceiptText} title="Invoice not found" body="It may have been deleted." action={<LinkButton to="/invoices">Back to invoices</LinkButton>} />;
  return <Editor key={id + q.toString()} stored={stored} />;
}
function Editor({ stored }: { stored?: Invoice }) {
  const d = useData();
  const s = useSettings();
  const go = useNavigate();
  const [params] = useSearchParams();
  const [x, setX] = useState<Draft>(() => toDraft(stored ?? fresh(d, s, params)));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [dirty, setDirty] = useState(!stored);
  useLeaveGuard(dirty && !!stored);
  // Show a newer version when nothing is being typed. Otherwise keep the typing, and sort it out on saving.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (stored && !dirty) { setX(toDraft(stored)); } }, [stored?.updatedAt, dirty]);
  const { invoice } = useMemo(() => fromDraft(x), [x]);
  const v = invoiceView(invoice, d.transactions);
  const client = d.clients.find((c) => c.id === x.clientId);
  const payments = d.transactions.filter((t) => t.invoiceId === x.id).sort((a, b) => a.date.localeCompare(b.date));
  const set = (p: Partial<Draft>) => { setX((o) => ({ ...o, ...p })); setDirty(true); setErrors({}); };
  const item = (i: string, p: Partial<Draft['items'][number]>) => set({ items: x.items.map((y) => (y.id === i ? { ...y, ...p } : y)) });

  async function store(state = x.state, done = 'Invoice saved') {
    const r = fromDraft({ ...x, state });
    if (Object.keys(r.errors).length) { setErrors(r.errors); toast.error(Object.values(r.errors)[0]); return; }
    try {
      const { record } = await save('invoices', r.invoice);
      toast.success(done); setDirty(false);
      if (!stored) go(`/invoices/${record.id}`, { replace: true });
    } catch (e) { if (e instanceof ValidationError) setErrors(e.errors); toast.error((e as Error).message); }
  }
  const input = (k: 'number' | 'issueDate' | 'dueDate', label: string, type = 'text') => <Field label={label} error={errors[k]}>{(p) => <input {...p} type={type} className="input" value={x[k]} onChange={(e) => set({ [k]: e.target.value })} />}</Field>;
  return (
    <div>
      <Toolbar>
        <Link to="/invoices" className="inline-flex items-center gap-1.5 text-[13px] text-mute hover:text-text"><ArrowLeft size={14} aria-hidden />Invoices</Link>
        <span className="ml-2 font-semibold">{x.number}</span><Badge>{v.status}</Badge>{dirty && <span className="text-[13px] text-warn">Not saved</span>}<Spacer />
        <Button icon={Printer} onClick={() => print()}>Print</Button>
        <Button icon={Download} onClick={() => act(() => Promise.resolve(invoicePdf(invoice, client, s, d.transactions)))}>Download PDF</Button>
        {stored && <Menu trigger={<IconButton label="More invoice actions" icon={MoreHorizontal} className="border border-line-2" />} items={[{ label: 'Duplicate', icon: Copy, onSelect: () => { go(`/invoices/new?copy=${stored.id}`); } }, null, { label: 'Delete', icon: Trash2, danger: true, onSelect: () => confirmDelete('invoices', stored.id, () => { go('/invoices'); }) }]} />}
        {x.state === 'Draft' ? <><Button onClick={() => store()}>Save draft</Button><Button variant="primary" onClick={() => store('Issued', 'Invoice issued')}>Issue invoice</Button></>
          : <><Button variant={dirty ? 'primary' : 'secondary'} disabled={!dirty} onClick={() => store()}>Save</Button>{x.state === 'Issued' && <Button variant={dirty ? 'secondary' : 'primary'} icon={HandCoins} disabled={dirty || !v.balance} onClick={() => payInvoice(stored!, v.balance, v.received)}>Record payment</Button>}</>}
      </Toolbar>
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,460px)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-4">
          <Card title="Details">
            <div className="grid gap-3.5 sm:grid-cols-2">
              <Field label="Client" error={errors.clientId}>{(p) => <div className="flex gap-1.5"><select {...p} className="input min-w-0" value={x.clientId} onChange={(e) => set({ clientId: e.target.value, projectId: '' })}><option value="">Choose a client</option>{d.clients.filter((c) => !c.archived || c.id === x.clientId).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select><IconButton label="New client" icon={Plus} className="border border-line-2" onClick={() => openForm('clients', { onSaved: (clientId) => set({ clientId }) })} /></div>}</Field>
              <Field label="Project">{(p) => <select {...p} className="input" value={x.projectId} onChange={(e) => { const pr = d.projects.find((y) => y.id === e.target.value); set({ projectId: e.target.value, ...(pr?.clientId ? { clientId: pr.clientId } : {}) }); }}><option value="">None</option>{d.projects.filter((y) => !x.clientId || y.clientId === x.clientId).map((y) => <option key={y.id} value={y.id}>{y.name}</option>)}</select>}</Field>
              {input('number', 'Invoice number')}
              <Field label="Status" error={errors.state} hint="Paid and overdue are worked out from payments">{(p) => <select {...p} className="input" value={x.state} onChange={(e) => set({ state: e.target.value as Invoice['state'] })}>{INVOICE_STATES.map((o) => <option key={o}>{o}</option>)}</select>}</Field>
              {input('issueDate', 'Issue date', 'date')}{input('dueDate', 'Due date', 'date')}
            </div>
          </Card>
          <Card title="Items">
            <div className="space-y-3">{x.items.map((i, n) => (
              <div key={i.id} className="grid grid-cols-[64px_1fr_40px] gap-2 border-b pb-3">
                <input className="input col-span-3" aria-label={`Item ${n + 1} description`} placeholder="Service" value={i.description} onChange={(e) => item(i.id, { description: e.target.value })} dir="auto" />
                <input className="input num" inputMode="decimal" aria-label={`Item ${n + 1} quantity`} value={i.quantity} onChange={(e) => item(i.id, { quantity: e.target.value })} />
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1"><input className="input num min-w-20 !flex-1 !basis-20" inputMode="decimal" aria-label={`Item ${n + 1} unit price`} placeholder="Unit price" value={i.price} onChange={(e) => item(i.id, { price: e.target.value })} /><span className="num min-w-20 flex-1 text-right">{fmtMoney(lineTotal(num(i.quantity) ?? 0, parseMoney(i.price) ?? 0))}</span></div>
                <IconButton label={`Remove item ${n + 1}`} icon={Trash2} onClick={() => set({ items: x.items.filter((y) => y.id !== i.id) })} />
              </div>))}</div>
            {errors.items && <p role="alert" className="mt-2 text-[13px] text-bad">{errors.items}</p>}
            <Button size="sm" className="mt-3" icon={Plus} onClick={() => set({ items: [...x.items, { id: newId('i'), description: '', quantity: '1', price: '' }] })}>Add item</Button>
            <div className="mt-4 grid grid-cols-2 gap-3"><Field label="Discount" error={errors.discountCents}>{(p) => <input {...p} className="input num" inputMode="decimal" placeholder="0" value={x.discount} onChange={(e) => set({ discount: e.target.value })} />}</Field><Field label="Tax %" error={errors.taxPercent}>{(p) => <input {...p} className="input num" inputMode="decimal" placeholder="0" value={x.tax} onChange={(e) => set({ tax: e.target.value })} />}</Field></div>
          </Card>
          <Card title="Payments" sub="Each one is a single transaction, shown here and in Finance" flush>{payments.length ? <ul className="border-t">{payments.map((t) => <Row key={t.id} onClick={() => openForm('transactions', { id: t.id })} title={t.type === 'Refund' ? 'Refund' : t.category} sub={`${fmtDay(t.date)}, ${t.method}, ${t.status.toLowerCase()}`} right={`${t.type === 'Refund' ? '−' : ''}${fmtMoney(t.amountCents)}`} />)}</ul> : <Empty compact title="No payments recorded" body={x.state === 'Draft' ? 'Issue the invoice first.' : undefined} />}</Card>
          <Card title="Text on the invoice"><div className="space-y-3.5"><Field label="Payment instructions">{(p) => <textarea {...p} rows={3} className="input" dir="auto" value={x.paymentInstructions} onChange={(e) => set({ paymentInstructions: e.target.value })} />}</Field><Field label="Notes">{(p) => <textarea {...p} rows={3} className="input" dir="auto" value={x.notes} onChange={(e) => set({ notes: e.target.value })} />}</Field></div></Card>
        </div>
        <Paper paid={stored ? invoicePayments(stored, d.transactions) : []} inv={invoice} v={v} client={client} s={s} />
      </div>
    </div>
  );
}
export const PaperHead = ({ s, title, sub }: { s: Settings; title: string; sub: string }) => (
  <header className="flex items-start justify-between gap-4 border-b-2 !border-[#9e7c37] pb-6"><div className="flex min-w-0 gap-3"><Mark className="mt-1 h-7 shrink-0 text-[#9e7c37]" /><div className="min-w-0"><p className="text-[15px] font-semibold">{s.company}</p><p className="break-words text-[11.5px] text-[#64666e]">{[s.website.replace(/^https?:\/\//, '').replace(/\/$/, ''), s.email, s.phone, s.address].filter(Boolean).map((x) => <span key={x} className="block">{x}</span>)}</p></div></div><div className="shrink-0 text-right"><p className="text-[30px] font-semibold leading-none tracking-[-0.03em]">{title}</p><p className="num mt-2 text-[#64666e]">{sub}</p></div></header>
);
function Paper({ paid, inv, v, client, s }: { paid: Transaction[]; inv: Invoice; v: ReturnType<typeof invoiceView>; client?: Client; s: Settings }) {
  const line = (k: string, n: number, strong?: boolean) => <tr className={strong ? 'border-t font-semibold' : 'text-[#64666e]'}><td className="py-1.5 pr-8">{k}</td><td className="num py-1.5 text-right">{fmtMoney(n)}</td></tr>;
  return (
    <article className="paper mx-auto w-full max-w-[210mm] rounded-lg border p-5 md:p-12 xl:min-h-[270mm]" aria-label="Invoice preview">
      <PaperHead s={s} title="Invoice" sub={inv.number} />
      <div className="mt-6 flex flex-wrap justify-between gap-6"><div><p className="text-[#64666e]">Billed to</p><p className="text-[15px] font-semibold" dir="auto">{client?.name ?? 'No client chosen'}</p>{client && [client.contact, client.email, client.phone, client.country].filter(Boolean).map((x) => <p key={x} dir="auto">{x}</p>)}</div>
        <table className="self-start"><tbody>{[['Issued', inv.issueDate ? fmtDay(inv.issueDate) : 'Not set'], ['Due', inv.dueDate ? fmtDay(inv.dueDate) : 'On receipt'], ['Status', v.status]].map(([a, b]) => <tr key={a}><td className="pr-6 text-[#64666e]">{a}</td><td className="text-right">{b}</td></tr>)}</tbody></table></div>
      <table className="mt-8 w-full"><thead><tr className="border-b text-[#64666e]"><th className="py-2 text-left font-normal">Description</th><th className="py-2 pl-2 text-right font-normal">Qty</th><th className="py-2 pl-2 text-right font-normal">Unit price</th><th className="py-2 pl-2 text-right font-normal">Amount</th></tr></thead>
        <tbody>{inv.items.map((i) => <tr key={i.id} className="border-b align-top"><td className="break-words py-2.5" dir="auto">{i.description || <span className="text-[#64666e]">Untitled item</span>}</td><td className="num py-2.5 pl-2 text-right">{i.quantity}</td><td className="num py-2.5 pl-2 text-right">{fmtMoney(i.unitCents)}</td><td className="num py-2.5 pl-2 text-right">{fmtMoney(lineTotal(i.quantity, i.unitCents))}</td></tr>)}</tbody></table>
      <section className="mt-4 flex justify-end"><table className="min-w-56"><tbody>{line('Subtotal', v.subtotal)}{v.discount > 0 && line('Discount', -v.discount)}{v.tax > 0 && line(`Tax (${inv.taxPercent}%)`, v.tax)}{line('Total', v.total, true)}{line('Received', v.received)}<tr className="border-t-2 !border-[#9e7c37] text-[17px] font-semibold"><td className="py-2.5 pr-8">Balance due</td><td className="num py-2.5 text-right">{fmtMoney(v.balance)}</td></tr></tbody></table></section>
      {paid.length > 0 && <section className="mt-7"><h3 className="text-[13px]">Payments received</h3><table className="mt-1 w-full"><tbody>{paid.map((t) => <tr key={t.id} className="border-t"><td className="py-1.5">{fmtDay(t.date)}</td><td className="py-1.5">{t.type === 'Refund' ? 'Refund' : t.category}, {t.method}</td><td className="num py-1.5 text-right">{fmtMoney(t.type === 'Refund' ? -t.amountCents : t.amountCents)}</td></tr>)}</tbody></table></section>}
      {([['Payment instructions', inv.paymentInstructions], ['Notes', inv.notes]] as const).map(([k, t]) => t && <section key={k} className="mt-7"><h3 className="text-[13px]">{k}</h3><p className="whitespace-pre-wrap break-words" dir="auto">{t}</p></section>)}
    </article>
  );
}
