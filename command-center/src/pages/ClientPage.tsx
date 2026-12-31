import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { ArrowLeft, Mail, MessageCircle, MessageSquarePlus, MoreHorizontal, Pencil, Phone, Plus, Users } from 'lucide-react';
import { useData } from '@/data/store';
import { invoiceView, projectMoney, receivedFor } from '@/domain/finance';
import { dealValue, isOpen } from '@/domain/sales';
import { fmtMoney, sum } from '@/domain/money';
import { fmtDay, today } from '@/domain/dates';
import { openForm } from '@/ui/state';
import { confirmDelete } from '@/entities/dialogs';
import { Badge, Button, Card, Dl, Empty, External, ExternalButton, IconButton, LinkButton, Menu, Row, Stats, cx } from '@/ui/kit';
import { clientMenu } from './Clients';
import { Due } from './shared';
import { MessageDialog, phoneDigits, Tags } from './messages';

/** Up to two letters, in any script. */
export const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map((w) => [...w.replace(/^[^\p{L}\p{N}]+/u, '')][0] ?? '').join('').toUpperCase() || '?';

export default function ClientPage() {
  const { id = '' } = useParams();
  const d = useData();
  const [writing, setWriting] = useState(false);
  const c = d.clients.find((x) => x.id === id);
  if (!c) return <Empty icon={Users} title="Client not found" body="It may have been deleted." action={<LinkButton to="/clients">Back to clients</LinkButton>} />;
  const deals = d.deals.filter((x) => x.clientId === id), projects = d.projects.filter((x) => x.clientId === id), invoices = d.invoices.filter((x) => x.clientId === id);
  const comms = d.communications.filter((x) => x.clientId === id).sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  const pm = projects.map((p) => projectMoney(p, d.transactions));
  const wa = phoneDigits(c), done = projects.filter((p) => p.completedAt || p.status === 'Delivered'), active = projects.filter((p) => !done.includes(p));
  // One history of the relationship, from records that already exist.
  const story = [...comms.map((m) => ({ at: m.date, made: m.createdAt, m, text: '' })), ...d.transactions.filter((t) => t.clientId === id && t.status === 'Completed' && t.type === 'Income').map((t) => ({ at: t.date, made: t.createdAt, m: null, text: `Paid ${fmtMoney(t.amountCents)}` })), ...done.filter((p) => p.completedAt).map((p) => ({ at: p.completedAt, made: p.updatedAt, m: null, text: `Work completed: ${p.name}` })), ...invoices.filter((i) => i.state === 'Issued' && i.issueDate).map((i) => ({ at: i.issueDate, made: i.createdAt, m: null, text: `Invoice ${i.number} issued` }))].sort((a, b) => b.at.localeCompare(a.at) || b.made.localeCompare(a.made));
  const ig = c.instagram.replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, '').replace(/^@/, '').replace(/[/?].*$/, '');
  return (
    <div className="space-y-4">
      <Link to="/clients" className="inline-flex items-center gap-1.5 text-[13px] text-mute hover:text-text"><ArrowLeft size={14} aria-hidden />Clients</Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-4"><span className="grid size-14 shrink-0 place-items-center rounded-full border border-gold/50 bg-gold-soft text-[19px] font-semibold text-champagne" aria-hidden>{initials(c.name)}</span><div className="min-w-0"><h2 className="break-words text-[24px] leading-tight tracking-tight" dir="auto">{c.name}</h2><div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-mute"><span className="num text-[13px]">{c.code}</span><Badge>{c.status}</Badge><Badge>{c.priority}</Badge>{c.archived && <Badge>Archived</Badge>}</div>{c.tags.length > 0 && <div className="mt-2.5"><Tags tags={c.tags} /></div>}</div></div>
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" icon={MessageCircle} onClick={() => setWriting(true)}>Message</Button>
          {wa && <ExternalButton size="md" href={`https://wa.me/${wa}`}>WhatsApp</ExternalButton>}
          {c.email && <ExternalButton size="md" href={`mailto:${c.email}`} icon={Mail}>Email</ExternalButton>}
          {c.phone && <ExternalButton size="md" href={`tel:${c.phone.replace(/[^\d+]/g, '')}`} icon={Phone}>Call</ExternalButton>}
          <Button icon={Pencil} onClick={() => openForm('clients', { id })}>Edit</Button>
          <Menu trigger={<IconButton label="More actions" icon={MoreHorizontal} className="border border-line-2" />} items={clientMenu(c).slice(1)} />
        </div>
      </div>
      <Card tone="hero"><div className="flex flex-wrap items-center justify-between gap-4"><div className="min-w-0"><p className="text-[13px] text-mute">Next action</p><p className="mt-0.5 break-words text-[18px] font-semibold tracking-tight" dir="auto">{c.nextAction || (c.nextFollowUp ? 'Follow up' : 'Nothing planned')}</p>{c.nextFollowUp && <p className="mt-0.5 text-[14px]"><Due date={c.nextFollowUp} /></p>}</div><Button onClick={() => openForm('clients', { id })}>{c.nextFollowUp ? 'Change' : 'Plan follow-up'}</Button></div></Card>
      <MessageDialog to={writing ? { clientId: id, deal: deals.find(isOpen)?.title ?? active[0]?.name ?? '' } : null} onClose={() => setWriting(false)} />
      <Stats items={[
        { label: 'Received', value: fmtMoney(receivedFor(d.transactions, 'clientId', id)), sub: 'Payments minus refunds' },
        { label: 'Outstanding', value: fmtMoney(sum(pm.filter((m) => !m.conditional), (m) => m.outstanding)), sub: pm.some((m) => m.conditional && m.outstanding) ? `Plus ${fmtMoney(sum(pm.filter((m) => m.conditional), (m) => m.outstanding))} conditional` : 'On confirmed projects' },
        { label: 'Open deals', value: fmtMoney(sum(deals.filter(isOpen), dealValue)), sub: 'Potential, not revenue' },
        { label: 'Estimated lifetime value', value: c.lifetimeValueCents == null ? 'Not set' : fmtMoney(c.lifetimeValueCents), sub: 'Your estimate' },
      ]} />
      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-4">
          <Card title="Relationship timeline" flush action={<Button size="sm" icon={MessageSquarePlus} onClick={() => openForm('communications', { defaults: { clientId: id } })}>Log contact</Button>}>
            {story.length ? <ol className="ml-6 mr-4 border-l pb-2">{story.map(({ m, at, text, made }) => (
              <li key={m?.id ?? text + made} className="relative py-2.5 pl-5"><span className={cx('absolute -left-[4.5px] top-4 size-2 rounded-full', m ? 'bg-gold' : 'bg-line-2')} aria-hidden />
                {m ? <><div className="flex items-start justify-between gap-2"><p className="text-[13px] text-mute">{fmtDay(m.date)}, {m.channel}, {m.direction === 'Inbound' ? 'from client' : 'from us'}</p><Menu trigger={<IconButton label="Entry actions" icon={MoreHorizontal} className="-my-2" />} items={[{ label: 'Edit', onSelect: () => openForm('communications', { id: m.id }) }, { label: 'Delete', danger: true, onSelect: () => confirmDelete('communications', m.id) }]} /></div>
                <p className="whitespace-pre-wrap break-words" dir="auto">{m.summary}</p></> : <><p className="text-[13px] text-mute">{fmtDay(at)}</p><p className="break-words">{text}</p></>}</li>))}</ol> : <Empty compact title="No history yet" body="Calls and messages you log, invoices and payments appear here in order." />}
          </Card>
          <Card title="Deals" flush action={<Button size="sm" icon={Plus} onClick={() => openForm('deals', { defaults: { clientId: id, source: c.source } })}>Add deal</Button>}>{deals.length ? <ul className="border-t">{deals.map((x) => <Row key={x.id} onClick={() => openForm('deals', { id: x.id })} title={x.title} sub={x.service} right={<>{fmtMoney(dealValue(x))}<span className="block"><Badge>{x.stage}</Badge></span></>} />)}</ul> : <Empty compact title="No deals" />}</Card>
          {([['Active projects', active], ['Completed projects', done]] as const).map(([title, xs]) => (title === 'Active projects' || xs.length > 0) && <Card key={title} title={title} flush action={title === 'Active projects' && <Button size="sm" icon={Plus} onClick={() => openForm('projects', { defaults: { clientId: id } })}>Add project</Button>}>{xs.length ? <ul className="border-t">{xs.map((x) => { const m = projectMoney(x, d.transactions); return <Row key={x.id} to={`/projects/${x.id}`} title={x.name} sub={x.statusNote || x.service} right={<><Badge>{x.status}</Badge><span className="block text-mute">{fmtMoney(m.received)} of {fmtMoney(m.agreed)}</span></>} />; })}</ul> : <Empty compact title="No active projects" />}</Card>)}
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
