import type { Frame } from './live-native';
export type { Frame };
const log = (...a: any[]) => { ((globalThis as any).__live ??= []).push(a); };
export const Live = { show: (n: string, s: number, f: Frame[]) => log('show', n, s, f), hide: () => log('hide'), cardAllowed: () => true, startWorkout: async (i: boolean, at: number) => { log('start', i, at); return true; }, resumeWorkout: async (i: boolean, at: number) => { log('resume', i, at); return true; }, finishWorkout: async (at: number, t: string) => { log('finish', at, t); return true; }, discardWorkout: async () => { log('discard'); } };
