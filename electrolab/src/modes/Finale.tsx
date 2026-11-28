import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { FlaskConical, LayoutGrid, RotateCcw } from 'lucide-react';
import { useStore } from '../state/store';
import { INITIAL_STATE } from '../physics/engine';
import { Btn } from '../ui/primitives';

const ease = [0.22, 1, 0.36, 1] as const;

export function Finale() {
  const setMode = useStore((s) => s.setMode);
  const goChapter = useStore((s) => s.goChapter);

  useEffect(() => {
    const st = useStore.getState();
    st.setSim({ ...INITIAL_STATE, netCharge: -8 });
    st.setVision('charge');
  }, []);

  return (
    <div className="fixed inset-0 z-20 flex flex-col items-center justify-end px-6 pb-[8vh] text-center">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,transparent_0%,rgba(255,255,255,.45)_40%,rgba(255,255,255,.97)_78%)]" />
      <div className="relative">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3, duration: 1 }} className="label-mono mb-6 !text-gold">
          Conclusion
        </motion.div>
        <motion.h1
          initial={{ opacity: 0, y: 20, letterSpacing: '0.5em' }}
          animate={{ opacity: 1, y: 0, letterSpacing: '0.12em' }}
          transition={{ delay: 0.5, duration: 1.4, ease }}
          className="font-mono text-4xl font-semibold text-ink sm:text-6xl lg:text-7xl"
        >
          THE INVISIBLE, <span className="gold-text">REVEALED.</span>
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.5, duration: 1, ease }}
          className="mx-auto mt-8 max-w-3xl font-serif text-2xl leading-snug text-ink/85 sm:text-[34px]"
        >
          Electricity may be invisible, but its effects can be observed, understood, and demonstrated.
        </motion.p>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.4, duration: 0.8 }} className="mt-12 flex flex-wrap justify-center gap-3">
          <Btn icon={<LayoutGrid size={16} />} onClick={() => setMode('presentation')}>
            Back to chapters
          </Btn>
          <Btn tone="gold" icon={<FlaskConical size={16} />} onClick={() => setMode('lab')}>
            Open the Laboratory
          </Btn>
          <Btn
            tone="ghost"
            icon={<RotateCcw size={16} />}
            onClick={() => {
              goChapter(0);
              setMode('presentation');
            }}
          >
            Start over
          </Btn>
        </motion.div>
      </div>
    </div>
  );
}
