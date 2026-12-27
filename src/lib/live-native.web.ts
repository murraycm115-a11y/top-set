import type { Frame } from './live-native';
export type { Frame };
const log = (...a: any[]) => { (globalThis as any).__live.push(a); };
// Only the tests turn this on; in a normal browser there is no lock screen or Apple Health.
export const Live = !(globalThis as any).__live ? null : { show: (n: string, s: number, f: Frame[]) => log('show', n, s, f), hide: () => log('hide'), cardAllowed: () => true, startWorkout: async (i: boolean, at: number) => { log('start', i, at); return true; }, resumeWorkout: async (i: boolean, at: number) => { log('resume', i, at); return true; }, finishWorkout: async (at: number, t: string) => { log('finish', at, t); return true; }, discardWorkout: async () => { log('discard'); } };
