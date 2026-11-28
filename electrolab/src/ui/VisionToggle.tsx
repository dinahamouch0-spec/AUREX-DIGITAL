import { Eye, ScanLine } from 'lucide-react';
import { useStore } from '../state/store';
import { play } from '../lib/sound';

export function VisionToggle({ size = 'md' }: { size?: 'md' | 'lg' }) {
  const vision = useStore((s) => s.vision);
  const setVision = useStore((s) => s.setVision);
  const locked = useStore((s) => s.hideRodIdentity && s.challenge !== null && !s.challenge.answer);
  const big = size === 'lg';
  return (
    <div role="radiogroup" aria-label="Visualization mode" className={`relative flex rounded-2xl border border-slate-900/10 bg-slate-900/[0.04] p-1 ${big ? 'text-[15px]' : 'text-sm'}`}>
      {(
        [
          { v: 'realistic', label: 'Realistic', icon: <Eye size={big ? 17 : 15} /> },
          { v: 'charge', label: 'Charge Vision', icon: <ScanLine size={big ? 17 : 15} /> },
        ] as const
      ).map((o) => {
        const on = vision === o.v;
        const disabled = o.v === 'charge' && locked;
        return (
          <button
            key={o.v}
            type="button"
            role="radio"
            aria-checked={on}
            disabled={disabled}
            title={disabled ? 'Locked until you submit your answer' : `Switch to ${o.label} (V)`}
            onClick={() => {
              play('click');
              setVision(o.v);
            }}
            className={`relative flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl font-medium transition-all duration-300 ${big ? 'px-5 py-2.5' : 'px-3.5 py-2'} ${
              on
                ? o.v === 'charge'
                  ? 'bg-gradient-to-r from-plus/25 via-slate-900/5 to-minus/25 text-ink shadow-[inset_0_0_0_1px_rgba(255,255,255,.18)]'
                  : 'bg-gold/20 text-gold-bright shadow-[inset_0_0_0_1px_rgba(240,211,138,.4)]'
                : 'text-muted hover:text-ink'
            } disabled:opacity-40`}
          >
            {o.icon}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
