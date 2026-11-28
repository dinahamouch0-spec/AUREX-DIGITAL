import { useEffect, useState } from 'react';
import { Maximize, Minimize } from 'lucide-react';
import { IconBtn } from './primitives';

export function useFullscreen() {
  const [fs, setFs] = useState(() => typeof document !== 'undefined' && !!document.fullscreenElement);
  useEffect(() => {
    const on = () => setFs(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', on);
    return () => document.removeEventListener('fullscreenchange', on);
  }, []);
  return fs;
}

export function toggleFullscreen() {
  try {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.();
  } catch {
    /* fullscreen not available */
  }
}

export function FullscreenButton() {
  const fs = useFullscreen();
  return (
    <IconBtn label={fs ? 'Exit fullscreen (F)' : 'Fullscreen (F)'} active={fs} onClick={toggleFullscreen}>
      {fs ? <Minimize size={17} /> : <Maximize size={17} />}
    </IconBtn>
  );
}

export function Wordmark({ onClick }: { onClick?: () => void }) {
  return (
    <button type="button" onClick={onClick} className="group flex items-center gap-3" aria-label="ElectroLab">
      <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden>
        <circle cx="16" cy="7" r="4.2" fill="#C49B45" />
        <path d="M16 11v10M16 21l-4.5 7.5M16 21l4.5 7.5" stroke="#8f6514" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <span className="font-mono text-[13px] font-semibold tracking-[0.32em] text-ink group-hover:text-gold-bright">ELECTROLAB</span>
    </button>
  );
}
