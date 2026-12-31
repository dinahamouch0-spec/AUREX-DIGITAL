import { useEffect, useRef, useState } from 'react';
import { cx } from './kit';

/** A note that saves itself shortly after typing stops. Changes from another device never replace what is being typed. */
export function SavedText({ value, onSave, label, rows = 3, placeholder, hideLabel, className }: { value: string; onSave: (v: string) => Promise<unknown> | void; label: string; rows?: number; placeholder?: string; hideLabel?: boolean; className?: string }) {
  const [v, setV] = useState(value), [state, setState] = useState<'' | 'typing' | 'saved' | 'failed'>('');
  const now = useRef({ v: value, stored: value, save: onSave }), timer = useRef(0);
  now.current.save = onSave;
  useEffect(() => { const n = now.current; if (n.v === n.stored) { n.v = value; setV(value); } n.stored = value; }, [value]);
  const store = async () => {
    clearTimeout(timer.current); const n = now.current;
    if (n.v === n.stored) return;
    const text = n.v; setState((await n.save(text)) === false ? 'failed' : 'saved');
  };
  // A phone can close an app in the background without warning, so save the moment it leaves the screen.
  useEffect(() => { const away = () => { if (document.hidden) void store(); }; document.addEventListener('visibilitychange', away); return () => { document.removeEventListener('visibilitychange', away); void store(); }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <label className={cx('block text-[13px] font-medium', className)}><span className={cx('flex justify-between gap-2', hideLabel && state === '' && 'sr-only')}><span className={hideLabel ? 'sr-only' : ''}>{label}</span><span className="ml-auto font-normal text-mute" aria-live="polite">{state === 'saved' ? 'Saved' : state === 'failed' ? 'Not saved' : ''}</span></span>
    <textarea dir="auto" rows={rows} className="input mt-1 font-normal" placeholder={placeholder} value={v} onChange={(e) => { now.current.v = e.target.value; setV(e.target.value); setState('typing'); clearTimeout(timer.current); timer.current = window.setTimeout(store, 1200); }} onBlur={store} /></label>;
}
