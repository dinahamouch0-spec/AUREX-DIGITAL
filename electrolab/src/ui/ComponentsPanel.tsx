import { AnimatePresence, motion } from 'framer-motion';
import { Boxes } from 'lucide-react';
import { useEffect } from 'react';
import { PARTS, PART_BY_ID } from '../content/parts';
import { useStore } from '../state/store';
import { Btn } from './primitives';

export function ComponentsPanel({ large = false }: { large?: boolean }) {
  const selected = useStore((s) => s.selectedPart);
  const hovered = useStore((s) => s.hoveredPart);
  const select = useStore((s) => s.selectPart);
  const hover = useStore((s) => s.hoverPart);
  const exploded = useStore((s) => s.exploded);
  const setExploded = useStore((s) => s.setExploded);
  const threeD = useStore((s) => s.webgl && !s.settings.force2D);

  useEffect(() => {
    useStore.setState({ showLabels: true });
    return () => useStore.setState({ showLabels: false });
  }, []);

  const info = selected ? PART_BY_ID[selected] : null;
  return (
    <div className="flex flex-col gap-4">
      <ul className="grid grid-cols-2 gap-2">
        {PARTS.map((p, i) => {
          const on = selected === p.id;
          return (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => select(on ? null : p.id)}
                onMouseEnter={() => hover(p.id)}
                onMouseLeave={() => hover(null)}
                onFocus={() => hover(p.id)}
                onBlur={() => hover(null)}
                className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-all ${
                  on ? 'border-gold bg-gold/15' : hovered === p.id ? 'border-slate-900/25 bg-slate-900/[0.06]' : 'border-slate-900/10 bg-slate-900/[0.03] hover:border-slate-900/20'
                }`}
              >
                <span className="font-mono text-[11px] text-gold/80">{String(i + 1).padStart(2, '0')}</span>
                <span className="min-w-0">
                  <span className={`block font-medium ${large ? 'text-[16px]' : 'text-sm'} ${on ? 'text-gold-bright' : 'text-ink'}`}>{p.name}</span>
                  <span className="block truncate text-[12px] text-muted">{p.role}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <AnimatePresence mode="wait">
        {info ? (
          <motion.div
            key={info.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="rounded-xl border border-gold/25 bg-gradient-to-br from-gold/10 to-transparent p-4"
          >
            <div className="label-mono !text-gold">{info.material}</div>
            <h4 className={`mt-1 font-semibold text-ink ${large ? 'text-2xl' : 'text-lg'}`}>{info.name}</h4>
            <p className={`mt-1.5 leading-relaxed text-ink/85 ${large ? 'text-[17px]' : 'text-[15px]'}`}>{info.function}</p>
          </motion.div>
        ) : (
          <motion.p key="hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-[15px] text-muted">
            Select a component {threeD ? 'here or in the 3D model ' : ''}to see its scientific function.
          </motion.p>
        )}
      </AnimatePresence>
      {threeD && (
        <Btn icon={<Boxes size={16} />} active={exploded} onClick={() => setExploded(!exploded)} className="self-start" kbd="E">
          {exploded ? 'Reassemble' : 'Exploded view'}
        </Btn>
      )}
    </div>
  );
}
