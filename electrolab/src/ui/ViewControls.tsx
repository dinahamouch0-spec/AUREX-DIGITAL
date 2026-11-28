import { Boxes, Crosshair, Orbit, Tags } from 'lucide-react';
import { useEffect } from 'react';
import { useStore } from '../state/store';
import { IconBtn } from './primitives';

/** Small floating toolbar for the 3D view. */
export function ViewControls({ className = '' }: { className?: string }) {
  const exploded = useStore((s) => s.exploded);
  const setExploded = useStore((s) => s.setExploded);
  const showLabels = useStore((s) => s.showLabels);
  const toggleLabels = useStore((s) => s.toggleLabels);
  const resetCamera = useStore((s) => s.resetCamera);
  const autoRotate = useStore((s) => s.settings.autoRotate);
  const update = useStore((s) => s.updateSettings);
  const threeD = useStore((s) => s.webgl && !s.settings.force2D);
  if (!threeD) return null;
  return (
    <div className={`glass flex gap-1.5 rounded-2xl p-1.5 ${className}`} role="toolbar" aria-label="3D view controls">
      <IconBtn label="Reset camera (O)" onClick={resetCamera}>
        <Crosshair size={17} />
      </IconBtn>
      <IconBtn label={exploded ? 'Reassemble (E)' : 'Exploded view (E)'} active={exploded} onClick={() => setExploded(!exploded)}>
        <Boxes size={17} />
      </IconBtn>
      <IconBtn label="Component labels (I)" active={showLabels} onClick={toggleLabels}>
        <Tags size={17} />
      </IconBtn>
      <IconBtn label="Cinematic rotation" active={autoRotate} onClick={() => update({ autoRotate: !autoRotate })}>
        <Orbit size={17} />
      </IconBtn>
    </div>
  );
}

/** Automatic reassembly after the exploded view has been shown for a while. */
export function useAutoReassemble(delayMs = 9000) {
  const exploded = useStore((s) => s.exploded);
  const setExploded = useStore((s) => s.setExploded);
  const selected = useStore((s) => s.selectedPart);
  useEffect(() => {
    if (!exploded) return;
    const t = window.setTimeout(() => setExploded(false), delayMs);
    return () => window.clearTimeout(t);
  }, [exploded, selected, setExploded, delayMs]);
}
