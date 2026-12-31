import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { Archive, ArchiveRestore, Download, FolderKanban, Kanban as KIcon, List, MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react';
import { useData } from '@/data/store';
import { patch } from '@/data/actions';
import { PRIORITIES, PROJECT_STATUSES } from '@/domain/constants';
import { projectMoney, receivables } from '@/domain/finance';
import type { Project } from '@/domain/schema';
import { fmtMoney } from '@/domain/money';
import { today } from '@/domain/dates';
import { isActiveProject } from '@/domain/work';
import { csvMoney, toCsv } from '@/data/csv';
import { act, downloadCsv } from '@/lib/files';
import { openForm } from '@/ui/state';
import { confirmDelete } from '@/entities/dialogs';
import { Badge, Button, Empty, FilterSelect, IconButton, Menu, Progress, SearchInput, Spacer, Stats, Tabs, Toolbar } from '@/ui/kit';
import { Kanban } from '@/ui/Kanban';
import { DataTable } from '@/ui/DataTable';
import { clientName, Due } from './shared';

export const projectMenu = (p: Project) => [
  { label: 'Edit', icon: Pencil, onSelect: () => openForm('projects', { id: p.id }) },
  { label: p.archived ? 'Restore' : 'Archive', icon: p.archived ? ArchiveRestore : Archive, onSelect: () => { void act(() => patch('projects', p, { archived: !p.archived }, `Project ${p.archived ? 'restored' : 'archived'}: ${p.name}`), p.archived ? 'Project restored' : 'Project archived'); } },
  null, { label: 'Delete', icon: Trash2, danger: true, onSelect: () => confirmDelete('projects', p.id) },
];
export const moveProject = (p: Project, status: string) => act(() => patch('projects', p, { status: status as Project['status'] }, `${p.name}: ${p.status} to ${status}`), `Moved to ${status}`);

export function PaymentState({ p }: { p: Project }) {
  const m = projectMoney(p, useData().transactions);
  if (!m.agreed) return <span className="text-mute">No price set</span>;
  return m.paid ? <Badge tone="ok">Paid</Badge> : m.conditional ? <Badge tone="warn">{`${fmtMoney(m.outstanding)} conditional`}</Badge> : <Badge tone={m.received ? 'gold' : 'neutral'}>{`${fmtMoney(m.outstanding)} due`}</Badge>;
}
export default function Projects() {
  const d = useData();
  const go = useNavigate();
  const [q, setQ] = useState(''), [status, setStatus] = useState(''), [priority, setPriority] = useState(''), [archived, setArchived] = useState(false);
  const [view, setView] = useState<'board' | 'list'>('board');
  const list = useMemo(() => { const t = q.trim().toLowerCase(); return d.projects.filter((p) => p.archived === archived && (!status || p.status === status) && (!priority || p.priority === priority) && (!t || [p.name, clientName(d, p.clientId), p.description].some((x) => x.toLowerCase().includes(t)))); }, [d, q, status, priority, archived]);
  const money = (p: Project) => projectMoney(p, d.transactions);
  const r = receivables(d);
  const active = d.projects.filter(isActiveProject);
  return (
    <div className="space-y-4">
      <Stats items={[
        { label: 'Active projects', value: active.length }, { label: 'Past deadline', value: active.filter((p) => p.deadline && p.deadline < today() && !p.completedAt).length },
        { label: 'Outstanding', value: fmtMoney(r.confirmed), sub: 'Confirmed work and issued invoices' }, { label: 'Conditional', value: fmtMoney(r.conditional), sub: 'Waiting for agreement' },
      ]} />
      <div>
        <Toolbar>
          <SearchInput value={q} onChange={setQ} placeholder="Search projects" />
          <FilterSelect label="Stage" all="All stages" value={status} onChange={setStatus} options={PROJECT_STATUSES} />
          <FilterSelect label="Priority" all="All priorities" value={priority} onChange={setPriority} options={PRIORITIES} />
          <Spacer />
          <Tabs label="View" value={view} onChange={setView} options={[{ id: 'board', label: 'Board', icon: KIcon }, { id: 'list', label: 'List', icon: List }]} />
          <Menu trigger={<IconButton label="More project actions" icon={MoreHorizontal} className="border border-line-2" />} items={[
            { label: 'Export CSV', icon: Download, disabled: !list.length, onSelect: () => downloadCsv(`aurex-projects-${today()}.csv`, toCsv(list, [['Project', (p) => p.name], ['Client', (p) => clientName(d, p.clientId)], ['Service', (p) => p.service], ['Stage', (p) => p.status], ['Agreement', (p) => p.agreement], ['Start', (p) => p.startDate], ['Deadline', (p) => p.deadline], ['Completed', (p) => p.completedAt], ['Agreed', (p) => csvMoney(p.agreedCents)], ['Received', (p) => csvMoney(money(p).received)], ['Outstanding', (p) => csvMoney(money(p).outstanding)]])) },
            { label: archived ? 'Show current projects' : 'Show archived projects', icon: Archive, onSelect: () => setArchived(!archived) },
          ]} />
          <Button variant="primary" icon={Plus} onClick={() => openForm('projects')}>Add project</Button>
        </Toolbar>
        {archived && <p className="mb-3 text-mute">Showing archived projects.</p>}
        {!d.projects.length ? <div className="rounded-2xl border bg-card shadow-(--lift)"><Empty icon={FolderKanban} title="No projects yet" body="Add one here, or create it from a deal in the pipeline." action={<Button variant="primary" icon={Plus} onClick={() => openForm('projects')}>Add project</Button>} /></div>
          : view === 'board' ? <Kanban columns={PROJECT_STATUSES} items={list} columnOf={(p) => p.status} nameOf={(p) => p.name} onOpen={(p) => go(`/projects/${p.id}`)} onMove={(p, s) => { void moveProject(p, s); }}
              card={(p) => <><span className="block break-words font-medium leading-snug">{p.name}</span><span className="block truncate text-[13px] text-mute">{clientName(d, p.clientId) || 'No client'}</span><span className="my-2.5 block"><Progress value={p.progress} label={`${p.name} progress`} /></span><span className="flex flex-wrap justify-between gap-x-2 text-[13px]"><PaymentState p={p} />{p.deadline && <Due date={p.deadline} short done={!!p.completedAt} />}</span></>} />
          : <DataTable caption="Projects" rows={list} onOpen={(p) => go(`/projects/${p.id}`)} initialSort={['deadline', 1]} empty={<Empty title="No projects match" />} actions={(p) => <Menu trigger={<IconButton label={`Actions for ${p.name}`} icon={MoreHorizontal} />} items={projectMenu(p)} />} cols={[
              { key: 'name', label: 'Project', cell: (p) => <><span className="block truncate">{p.name}</span><span className="block text-[13px] font-normal text-mute">{clientName(d, p.clientId)}</span></>, sort: (p) => p.name.toLowerCase() },
              { key: 'status', label: 'Stage', cell: (p) => <Badge>{p.status}</Badge>, sort: (p) => PROJECT_STATUSES.indexOf(p.status) },
              { key: 'progress', label: 'Progress', cell: (p) => `${p.progress}%`, sort: (p) => p.progress, wide: true },
              { key: 'deadline', label: 'Deadline', cell: (p) => <Due date={p.deadline} short done={!!p.completedAt} />, sort: (p) => p.deadline },
              { key: 'pay', label: 'Payment', cell: (p) => <PaymentState p={p} />, sort: (p) => money(p).outstanding },
              { key: 'agreed', label: 'Agreed', right: true, cell: (p) => fmtMoney(p.agreedCents), sort: (p) => p.agreedCents },
            ]} />}
      </div>
    </div>
  );
}
