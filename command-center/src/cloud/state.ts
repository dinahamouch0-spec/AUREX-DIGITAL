/** What the rest of the interface may know about the connection. Safe to import in local-only builds. */
import { create } from 'zustand';

export type Stage = 'starting' | 'password' | 'enroll' | 'code' | 'open' | 'locked' | 'unreachable';
interface CloudState { stage: Stage; online: boolean; email: string; notice: string; syncedAt: string; signedInAt: string }
export const useCloud = create<CloudState>(() => ({ stage: 'starting', online: true, email: '', notice: '', syncedAt: '', signedInAt: '' }));
