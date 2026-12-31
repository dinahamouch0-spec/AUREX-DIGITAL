/** Interface state. Lightweight preferences only; business data never goes to localStorage. */
import { create } from 'zustand';
import type { TableName } from '@/domain/schema';

export interface FormRequest { key: number; table: TableName; id?: string; defaults?: Record<string, unknown>; onSaved?: (id: string) => void }
export interface ConfirmRequest { title: string; body: string; effects?: string[]; action: string; danger?: boolean; typeToConfirm?: string; blocked?: boolean; run: () => Promise<unknown> | void }

interface Prefs { theme: 'dark' | 'light'; collapsed: boolean; dismissed: string[] }
const KEY = 'aurex.prefs';
const initial: Prefs = { theme: 'dark', collapsed: false, dismissed: [] };
function readPrefs(): Prefs {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return { theme: p.theme === 'light' ? 'light' : 'dark', collapsed: p.collapsed === true, dismissed: Array.isArray(p.dismissed) ? p.dismissed.filter((x: unknown) => typeof x === 'string') : [] };
  } catch { return initial; }
}

interface Ui extends Prefs { forms: FormRequest[]; confirm: ConfirmRequest | null; palette: boolean; dirty: boolean }
export const useUi = create<Ui>(() => ({ ...readPrefs(), forms: [], confirm: null, palette: false, dirty: false }));

export function setPrefs(p: Partial<Prefs>) {
  useUi.setState(p);
  const { theme, collapsed, dismissed } = useUi.getState();
  applyTheme(theme);
  try { localStorage.setItem(KEY, JSON.stringify({ theme, collapsed, dismissed: dismissed.slice(-300) })); } catch { /* preferences are optional */ }
}
export function applyTheme(theme = useUi.getState().theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', theme === 'dark' ? '#08090B' : '#F6F6F4');
}

let k = 0;
export const openForm = (table: TableName, opts: Omit<FormRequest, 'key' | 'table'> = {}) =>
  useUi.setState((s) => ({ forms: [...s.forms, { key: ++k, table, ...opts }] }));
export const closeForm = (key: number) => useUi.setState((s) => ({ forms: s.forms.filter((f) => f.key !== key) }));
export const askConfirm = (confirm: ConfirmRequest) => useUi.setState({ confirm });
