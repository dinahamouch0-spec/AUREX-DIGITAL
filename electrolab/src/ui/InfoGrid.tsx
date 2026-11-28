import { motion } from 'framer-motion';
import { Atom, CloudDrizzle, Droplets, FlaskConical, Magnet, Radiation, Ruler, Scale, ScanSearch, Waves } from 'lucide-react';
import { APPLICATIONS, LIMITATIONS } from '../content/chapters';

const APP_ICONS = [ScanSearch, Magnet, Scale, FlaskConical, Radiation];
const LIM_ICONS = [Droplets, CloudDrizzle, Waves, Ruler, Atom];

export function InfoGrid({ kind }: { kind: 'applications' | 'limitations' }) {
  const items = kind === 'applications' ? APPLICATIONS : LIMITATIONS;
  const icons = kind === 'applications' ? APP_ICONS : LIM_ICONS;
  return (
    <ol className="grid gap-3 sm:grid-cols-2">
      {items.map((it, i) => {
        const Icon = icons[i];
        return (
          <motion.li
            key={it.title}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 + i * 0.08, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className={`flex gap-4 rounded-2xl border border-slate-900/10 bg-slate-900/[0.03] p-4 ${i === items.length - 1 && items.length % 2 ? 'sm:col-span-2' : ''}`}
          >
            <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl border ${kind === 'applications' ? 'border-gold/30 bg-gold/10 text-gold-bright' : 'border-slate-900/15 bg-slate-900/5 text-ink/80'}`}>
              <Icon size={20} />
            </span>
            <div>
              <h4 className="text-lg font-semibold text-ink">{it.title}</h4>
              <p className="mt-0.5 text-[16px] leading-snug text-ink/75">{it.text}</p>
            </div>
          </motion.li>
        );
      })}
    </ol>
  );
}
