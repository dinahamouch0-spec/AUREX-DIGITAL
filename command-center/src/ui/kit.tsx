import { Children, useEffect, useId, useRef, useState, type ComponentProps, type ReactNode, type TouchEvent as ReactTouchEvent } from 'react';
import { fmtMoney } from '@/domain/money';
import { Dialog as D, DropdownMenu as M } from 'radix-ui';
import { Check, ChevronDown, Inbox, X, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router';
import clsx from 'clsx';

export const cx = clsx;

export function useMedia(q: string) {
  const [v, set] = useState(() => matchMedia(q).matches);
  useEffect(() => { const m = matchMedia(q), f = () => set(m.matches); f(); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, [q]);
  return v;
}
export const useIsMobile = () => useMedia('(max-width: 767px)');

/* ----------------------------------------------------------------- brand */
export const Mark = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 192 152" className={className} aria-hidden fill="currentColor">
    <path d="M96 0L192 151.6H169.4L96 35.8L22.6 151.6H0ZM96 81.6L140.3 151.6H118.7L96 115.8L73.3 151.6H51.7Z" />
  </svg>
);
export const Wordmark = ({ className }: { className?: string }) => (
  <svg viewBox="50 59 1886 196" className={className} role="img" aria-label="AUREX" fill="currentColor">
    <path d="M168 59H196L301 255H268L182 94L84 255H50ZM478 59H506V165C506 207 535 228 580 228H597C642 228 671 207 671 165V59H699V165C699 222 655 255 597 255H580C522 255 478 222 478 165ZM892 59H1045C1090 59 1117 85 1117 124C1117 163 1090 189 1045 189H1042L1123 255H1083L973 164H1045C1074 164 1089 148 1089 124C1089 100 1074 86 1045 86H892ZM892 145L912 131L952 169H919V255H892ZM1311 59H1528V86H1311ZM1311 144H1528V169H1311ZM1311 228H1528V255H1311ZM1697 59H1737L1812 133V181L1738 255H1697L1791 157ZM1936 59H1898L1827 131L1842 152Z" />
    <path d="M1827 133L1842 152L1936 255H1895L1827 187Z" fill="var(--gold)" />
  </svg>
);

/* --------------------------------------------------------------- buttons */
type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
const look: Record<Variant, string> = {
  primary: '[background:var(--btn)] text-on-gold font-semibold shadow-[inset_0_1px_0_#ffffff55] hover:brightness-106',
  secondary: 'border border-line-2 bg-card text-text hover:bg-raise',
  ghost: 'text-mute hover:bg-raise hover:text-text',
  danger: 'bg-bad-fill text-white font-semibold hover:brightness-110',
};
const btn = (v: Variant, size: 'sm' | 'md') => cx('inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap rounded-[10px] font-medium transition active:scale-[0.975] disabled:pointer-events-none disabled:opacity-45', size === 'sm' ? 'min-h-8 px-2.5 text-[13px] max-md:min-h-11' : 'min-h-9 px-3.5 max-md:min-h-11', look[v]);

export function Button({ variant = 'secondary', size = 'md', icon: Icon, className, children, ...p }: ComponentProps<'button'> & { variant?: Variant; size?: 'sm' | 'md'; icon?: LucideIcon }) {
  return <button type="button" className={cx(btn(variant, size), className)} {...p}>{Icon && <Icon size={16} aria-hidden />}{children}</button>;
}
export function LinkButton({ to, variant = 'secondary', size = 'md', icon: Icon, children, className }: { to: string; variant?: Variant; size?: 'sm' | 'md'; icon?: LucideIcon; children: ReactNode; className?: string }) {
  return <Link to={to} className={cx(btn(variant, size), className)}>{Icon && <Icon size={16} aria-hidden />}{children}</Link>;
}
export function ExternalButton({ href, icon: Icon, children, size = 'sm' }: { href: string; icon?: LucideIcon; children: ReactNode; size?: 'sm' | 'md' }) {
  return <a href={href} target="_blank" rel="noopener noreferrer" className={btn('secondary', size)}>{Icon && <Icon size={16} aria-hidden />}{children}</a>;
}
export function IconButton({ label, icon: Icon, className, size = 17, ...p }: ComponentProps<'button'> & { label: string; icon: LucideIcon; size?: number }) {
  return <button type="button" aria-label={label} title={label} className={cx('grid size-9 shrink-0 place-items-center rounded-[10px] text-mute transition hover:bg-raise hover:text-text active:scale-95 disabled:opacity-40 max-md:size-11', className)} {...p}><Icon size={size} aria-hidden /></button>;
}

/* --------------------------------------------------------------- figures */
/**
 * A total. It counts to its new value only when a saved change moved it, never on arrival, so a page always
 * opens on the true figure. Screen readers and tests get the final value at once.
 */
export function Money({ cents, whole, className }: { cents: number; whole?: boolean; className?: string }) {
  const [shown, setShown] = useState(cents), was = useRef(cents);
  useEffect(() => {
    const from = was.current; was.current = cents;
    if (from === cents || document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) { setShown(cents); return; }
    const t0 = performance.now(); let id = 0;
    const step = (t: number) => { const k = Math.min(1, (t - t0) / 600); setShown(k === 1 ? cents : Math.round(from + (cents - from) * (1 - (1 - k) ** 3))); if (k < 1) id = requestAnimationFrame(step); };
    id = requestAnimationFrame(step); const stop = setTimeout(() => setShown(cents), 700); // in case frames are paused
    return () => { cancelAnimationFrame(id); clearTimeout(stop); };
  }, [cents]);
  const final = fmtMoney(cents, { whole });
  return shown === cents ? <span className={className}>{final}</span> : <span className={className} role="text" aria-label={final}>{fmtMoney(shown, { whole })}</span>;
}

/* -------------------------------------------------------------- surfaces */
export function Card({ title, sub, action, children, className, flush, tone = 'card' }: { title?: ReactNode; sub?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; flush?: boolean; tone?: 'card' | 'hero' | 'quiet' }) {
  return (
    <section className={cx('flex min-w-0 flex-col rounded-2xl', { card: 'border bg-card shadow-(--lift)', hero: 'border border-line-2/70 [background:var(--hero)] shadow-(--lift)', quiet: 'border border-dashed border-line-2/80' }[tone], className)}>
      {title && (
        <header className="flex min-h-13 flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 pt-3.5 pb-2.5 md:px-5">
          <div className="min-w-0 flex-1 basis-36"><h2 className="text-[16px]">{title}</h2>{sub && <p className="text-[13px] text-mute">{sub}</p>}</div>
          {action}
        </header>
      )}
      <div className={cx('min-w-0 flex-1', flush && 'relative overflow-x-auto rounded-b-2xl', !flush && (title ? 'px-4 pb-4 md:px-5 md:pb-5' : 'p-4 md:p-5'))}>{children}</div>
    </section>
  );
}

export function Empty({ icon: Icon = Inbox, title, body, action, compact }: { icon?: LucideIcon; title: string; body?: string; action?: ReactNode; compact?: boolean }) {
  return (
    <div className={cx('flex flex-col items-center justify-center gap-1 px-4 text-center', compact ? 'h-full py-6' : 'py-14')}>
      <span className="mb-2.5 grid size-11 place-items-center rounded-full border border-line-2 bg-raise text-gold-ink"><Icon size={19} aria-hidden /></span>
      <p className="font-medium">{title}</p>
      {body && <p className="max-w-sm text-[13px] text-mute">{body}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

/** A strip of figures divided by hairlines. */
export function Stats({ items, className }: { items: { label: string; value: ReactNode; sub?: ReactNode; tone?: 'ok' | 'bad' | 'warn'; to?: string }[]; className?: string }) {
  return (
    <dl className={cx('grid gap-px overflow-hidden rounded-2xl border bg-card shadow-(--lift) [&>*]:shadow-[0_0_0_1px_var(--line)]', className ?? 'grid-cols-2 md:grid-cols-4')}>
      {items.map((s) => {
        const body = <>
          <dt className="text-[13px] text-mute">{s.label}</dt>
          <dd className={cx('figure mt-1 text-[21px]', s.tone === 'bad' && 'text-bad', s.tone === 'ok' && 'text-ok', s.tone === 'warn' && 'text-warn')}>{s.value}</dd>
          {s.sub && <dd className="text-[13px] text-mute">{s.sub}</dd>}
        </>;
        return s.to
          ? <Link key={s.label} to={s.to} className="bg-card px-4 py-3 transition-colors hover:bg-raise focus-visible:-outline-offset-2">{body}</Link>
          : <div key={s.label} className="bg-card px-4 py-3">{body}</div>;
      })}
    </dl>
  );
}

const tones = { neutral: 'text-mute', gold: 'text-gold-ink', ok: 'text-ok', warn: 'text-warn', bad: 'text-bad' };
export type Tone = keyof typeof tones;
export const TONE: Record<string, Tone> = {
  Urgent: 'bad', High: 'warn', Overdue: 'bad', Lost: 'bad', Rejected: 'bad', Declined: 'bad', 'Not verified': 'bad', Offline: 'bad', 'Not granted': 'bad',
  Paid: 'ok', Won: 'ok', 'Active client': 'ok', Completed: 'ok', Delivered: 'ok', Achieved: 'ok', Accepted: 'ok', Hired: 'ok', Verified: 'ok', Confirmed: 'ok', Granted: 'ok', Live: 'ok', Done: 'ok', Income: 'ok',
  'Partially Paid': 'warn', Pending: 'warn', Conditional: 'warn', 'Pending review': 'warn', Refund: 'warn',
  Issued: 'gold', Sent: 'gold', Negotiating: 'gold', 'Agreement Pending': 'gold', 'Deposit Received': 'gold', Negotiation: 'gold', Interview: 'gold', Offer: 'gold', Submitted: 'gold', Viewed: 'gold', Design: 'gold', Development: 'gold', Active: 'gold', 'In progress': 'gold',
};
/** Status is always a word next to a dot, so colour is never the only signal. */
export function Badge({ children, tone }: { children: string; tone?: Tone }) {
  return <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[13px]"><span className={cx('size-1.5 rounded-full bg-current', tones[tone ?? TONE[children] ?? 'neutral'])} aria-hidden />{children}</span>;
}
export function Progress({ value, label }: { value: number; label: string }) {
  const v = Math.max(0, Math.min(100, value));
  return <div role="progressbar" aria-label={label} aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={100} className="h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-gold transition-[width] duration-500" style={{ width: `${v}%` }} /></div>;
}
export const Skeleton = ({ className }: { className?: string }) => <div className={cx('animate-pulse-soft rounded-md bg-raise', className)} aria-hidden />;
export const PageSkeleton = () => <div className="space-y-4" role="status" aria-label="Loading"><Skeleton className="h-24" /><div className="grid gap-4 md:grid-cols-2"><Skeleton className="h-64" /><Skeleton className="h-64" /></div></div>;

export function Notice({ children, tone = 'neutral' }: { children: ReactNode; tone?: Tone }) {
  return <p className="flex gap-2.5 rounded-xl border bg-panel px-3.5 py-3 text-[13.5px] text-mute"><span className={cx('mt-[7px] size-1.5 shrink-0 rounded-full bg-current', tones[tone])} aria-hidden /><span className="min-w-0">{children}</span></p>;
}

/* -------------------------------------------------------------- controls */
export function Tabs<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { id: T; label: string; icon?: LucideIcon }[]; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  // Keep the chosen tab in view when the row is wider than the screen.
  useEffect(() => { const b = box.current, on = b?.querySelector<HTMLElement>('[aria-pressed=true]'); if (b && on) b.scrollLeft = on.offsetLeft - (b.clientWidth - on.offsetWidth) / 2; }, [value]);
  return (
    <div ref={box} role="group" aria-label={label} className="relative flex w-fit max-w-full overflow-x-auto rounded-xl border bg-panel p-1 [scrollbar-width:none]">
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={o.id === value} onClick={() => onChange(o.id)}
          className={cx('flex min-h-8 min-w-11 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 max-md:px-2 text-[13.5px] font-medium transition max-md:min-h-11', o.id === value ? 'bg-raise text-text shadow-[inset_0_0_0_1px_var(--line-2)]' : 'text-mute hover:text-text')}>
          {o.icon && <o.icon size={15} className="max-md:hidden" aria-hidden />}{o.label}
        </button>
      ))}
    </div>
  );
}

export function Field({ label, error, hint, required, children, className }: { label: string; error?: string; hint?: string; required?: boolean; className?: string; children: (p: { id: string; 'aria-invalid'?: boolean; 'aria-describedby'?: string }) => ReactNode }) {
  const id = useId();
  const note = error || hint;
  return (
    <div className={cx('min-w-0', className)}>
      <label htmlFor={id} className="mb-1 block text-[13px] font-medium">{label}{required && <span className="text-gold-ink" aria-hidden> *</span>}</label>
      {children({ id, 'aria-invalid': error ? true : undefined, 'aria-describedby': note ? id + 'n' : undefined })}
      {note && <p id={id + 'n'} className={cx('mt-1 text-[13px]', error ? 'text-bad' : 'text-mute')}>{note}</p>}
    </div>
  );
}
export const FilterSelect = ({ label, value, onChange, options, all }: { label: string; value: string; onChange: (v: string) => void; options: readonly (string | { id: string; label: string })[]; all?: string }) => (
  <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className="input !w-auto min-w-0 max-w-full !min-h-9 !py-1 max-md:!min-h-11 max-md:min-w-[calc(50%-4px)] max-md:flex-1">
    {all && <option value="">{all}</option>}
    {options.map((o) => typeof o === 'string' ? <option key={o}>{o}</option> : <option key={o.id} value={o.id}>{o.label}</option>)}
  </select>
);
export const SearchInput = ({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) => (
  <input type="search" aria-label={placeholder} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} className="input !min-h-9 !py-1 max-md:!min-h-11 md:!w-64" />
);
export const Toolbar = ({ children }: { children: ReactNode }) => <div className="no-print mb-4 flex flex-wrap items-center gap-2">{children}</div>;
export const Spacer = () => <div className="flex-1" />;

/* ------------------------------------------------------------------ menu */
export interface MenuItem { label: string; icon?: LucideIcon; onSelect: () => void; danger?: boolean; checked?: boolean; disabled?: boolean }
export function Menu({ trigger, items, label }: { trigger: ReactNode; items: (MenuItem | null)[]; label?: string }) {
  return (
    <M.Root>
      <M.Trigger asChild>{trigger}</M.Trigger>
      <M.Portal>
        <M.Content align="end" sideOffset={6} collisionPadding={12} className="z-60 max-h-(--radix-dropdown-menu-content-available-height) min-w-48 animate-in overflow-y-auto rounded-xl border border-line-2 bg-panel p-1.5 shadow-(--shadow)">
          {label && <M.Label className="px-2.5 py-1.5 text-[13px] text-mute">{label}</M.Label>}
          {items.map((it, i) => it === null ? <M.Separator key={i} className="my-1 h-px bg-line" /> : (
            <M.Item key={it.label} disabled={it.disabled} onSelect={it.onSelect} className={cx('flex min-h-9 cursor-pointer items-center gap-2.5 rounded-lg px-2.5 outline-none data-disabled:opacity-40 data-highlighted:bg-raise max-md:min-h-11', it.danger && 'text-bad')}>
              {it.icon && <it.icon size={16} className={it.danger ? '' : 'text-mute'} aria-hidden />}<span className="flex-1">{it.label}</span>{it.checked && <Check size={15} className="text-gold-ink" aria-label="current" />}
            </M.Item>
          ))}
        </M.Content>
      </M.Portal>
    </M.Root>
  );
}
export const MenuCaret = () => <ChevronDown size={14} className="opacity-70" aria-hidden />;

/* ---------------------------------------------------------------- dialog */
/** On a phone, pulling the top of the sheet down closes it, as the handle suggests. */
export function usePull(close: () => void) {
  const from = useRef<number | null>(null), box = useRef<HTMLDivElement>(null);
  const move = (y: number) => { if (box.current) box.current.style.transform = y > 0 ? `translateY(${y}px)` : ''; };
  return { box, pull: {
    onTouchStart: (e: ReactTouchEvent) => { from.current = innerWidth < 768 ? e.touches[0].clientY : null; },
    onTouchMove: (e: ReactTouchEvent) => { if (from.current != null) move(e.touches[0].clientY - from.current); },
    onTouchEnd: (e: ReactTouchEvent) => { const y = from.current == null ? 0 : e.changedTouches[0].clientY - from.current; from.current = null; move(0); if (y > 90) close(); },
  } };
}
export const Handle = () => <span className="mx-auto mt-2 -mb-1 block h-1 w-9 shrink-0 rounded-full bg-line-2 md:hidden" aria-hidden />;
/** The keyboard covers the bottom of the page on iPhone; --kb, set in main.tsx, lifts the sheet above it. */
export const SHEET = 'max-md:inset-x-0 max-md:bottom-(--kb) max-md:max-h-[calc(94dvh-var(--kb))] max-md:animate-sheet max-md:rounded-t-[22px] max-md:border-b-0';

export function Modal({ open, onClose, title, sub, children, footer, wide, onAttemptClose }: { open: boolean; onClose: () => void; title: string; sub?: string; children: ReactNode; footer?: ReactNode; wide?: boolean; onAttemptClose?: () => boolean }) {
  const attempt = () => { if (onAttemptClose?.() ?? true) onClose(); };
  const { box, pull } = usePull(attempt);
  return (
    <D.Root open={open} onOpenChange={(o) => { if (!o) attempt(); }}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-50 animate-in bg-black/70" />
        <D.Content ref={box} {...(sub ? {} : { 'aria-describedby': undefined })} className={cx('fixed z-50 flex flex-col border border-line-2 bg-panel shadow-(--shadow)', SHEET, 'md:left-1/2 md:top-1/2 md:max-h-[88vh] md:w-[calc(100vw-3rem)] md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-2xl', wide ? 'md:max-w-3xl' : 'md:max-w-xl')}>
          <div {...pull} className="shrink-0 max-md:touch-none"><Handle />
            <header className="flex items-start justify-between gap-3 border-b px-5 py-3.5">
              <div className="min-w-0"><D.Title className="text-[17px] font-semibold tracking-tight">{title}</D.Title>{sub && <D.Description className="break-words text-[13.5px] text-mute">{sub}</D.Description>}</div>
              <D.Close asChild><IconButton label="Close" icon={X} className="-mr-2 -mt-1" /></D.Close>
            </header>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4">{children}</div>
          {footer && <footer className="flex flex-wrap justify-end gap-2 border-t px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] max-md:[&>button]:flex-1">{footer}</footer>}
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}

/** One line in a list inside a card. */
export function Row({ to, onClick, title, sub, right, lead }: { to?: string; onClick?: () => void; title: ReactNode; sub?: ReactNode; right?: ReactNode; lead?: ReactNode }) {
  const inner = <>{lead}<span className="min-w-0 flex-1"><span className="block truncate font-medium">{title}</span>{sub && <span className="block truncate text-[13px] text-mute">{sub}</span>}</span>{right && <span className="num shrink-0 text-right text-[13px]">{right}</span>}</>;
  const cls = 'flex min-h-13 w-full items-center gap-3 px-4 py-2.5 text-left transition-colors md:px-5';
  const hot = ' hover:bg-raise focus-visible:-outline-offset-2';
  return <li className="border-t first:border-t-0">{to ? <Link to={to} className={cls + hot}>{inner}</Link> : onClick ? <button type="button" onClick={onClick} className={cls + hot}>{inner}</button> : <div className={cls}>{inner}</div>}</li>;
}
export const Dl = ({ items }: { items: [string, ReactNode][] }) => (
  <dl className="divide-y">{items.map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-2 text-[13.5px]"><dt className="shrink-0 text-mute">{k}</dt><dd className="num min-w-0 break-words text-right">{v || <span className="text-mute">Not set</span>}</dd></div>)}</dl>
);
export const External = ({ href, children }: { href: string; children?: ReactNode }) => href ? <a href={href} target="_blank" rel="noopener noreferrer" className="break-all text-gold-ink underline-offset-4 hover:underline">{children ?? href.replace(/^https?:\/\//, '').replace(/\/$/, '')}</a> : <span className="text-mute">Not set</span>;

/** Cards in as many columns as fit, each column packed on its own so short cards leave no holes. */
export function Columns({ children, max = 3 }: { children: ReactNode; max?: 2 | 3 }) {
  const xl = useMedia('(min-width: 1280px)'), md = useMedia('(min-width: 768px)'), n = Math.min(max, xl ? 3 : md ? 2 : 1), xs = Children.toArray(children);
  return <div className="flex items-start gap-4 md:gap-5">{Array.from({ length: n }, (_, c) => <div key={c} className="min-w-0 flex-1 basis-0 space-y-4 md:space-y-5">{xs.filter((_x, i) => i % n === c)}</div>)}</div>;
}

export const Switch = ({ label, hint, on, onChange, disabled }: { label: string; hint?: string; on: boolean; onChange: (on: boolean) => void; disabled?: boolean }) => (
  <label className="relative flex min-h-12 cursor-pointer items-center justify-between gap-4 py-2.5"><span className="min-w-0">{label}{hint && <span className="block text-[13px] text-mute">{hint}</span>}</span>
    <input type="checkbox" role="switch" className="peer absolute inset-0 size-full cursor-pointer opacity-0" checked={on} disabled={disabled} onChange={(e) => onChange(e.target.checked)} /><span aria-hidden className="relative h-7 w-12 shrink-0 rounded-full bg-line-2 transition-colors after:absolute after:left-0.5 after:top-0.5 after:size-6 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:bg-gold peer-checked:after:translate-x-5 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-gold peer-disabled:opacity-50" /></label>
);
