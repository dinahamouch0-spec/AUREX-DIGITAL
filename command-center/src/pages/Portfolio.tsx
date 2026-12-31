import { useState } from 'react';
import { ExternalLink, ImagePlus, Images, MoreHorizontal, Pencil, Plus, Star, Trash2, X } from 'lucide-react';
import { useData } from '@/data/store';
import { patch } from '@/data/actions';
import { PERMISSIONS, PORTFOLIO_KINDS, SERVICE_TYPES, UPWORK_PROFILE } from '@/domain/constants';
import type { PortfolioItem } from '@/domain/schema';
import { act, imageSrc, pickFile, readImage } from '@/lib/files';
import { openForm } from '@/ui/state';
import { confirmDelete } from '@/entities/dialogs';
import { Badge, Button, Dl, Empty, External, ExternalButton, FilterSelect, IconButton, Menu, Modal, SearchInput, Spacer, Toolbar, cx } from '@/ui/kit';

const pending = (p: PortfolioItem) => p.kind === 'Pending review' || p.publication === 'Pending review' || p.permission === 'Pending review' || p.service === 'Unclassified';
export default function Portfolio() {
  const d = useData();
  const [q, setQ] = useState(''), [kind, setKind] = useState(''), [service, setService] = useState(''), [upwork, setUpwork] = useState(''), [permission, setPermission] = useState('');
  const [open, setOpen] = useState('');
  const s = q.trim().toLowerCase();
  const list = d.portfolio.filter((p) => (!kind || p.kind === kind) && (!service || p.service === service) && (!upwork || p.upworkProfile === upwork) && (!permission || p.permission === permission) && (!s || [p.name, p.url, p.industry, p.technologies].some((x) => x.toLowerCase().includes(s)))).sort((a, b) => Number(b.featured) - Number(a.featured));
  const item = d.portfolio.find((p) => p.id === open);
  const waiting = d.portfolio.filter(pending).length;
  const feature = (p: PortfolioItem) => act(() => patch('portfolio', p, { featured: !p.featured }), p.featured ? 'Removed from featured' : 'Marked as featured');
  return (
    <div>
      <Toolbar><SearchInput value={q} onChange={setQ} placeholder="Search portfolio" /><FilterSelect label="Client relationship" all="All relationships" value={kind} onChange={setKind} options={PORTFOLIO_KINDS} /><FilterSelect label="Service" all="All services" value={service} onChange={setService} options={SERVICE_TYPES} /><FilterSelect label="Upwork profile" all="On Upwork or not" value={upwork} onChange={setUpwork} options={UPWORK_PROFILE} /><FilterSelect label="Permission to publish" all="Any permission" value={permission} onChange={setPermission} options={PERMISSIONS} /><Spacer /><Button variant="primary" icon={Plus} onClick={() => openForm('portfolio')}>Add item</Button></Toolbar>
      {d.portfolio.length > 0 && <p className="mb-4 text-mute">{d.portfolio.filter((p) => p.upworkProfile === 'Published').length} of {d.portfolio.length} published on Upwork.{waiting > 0 && ` ${waiting} still ${waiting === 1 ? 'has' : 'have'} a client relationship, permission or other detail to review.`}</p>}
      {list.length ? <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{list.map((p) => (
        <li key={p.id} className="group relative flex flex-col overflow-hidden rounded-lg border bg-card transition-colors hover:border-line-2">
          <div className="aspect-[16/10] overflow-hidden border-b bg-raise">{p.thumbnail ? <img src={imageSrc(p.thumbnail)} alt={`${p.name} website`} loading="lazy" className="size-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.02]" /> : <div className="grid size-full place-items-center text-mute"><Images size={24} aria-hidden /></div>}</div>
          <div className="flex flex-1 items-start gap-2 p-4 pr-2"><div className="min-w-0 flex-1"><button type="button" onClick={() => setOpen(p.id)} className="block max-w-full truncate text-left font-semibold after:absolute after:inset-0">{p.name}</button><p className="truncate text-[13px] text-mute">{p.service}{p.industry && `, ${p.industry}`}</p><Dl items={[['Relationship', p.kind], ['Upwork profile', p.upworkProfile === 'Published' ? <span className="text-ok">Published</span> : p.upworkProfile], ['Permission', p.permission]]} /></div>
            <div className="relative z-10 flex"><IconButton label={p.featured ? `Unfeature ${p.name}` : `Feature ${p.name}`} icon={Star} aria-pressed={p.featured} className={cx(p.featured && '!text-gold-ink [&_svg]:fill-current')} onClick={() => feature(p)} /><Menu trigger={<IconButton label={`Actions for ${p.name}`} icon={MoreHorizontal} />} items={[{ label: 'Edit', icon: Pencil, onSelect: () => openForm('portfolio', { id: p.id }) }, null, { label: 'Delete', icon: Trash2, danger: true, onSelect: () => confirmDelete('portfolio', p.id) }]} /></div></div>
        </li>))}</ul> : <div className="rounded-lg border bg-card"><Empty icon={Images} title={d.portfolio.length ? 'No items match' : 'No portfolio items yet'} /></div>}
      <Modal wide open={!!item} onClose={() => setOpen('')} title={item?.name ?? ''} footer={item && <>{item.url && <ExternalButton size="md" href={item.url} icon={ExternalLink}>Visit site</ExternalButton>}<Button variant="primary" icon={Pencil} onClick={() => { setOpen(''); openForm('portfolio', { id: item.id }); }}>Edit details</Button></>}>
        {item && <div className="space-y-4">
          {item.thumbnail && <img src={imageSrc(item.thumbnail)} alt={`${item.name} website`} className="w-full rounded-md border" />}
          <Dl items={[['Website', <External href={item.url} />], ['Client relationship', <Badge>{item.kind}</Badge>], ['Service', item.service], ['Industry', item.industry], ['Technologies', item.technologies], ['Website status', <Badge>{item.publication}</Badge>], ['Upwork profile', <Badge>{item.upworkProfile}</Badge>], ['Permission to publish', <Badge>{item.permission}</Badge>]]} />
          {item.description && <p className="whitespace-pre-wrap break-words" dir="auto">{item.description}</p>}
          <div><div className="mb-2 flex items-center justify-between"><h3>Screenshots</h3><Button size="sm" icon={ImagePlus} disabled={item.screenshots.length >= 12} onClick={async () => { const f = await pickFile('image/png,image/jpeg,image/webp,image/gif'); if (f) await act(async () => patch('portfolio', item, { screenshots: [...item.screenshots, await readImage(f)] }), 'Screenshot added'); }}>Add</Button></div>
            {item.screenshots.length ? <ul className="grid grid-cols-2 gap-2 md:grid-cols-3">{item.screenshots.map((x, i) => <li key={i} className="relative"><img src={x} alt={`${item.name} screenshot ${i + 1}`} className="aspect-[16/10] w-full rounded border object-cover object-top" /><IconButton label={`Remove screenshot ${i + 1}`} icon={X} size={14} className="absolute right-1 top-1 !size-8 !bg-panel" onClick={() => act(() => patch('portfolio', item, { screenshots: item.screenshots.filter((_, n) => n !== i) }), 'Screenshot removed')} /></li>)}</ul> : <p className="text-[13px] text-mute">No screenshots added.</p>}</div>
        </div>}
      </Modal>
    </div>
  );
}
