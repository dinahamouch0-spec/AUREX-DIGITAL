import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, SkipForward } from 'lucide-react';
import { useStore } from '../state/store';

const ease = [0.22, 1, 0.36, 1] as const;

/** Cinematic opening (< 5 s). The 3D scene behind it rises out of darkness. */
export function Intro() {
  const setMode = useStore((s) => s.setMode);
  const reduce = useStore((s) => s.settings.reducedMotion);
  const [ready, setReady] = useState(reduce);
  const enter = () => setMode('presentation');

  useEffect(() => {
    const t = window.setTimeout(() => setReady(true), reduce ? 0 : 2900);
    return () => window.clearTimeout(t);
  }, [reduce]);

  const d = (s: number) => (reduce ? 0 : s);
  const letters = 'ELECTROLAB'.split('');

  return (
    <div className="fixed inset-0 z-20 flex flex-col">
      <button
        type="button"
        onClick={enter}
        className="absolute right-6 top-6 z-10 flex items-center gap-2 rounded-full border border-slate-900/10 bg-slate-900/[0.04] px-4 py-2 font-mono text-[11px] uppercase tracking-[0.2em] text-muted backdrop-blur transition-colors hover:text-ink"
      >
        Skip <SkipForward size={13} />
      </button>

      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_55%,transparent_0%,rgba(255,255,255,.55)_45%,rgba(255,255,255,.96)_80%)]" />

      <div className="relative mt-auto flex flex-col items-center px-6 pb-[9vh] text-center">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: d(0.3), duration: 0.8 }} className="label-mono mb-5 !text-gold/90">
          An interactive physics exhibit
        </motion.div>
        <h1 className="flex font-mono text-[44px] font-semibold tracking-[0.34em] text-ink sm:text-[68px] lg:text-[88px]" aria-label="ElectroLab">
          {letters.map((l, i) => (
            <motion.span
              key={i}
              initial={{ opacity: 0, y: 18, filter: 'blur(10px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              transition={{ delay: d(0.5 + i * 0.06), duration: 0.7, ease }}
              className={i >= 7 ? 'gold-text' : ''}
            >
              {l}
            </motion.span>
          ))}
        </h1>
        <motion.div
          initial={{ opacity: 0, scaleX: 0 }}
          animate={{ opacity: 1, scaleX: 1 }}
          transition={{ delay: d(1.3), duration: 0.9, ease }}
          className="my-5 h-px w-64 bg-gradient-to-r from-transparent via-gold to-transparent"
        />
        <motion.h2 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: d(1.5), duration: 0.8, ease }} className="font-mono text-sm tracking-[0.5em] text-ink/90 sm:text-lg">
          THE INVISIBLE FORCE
        </motion.h2>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: d(2.1), duration: 0.9 }} className="mt-4 font-serif text-2xl italic text-muted sm:text-3xl">
          Making the Invisible Visible.
        </motion.p>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: d(2.6), duration: 0.7, ease }} className="mt-10">
          <button
            type="button"
            autoFocus
            onClick={enter}
            className="group relative flex items-center gap-3 overflow-hidden rounded-full border border-gold/60 bg-gold/10 px-8 py-4 text-base font-medium tracking-wide text-gold-bright transition-all hover:bg-gold/20 hover:shadow-[0_0_40px_-6px_rgba(240,211,138,.6)]"
          >
            <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-slate-900/15 to-transparent transition-transform duration-1000 group-hover:translate-x-full" />
            Enter the Laboratory
            <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
          </button>
          <div className={`mt-4 font-mono text-[10px] uppercase tracking-[0.25em] text-muted/70 transition-opacity duration-700 ${ready ? 'opacity-100' : 'opacity-0'}`}>
            Press Enter · ? for shortcuts
          </div>
        </motion.div>
      </div>
    </div>
  );
}
