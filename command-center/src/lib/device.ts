/** Choices that belong to this device, not to the workspace. No business data is kept here. */
export const LOCK_CHOICES = [0, 1, 5, 15, 30] as const;
export interface Device { /** Minutes without activity before the app locks. 0 never locks. */ lockAfter: number; /** Keep a readable copy of the records on this device. */ keepCopy: boolean }
const KEY = 'aurex.device';
export function device(): Device {
  try { const x = JSON.parse(localStorage.getItem(KEY) ?? '{}'); return { lockAfter: LOCK_CHOICES.includes(x.lockAfter) ? x.lockAfter : 0, keepCopy: x.keepCopy !== false }; } catch { return { lockAfter: 0, keepCopy: true }; }
}
export function setDevice(p: Partial<Device>) { localStorage.setItem(KEY, JSON.stringify({ ...device(), ...p })); dispatchEvent(new Event('aurex-device')); }
