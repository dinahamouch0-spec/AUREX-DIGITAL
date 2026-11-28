import { Camera, X } from 'lucide-react';
import { useStore } from '../state/store';
import { Electroscope2D } from '../fallback/Electroscope2D';
import { chargeSign, describeProcess, divergence } from '../physics/engine';
import type { SimState } from '../physics/types';
import { Btn, ChargeDot, Panel } from './primitives';

function Card({ label, sim }: { label: string; sim: SimState }) {
  const q = chargeSign(sim.netCharge);
  return (
    <div className="flex-1 rounded-xl border border-slate-900/10 bg-slate-900/[0.04] p-2">
      <div className="label-mono px-1 !text-[10px]">{label}</div>
      <Electroscope2D sim={sim} vision="charge" compact className="h-36 w-full" />
      <div className="space-y-0.5 px-1 text-[12px] text-ink/85">
        <div className="flex items-center gap-1.5">
          <ChargeDot sign={q} size={13} /> Net: {q}
        </div>
        <div>Leaves: {divergence(sim)}</div>
        <div className="text-muted">{describeProcess(sim)}</div>
      </div>
    </div>
  );
}

/** Before-and-after comparison: capture a snapshot, then change the experiment. */
export function ComparePanel() {
  const snapshot = useStore((s) => s.snapshot);
  const sim = useStore((s) => s.sim);
  const setSnapshot = useStore((s) => s.setSnapshot);
  return (
    <Panel
      title="Before / After"
      right={
        snapshot ? (
          <button type="button" className="text-muted hover:text-ink" aria-label="Close comparison" onClick={() => setSnapshot(null)}>
            <X size={14} />
          </button>
        ) : null
      }
    >
      <div className="p-3">
        {snapshot ? (
          <div className="flex gap-2">
            <Card label="Before" sim={snapshot} />
            <Card label="Now" sim={sim} />
          </div>
        ) : (
          <p className="px-1 pb-2 text-[13px] text-muted">Capture the current state, then change something to compare.</p>
        )}
        <Btn size="sm" icon={<Camera size={14} />} className="mt-2 w-full" onClick={() => setSnapshot({ ...sim })}>
          {snapshot ? 'Capture new "before"' : 'Capture "before"'}
        </Btn>
      </div>
    </Panel>
  );
}
