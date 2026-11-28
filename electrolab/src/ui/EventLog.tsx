import { AnimatePresence, motion } from 'framer-motion';
import { ScrollText, Trash2 } from 'lucide-react';
import { useStore } from '../state/store';
import { Panel } from './primitives';

export function EventLog({ max = 30, className = '' }: { max?: number; className?: string }) {
  const log = useStore((s) => s.log);
  const clear = () => useStore.setState({ log: [] });
  return (
    <Panel
      className={`flex min-h-0 flex-col ${className}`}
      title="Experiment Log"
      right={
        <button type="button" onClick={clear} className="text-muted hover:text-ink" aria-label="Clear log" title="Clear log">
          <Trash2 size={14} />
        </button>
      }
    >
      <ol className="scrollbar-thin min-h-0 flex-1 space-y-0 overflow-y-auto px-2 py-2" aria-live="polite">
        {log.length === 0 && (
          <li className="flex items-center gap-2 px-2 py-3 text-sm text-muted">
            <ScrollText size={14} /> Actions and electron transfers will be recorded here.
          </li>
        )}
        <AnimatePresence initial={false}>
          {log.slice(0, max).map((e) => (
            <motion.li
              key={e.id}
              layout
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex gap-3 rounded-lg px-2 py-1.5 text-[13px] leading-snug"
            >
              <span className="shrink-0 pt-px font-mono text-[10px] text-muted/70">{e.time}</span>
              <span
                className={
                  e.kind === 'rejected'
                    ? 'text-amber-700'
                    : e.kind === 'induction-failed'
                      ? 'text-amber-700'
                      : e.kind === 'contact' || e.kind === 'grounded'
                        ? 'text-gold-bright'
                        : 'text-ink/90'
                }
              >
                {e.message}
              </span>
            </motion.li>
          ))}
        </AnimatePresence>
      </ol>
    </Panel>
  );
}
