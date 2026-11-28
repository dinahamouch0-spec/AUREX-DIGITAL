import { useEffect, useState } from 'react';

/** Phone / small-tablet layout: the 3D view gets its own band at the top of the screen. */
export const NARROW_PRESENTATION = 768;
export const NARROW_LAB = 1024;

export function useWidth(): number {
  const [w, setW] = useState(() => (typeof window === 'undefined' ? 1600 : window.innerWidth));
  useEffect(() => {
    const on = () => setW(window.innerWidth);
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return w;
}
