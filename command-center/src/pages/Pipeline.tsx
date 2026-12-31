import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { Download, FolderPlus, Kanban as KIcon, List, MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useData } from '@/data/store';
import { moveDeal, projectFromDeal } from '@/data/actions';
import { DEAL_STAGES, PRIORITIES, SERVICE_TYPES, type DealStage } from '@/domain/constants';
import { byStage, dealValue, moneyLadder, pipelineStats, probabilityOf, weightedValue } from '@/domain/sales';
import type { Deal } from '@/domain/schema';
import { fmtMoney, fmtPct } from '@/domain/money';
import { today } from '@/domain/dates';
import { csvMoney, toCsv } from '@/data/csv';
import { act, downloadCsv } from '@/lib/files';
import { openForm } from '@/ui/state';
import { confirmDelete } from '@/entities/dialogs';
import { Badge, Button, Empty, FilterSelect, IconButton, Menu, Modal, SearchInput, Spacer, Stats, Tabs, Toolbar } from '@/ui/kit';
import { Kanban } from '@/ui/Kanban';
import { DataTable } from '@/ui/DataTable';
import { Ladder } from './Overview';
import { clientName, Due } from './shared';

export default function Pipeline() {
  const d = useData();
  const go = useNavigate();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(''), [service, setService] = useState(''), [priority, setPriority] = useState('');
  const [view, setView] = useState<'board' | 'list'>('board');
  const [losing, setLosing] = useState<Deal | null>(null);
  const [reason, setReason] = useState('');
  useEffect(() => { const id = params.get('deal'); if (id) { openForm('deals', { id }); setParams({}, { replace: true }); } }, [params, setParams]);

  const s = pipelineStats(d.deals);
  const list = useMemo(() => { const t = q.trim().toLowerCase(); return d.deals.filter((x) => (!service || x.service === service) && (!priority || x.priority === priority) && (!t || [x.title, x.nextAction, clientName(d, x.clientId)].some((y) => y.toLowerCase().includes(t)))); }, [d, q, service, priority]);
  const stage = byStage(list);
  async function move(x: Deal, to: DealStage, why = '') {
    try {
      const { undo, confirmed } = await moveDeal(x, to, why);
      const extra = to === 'Deposit Received' ? 'No money is counted until you record the payment.' : confirmed ? `${confirmed} is now a confirmed agreement.` : undefined;
      toast.success(`Moved to ${to}`, { description: extra, action: { label: 'Undo', onClick: () => { void act(undo, 'Undone'); } } });
    } catch (e) { toast.error((e as Error).message); }
  }
  const request = (x: Deal, to: string) => { if (to === 'Lost') { setReason(x.lossReason); setLosing(x); } else void move(x, to as DealStage); };
  const toProject = async (x: Deal) => { try { const p = await projectFromDeal(x); toast.success('Project created and linked'); go(`/projects/${p.id}`); } catch (e) { toast.error((e as Error).message); } };
  const menu = (x: Deal) => [
    { label: 'Edit', icon: Pencil, onSelect: () => openForm('deals', { id: x.id }) },
    x.projectId ? { label: 'Open project', icon: FolderPlus, onSelect: () => { go(`/projects/${x.projectId}`); } } : { label: 'Create project', icon: FolderPlus, onSelect: () => { void toProject(x); } },
    null, { label: 'Delete', icon: Trash2, danger: true, onSelect: () => confirmDelete('deals', x.id) },
  ];
  return (
    <div className="space-y-4">
      <Ladder l={moneyLadder(d)} />
      <Stats className="grid-cols-2 md:grid-cols-3 xl:grid-cols-6" items={[
        { label: 'Total pipeline', value: fmtMoney(s.pipeline), sub: `${s.open} open` }, { label: 'Weighted pipeline', value: fmtMoney(s.weighted), sub: 'Value × probability' },
        { label: 'Won deals', value: s.won, sub: `${fmtMoney(s.wonValue)} agreed` }, { label: 'Lost deals', value: s.lost, sub: fmtMoney(s.lostValue) },
        { label: 'Conversion rate', value: fmtPct(s.conversion), sub: s.conversion == null ? 'No closed deals yet' : 'Won ÷ closed' }, { label: 'Average won deal', value: s.average == null ? '—' : fmtMoney(s.average), sub: s.average == null ? 'No won deals yet' : undefined },
      ]} />
      <div>
        <Toolbar>
          <SearchInput value={q} onChange={setQ} placeholder="Search deals" />
          <FilterSelect label="Service" all="All services" value={service} onChange={setService} options={SERVICE_TYPES} />
          <FilterSelect label="Priority" all="All priorities" value={priority} onChange={setPriority} options={PRIORITIES} />
          <Spacer />
          <Tabs label="View" value={view} onChange={setView} options={[{ id: 'board', label: 'Board', icon: KIcon }, { id: 'list', label: 'List', icon: List }]} />
          <IconButton label="Export deals as CSV" icon={Download} className="border border-line-2" disabled={!list.length} onClick={() => downloadCsv(`aurex-deals-${today()}.csv`, toCsv(list, [['Deal', (x) => x.title], ['Client', (x) => clientName(d, x.clientId)], ['Service', (x) => x.service], ['Stage', (x) => x.stage], ['Estimated value', (x) => csvMoney(x.estimatedCents)], ['Agreed value', (x) => csvMoney(x.agreedCents)], ['Probability %', probabilityOf], ['Expected close', (x) => x.expectedClose], ['Source', (x) => x.source], ['Next action', (x) => x.nextAction], ['Loss reason', (x) => x.lossReason]]))} />
          <Button variant="primary" icon={Plus} onClick={() => openForm('deals')}>Add deal</Button>
        </Toolbar>
        {!d.deals.length ? <div className="rounded-lg border bg-card"><Empty icon={KIcon} title="No deals yet" body="Add a lead and move it across the board as the conversation develops." action={<Button variant="primary" icon={Plus} onClick={() => openForm('deals')}>Add lead</Button>} /></div>
          : view === 'board' ? <Kanban columns={DEAL_STAGES} items={list} columnOf={(x) => x.stage} nameOf={(x) => x.title} onOpen={(x) => openForm('deals', { id: x.id })} onMove={request} meta={(c) => fmtMoney(stage.find((x) => x.stage === c)!.value)}
              card={(x) => <><span className="block break-words font-medium leading-snug">{x.title}</span><span className="block truncate text-[13px] text-mute">{clientName(d, x.clientId) || 'No client'}</span><span className="num mt-2 flex flex-wrap items-baseline justify-between gap-x-2"><strong className="font-semibold">{fmtMoney(dealValue(x))}</strong><span className="text-[12.5px] text-mute">{x.agreedCents == null ? 'estimated' : 'agreed'}, {probabilityOf(x)}%</span></span>{x.nextAction && <span className="mt-1.5 block text-[13px] text-mute">Next: {x.nextAction}</span>}{x.followUp && <span className="mt-1 block text-[13px]"><Due date={x.followUp} short /></span>}</>} />
          : <DataTable caption="Deals" rows={list} onOpen={(x) => openForm('deals', { id: x.id })} empty={<Empty title="No deals match" />} initialSort={['value', -1]} actions={(x) => <Menu trigger={<IconButton label={`Actions for ${x.title}`} icon={MoreHorizontal} />} items={menu(x)} />} cols={[
              { key: 'title', label: 'Deal', cell: (x) => <><span className="block truncate">{x.title}</span><span className="block text-[13px] font-normal text-mute">{clientName(d, x.clientId)}</span></>, sort: (x) => x.title.toLowerCase() },
              { key: 'stage', label: 'Stage', cell: (x) => <Badge>{x.stage}</Badge>, sort: (x) => DEAL_STAGES.indexOf(x.stage) },
              { key: 'value', label: 'Value', right: true, cell: (x) => fmtMoney(dealValue(x)), sort: dealValue }, { key: 'w', label: 'Weighted', right: true, wide: true, cell: (x) => fmtMoney(weightedValue(x)), sort: weightedValue },
              { key: 'close', label: 'Expected close', cell: (x) => <Due date={x.expectedClose} short done={x.stage === 'Won' || x.stage === 'Lost'} />, sort: (x) => x.expectedClose },
              { key: 'project', label: 'Project', wide: true, cell: (x) => x.projectId ? <Badge tone="ok">Linked</Badge> : <Button size="sm" onClick={() => toProject(x)}>Create project</Button> },
            ]} />}
      </div>
      <Modal open={!!losing} onClose={() => setLosing(null)} title="Why was this deal lost?" footer={<><Button onClick={() => setLosing(null)}>Cancel</Button><Button variant="primary" onClick={() => { void move(losing!, 'Lost', reason.trim()); setLosing(null); }}>Move to Lost</Button></>}>
        <label className="text-[13px]">Reason, optional<input className="input mt-1" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Price, timing, no reply" /></label>
      </Modal>
    </div>
  );
}
