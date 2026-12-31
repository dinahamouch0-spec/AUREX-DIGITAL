import { useState } from 'react';
import { Copy, Languages, Mail, MessageCircle, MoreHorizontal, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { commit, useData, useSettings } from '@/data/store';
import { make, type Client, type Data, type Settings, type Template } from '@/domain/schema';
import { today } from '@/domain/dates';
import { act } from '@/lib/files';
import { confirmDelete } from '@/entities/dialogs';
import { openForm } from '@/ui/state';
import { Button, Card, Empty, ExternalButton, FilterSelect, IconButton, Menu, Modal, Notice } from '@/ui/kit';

export const copy = async (text: string, what = 'Copied') => { try { await navigator.clipboard.writeText(text); toast.success(what); } catch { toast.error('The browser did not allow copying. Select the text and copy it yourself.'); } };
export const phoneDigits = (c: Pick<Client, 'whatsapp' | 'phone'>) => (c.whatsapp || c.phone).replace(/\D/g, '').replace(/^00/, '');

/** Only these words are replaced. Anything else in braces is left for the person to see and fix. */
export const fill = (body: string, s: Settings, c?: Client, deal = '') => {
  const v: Record<string, string> = { contact: c?.contact || c?.name || '', client: c?.name ?? '', deal, founder: s.founder, company: s.company };
  return body.replace(/\{(\w+)\}/g, (all, k: string) => v[k] || all);
};

const STARTERS: Partial<Template>[] = [
  { kind: 'Follow-up', name: 'Gentle follow-up', language: 'English', body: 'Hi {contact}, I hope you are well. I wanted to follow up on {deal}. Do you have any questions I can answer?\n\n{founder}, {company}' },
  { kind: 'Follow-up', name: 'After sending a proposal', language: 'English', body: 'Hi {contact}, I sent over the proposal for {deal}. Would a short call help to go through it together?\n\n{founder}, {company}' },
  { kind: 'Follow-up', name: 'متابعة لطيفة', language: 'Arabic', body: 'مرحباً {contact}، أتمنى أن تكون بخير. أردت المتابعة معك بخصوص {deal}. هل لديك أي أسئلة يمكنني الإجابة عنها؟\n\n{founder}، {company}' },
  { kind: 'Upwork proposal', name: 'Short proposal', language: 'English', body: 'Hi,\n\nI read your brief and here is how I would approach it:\n1. [First step for this job]\n2. [Second step]\n3. [Handover]\n\nA relevant example: [link]\n\nOne question before I start: [question]\n\n{founder}, {company}' },
];

export function TemplateLibrary({ kind }: { kind: Template['kind'] }) {
  const d = useData(), s = useSettings();
  const xs = d.templates.filter((t) => t.kind === kind).sort((a, b) => a.name.localeCompare(b.name));
  const add = () => openForm('templates', { defaults: { kind } });
  const starters = () => act(() => commit({ put: { templates: STARTERS.filter((x) => x.kind === kind).map((x) => make('templates', x)) } }), 'Starter templates added. Edit them to sound like you');
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3"><p className="max-w-xl text-mute">{kind === 'Follow-up' ? 'Messages you copy, or open in WhatsApp or email ready to send. Nothing is sent from here.' : 'Starting points for proposals. Replace what is in brackets for each job, and submit on Upwork yourself.'}</p><Button variant="primary" icon={Plus} onClick={add}>New template</Button></div>
      {xs.length ? <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{xs.map((t) => <li key={t.id}><Card className="h-full" title={t.name} sub={t.language} action={<Menu trigger={<IconButton label={`Actions for ${t.name}`} icon={MoreHorizontal} />} items={[{ label: 'Edit', onSelect: () => openForm('templates', { id: t.id }) }, { label: 'Delete', danger: true, onSelect: () => confirmDelete('templates', t.id) }]} />}><p dir="auto" className="line-clamp-6 whitespace-pre-wrap break-words text-[14px] text-mute">{t.body}</p><Button size="sm" className="mt-3" icon={Copy} onClick={() => copy(fill(t.body, s), 'Template copied')}>Copy</Button></Card></li>)}</ul>
        : <Card tone="quiet"><Empty icon={kind === 'Follow-up' ? MessageCircle : Languages} title="No templates yet" action={<div className="flex flex-wrap justify-center gap-2"><Button variant="primary" onClick={starters}>Add starter templates</Button><Button onClick={add}>Write my own</Button></div>} /></Card>}
    </div>
  );
}

/** Prepare a message for a client. It is opened in their messaging app; sending stays in the person's hands. */
export function MessageDialog({ to, onClose }: { to: { clientId: string; deal?: string } | null; onClose: () => void }) {
  return to && <Message key={to.clientId + to.deal} {...to} onClose={onClose} />;
}
const pick = (d: Data) => d.templates.filter((t) => t.kind === 'Follow-up');
function Message({ clientId, deal = '', onClose }: { clientId: string; deal?: string; onClose: () => void }) {
  const d = useData(), s = useSettings(), c = d.clients.find((x) => x.id === clientId), list = pick(d);
  const [id, setId] = useState(list[0]?.id ?? '');
  const [text, setText] = useState(list[0] ? fill(list[0].body, s, c, deal) : '');
  const [opened, setOpened] = useState(false);
  const wa = c ? phoneDigits(c) : '', left = text.match(/\{\w+\}|\[[^\]]+\]/g);
  return (
    <Modal open onClose={onClose} title={c ? `Message ${c.contact || c.name}` : 'Message'} sub="Opens in your own app. You press send." footer={<><Button onClick={onClose}>Close</Button><Button variant="primary" onClick={() => { onClose(); openForm('communications', { defaults: { clientId, channel: 'WhatsApp', date: today(), summary: text } }); }}>Log as contacted</Button></>}>
      <div className="space-y-3">
        {list.length > 0 ? <FilterSelect label="Template" value={id} onChange={(x) => { setId(x); setText(fill(list.find((t) => t.id === x)!.body, s, c, deal)); }} options={list.map((t) => ({ id: t.id, label: t.name }))} /> : <Notice>Save templates under Clients, Messages, to reuse them here.</Notice>}
        <label className="block text-[13px] font-medium">Message<textarea dir="auto" rows={8} className="input mt-1 font-normal" value={text} onChange={(e) => setText(e.target.value)} /></label>
        {left && <Notice tone="warn">Still to fill in: {[...new Set(left)].join(', ')}</Notice>}
        <div className="flex flex-wrap gap-2" onClick={() => setOpened(true)}><Button icon={Copy} disabled={!text.trim()} onClick={() => copy(text, 'Message copied')}>Copy</Button>{wa && <ExternalButton size="md" icon={MessageCircle} href={`https://wa.me/${wa}?text=${encodeURIComponent(text)}`}>Open WhatsApp</ExternalButton>}{c?.email && <ExternalButton size="md" icon={Mail} href={`mailto:${c.email}?body=${encodeURIComponent(text)}`}>Open email</ExternalButton>}</div>
        {!wa && !c?.email && <p className="text-[13px] text-mute">Add a phone number or an email to this client to open the message directly.</p>}
        {opened && <p className="text-[13px] text-mute">Once you have sent it, log it to keep the relationship history complete.</p>}
      </div>
    </Modal>
  );
}
export const Tags = ({ tags }: { tags: string[] }) => tags.length ? <span className="flex flex-wrap gap-1.5">{tags.map((t) => <span key={t} dir="auto" className="rounded-full border border-line-2 px-2.5 py-0.5 text-[13px] text-mute">{t}</span>)}</span> : null;
