import { useEffect } from 'react';
/** Warn before the tab closes, and before an in-app link leaves unsaved work. */
export function useLeaveGuard(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const unload = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    const click = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest?.('a[href^="#/"]');
      if (a && !window.confirm('Leave without saving your changes?')) { e.preventDefault(); e.stopPropagation(); }
    };
    addEventListener('beforeunload', unload);
    document.addEventListener('click', click, true);
    return () => { removeEventListener('beforeunload', unload); document.removeEventListener('click', click, true); };
  }, [dirty]);
}
