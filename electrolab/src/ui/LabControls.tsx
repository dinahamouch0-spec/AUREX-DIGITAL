import { Hand, MoveHorizontal, Plug, PlugZap, RotateCcw, Undo2 } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useStore } from '../state/store';
import { Btn, Panel, Segmented } from './primitives';

export function LabControls({ restricted = false }: { restricted?: boolean }) {
  const sim = useStore((s) => s.sim);
  const dispatch = useStore((s) => s.dispatch);
  const rejection = useStore((s) => s.lastRejection);
  const fill = `${Math.round(sim.proximity * 100)}%`;
  const rodNear = sim.rod !== null && (sim.proximity > 0 || sim.touching);

  return (
    <Panel title={restricted ? 'Investigation Controls' : 'Laboratory Controls'}>
      <div className="space-y-4 p-4">
        {!restricted && (
          <div>
            <div className="label-mono mb-2 !text-[10px]">1 · Choose a charged rod</div>
            <Segmented
              label="Rod polarity"
              value={sim.rod ?? 'none'}
              onChange={(v) => dispatch({ type: 'selectRod', polarity: v === 'none' ? null : (v as 'positive' | 'negative') })}
              options={[
                { value: 'negative', label: '− Negative', tone: 'minus' },
                { value: 'positive', label: '+ Positive', tone: 'plus' },
                { value: 'none', label: 'None' },
              ]}
            />
          </div>
        )}

        <div>
          <div className="mb-1 flex items-center justify-between">
            <label htmlFor="prox" className="label-mono !text-[10px]">
              {restricted ? 'Approach distance' : '2 · Move the rod'}
            </label>
            <span className="flex items-center gap-1 font-mono text-[10px] text-muted">
              <MoveHorizontal size={12} /> drag the rod in 3D or use ← →
            </span>
          </div>
          <input
            id="prox"
            className="slider"
            type="range"
            min={0}
            max={100}
            step={1}
            value={Math.round(sim.proximity * 100)}
            disabled={!sim.rod}
            style={{ ['--fill' as string]: fill }}
            aria-valuetext={sim.touching ? 'Touching the knob' : sim.proximity === 0 ? 'Far away' : `Near, ${Math.round(sim.proximity * 100)} percent of closest approach`}
            onChange={(e) => dispatch({ type: 'setProximity', value: Number(e.target.value) / 100 })}
          />
          <div className="flex justify-between font-mono text-[10px] uppercase tracking-wider text-muted/70">
            <span>Far away</span>
            <span>Closest (no contact)</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {!restricted && (
            <Btn
              icon={<Hand size={16} />}
              
              onClick={() => (sim.touching ? dispatch({ type: 'separate' }) : dispatch({ type: 'touch' }))}
              disabled={!sim.rod}
              active={sim.touching}
            >
              {sim.touching ? 'Lift rod' : 'Touch knob'}
            </Btn>
          )}
          {!restricted && (
            <Btn
              icon={sim.grounded ? <PlugZap size={16} /> : <Plug size={16} />}
              
              active={sim.grounded}
              onClick={() => dispatch({ type: sim.grounded ? 'disconnectGround' : 'connectGround' })}
            >
              {sim.grounded ? 'Disconnect Earth' : 'Connect Earth'}
            </Btn>
          )}
          <Btn icon={<Undo2 size={16} />} disabled={!rodNear} onClick={() => dispatch({ type: 'removeRod' })}>
            Remove rod
          </Btn>
          {!restricted && (
            <Btn icon={<RotateCcw size={16} />} tone="ghost" onClick={() => dispatch({ type: 'reset' })}>
              Reset
            </Btn>
          )}
        </div>

        <AnimatePresence>
          {rejection && (
            <motion.p
              role="alert"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="rounded-lg border border-amber-500/40 bg-amber-400/10 px-3 py-2 text-[13px] leading-snug text-amber-700"
            >
              {rejection}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </Panel>
  );
}
