import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { HISTORY } from '../content/history';

/** Interactive historical timeline. */
export function Timeline() {
  const [active, setActive] = useState(1);
  const ev = HISTORY[active];
  return (
    <div className="flex flex-col gap-6">
      <div className="relative px-2 pt-6">
        <div className="absolute left-2 right-2 top-[38px] h-px bg-gradient-to-r from-transparent via-gold/40 to-transparent" />
        <motion.div
          className="absolute top-[37px] h-[3px] rounded-full bg-gold-bright shadow-[0_0_14px_#F0D38A]"
          animate={{ left: `calc(${(active / (HISTORY.length - 1)) * 100}% * 0.92 + 4%)`, width: 26, x: -13 }}
          transition={{ type: 'spring', stiffness: 160, damping: 22 }}
        />
        <ol className="relative flex justify-between" role="tablist" aria-label="History of electroscopes">
          {HISTORY.map((h, i) => {
            const on = i === active;
            return (
              <li key={h.year} className="flex flex-1 flex-col items-center">
                <button
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => setActive(i)}
                  className="group flex flex-col items-center gap-3 px-1"
                >
                  <span className={`font-mono text-[11px] tracking-wider transition-colors ${on ? 'text-gold-bright' : 'text-muted group-hover:text-ink'}`}>{h.year}</span>
                  <span
                    className={`block rounded-full border-2 transition-all duration-300 ${
                      on ? 'h-5 w-5 border-gold-bright bg-gold shadow-[0_0_18px_#F0D38A]' : h.key ? 'h-3.5 w-3.5 border-gold/70 bg-abyss' : 'h-3 w-3 border-slate-900/30 bg-abyss group-hover:border-slate-900/60'
                    }`}
                  />
                  <span className={`max-w-[9rem] text-center text-[13px] leading-tight transition-colors ${on ? 'text-ink' : 'text-muted'}`}>{h.title}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
      <AnimatePresence mode="wait">
        <motion.article
          key={ev.year}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="glass grid gap-6 rounded-2xl p-6 md:grid-cols-[auto_1fr]"
        >
          <div className="font-serif text-6xl leading-none text-gold-bright md:text-7xl">{ev.year.replace('c. ', '')}</div>
          <div>
            <div className="label-mono !text-gold">{ev.person}</div>
            <h4 className="mt-1 text-2xl font-semibold text-ink">{ev.title}</h4>
            <p className="mt-2 text-lg leading-relaxed text-ink/85">{ev.text}</p>
          </div>
        </motion.article>
      </AnimatePresence>
    </div>
  );
}
