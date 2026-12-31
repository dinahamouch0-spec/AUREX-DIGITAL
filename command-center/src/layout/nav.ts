import { BarChart3, Compass, Briefcase, CalendarDays, CarFront, CheckSquare, FileSignature, FolderKanban, Goal, Images, Kanban, LayoutDashboard, ReceiptText, Settings, Users, Wallet, type LucideIcon } from 'lucide-react';

import { useSettings } from '@/data/store';

export interface NavItem { to: string; label: string; icon: LucideIcon; gap?: boolean; group: 'Business' | 'Money' | 'Growth' | 'You' }
export const NAV: NavItem[] = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, group: 'Business' },
  { to: '/clients', label: 'Clients', icon: Users, group: 'Business' },
  { to: '/pipeline', label: 'Sales Pipeline', icon: Kanban, group: 'Business' },
  { to: '/projects', label: 'Projects', icon: FolderKanban, group: 'Business' },
  { to: '/tasks', label: 'Tasks', icon: CheckSquare, group: 'Business' },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays, group: 'Business' },
  { to: '/finance', label: 'Finance', icon: Wallet, gap: true, group: 'Money' },
  { to: '/invoices', label: 'Invoices', icon: ReceiptText, group: 'Money' },
  { to: '/documents', label: 'Proposals & Contracts', icon: FileSignature, group: 'Money' },
  { to: '/upwork', label: 'Upwork Center', icon: Briefcase, gap: true, group: 'Growth' },
  { to: '/portfolio', label: 'Portfolio', icon: Images, group: 'Growth' },
  { to: '/analytics', label: 'Analytics', icon: BarChart3, group: 'Growth' },
  { to: '/goals', label: 'Goals', icon: Goal, group: 'Growth' },
  { to: '/black-beast', label: 'BLACK BEAST', icon: CarFront, gap: true, group: 'You' },
  { to: '/settings', label: 'Settings', icon: Settings, group: 'You' },
];
export const PERSONAL_NAV: NavItem = { to: '/personal', label: 'Personal', icon: Compass, group: 'You' };
/** The personal space is listed only when it has been switched on in Settings. */
export function useNav(): NavItem[] {
  const on = useSettings().personal.enabled;
  return on ? NAV.flatMap((n) => (n.to === '/settings' ? [PERSONAL_NAV, n] : [n])) : NAV;
}
export const titleFor = (path: string) =>
  path === '/founder' ? 'Founder Mode' : path === '/personal' ? 'Personal' : NAV.find((n) => (n.to === '/' ? path === '/' : path === n.to || path.startsWith(n.to + '/')))?.label ?? 'Overview';
