import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, FlaskConical, GitBranch, RotateCw, Sparkles } from 'lucide-react';
import { guidedSteps, useStore } from '../state/store';
import { EXPERIMENT_BY_ID, type ExperimentId } from '../content/experiments';
import { chargeSign } from '../physics/engine';
import { Btn, ChargeDot, Segmented } from './primitives';

export function GuidedPanel({ ids, large = false, picker = true }: { ids: ExperimentId[]; large?: boolean; picker?: boolean }) {
  const guided = useStore((s) => s.guided);
  const start = useStore((s) => s.startGuided);
  const go = useStore((s) => s.guidedGo);
  const replay = useStore((s) => s.guidedReplay);
  const sim = useStore((s) => s.sim);
  const setVision = useStore((s) => s.setVision);

  useEffect(() => {
    const g = useStore.getState().guided;
    if (!g || !ids.includes(g.id)) start(ids[0]);
    setVision('charge');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids.join(',')]);

  if (!guided || !ids.includes(guided.id)) return null;
  const exp = EXPERIMENT_BY_ID[guided.id];
  const steps = guidedSteps(guided);
  const step = steps[guided.index];
  const last = guided.index === steps.length - 1;
  const q = chargeSign(sim.netCharge);

  return (
    <div className="flex flex-col gap-4">
      {picker && ids.length > 1 && (
        <Segmented
          label="Experiment"
          value={guided.id}
          onChange={(v) => start(v as ExperimentId)}
          options={ids.map((id) => ({ value: id, label: id === 'grounding' ? 'With grounding' : id === 'induction' ? 'Without grounding' : EXPERIMENT_BY_ID[id].title }))}
        />
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 text-muted">
          <FlaskConical size={15} className="text-gold" />
          <span className="label-mono !text-[10px]">{exp.variantLabel}</span>
        </div>
        <div className="min-w-[220px] flex-1">
          <Segmented
            label={exp.variantLabel}
            value={guided.polarity}
            onChange={(v) => start(guided.id, v as 'positive' | 'negative', guided.alt)}
            options={[
              { value: 'negative', label: '− Negative', tone: 'minus' },
              { value: 'positive', label: '+ Positive', tone: 'plus' },
            ]}
          />
        </div>
        {exp.altSteps && (
          <Btn size="sm" icon={<GitBranch size={14} />} active={guided.alt} onClick={() => start(guided.id, guided.polarity, !guided.alt)}>
            {exp.altLabel}
          </Btn>
        )}
      </div>

      {/* step indicator */}
      <div className="flex items-center gap-2" aria-label={`Step ${guided.index + 1} of ${steps.length}`}>
        {steps.map((s, i) => (
          <button
            key={i}
            type="button"
            aria-label={`Go to step ${i + 1}: ${s.title}`}
            onClick={() => go(i, i === guided.index + 1)}
            className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${i < guided.index ? 'bg-gold/70' : i === guided.index ? 'bg-gold-bright shadow-[0_0_12px_#F0D38A]' : 'bg-slate-900/12 hover:bg-slate-900/25'}`}
          />
        ))}
        <span className="ml-2 font-mono text-xs text-muted">
          {guided.index + 1}/{steps.length}
        </span>
      </div>

      <div className={`relative ${large ? 'min-h-[150px]' : 'min-h-[130px]'}`}>
        <AnimatePresence mode="wait">
          <motion.div
            key={`${guided.id}-${guided.polarity}-${guided.alt}-${guided.index}`}
            initial={{ opacity: 0, y: 10, filter: 'blur(4px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -8, filter: 'blur(4px)' }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <h4 className={`font-semibold tracking-tight text-ink ${large ? 'text-2xl' : 'text-xl'}`}>{step.title}</h4>
            <p className={`mt-2 leading-relaxed text-ink/80 ${large ? 'text-lg' : 'text-[15px]'}`}>{step.text}</p>
          </motion.div>
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {last && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="rounded-xl border border-gold/30 bg-gradient-to-br from-gold/12 to-transparent p-4"
          >
            <div className="mb-1.5 flex items-center gap-2">
              <Sparkles size={15} className="text-gold-bright" />
              <span className="label-mono !text-gold-bright">Result</span>
              <span className="ml-auto flex items-center gap-2 text-sm text-ink">
                Net charge <ChargeDot sign={q} size={16} /> {q}
              </span>
            </div>
            <p className={`leading-relaxed text-ink ${large ? 'text-[17px]' : 'text-[15px]'}`}>{exp.conclusion(guided.polarity)}</p>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex items-center gap-2">
        <Btn icon={<ChevronLeft size={16} />} disabled={guided.index === 0} onClick={() => go(guided.index - 1, false)}>
          Previous
        </Btn>
        <Btn icon={<RotateCw size={15} />} tone="ghost" onClick={replay} title="Replay this step">
          Replay
        </Btn>
        <div className="flex-1" />
        <Btn tone="gold" disabled={last} onClick={() => go(guided.index + 1, true)}>
          Next step <ChevronRight size={16} />
        </Btn>
      </div>
    </div>
  );
}
