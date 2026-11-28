import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, HelpCircle, Microscope, RefreshCw, XCircle } from 'lucide-react';
import { useStore } from '../state/store';
import { leafAngle } from '../physics/engine';
import type { Polarity } from '../physics/types';
import { Btn, ChargeDot, Panel } from './primitives';

function explanation(stored: Polarity, unknown: Polarity): string {
  if (stored === 'negative' && unknown === 'negative')
    return 'The negative rod repelled more electrons down into the leaves. The leaves became even more negative and spread further: same sign as the electroscope.';
  if (stored === 'negative' && unknown === 'positive')
    return 'The positive rod attracted electrons up toward the knob, reducing the excess electrons on the leaves. The leaves partly closed: opposite sign to the electroscope.';
  if (stored === 'positive' && unknown === 'positive')
    return 'The positive rod attracted electrons up toward the knob, leaving the leaves with an even bigger electron deficit. The leaves spread further: same sign as the electroscope.';
  return 'The negative rod repelled electrons down into the leaves, partly filling their electron deficit. The leaves partly closed: opposite sign to the electroscope.';
}

export function ChallengePanel() {
  const c = useStore((s) => s.challenge);
  const sim = useStore((s) => s.sim);
  const newChallenge = useStore((s) => s.newChallenge);
  const submit = useStore((s) => s.submitChallenge);
  const observe = useStore((s) => s.observeChallenge);
  const setVision = useStore((s) => s.setVision);

  useEffect(() => {
    if (!useStore.getState().challenge) newChallenge();
  }, [newChallenge]);

  useEffect(() => {
    observe();
  }, [sim, observe]);

  useEffect(() => {
    if (c?.answer) {
      const t = window.setTimeout(() => setVision('charge'), 500);
      return () => window.clearTimeout(t);
    }
  }, [c?.answer, setVision]);

  if (!c) return null;
  const now = leafAngle(sim);
  const rest = c.restAngle;
  const observedChange = rest >= 0 && (c.observedMax - rest > 1 || rest - c.observedMin > 1);
  let reading = 'Bring the unknown rod closer — do not touch.';
  if (sim.proximity > 0 && rest >= 0) {
    if (now > rest + 0.8) reading = 'Observation: the leaves are spreading FURTHER apart.';
    else if (now < rest - 0.8) reading = 'Observation: the leaves are moving CLOSER together.';
    else reading = 'Observation: little change yet — move closer.';
  }
  const correct = c.answer === c.unknown;

  return (
    <Panel title={`Mystery Charge · Case ${String(c.round).padStart(2, '0')}`} right={<span className="font-mono text-[11px] text-muted">Score {c.score}/{c.played}</span>}>
      <div className="space-y-4 p-4">
        <div className="flex items-start gap-3">
          <Microscope size={18} className="mt-0.5 shrink-0 text-gold" />
          <p className="text-[15px] leading-relaxed text-ink/90">
            An object with an <strong className="text-ink">unknown charge</strong> has arrived. Your reference electroscope was precharged{' '}
            <span className="inline-flex items-center gap-1 align-middle font-semibold">
              <ChargeDot sign={c.stored} size={15} /> {c.stored}
            </span>
            . Approach without touching, observe the leaves, then decide.
          </p>
        </div>

        <div className="rounded-xl border border-slate-900/10 bg-slate-900/[0.04] p-3">
          <div className="label-mono mb-1 !text-[10px]">Field notebook</div>
          <p className="text-[15px] text-gold-bright" aria-live="polite">{reading}</p>
          <p className="mt-1 text-[12px] text-muted">Approach is limited to a moderate range, where an opposite charge makes the leaves partly close.</p>
        </div>

        <AnimatePresence mode="wait">
          {!c.answer ? (
            <motion.div key="ask" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div className="mb-2 flex items-center gap-2 text-sm text-muted">
                <HelpCircle size={14} /> {observedChange ? 'What is the sign of the unknown charge?' : 'Make an observation first.'}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Btn tone="minus" size="lg" disabled={!observedChange} onClick={() => submit('negative')}>
                  − Negative
                </Btn>
                <Btn tone="plus" size="lg" disabled={!observedChange} onClick={() => submit('positive')}>
                  + Positive
                </Btn>
              </div>
            </motion.div>
          ) : (
            <motion.div key="answer" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
              <div className={`flex items-center gap-2 text-lg font-semibold ${correct ? 'text-emerald-700' : 'text-amber-700'}`}>
                {correct ? <CheckCircle2 size={20} /> : <XCircle size={20} />}
                {correct ? 'Correct identification.' : 'Not quite.'}
              </div>
              <div className="flex items-center gap-2 text-base text-ink">
                The unknown charge was <ChargeDot sign={c.unknown} size={18} /> <strong>{c.unknown}</strong>
              </div>
              <p className="text-[15px] leading-relaxed text-ink/90">{explanation(c.stored, c.unknown)}</p>
              <p className="text-[13px] text-muted">Charge Vision is now unlocked so you can see the electron redistribution.</p>
              <Btn tone="gold" icon={<RefreshCw size={15} />} onClick={newChallenge} className="w-full">
                New mystery
              </Btn>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Panel>
  );
}
