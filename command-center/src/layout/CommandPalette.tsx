import { Command as C } from 'cmdk';
import { Dialog as D } from 'radix-ui';
import { useNavigate } from 'react-router';
import { Focus, type LucideIcon } from 'lucide-react';
import { NAV, PERSONAL_NAV, useNav } from './nav';
import { quickActions } from './quick';
import { useUi } from '@/ui/state';
import { useData } from '@/data/store';
import { openForm } from '@/ui/state';

const close = () => useUi.setState({ palette: false });

export function CommandPalette() {
  const open = useUi((s) => s.palette);
  return (
    <D.Root open={open} onOpenChange={(o) => useUi.setState({ palette: o })}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-50 animate-in bg-black/70" />
        <D.Content aria-describedby={undefined} className="fixed inset-x-3 top-[max(12px,env(safe-area-inset-top))] z-50 mx-auto max-w-xl animate-in overflow-hidden rounded-2xl border border-line-2 bg-panel shadow-(--shadow) md:top-[14vh]">
          <D.Title className="sr-only">Search and commands</D.Title>{open && <Body />}
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
function Body() {
  const d = useData();
  const go = useNavigate();
  const pages = useNav(), personal = pages.includes(PERSONAL_NAV);
  const to = (path: string) => () => { close(); go(path); };
  const nav = (table: 'clients' | 'projects' | 'invoices' | 'documents') => NAV.find((n) => n.to === '/' + table)!.icon;
  const icon = (p: string) => NAV.find((n) => n.to === p)!.icon;
  const Item = ({ id, label, sub, icon: I, run, words }: { id: string; label: string; sub?: string; icon: LucideIcon; run: () => void; words?: string[] }) => (
    <C.Item value={`${label} ${id}`} keywords={[sub ?? '', ...(words ?? [])]} onSelect={run} className="flex min-h-10 cursor-pointer items-center gap-3 rounded-md px-3 data-[selected=true]:bg-raise max-md:min-h-11"><I size={16} className="shrink-0 text-mute" aria-hidden /><span className="truncate">{label}</span>{sub && <span className="ml-auto max-w-[45%] shrink-0 truncate text-[13px] text-mute">{sub}</span>}</C.Item>
  );
  const group = '[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[13px] [&_[cmdk-group-heading]]:text-mute mb-1';
  const cname = (id: string) => d.clients.find((c) => c.id === id)?.name;
  return (
    <C label="Search and commands" loop>
      <C.Input autoFocus placeholder="Search records or type a command" className="h-13 w-full border-b bg-transparent px-5 text-[16px] outline-none" />
      <C.List className="max-h-[min(60dvh,460px,calc(100dvh-var(--kb)-90px))] overflow-y-auto p-2">
        <C.Empty className="py-10 text-center text-mute">No matches. Try a name, an invoice number or a page.</C.Empty>
        <C.Group heading="Create" className={group}>{quickActions(go, personal).map((a) => <Item key={a.label} id="q" label={a.label} icon={a.icon} run={() => { close(); a.onSelect(); }} />)}</C.Group>
        <C.Group heading="Go to" className={group}><Item id="p" label="Founder Mode" icon={Focus} run={to('/founder')} />{pages.map((n) => <Item key={n.to} id="p" label={n.label} icon={n.icon} run={to(n.to)} />)}</C.Group>
        <C.Group heading="Records" className={group}>
          {d.clients.map((c) => <Item key={c.id} id={c.id} label={c.name} sub="Client" words={[c.contact, c.email, c.phone, c.code]} icon={nav('clients')} run={to(`/clients/${c.id}`)} />)}
          {d.deals.map((x) => <Item key={x.id} id={x.id} label={x.title} sub={`Deal, ${x.stage}`} words={[cname(x.clientId) ?? '']} icon={icon('/pipeline')} run={() => { close(); openForm('deals', { id: x.id }); }} />)}
          {d.projects.map((x) => <Item key={x.id} id={x.id} label={x.name} sub="Project" words={[cname(x.clientId) ?? '']} icon={nav('projects')} run={to(`/projects/${x.id}`)} />)}
          {d.tasks.filter((t) => t.status !== 'Done').map((t) => <Item key={t.id} id={t.id} label={t.title} sub="Task" icon={icon('/tasks')} run={() => { close(); openForm('tasks', { id: t.id }); }} />)}
          {d.invoices.map((x) => <Item key={x.id} id={x.id} label={x.number} sub={cname(x.clientId) ?? 'Invoice'} words={['invoice']} icon={nav('invoices')} run={to(`/invoices/${x.id}`)} />)}
          {d.documents.map((x) => <Item key={x.id} id={x.id} label={x.title} sub={x.isTemplate ? `${x.kind} template` : x.kind} icon={nav('documents')} run={to(`/documents/${x.id}`)} />)}
          {d.upworkJobs.map((x) => <Item key={x.id} id={x.id} label={x.title} sub="Upwork job" icon={icon('/upwork')} run={() => { close(); openForm('upworkJobs', { id: x.id }); }} />)}
          {d.portfolio.map((x) => <Item key={x.id} id={x.id} label={x.name} sub="Portfolio" icon={icon('/portfolio')} run={() => { close(); openForm('portfolio', { id: x.id }); }} />)}
          {d.goals.map((x) => <Item key={x.id} id={x.id} label={x.name} sub="Goal" icon={icon('/goals')} run={to('/goals')} />)}
          {d.templates.map((x) => <Item key={x.id} id={x.id} label={x.name} sub={`${x.kind} template`} icon={x.kind === 'Follow-up' ? icon('/clients') : icon('/upwork')} run={to(x.kind === 'Follow-up' ? '/clients?view=messages' : '/upwork?view=templates')} />)}
          {personal && d.subjects.map((x) => <Item key={x.id} id={x.id} label={x.name} sub="Subject" words={['education']} icon={PERSONAL_NAV.icon} run={to('/personal?view=education')} />)}
          {personal && d.study.filter((x) => !x.done).map((x) => <Item key={x.id} id={x.id} label={x.title} sub={x.kind} words={['education']} icon={PERSONAL_NAV.icon} run={to('/personal?view=education')} />)}
          {personal && d.workouts.map((x) => <Item key={x.id} id={x.id} label={x.name} sub={`Workout, ${x.date}`} icon={PERSONAL_NAV.icon} run={to('/personal?view=physique')} />)}
        </C.Group>
      </C.List>
    </C>
  );
}
