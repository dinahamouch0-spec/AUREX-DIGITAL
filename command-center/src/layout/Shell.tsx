import { useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate, useNavigationType } from 'react-router';
import { Dialog as D, Popover as P } from 'radix-ui';
import { Bell, Check, Eye, EyeOff, LayoutGrid, Lock, LogOut, Moon, PanelLeftClose, PanelLeftOpen, Plus, Search, Sun, X } from 'lucide-react';
import { isCloud } from '@/cloud/config';
import { useCloud } from '@/cloud/state';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { NAV, PERSONAL_NAV, titleFor, useNav } from './nav';
import { quickActions } from './quick';
import { CommandPalette } from './CommandPalette';
import { Button, Empty, Handle, IconButton, Mark, Menu, SHEET, Wordmark, cx, usePull } from '@/ui/kit';
import { setPrefs, useUi } from '@/ui/state';
import { useApp, useData, useSettings } from '@/data/store';
import { reminders } from '@/domain/work';
import { fmtLong, today } from '@/domain/dates';

export function Shell({ children }: { children: ReactNode }) {
  const { collapsed } = useUi();
  const { pathname } = useLocation();
  const title = titleFor(pathname);
  useEffect(() => { document.title = `${title} | AUREX Command Center`; }, [title]);
  useScrollMemory();
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); useUi.setState((s) => ({ palette: !s.palette })); } };
    addEventListener('keydown', f); return () => removeEventListener('keydown', f);
  }, []);
  return (
    <div className="min-h-dvh md:flex">
      <a href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }} className="sr-only z-70 rounded bg-gold px-3 py-2 text-on-gold focus:not-sr-only focus:fixed focus:left-3 focus:top-3">Skip to content</a>
      <Sidebar collapsed={collapsed} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header title={title} />
        <OfflineNote /><SaveAlert />
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-5 pb-[calc(96px+env(safe-area-inset-bottom))] outline-none md:px-6 md:pb-10">{children}</main>
      </div>
      <MobileNav />
      <CommandPalette />
      <UpdatePrompt />
    </div>
  );
}

/** Back returns to where you were on the page. Everything else starts at the top. */
const places = new Map<string, number>();
function useScrollMemory() {
  const { key, pathname } = useLocation(), how = useNavigationType();
  useLayoutEffect(() => {
    history.scrollRestoration = 'manual';
    const want = how === 'POP' ? places.get(key) ?? 0 : 0;
    let tries = 0, id = 0;
    // The page may still be loading and too short to scroll that far, so try for a moment.
    const put = () => { scrollTo(0, want); if (want && Math.abs(scrollY - want) > 2 && tries++ < 40) id = requestAnimationFrame(put); };
    put();
    let live = false; const wake = setTimeout(() => { live = true; }, 80);
    const note = () => { if (live) places.set(key, scrollY); };
    addEventListener('scroll', note, { passive: true });
    return () => { cancelAnimationFrame(id); clearTimeout(wake); removeEventListener('scroll', note); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);
}

function Sidebar({ collapsed }: { collapsed: boolean }) {
  const nav = useNav();
  return (
    <aside className={cx('sticky top-0 hidden h-dvh shrink-0 flex-col border-r bg-panel transition-[width] duration-200 md:flex', collapsed ? 'w-16' : 'w-60')}>
      <Link to="/" className="flex h-15 items-center gap-3 px-5 text-text" aria-label="AUREX Command Center, overview">
        <Mark className="h-5 shrink-0 text-gold" />{!collapsed && <Wordmark className="h-[11px]" />}
      </Link>
      <nav aria-label="Main" className="flex-1 overflow-y-auto px-2.5 pb-3 [scrollbar-width:none]">
        {nav.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.to === '/'} title={collapsed ? n.label : undefined} aria-label={n.label}
            className={({ isActive }) => cx('group relative flex h-9.5 items-center gap-3 rounded-[10px] px-3 text-[14px] font-medium transition-colors', n.gap && 'mt-4', isActive ? 'bg-raise text-text before:absolute before:-left-2.5 before:h-4 before:w-[3px] before:rounded-r before:bg-gold' : 'text-mute hover:bg-raise/60 hover:text-text')}>
            {({ isActive }) => <><n.icon size={17} className={cx('shrink-0', isActive && 'text-gold-ink')} aria-hidden />{!collapsed && <span className="truncate">{n.label}</span>}</>}
          </NavLink>
        ))}
      </nav>
      <div className="border-t p-2.5"><button type="button" onClick={() => setPrefs({ collapsed: !collapsed })} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} className="flex h-9 w-full items-center gap-3 rounded-md px-3 text-[13px] text-mute hover:bg-raise hover:text-text">{collapsed ? <PanelLeftOpen size={17} aria-hidden /> : <><PanelLeftClose size={17} aria-hidden />Collapse</>}</button></div>
    </aside>
  );
}

function Header({ title }: { title: string }) {
  const s = useSettings();
  const theme = useUi((x) => x.theme);
  const go = useNavigate();
  const masked = useUi((x) => x.masked);
  const nav = useNav();
  const mac = /Mac|iP/.test(navigator.platform);
  const initials = (s.founder || s.company).split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  return (
    <header className="sticky top-0 z-30 border-b bg-bg/95 backdrop-blur-sm pt-[env(safe-area-inset-top)]">
      <div className="flex h-14 items-center gap-1 px-4 md:h-15 md:gap-2 md:px-6">
        <Mark className="mr-1 h-4.5 text-gold md:hidden" />
        <h1 className="truncate text-[18px] tracking-tight">{title}</h1>
        <div className="flex-1" />
        <time className="mr-2 hidden whitespace-nowrap text-[13px] text-mute xl:block" dateTime={today()}>{fmtLong(today())}</time>
        <button type="button" onClick={() => useUi.setState({ palette: true })} className="hidden h-9 w-52 items-center gap-2 rounded-md border border-line-2 bg-panel px-3 text-[13px] text-mute transition hover:border-mute lg:flex">
          <Search size={15} aria-hidden />Search<kbd className="ml-auto font-sans text-[12px]">{mac ? '⌘' : 'Ctrl'} K</kbd>
        </button>
        <IconButton label="Search" icon={Search} className="lg:hidden" onClick={() => useUi.setState({ palette: true })} />
        <div className="max-md:hidden"><Menu items={quickActions(go, nav.includes(PERSONAL_NAV))} trigger={<Button variant="primary" icon={Plus}>Create</Button>} /></div>
        <IconButton label={masked ? 'Show amounts' : 'Hide amounts'} aria-pressed={masked} icon={masked ? EyeOff : Eye} className="max-md:hidden" onClick={() => setPrefs({ masked: !masked })} />
        <Bells />
        <Menu label={s.founder ? `${s.founder}, ${s.company}` : s.company} items={[
          { label: theme === 'dark' ? 'Use light mode' : 'Use dark mode', icon: theme === 'dark' ? Sun : Moon, onSelect: () => setPrefs({ theme: theme === 'dark' ? 'light' : 'dark' }) },
          { label: masked ? 'Show amounts' : 'Hide amounts', icon: masked ? Eye : EyeOff, onSelect: () => setPrefs({ masked: !masked }) },
          ...(isCloud ? [{ label: 'Lock now', icon: Lock, onSelect: () => void import('@/cloud/session').then((m) => m.lockNow()) }, { label: 'Sign out', icon: LogOut, onSelect: () => void import('@/cloud/session').then((m) => m.signOut()) }] : []),
          ...NAV.filter((n) => n.to === '/settings').map((n) => ({ label: n.label, icon: n.icon, onSelect: () => { go(n.to); } })),
        ]} trigger={<button type="button" aria-label="Profile menu" className="grid size-9 shrink-0 place-items-center rounded-full border border-gold/60 text-[13px] font-semibold text-gold-ink transition hover:bg-gold-soft max-md:size-11">{initials}</button>} />
      </div>
    </header>
  );
}

function Bells() {
  const d = useData();
  const dismissed = useUi((s) => s.dismissed);
  const [open, setOpen] = useState(false);
  const list = useMemo(() => reminders(d).filter((r) => !dismissed.includes(r.key)), [d, dismissed]);
  return (
    <P.Root open={open} onOpenChange={setOpen}>
      <P.Trigger asChild><button type="button" aria-label={`Reminders, ${list.length} new`} className="relative grid size-9 shrink-0 place-items-center rounded-md text-mute hover:bg-raise hover:text-text max-md:size-11"><Bell size={17} aria-hidden />{list.length > 0 && <span className="num absolute right-0.5 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-gold px-1 text-[11px] font-semibold leading-none text-on-gold">{list.length}</span>}</button></P.Trigger>
      <P.Portal><P.Content align="end" sideOffset={8} collisionPadding={12} className="z-60 flex max-h-[70dvh] w-[min(380px,calc(100vw-24px))] animate-in flex-col rounded-2xl border border-line-2 bg-panel shadow-(--shadow)">
        <div className="flex items-center justify-between border-b px-4 py-2.5"><h2 className="text-[14px]">Reminders</h2>{list.length > 0 && <Button size="sm" variant="ghost" icon={Check} onClick={() => setPrefs({ dismissed: [...dismissed, ...list.map((r) => r.key)] })}>Clear all</Button>}</div>
        <div className="flex-1 overflow-y-auto">
          {!list.length ? <Empty compact icon={Bell} title="You are up to date" /> : <ul>{list.map((r) => (
            <li key={r.key} className="flex items-center border-t first:border-t-0">
              <Link to={r.to} onClick={() => setOpen(false)} className="flex min-w-0 flex-1 gap-3 px-4 py-2.5 hover:bg-raise"><span className={cx('mt-1.5 size-1.5 shrink-0 rounded-full', { danger: 'bg-bad', warning: 'bg-warn', info: 'bg-mute' }[r.tone])} aria-hidden /><span className="min-w-0"><span className="block truncate font-medium">{r.title}</span><span className="block text-[13px] text-mute">{r.detail}</span></span></Link>
              <IconButton label={`Dismiss ${r.title}`} icon={X} size={15} onClick={() => setPrefs({ dismissed: [...dismissed, r.key] })} />
            </li>))}</ul>}
        </div>
        <p className="border-t px-4 py-2.5 text-[13px] text-mute">Shown only while the app is open. Nothing is sent to your phone or email.</p>
      </P.Content></P.Portal>
    </P.Root>
  );
}

const tab = 'flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-[12px] font-medium transition active:scale-95';
function MobileNav() {
  const { pathname } = useLocation();
  const create = useUi((s) => s.create);
  const [more, setMore] = useState(false);
  const nav = useNav();
  useEffect(() => { setMore(false); useUi.setState({ create: false }); }, [pathname]);
  const by = (to: string) => NAV.find((n) => n.to === to)!;
  const link = (n: (typeof NAV)[number], label = n.label) => (
    <NavLink key={n.to} to={n.to} end={n.to === '/'} className={({ isActive }) => cx(tab, isActive ? 'text-champagne' : 'text-mute')}><n.icon size={21} strokeWidth={1.9} aria-hidden />{label}</NavLink>
  );
  const elsewhere = !['/', '/pipeline', '/tasks'].includes(pathname);
  return (
    <nav aria-label="Mobile" className="fixed inset-x-0 bottom-0 z-30 flex border-t bg-panel/97 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm md:hidden">
      {link(by('/'))}{link(by('/pipeline'), 'Pipeline')}
      <div className="flex flex-1 items-start justify-center"><button type="button" aria-label="Create" aria-haspopup="dialog" aria-expanded={create} onClick={() => useUi.setState({ create: true })} className="-mt-4 grid size-15 place-items-center rounded-[20px] text-on-gold shadow-[0_0_0_5px_var(--panel),0_10px_24px_#0009,inset_0_1px_0_#ffffff66] transition [background:var(--btn)] active:scale-93"><Plus size={26} strokeWidth={2.2} aria-hidden /></button></div>
      {link(by('/tasks'))}
      <button type="button" aria-haspopup="dialog" aria-expanded={more} onClick={() => setMore(true)} className={cx(tab, elsewhere ? 'text-champagne' : 'text-mute')}><LayoutGrid size={21} strokeWidth={1.9} aria-hidden />More</button>
      <Sheet open={create} onClose={() => useUi.setState({ create: false })} title="Create"><CreateList /></Sheet>
      <Sheet open={more} onClose={() => setMore(false)} title="All modules">
        <div className="space-y-4">{(['Business', 'Money', 'Growth', 'You'] as const).map((g) => <section key={g} aria-label={g}><h3 className="mb-1.5 px-1 text-[13px] font-medium text-mute">{g}</h3><div className="grid grid-cols-2 gap-2">{nav.filter((n) => n.group === g).map((n) => <NavLink key={n.to} to={n.to} end={n.to === '/'} onClick={() => setMore(false)} className={({ isActive }) => cx('flex min-h-13 items-center gap-3 rounded-xl border bg-card px-3.5 text-[14px] font-medium leading-tight active:bg-raise', isActive ? 'border-gold/70 text-champagne' : '')}><n.icon size={18} className="shrink-0 text-gold-ink" aria-hidden />{n.label}</NavLink>)}</div></section>)}</div>
      </Sheet>
    </nav>
  );
}
function CreateList() {
  const go = useNavigate(), nav = useNav();
  const close = () => useUi.setState({ create: false });
  return <ul className="grid grid-cols-2 gap-2">{quickActions(go, nav.includes(PERSONAL_NAV)).map((a) => <li key={a.label}><button type="button" onClick={() => { close(); a.onSelect(); }} className="flex min-h-24 w-full flex-col items-start justify-between gap-2 rounded-2xl border bg-card p-3.5 text-left text-[14.5px] font-medium leading-tight shadow-(--lift) transition active:scale-[0.98] active:bg-raise"><span className="grid size-9 place-items-center rounded-xl bg-gold-soft text-champagne"><a.icon size={18} aria-hidden /></span>{a.label}</button></li>)}</ul>;
}
/** A list of choices from the bottom of the screen. */
function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const { box, pull } = usePull(onClose);
  return (
    <D.Root open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-40 animate-in bg-black/70 md:hidden" />
        <D.Content ref={box} aria-describedby={undefined} className={cx('fixed z-50 flex flex-col border border-line-2 bg-panel shadow-(--shadow) md:hidden', SHEET)}>
          <div {...pull} className="shrink-0 touch-none"><Handle /><div className="flex items-center justify-between py-1.5 pl-5 pr-2"><D.Title className="text-[17px] font-semibold tracking-tight">{title}</D.Title><D.Close asChild><IconButton label="Close" icon={X} /></D.Close></div></div>
          <div className="min-h-0 overflow-y-auto overscroll-contain px-4 pb-[max(1.25rem,calc(env(safe-area-inset-bottom)+0.5rem))]">{children}</div>
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}

function OfflineNote() {
  const online = useCloud((s) => s.online);
  return isCloud && !online ? <p role="status" className="border-b bg-card px-6 py-2 text-[13px]"><strong>You are offline.</strong> You can read your last loaded records. Saving works again when you reconnect.</p> : null;
}
function SaveAlert() {
  const e = useApp((s) => s.saveError);
  return e ? <p role="alert" className="border-b border-bad bg-card px-6 py-2 text-[13px]"><strong className="text-bad">Your last change was not saved.</strong> {e}. {isCloud ? '' : 'Export a backup from Settings, then try again.'}</p> : null;
}
function UpdatePrompt() {
  const { needRefresh: [need, setNeed], updateServiceWorker } = useRegisterSW();
  if (!need) return null;
  return <div role="status" className="fixed inset-x-4 bottom-[calc(80px+env(safe-area-inset-bottom))] z-40 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold bg-panel p-3 shadow-(--shadow) md:inset-x-auto md:bottom-5 md:left-5"><span><strong className="block">A new version is ready</strong><span className="text-[13px] text-mute">Your saved records stay as they are.</span></span><span className="flex gap-2"><Button size="sm" onClick={() => setNeed(false)}>Later</Button><Button size="sm" variant="primary" onClick={() => updateServiceWorker(true)}>Update</Button></span></div>;
}
