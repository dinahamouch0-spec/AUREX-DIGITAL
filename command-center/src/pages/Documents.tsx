import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Copy, FileSignature, MoreHorizontal, Plus, Trash2 } from 'lucide-react';
import { useData } from '@/data/store';
import { DOC_KINDS, DOC_STATUSES } from '@/domain/constants';
import { fmtMoney } from '@/domain/money';
import { fmtDay } from '@/domain/dates';
import { confirmDelete } from '@/entities/dialogs';
import { Badge, Button, Empty, FilterSelect, IconButton, LinkButton, Menu, Notice, SearchInput, Spacer, Tabs, Toolbar } from '@/ui/kit';
import { DataTable } from '@/ui/DataTable';
import { clientName } from './shared';

export default function Documents() {
  const d = useData();
  const go = useNavigate();
  const [view, setView] = useState<'docs' | 'templates'>('docs');
  const [q, setQ] = useState(''), [kind, setKind] = useState(''), [status, setStatus] = useState('');
  const tpl = view === 'templates', s = q.trim().toLowerCase();
  const list = d.documents.filter((x) => x.isTemplate === tpl && (!kind || x.kind === kind) && (!status || x.status === status) && (!s || x.title.toLowerCase().includes(s) || clientName(d, x.clientId).toLowerCase().includes(s)));
  return (
    <div className="space-y-4">
      <Toolbar>
        <Tabs label="Section" value={view} onChange={setView} options={[{ id: 'docs', label: 'Documents' }, { id: 'templates', label: 'Templates' }]} />
        <SearchInput value={q} onChange={setQ} placeholder="Search documents" /><FilterSelect label="Type" all="All types" value={kind} onChange={setKind} options={DOC_KINDS} />{!tpl && <FilterSelect label="Status" all="Any status" value={status} onChange={setStatus} options={DOC_STATUSES} />}<Spacer />
        <Menu trigger={<Button variant="primary" icon={Plus}>{tpl ? 'New template' : 'Create'}</Button>} items={DOC_KINDS.map((k) => ({ label: k, icon: FileSignature, onSelect: () => { go(`/documents/new?kind=${k}${tpl ? '&template=1' : ''}`); } }))} />
      </Toolbar>
      <DataTable caption={tpl ? 'Templates' : 'Documents'} rows={list} onOpen={(x) => go(`/documents/${x.id}`)} initialSort={['title', 1]}
        empty={<Empty icon={FileSignature} title={q || kind || status ? 'Nothing matches' : tpl ? 'No templates' : 'No proposals or agreements yet'} body={q || kind || status || tpl ? undefined : 'Start from a template, adjust the wording, then print it or save a PDF.'} action={!tpl && <LinkButton variant="primary" to="/documents/new?kind=Proposal">Create proposal</LinkButton>} />}
        actions={(x) => <Menu trigger={<IconButton label={`Actions for ${x.title}`} icon={MoreHorizontal} />} items={[{ label: tpl ? 'Use template' : 'Duplicate', icon: Copy, onSelect: () => { go(`/documents/new?copy=${x.id}`); } }, null, { label: 'Delete', icon: Trash2, danger: true, onSelect: () => confirmDelete('documents', x.id) }]} />}
        cols={[
          { key: 'title', label: 'Title', cell: (x) => <>{x.title}<span className="block text-[13px] font-normal text-mute">{clientName(d, x.clientId) || (tpl ? 'Template' : 'No client')}</span></>, sort: (x) => x.title.toLowerCase() }, { key: 'kind', label: 'Type', cell: (x) => x.kind, sort: (x) => x.kind },
          ...(tpl ? [{ key: 'sections', label: 'Sections', cell: (x: (typeof list)[number]) => x.sections.length }] : [
            { key: 'status', label: 'Status', cell: (x: (typeof list)[number]) => <Badge>{x.status}</Badge>, sort: (x: (typeof list)[number]) => DOC_STATUSES.indexOf(x.status) }, { key: 'date', label: 'Date', cell: (x: (typeof list)[number]) => fmtDay(x.date), sort: (x: (typeof list)[number]) => x.date },
            { key: 'price', label: 'Price', right: true, cell: (x: (typeof list)[number]) => fmtMoney(x.priceCents), sort: (x: (typeof list)[number]) => x.priceCents }]),
        ]} />
      <Notice>Agreements are editable business documents. Marking one accepted records what happened; it is not an electronic signature. Have a lawyer review wording you rely on.</Notice>
    </div>
  );
}
