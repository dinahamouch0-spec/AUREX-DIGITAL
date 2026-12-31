import { BarChart3, Briefcase, CalendarDays, CarFront, CheckSquare, FileSignature, FolderKanban, Goal, Images, Kanban, LayoutDashboard, ReceiptText, Settings, Users, Wallet, type LucideIcon } from 'lucide-react';

export interface NavItem { to: string; label: string; icon: LucideIcon; gap?: boolean }
export const NAV: NavItem[] = [
  { to: '/', label: 'Overview', icon: LayoutDashboard },
  { to: '/clients', label: 'Clients', icon: Users },
  { to: '/pipeline', label: 'Sales Pipeline', icon: Kanban },
  { to: '/projects', label: 'Projects', icon: FolderKanban },
  { to: '/tasks', label: 'Tasks', icon: CheckSquare },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/finance', label: 'Finance', icon: Wallet, gap: true },
  { to: '/invoices', label: 'Invoices', icon: ReceiptText },
  { to: '/documents', label: 'Proposals & Contracts', icon: FileSignature },
  { to: '/upwork', label: 'Upwork Center', icon: Briefcase, gap: true },
  { to: '/portfolio', label: 'Portfolio', icon: Images },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/goals', label: 'Goals', icon: Goal },
  { to: '/black-beast', label: 'BLACK BEAST', icon: CarFront, gap: true },
  { to: '/settings', label: 'Settings', icon: Settings },
];
export const titleFor = (path: string) =>
  path === '/founder' ? 'Founder Mode' : NAV.find((n) => (n.to === '/' ? path === '/' : path === n.to || path.startsWith(n.to + '/')))?.label ?? 'Overview';
