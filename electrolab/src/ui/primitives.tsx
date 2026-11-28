import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { play } from '../lib/sound';

type Tone = 'default' | 'gold' | 'plus' | 'minus' | 'ghost';

const toneClass: Record<Tone, string> = {
  default: 'border-slate-900/10 bg-slate-900/[0.04] text-ink hover:bg-slate-900/[0.08] hover:border-slate-900/20',
  gold: 'border-gold/50 bg-gold/15 text-gold-bright hover:bg-gold/25 hover:border-gold',
  plus: 'border-plus/40 bg-plus/10 text-red-700 hover:bg-plus/20',
  minus: 'border-minus/40 bg-minus/10 text-blue-700 hover:bg-minus/20',
  ghost: 'border-transparent bg-transparent text-muted hover:text-ink hover:bg-slate-900/[0.05]',
};

interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: Tone;
  active?: boolean;
  icon?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  kbd?: string;
}

export function Btn({ tone = 'default', active, icon, size = 'md', kbd, className = '', children, onClick, ...rest }: BtnProps) {
  const sz = size === 'sm' ? 'h-8 px-3 text-xs gap-1.5' : size === 'lg' ? 'h-12 px-6 text-base gap-2.5' : 'h-10 px-4 text-sm gap-2';
  return (
    <button
      type="button"
      className={`inline-flex select-none items-center justify-center rounded-xl border font-medium transition-all duration-200 disabled:opacity-35 disabled:hover:bg-transparent ${sz} ${
        active ? 'border-gold bg-gold/20 text-gold-bright shadow-[0_0_0_1px_rgba(240,211,138,.25),0_8px_30px_-12px_rgba(196,155,69,.7)]' : toneClass[tone]
      } ${className}`}
      aria-pressed={active}
      onClick={(e) => {
        play('click');
        onClick?.(e);
      }}
      {...rest}
    >
      {icon}
      {children}
      {kbd && <kbd className="ml-1 hidden rounded border border-slate-900/15 px-1.5 py-px font-mono text-[10px] text-muted lg:inline">{kbd}</kbd>}
    </button>
  );
}

export function IconBtn({ label, children, active, className = '', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; active?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      className={`grid h-10 w-10 place-items-center rounded-xl border transition-colors ${
        active ? 'border-gold/70 bg-gold/20 text-gold-bright' : 'border-slate-900/10 bg-slate-900/[0.04] text-muted hover:text-ink hover:border-slate-900/25'
      } ${className}`}
      {...rest}
      onClick={(e) => {
        play('click');
        rest.onClick?.(e);
      }}
    >
      {children}
    </button>
  );
}

export function Panel({ children, className = '', title, right }: { children: ReactNode; className?: string; title?: string; right?: ReactNode }) {
  return (
    <section className={`glass rounded-2xl ${className}`}>
      {title && (
        <header className="flex items-center justify-between border-b hairline px-4 py-3">
          <h3 className="label-mono">{title}</h3>
          {right}
        </header>
      )}
      {children}
    </section>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: ReactNode; tone?: 'plus' | 'minus' }[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex rounded-xl border border-slate-900/10 bg-slate-900/[0.04] p-1">
      {options.map((o) => {
        const on = o.value === value;
        const toneOn = o.tone === 'plus' ? 'bg-plus/20 text-red-700 border-plus/50' : o.tone === 'minus' ? 'bg-minus/20 text-blue-700 border-minus/50' : 'bg-gold/20 text-gold-bright border-gold/50';
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => {
              play('click');
              onChange(o.value);
            }}
            className={`flex-1 rounded-lg border px-3 py-1.5 text-sm font-medium transition-all ${on ? toneOn : 'border-transparent text-muted hover:text-ink'}`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function ChargeDot({ sign, size = 18 }: { sign: 'positive' | 'negative' | 'neutral'; size?: number }) {
  const color = sign === 'positive' ? '#EF4444' : sign === 'negative' ? '#3B82F6' : '#64748b';
  return (
    <span className="inline-grid shrink-0 place-items-center rounded-full font-bold text-white" style={{ width: size, height: size, background: color, fontSize: size * 0.7, lineHeight: 1 }} aria-hidden>
      {sign === 'positive' ? '+' : sign === 'negative' ? '−' : '0'}
    </span>
  );
}
