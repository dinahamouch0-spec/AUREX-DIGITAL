import { CheckSquare, Compass, Focus, PiggyBank, FileSignature, FolderPlus, HandCoins, ReceiptText, TrendingDown, UserPlus, Target } from 'lucide-react';
import type { NavigateFunction } from 'react-router';
import { openForm } from '@/ui/state';

export const quickActions = (go: NavigateFunction, personal = false) => [
  { label: 'Add client', icon: UserPlus, onSelect: () => openForm('clients') },
  { label: 'Add lead', icon: Target, onSelect: () => openForm('deals') },
  { label: 'Add project', icon: FolderPlus, onSelect: () => openForm('projects') },
  { label: 'Add task', icon: CheckSquare, onSelect: () => openForm('tasks') },
  { label: 'Record payment', icon: HandCoins, onSelect: () => openForm('transactions') },
  { label: 'Record expense', icon: TrendingDown, onSelect: () => openForm('transactions', { defaults: { type: 'Expense', category: 'Software subscriptions', method: 'Other' } }) },
  { label: 'Create invoice', icon: ReceiptText, onSelect: () => go('/invoices/new') },
  { label: 'Create proposal', icon: FileSignature, onSelect: () => go('/documents/new?kind=Proposal') },
  { label: 'Add savings contribution', icon: PiggyBank, onSelect: () => openForm('savings') },
  { label: 'Open Founder Mode', icon: Focus, onSelect: () => go('/founder') },
  ...(personal ? [{ label: 'Open personal day', icon: Compass, onSelect: () => go('/personal') }] : []),
];
