import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { Archive, ArchiveRestore, Download, FileUp, LayoutGrid, List, MessageCircle, MoreHorizontal, Pencil, Plus, Trash2, Users } from 'lucide-react';
import { toast } from 'sonner';
import { commit, useData } from '@/data/store';
import { patch } from '@/data/actions';
import { CLIENT_COLUMNS, csvMoney, readClientsCsv, toCsv, type ImportRow } from '@/data/csv';
import { CLIENT_STATUSES, PRIORITIES, SOURCES } from '@/domain/constants';
import type { Client } from '@/domain/schema';
import { receivedFor } from '@/domain/finance';
import { fmtMoney } from '@/domain/money';
import { today } from '@/domain/dates';
import { act, downloadCsv, pickFile } from '@/lib/files';
import { openForm } from '@/ui/state';
import { confirmDelete } from '@/entities/dialogs';
import { Badge, Button, Empty, FilterSelect, IconButton, Menu, Modal, SearchInput, Spacer, Tabs, Toolbar } from '@/ui/kit';
import { DataTable, type Col } from '@/ui/DataTable';
import { Due } from './shared';
import { Tags, TemplateLibrary } from './messages';
import { initials } from './ClientPage';

export const clientMenu = (c: Client) => [
  { label: 'Edit', icon: Pencil, onSelect: () => openForm('clients', { id: c.id }) },
  { label: c.archived ? 'Restore' : 'Archive', icon: c.archived ? ArchiveRestore : Archive, onSelect: () => { void act(() => patch('clients', c, { archived: !c.archived }, `Client ${c.archived ? 'restored' : 'archived'}: ${c.name}`), c.archived ? 'Client restored' : 'Client archived'); } },
  null, { label: 'Delete', icon: Trash2, danger: true, onSelect: () => confirmDelete('clients', c.id) },
];

export default function Clients() {
  const d = useData();
  const go = useNavigate();
  const [q, setQ] = useState(''), [status, setStatus] = useState(''), [priority, setPriority] = useState(''), [source, setSource] = useState('');
  const [params, setParams] = useSearchParams();
  const view = (['cards', 'messages'] as const).find((x) => x === params.get('view')) ?? 'table';
  const setView = (v: string) => setParams(v === 'table' ? {} : { view: v }, { replace: true });
  const [tag, setTag] = useState('');
  const tags = [...new Set(d.clients.flatMap((c) => c.tags))].sort();
  const [archived, setArchived] = useState('');
  const [rows, setRows] = useState<ImportRow[] | null>(null);
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return d.clients.filter((c) => c.archived === !!archived && (!status || c.status === status) && (!priority || c.priority === priority) && (!source || c.source === source) && (!tag || c.tags.includes(tag))
      && (!s || [c.name, c.contact, c.email, c.phone, c.whatsapp, c.instagram, c.country, c.industry, c.code, ...c.tags].some((x) => x.toLowerCase().includes(s))));
  }, [d.clients, q, status, priority, source, tag, archived]);
  const received = (c: Client) => receivedFor(d.transactions, 'clientId', c.id);
  const cols: Col<Client>[] = [
    { key: 'name', label: 'Client', cell: (c) => <><span className="block truncate" dir="auto">{c.name}</span>{c.contact && <span className="block truncate text-[13px] font-normal text-mute">{c.contact}</span>}</>, sort: (c) => c.name.toLowerCase() },
    { key: 'status', label: 'Status', cell: (c) => <Badge>{c.status}</Badge>, sort: (c) => CLIENT_STATUSES.indexOf(c.status) },
    { key: 'priority', label: 'Priority', cell: (c) => <Badge>{c.priority}</Badge>, sort: (c) => PRIORITIES.indexOf(c.priority) },
    { key: 'country', label: 'Country', wide: true, cell: (c) => c.country || <span className="text-mute">Not set</span>, sort: (c) => c.country },
    { key: 'follow', label: 'Next follow-up', cell: (c) => <Due date={c.nextFollowUp} short />, sort: (c) => c.nextFollowUp },
    { key: 'received', label: 'Received', right: true, cell: (c) => fmtMoney(received(c)), sort: received },
  ];
  const filtered = !!(q || status || priority || source || tag);
  const empty = filtered ? <Empty icon={Users} title="No clients match" body="Try a different search or clear a filter." action={<Button onClick={() => { setQ(''); setStatus(''); setPriority(''); setSource(''); setTag(''); }}>Clear filters</Button>} />
    : <Empty icon={Users} title={archived ? 'No archived clients' : 'No clients yet'} body={archived ? undefined : 'Add your first client, or import a list from a CSV file.'} action={!archived && <Button variant="primary" icon={Plus} onClick={() => openForm('clients')}>Add client</Button>} />;

  async function importCsv() {
    const f = await pickFile('.csv,text/csv');
    if (!f) return;
    try { setRows(readClientsCsv(await f.text(), d.clients)); } catch (e) { toast.error((e as Error).message); }
  }
  const good = rows?.filter((r) => r.client && !r.duplicateOf) ?? [];
  const tabs = <Tabs label="View" value={view} onChange={setView} options={[{ id: 'table', label: 'Table', icon: List }, { id: 'cards', label: 'Cards', icon: LayoutGrid }, { id: 'messages', label: 'Messages', icon: MessageCircle }]} />;
  if (view === 'messages') return <div className="space-y-5">{tabs}<TemplateLibrary kind="Follow-up" /></div>;
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">{tabs}<Button variant="primary" icon={Plus} onClick={() => openForm('clients')}>Add client</Button></div>
      <Toolbar>
        <SearchInput value={q} onChange={setQ} placeholder="Search clients" />
        <FilterSelect label="Status" all="All statuses" value={status} onChange={setStatus} options={CLIENT_STATUSES} />
        <FilterSelect label="Priority" all="All priorities" value={priority} onChange={setPriority} options={PRIORITIES} />
        <FilterSelect label="Source" all="All sources" value={source} onChange={setSource} options={SOURCES} />
        {tags.length > 0 && <FilterSelect label="Tag" all="All tags" value={tag} onChange={setTag} options={tags} />}
        <Spacer />
        <Menu trigger={<IconButton label="More client actions" icon={MoreHorizontal} className="border border-line-2" />} items={[
          { label: 'Import CSV', icon: FileUp, onSelect: importCsv },
          { label: 'Export CSV', icon: Download, disabled: !list.length, onSelect: () => downloadCsv(`aurex-clients-${today()}.csv`, toCsv(list, [...CLIENT_COLUMNS, ['Received', (c) => csvMoney(received(c))]])) },
          { label: archived ? 'Show current clients' : 'Show archived clients', icon: Archive, onSelect: () => setArchived(archived ? '' : '1') },
        ]} />
      </Toolbar>
      {archived && <p className="mb-3 text-mute">Showing archived clients.</p>}
      {view === 'table' || !list.length ? (
        <DataTable caption="Clients" rows={list} cols={cols} initialSort={['name', 1]} onOpen={(c) => go(`/clients/${c.id}`)} empty={empty} actions={(c) => <Menu trigger={<IconButton label={`Actions for ${c.name}`} icon={MoreHorizontal} />} items={clientMenu(c)} />} />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{list.map((c) => (
          <li key={c.id} className="relative rounded-2xl border bg-card shadow-(--lift) p-4 transition-colors hover:border-line-2">
            <div className="flex items-start gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-full border border-gold/40 bg-gold-soft text-[14px] font-semibold text-champagne" aria-hidden>{initials(c.name)}</span><div className="min-w-0 flex-1"><button type="button" onClick={() => go(`/clients/${c.id}`)} className="block max-w-full truncate text-left font-semibold after:absolute after:inset-0">{c.name}</button><p className="truncate text-[13px] text-mute">{c.contact || c.industry || c.code}</p></div><div className="relative z-10 -mr-2 -mt-2"><Menu trigger={<IconButton label={`Actions for ${c.name}`} icon={MoreHorizontal} />} items={clientMenu(c)} /></div></div>
            {c.tags.length > 0 && <div className="mt-3"><Tags tags={c.tags} /></div>}
            <div className="mt-4 flex items-end justify-between text-[13px]"><Badge>{c.status}</Badge><span className="num text-right"><span className="block text-mute">Received</span>{fmtMoney(received(c))}</span></div>
          </li>))}</ul>
      )}
      <Modal open={!!rows} onClose={() => setRows(null)} title="Import clients" sub="Check the file before anything is saved" wide footer={<><Button onClick={() => setRows(null)}>Cancel</Button><Button variant="primary" disabled={!good.length} onClick={async () => {
        const max = Math.max(0, ...d.clients.map((c) => Number(/^CL-(\d+)$/.exec(c.code)?.[1] ?? 0)));
        if (await act(() => commit({ put: { clients: good.map((r, i) => ({ ...r.client!, code: `CL-${String(max + i + 1).padStart(3, '0')}` })) } }, { action: 'imported', entity: 'clients', message: `${good.length} clients imported from CSV` }), `${good.length} clients imported`)) setRows(null);
      }}>Import {good.length} {good.length === 1 ? 'client' : 'clients'}</Button></>}>
        <ul className="divide-y">{rows?.map((r) => <li key={r.line} className="flex justify-between gap-4 py-2"><span className="min-w-0 truncate"><span className="num mr-3 text-mute">Row {r.line}</span>{r.client?.name}</span><span className="shrink-0 text-[13px]">{r.error ? <Badge tone="bad">{`Skipped: ${r.error}`}</Badge> : r.duplicateOf ? <Badge tone="warn">{`Skipped: matches ${r.duplicateOf}`}</Badge> : <Badge tone="ok">Ready</Badge>}</span></li>)}</ul>
        {rows && !rows.length && <Empty compact title="The file has no rows" />}
      </Modal>
    </>
  );
}
