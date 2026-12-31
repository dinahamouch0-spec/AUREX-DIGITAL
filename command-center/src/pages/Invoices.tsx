import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { Copy, Download, HandCoins, MoreHorizontal, Plus, ReceiptText, Trash2 } from 'lucide-react';
import { useData } from '@/data/store';
import { invoiceView, type InvoiceStatus } from '@/domain/finance';
import type { Invoice } from '@/domain/schema';
import { fmtMoney, sum } from '@/domain/money';
import { fmtDay, today } from '@/domain/dates';
import { csvMoney, toCsv } from '@/data/csv';
import { downloadCsv } from '@/lib/files';
import { openForm } from '@/ui/state';
import { confirmDelete } from '@/entities/dialogs';
import { Badge, Empty, FilterSelect, IconButton, LinkButton, Menu, SearchInput, Spacer, Stats, Toolbar, Button } from '@/ui/kit';
import { DataTable } from '@/ui/DataTable';
import { clientName, Due } from './shared';

const STATUSES: InvoiceStatus[] = ['Draft', 'Issued', 'Partially Paid', 'Paid', 'Overdue', 'Cancelled'];
export const payInvoice = (i: Invoice, balance: number, received: number) => openForm('transactions', { defaults: { type: 'Income', invoiceId: i.id, clientId: i.clientId, projectId: i.projectId, amountCents: balance, category: received ? 'Final payment' : 'Deposit', description: `Payment for ${i.number}` } });

export default function Invoices() {
  const d = useData();
  const go = useNavigate();
  const [q, setQ] = useState(''), [status, setStatus] = useState('');
  const rows = useMemo(() => d.invoices.map((i) => ({ ...i, v: invoiceView(i, d.transactions), client: clientName(d, i.clientId) })), [d]);
  const s = q.trim().toLowerCase();
  const list = rows.filter((r) => (!status || r.v.status === status) && (!s || r.number.toLowerCase().includes(s) || r.client.toLowerCase().includes(s)));
  const issued = rows.filter((r) => r.state === 'Issued');
  return (
    <div className="space-y-4">
      <Stats items={[
        { label: 'Invoiced', value: fmtMoney(sum(issued, (r) => r.v.total)), sub: `${issued.length} issued` }, { label: 'Received on invoices', value: fmtMoney(sum(rows, (r) => r.v.received)), sub: 'Already part of revenue' },
        { label: 'Balance due', value: fmtMoney(sum(issued, (r) => r.v.balance)) }, { label: 'Overdue', value: fmtMoney(sum(rows.filter((r) => r.v.status === 'Overdue'), (r) => r.v.balance)), tone: rows.some((r) => r.v.status === 'Overdue') ? 'bad' : undefined },
      ]} />
      <div>
        <Toolbar><SearchInput value={q} onChange={setQ} placeholder="Search invoices" /><FilterSelect label="Status" all="All statuses" value={status} onChange={setStatus} options={STATUSES} /><Spacer />
          <Button icon={Download} disabled={!list.length} onClick={() => downloadCsv(`aurex-invoices-${today()}.csv`, toCsv(list, [['Invoice', (r) => r.number], ['Client', (r) => r.client], ['Status', (r) => r.v.status], ['Issued', (r) => r.issueDate], ['Due', (r) => r.dueDate], ['Total', (r) => csvMoney(r.v.total)], ['Received', (r) => csvMoney(r.v.received)], ['Balance', (r) => csvMoney(r.v.balance)]]))}>Export CSV</Button>
          <LinkButton variant="primary" icon={Plus} to="/invoices/new">Create invoice</LinkButton></Toolbar>
        <DataTable caption="Invoices" rows={list} initialSort={['number', -1]} onOpen={(r) => go(`/invoices/${r.id}`)}
          empty={d.invoices.length ? <Empty icon={ReceiptText} title="No invoices match" /> : <Empty icon={ReceiptText} title="No invoices yet" body="Create one, issue it, then record payments against it." action={<LinkButton variant="primary" to="/invoices/new">Create invoice</LinkButton>} />}
          actions={(r) => <Menu trigger={<IconButton label={`Actions for ${r.number}`} icon={MoreHorizontal} />} items={[
            { label: 'Record payment', icon: HandCoins, disabled: r.state !== 'Issued' || !r.v.balance, onSelect: () => payInvoice(r, r.v.balance, r.v.received) },
            { label: 'Duplicate', icon: Copy, onSelect: () => { go(`/invoices/new?copy=${r.id}`); } }, null, { label: 'Delete', icon: Trash2, danger: true, onSelect: () => confirmDelete('invoices', r.id) }]} />}
          cols={[
            { key: 'number', label: 'Invoice', cell: (r) => <>{r.number}<span className="block truncate text-[13px] font-normal text-mute">{r.client || 'No client'}</span></>, sort: (r) => r.number },
            { key: 'status', label: 'Status', cell: (r) => <Badge>{r.v.status}</Badge>, sort: (r) => STATUSES.indexOf(r.v.status) },
            { key: 'issue', label: 'Issued', wide: true, cell: (r) => fmtDay(r.issueDate), sort: (r) => r.issueDate }, { key: 'due', label: 'Due', cell: (r) => <Due date={r.dueDate} short done={r.v.status === 'Paid' || r.state !== 'Issued'} />, sort: (r) => r.dueDate },
            { key: 'total', label: 'Total', right: true, cell: (r) => fmtMoney(r.v.total), sort: (r) => r.v.total }, { key: 'balance', label: 'Balance', right: true, cell: (r) => fmtMoney(r.v.balance), sort: (r) => r.v.balance },
          ]} />
      </div>
    </div>
  );
}
