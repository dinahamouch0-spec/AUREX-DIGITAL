/** What the rest of the interface may know about the connection. Safe to import in local-only builds. */
import { create } from 'zustand';
import type { Clash } from '@/data/store';

export type Stage = 'starting' | 'password' | 'enroll' | 'code' | 'open' | 'unreachable';
interface CloudState { stage: Stage; online: boolean; email: string; clash: (Clash & { answer: (keep: boolean) => void }) | null }
export const useCloud = create<CloudState>(() => ({ stage: 'starting', online: true, email: '', clash: null }));
