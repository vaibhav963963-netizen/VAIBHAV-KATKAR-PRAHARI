import { useSyncExternalStore } from 'react';
import type { Stage } from '@/stage/stage';

/** wait: loading. ask: first visit, waiting for "with sound" or "without". intro: he is landing. live: he stands and watches. off: no 3D, a still instead. */
export type Phase = 'wait' | 'ask' | 'intro' | 'live' | 'off';
interface S { phase: Phase; progress: number; stage: Stage | null; sound: boolean; pilot: boolean }
let s: S = { phase: 'wait', progress: 0, stage: null, sound: false, pilot: false };
const server = s, subs = new Set<() => void>();
export const getStage = () => s;
export const setStage = (p: Partial<S>) => { s = { ...s, ...p }; subs.forEach((f) => f()); };
export const useStage = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => s, () => server);
