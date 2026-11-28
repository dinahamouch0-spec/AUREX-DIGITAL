import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Settings2, Volume2, VolumeX } from 'lucide-react';
import { useStore } from '../state/store';
import { setSoundEnabled } from '../lib/sound';
import { IconBtn } from './primitives';

function Toggle({ label, hint, on, onChange, disabled }: { label: string; hint: string; on: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <label className={`flex items-start gap-3 rounded-lg px-2 py-2 ${disabled ? 'opacity-40' : 'cursor-pointer hover:bg-slate-900/[0.04]'}`}>
      <input type="checkbox" className="peer sr-only" checked={on} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span className={`mt-0.5 flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-gold-bright ${on ? 'bg-gold' : 'bg-slate-900/15'}`}>
        <span className={`h-4 w-4 rounded-full bg-white transition-transform ${on ? 'translate-x-4' : ''}`} />
      </span>
      <span>
        <span className="block text-sm text-ink">{label}</span>
        <span className="block text-[12px] leading-snug text-muted">{hint}</span>
      </span>
    </label>
  );
}

export function SoundToggle() {
  const sound = useStore((s) => s.settings.sound);
  const update = useStore((s) => s.updateSettings);
  useEffect(() => setSoundEnabled(sound), [sound]);
  return (
    <IconBtn label={sound ? 'Mute sound' : 'Enable sound'} active={sound} onClick={() => update({ sound: !sound })}>
      {sound ? <Volume2 size={17} /> : <VolumeX size={17} />}
    </IconBtn>
  );
}

export function SettingsMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const s = useStore((st) => st.settings);
  const webgl = useStore((st) => st.webgl);
  const update = useStore((st) => st.updateSettings);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener('mousedown', close);
    return () => window.removeEventListener('mousedown', close);
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <IconBtn label="Display settings" active={open} onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <Settings2 size={17} />
      </IconBtn>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            className="glass absolute right-0 top-12 z-50 w-80 rounded-2xl p-2"
            role="dialog"
            aria-label="Display settings"
          >
            <div className="label-mono px-2 pb-1 pt-1">Display</div>
            <Toggle label="Lightweight rendering" hint="Lower resolution, no shadows or glass refraction. For older laptops." on={s.lite} onChange={(v) => update({ lite: v })} disabled={!webgl || s.force2D} />
            <Toggle label="2D diagram mode" hint={webgl ? 'Replace 3D with a fast 2D diagram. All experiments still work.' : 'WebGL is unavailable — 2D mode is active.'} on={s.force2D || !webgl} onChange={(v) => update({ force2D: v })} disabled={!webgl} />
            <Toggle label="Reduce motion" hint="Minimises animation and camera movement." on={s.reducedMotion} onChange={(v) => update({ reducedMotion: v })} />
            <Toggle label="Cinematic rotation" hint="Slowly orbit the instrument on overview chapters." on={s.autoRotate} onChange={(v) => update({ autoRotate: v })} />
            <Toggle label="Sound design" hint="Subtle synthesized cues. Off by default." on={s.sound} onChange={(v) => update({ sound: v })} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
