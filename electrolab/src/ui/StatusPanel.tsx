import { Activity, Gauge, Layers, Magnet, Plug, Zap } from 'lucide-react';
import type { ReactNode } from 'react';
import { useStore } from '../state/store';
import { chargeSign, describeDistribution, describeProcess, distribution, divergence, leafAngle } from '../physics/engine';
import { ChargeDot, Panel } from './primitives';

function Row({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="flex items-start gap-3 border-b hairline px-4 py-2.5 last:border-0">
      <span className="mt-0.5 text-gold/80">{icon}</span>
      <div className="min-w-0 flex-1">
        <div className="label-mono !text-[10px]">{label}</div>
        <div className="mt-0.5 text-[14px] leading-snug text-ink">{children}</div>
      </div>
    </div>
  );
}

const DIV_LABEL = { closed: 'Closed — leaves together', slight: 'Slight', moderate: 'Moderate', wide: 'Wide' } as const;

export function DivergenceMeter() {
  const sim = useStore((s) => s.sim);
  const a = leafAngle(sim);
  return (
    <div className="mt-1.5 flex items-center gap-3">
      <svg width="54" height="34" viewBox="0 0 54 34" aria-hidden>
        <line x1="27" y1="3" x2={27 - Math.sin((a * Math.PI) / 180) * 28} y2={3 + Math.cos((a * Math.PI) / 180) * 28} stroke="#C49B45" strokeWidth="3" strokeLinecap="round" />
        <line x1="27" y1="3" x2={27 + Math.sin((a * Math.PI) / 180) * 28} y2={3 + Math.cos((a * Math.PI) / 180) * 28} stroke="#C49B45" strokeWidth="3" strokeLinecap="round" />
        <circle cx="27" cy="3" r="2.5" fill="#C49B45" />
      </svg>
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-900/10">
        <div className="h-full rounded-full bg-gradient-to-r from-gold to-gold-bright transition-all duration-500" style={{ width: `${(a / 44) * 100}%` }} />
      </div>
    </div>
  );
}

export function StatusPanel({ compact = false }: { compact?: boolean }) {
  const sim = useStore((s) => s.sim);
  const hide = useStore((s) => s.hideRodIdentity);
  const answered = useStore((s) => s.challenge?.answer != null);
  const q = chargeSign(sim.netCharge);
  const d = distribution(sim);
  const div = divergence(sim);
  const rodText = !sim.rod
    ? 'None selected'
    : hide && !answered
      ? 'Unknown (hidden)'
      : `${sim.rod === 'positive' ? 'Positive' : 'Negative'}${sim.touching ? ' · touching knob' : sim.proximity > 0 ? ' · near knob' : ' · far away'}`;

  return (
    <Panel title="Live Scientific Status" right={<span className="flex items-center gap-1.5 font-mono text-[10px] text-emerald-700"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />LIVE</span>}>
      <div aria-live="polite">
        <Row icon={<Magnet size={16} />} label="Rod polarity">
          <span className="flex items-center gap-2">
            {sim.rod && !(hide && !answered) && <ChargeDot sign={sim.rod} size={16} />}
            {rodText}
          </span>
        </Row>
        <Row icon={<Zap size={16} />} label="Electroscope net charge">
          <span className="flex items-center gap-2">
            <ChargeDot sign={q} size={16} />
            {q === 'neutral' ? 'Neutral (balanced)' : q === 'positive' ? 'Positive (electron deficit)' : 'Negative (electron excess)'}
          </span>
        </Row>
        {!compact && (
          <Row icon={<Layers size={16} />} label="Charge distribution">
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="flex items-center gap-1.5 text-muted">Knob <ChargeDot sign={chargeSign(d.top)} size={14} /></span>
              <span className="flex items-center gap-1.5 text-muted">Leaves <ChargeDot sign={chargeSign(d.bottom)} size={14} /></span>
            </span>
            <span className="mt-1 block text-[13px] text-muted">{describeDistribution(sim)}</span>
          </Row>
        )}
        <Row icon={<Plug size={16} />} label="Grounding">
          {sim.grounded ? <span className="text-gold-bright">Connected to Earth</span> : 'Isolated (not grounded)'}
        </Row>
        <Row icon={<Gauge size={16} />} label="Leaf divergence (qualitative)">
          {DIV_LABEL[div]}
          <DivergenceMeter />
        </Row>
        <Row icon={<Activity size={16} />} label="Current physical process">
          <span className="text-gold-bright">{describeProcess(sim)}</span>
          {d.rangeLimited && (
            <span className="mt-1 block text-[12px] leading-snug text-muted">
              Moderate range: this model does not show the strong-field case where leaves close and re-open.
            </span>
          )}
        </Row>
      </div>
    </Panel>
  );
}
