import { motion } from 'framer-motion';
import { X } from 'lucide-react';

const GROUPS: { title: string; keys: [string, string][] }[] = [
  {
    title: 'Presentation',
    keys: [
      ['→ / Space', 'Next step or chapter'],
      ['←', 'Previous step or chapter'],
      ['PgDn / PgUp', 'Next / previous chapter'],
      ['1 – 9, 0', 'Jump to chapter (0 = 10)'],
      ['M', 'Chapter menu'],
      ['N', 'Presenter notes'],
      ['L', 'Open the 3D laboratory'],
      ['C', 'Mystery Charge Challenge'],
    ],
  },
  {
    title: 'Laboratory',
    keys: [
      ['1 / 2', 'Pick negative / positive rod'],
      ['← →', 'Move the rod'],
      ['T', 'Touch / lift'],
      ['G', 'Connect / disconnect Earth'],
      ['R', 'Remove rod'],
      ['0', 'Reset experiment'],
      ['Esc', 'Return to the presentation'],
    ],
  },
  {
    title: 'View',
    keys: [
      ['V', 'Realistic / Charge Vision'],
      ['E', 'Exploded view'],
      ['I', 'Component labels'],
      ['O', 'Reset camera'],
      ['F', 'Fullscreen'],
      ['?', 'This help'],
    ],
  },
];

export function HelpOverlay({ onClose }: { onClose: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[80] grid place-items-center bg-abyss/80 p-6 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Keyboard shortcuts"
    >
      <motion.div initial={{ y: 12 }} animate={{ y: 0 }} className="glass w-full max-w-4xl rounded-3xl p-8" onClick={(e) => e.stopPropagation()}>
        <div className="mb-6 flex items-center justify-between">
          <h2 className="font-serif text-4xl text-ink">Keyboard shortcuts</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="text-muted hover:text-ink">
            <X />
          </button>
        </div>
        <div className="grid gap-8 md:grid-cols-3">
          {GROUPS.map((g) => (
            <div key={g.title}>
              <div className="label-mono mb-3 !text-gold">{g.title}</div>
              <dl className="space-y-2">
                {g.keys.map(([k, v]) => (
                  <div key={k} className="flex items-center justify-between gap-3 text-sm">
                    <dt className="text-ink/80">{v}</dt>
                    <dd>
                      <kbd className="rounded-md border border-slate-900/15 bg-slate-900/5 px-2 py-0.5 font-mono text-[11px] text-ink">{k}</kbd>
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}
