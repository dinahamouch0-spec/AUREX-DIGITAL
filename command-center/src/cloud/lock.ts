/**
 * Auto lock. After a quiet spell the records leave the screen and the app's memory, and the account password is
 * needed to go on. Time is measured with a stored clock reading, because phones stop timers in the background.
 * It keeps out someone who picks up an open phone. It does not replace the device passcode, and signing out is stronger.
 */
import { device } from '@/lib/device';

const SEEN = 'aurex.active', LOCKED = 'aurex.locked';
export const isLocked = () => localStorage.getItem(LOCKED) === '1';
export const setLocked = (on: boolean) => { if (on) localStorage.setItem(LOCKED, '1'); else { localStorage.removeItem(LOCKED); localStorage.setItem(SEEN, String(Date.now())); } };
export const forgetLock = () => { localStorage.removeItem(LOCKED); localStorage.removeItem(SEEN); };
export function isIdle(now = Date.now()) {
  const m = device().lockAfter, at = Number(localStorage.getItem(SEEN));
  return m > 0 && at > 0 && now - at >= m * 60_000;
}
/** Calls `lock` once nothing has been touched for the chosen time. */
export function watchActivity(isOpen: () => boolean, lock: () => void) {
  let noted = 0;
  const check = () => { if (isOpen() && isIdle()) lock(); };
  const note = () => {
    if (!isOpen()) return;
    // The first touch after a long pause must lock, not count as activity.
    if (isIdle()) { lock(); return; }
    if (Date.now() - noted > 2000) { noted = Date.now(); localStorage.setItem(SEEN, String(noted)); }
  };
  for (const e of ['pointerdown', 'keydown', 'wheel', 'touchstart']) addEventListener(e, note, { capture: true, passive: true });
  document.addEventListener('visibilitychange', check); addEventListener('focus', check); addEventListener('pageshow', check);
  addEventListener('storage', (e) => { if (e.key === LOCKED && e.newValue === '1' && isOpen()) lock(); });
  setInterval(check, 5000);
}
