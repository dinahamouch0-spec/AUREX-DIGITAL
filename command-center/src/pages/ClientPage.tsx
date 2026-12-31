import { Link, useParams } from 'react-router';
import { ArrowLeft, Mail, MessageCircle, MessageSquarePlus, MoreHorizontal, Pencil, Phone, Plus, Users } from 'lucide-react';
import { useData } from '@/data/store';
import { invoiceView, projectMoney, receivedFor } from '@/domain/finance';
import { dealValue, isOpen } from '@/domain/sales';
import { fmtMoney, sum } from '@/domain/money';
import { fmtDay, today } from '@/domain/dates';
import { openForm } from '@/ui/state';
import { confirmDelete } from '@/entities/dialogs';
import { Badge, Button, Card, Dl, Empty, External, ExternalButton, IconButton, LinkButton, Menu, Row, Stats } from '@/ui/kit';
import { clientMenu } from './Clients';
import { Due } from './shared';

export default function ClientPage() {
  const { id = '' } = useParams();
  const d = useData();
  const c = d.clients.find((x) => x.id === id);
  if (!c) return <Empty icon={Users} title="Client not found" body="It may have been deleted." action={<LinkButton to="/clients">Back to clients</LinkButton>} />;
  const deals = d.deals.filter((x) => x.clientId === id), projects = d.projects.filter((x) => x.clientId === id), invoices = d.invoices.filter((x) => x.clientId === id);
  const comms = d.communications.filter((x) => x.clientId === id).sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  const pm = projects.map((p) => projectMoney(p, d.transactions));
  const wa = (c.whatsapp || c.phone).replace(/\D/g, '').replace(/^00/, '');
  const ig = c.instagram.replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, '').replace(/^@/, '').replace(/[/?].*$/, '');
  return (
    <div className="space-y-4">
      <Link to="/clients" className="inline-flex items-center gap-1.5 text-[13px] text-mute hover:text-text"><ArrowLeft size={14} aria-hidden />Clients</Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0"><h2 className="break-words text-2xl tracking-tight" dir="auto">{c.name}</h2><div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-mute"><span className="num text-[13px]">{c.code}</span><Badge>{c.status}</Badge><Badge>{c.priority}</Badge>{c.archived && <Badge>Archived</Badge>}</div></div>
        <div className="flex flex-wrap gap-2">
          {wa && <ExternalButton size="md" href={`https://wa.me/${wa}`} icon={MessageCircle}>WhatsApp</ExternalButton>}
          {c.email && <ExternalButton size="md" href={`mailto:${c.email}`} icon={Mail}>Email</ExternalButton>}
          {c.phone && <ExternalButton size="md" href={`tel:${c.phone.replace(/[^\d+]/g, '')}`} icon={Phone}>Call</ExternalButton>}
          <Button icon={Pencil} onClick={() => openForm('clients', { id })}>Edit</Button>
          <Menu trigger={<IconButton label="More actions" icon={MoreHorizontal} className="border border-line-2" />} items={clientMenu(c).slice(1)} />
        </div>
      </div>
      <Stats items={[
        { label: 'Received', value: fmtMoney(receivedFor(d.transactions, 'clientId', id)), sub: 'Payments minus refunds' },
        { label: 'Outstanding', value: fmtMoney(sum(pm.filter((m) => !m.conditional), (m) => m.outstanding)), sub: pm.some((m) => m.conditional && m.outstanding) ? `Plus ${fmtMoney(sum(pm.filter((m) => m.conditional), (m) => m.outstanding))} conditional` : 'On confirmed projects' },
        { label: 'Open deals', value: fmtMoney(sum(deals.filter(isOpen), dealValue)), sub: 'Potential, not revenue' },
        { label: 'Estimated lifetime value', value: c.lifetimeValueCents == null ? 'Not set' : fmtMoney(c.lifetimeValueCents), sub: 'Your estimate' },
      ]} />
      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-4">
          <Card title="Contact history" flush action={<Button size="sm" icon={MessageSquarePlus} onClick={() => openForm('communications', { defaults: { clientId: id } })}>Log contact</Button>}>
            {comms.length ? <ol className="ml-6 mr-4 border-l pb-2">{comms.map((m) => (
              <li key={m.id} className="relative py-2.5 pl-5"><span className="absolute -left-[4.5px] top-4 size-2 rounded-full bg-gold" aria-hidden />
                <div className="flex items-start justify-between gap-2"><p className="text-[13px] text-mute">{fmtDay(m.date)}, {m.channel}, {m.direction === 'Inbound' ? 'from client' : 'from us'}</p><Menu trigger={<IconButton label="Entry actions" icon={MoreHorizontal} className="-my-2" />} items={[{ label: 'Edit', onSelect: () => openForm('communications', { id: m.id }) }, { label: 'Delete', danger: true, onSelect: () => confirmDelete('communications', m.id) }]} /></div>
                <p className="whitespace-pre-wrap break-words" dir="auto">{m.summary}</p></li>))}</ol> : <Empty compact title="No contact logged" body="Keep a short note of each call, message or meeting." />}
          </Card>
          <Card title="Deals" flush action={<Button size="sm" icon={Plus} onClick={() => openForm('deals', { defaults: { clientId: id, source: c.source } })}>Add deal</Button>}>{deals.length ? <ul className="border-t">{deals.map((x) => <Row key={x.id} onClick={() => openForm('deals', { id: x.id })} title={x.title} sub={x.service} right={<>{fmtMoney(dealValue(x))}<span className="block"><Badge>{x.stage}</Badge></span></>} />)}</ul> : <Empty compact title="No deals" />}</Card>
          <Card title="Projects" flush action={<Button size="sm" icon={Plus} onClick={() => openForm('projects', { defaults: { clientId: id } })}>Add project</Button>}>{projects.length ? <ul className="border-t">{projects.map((x, i) => <Row key={x.id} to={`/projects/${x.id}`} title={x.name} sub={x.statusNote || x.service} right={<><Badge>{x.status}</Badge><span className="block text-mute">{fmtMoney(pm[i].received)} of {fmtMoney(pm[i].agreed)}</span></>} />)}</ul> : <Empty compact title="No projects" />}</Card>
          <Card title="Invoices" flush action={<LinkButton size="sm" to={`/invoices/new?client=${id}`} icon={Plus}>Create invoice</LinkButton>}>{invoices.length ? <ul className="border-t">{invoices.map((x) => { const v = invoiceView(x, d.transactions); return <Row key={x.id} to={`/invoices/${x.id}`} title={x.number} sub={x.dueDate ? `Due ${fmtDay(x.dueDate)}` : 'No due date'} right={<>{fmtMoney(v.total)}<span className="block"><Badge>{v.status}</Badge></span></>} />; })}</ul> : <Empty compact title="No invoices" />}</Card>
        </div>
        <Card title="Details" className="self-start">
          <Dl items={[
            ['Contact', c.contact], ['Email', c.email], ['Phone', c.phone], ['WhatsApp', c.whatsapp],
            ['Instagram', ig && <External href={`https://www.instagram.com/${encodeURIComponent(ig)}/`}>@{ig}</External>], ['Website', <External href={c.website} />],
            ['Country', c.country], ['Industry', c.industry], ['Source', c.source], ['Added', c.dateAdded && fmtDay(c.dateAdded)], ['Last contact', c.lastContact && fmtDay(c.lastContact)],
            ['Next follow-up', c.nextFollowUp && <Due date={c.nextFollowUp} />],
          ]} />
          {c.notes && <div className="mt-3 border-t pt-3"><p className="text-[13px] text-mute">Notes</p><p className="whitespace-pre-wrap break-words" dir="auto">{c.notes}</p></div>}
          <Button className="mt-3 w-full" onClick={() => openForm('tasks', { defaults: { clientId: id, area: 'Sales', title: `Follow up with ${c.name}`, dueDate: c.nextFollowUp || today() } })}>Add follow-up task</Button>
        </Card>
      </div>
    </div>
  );
}
