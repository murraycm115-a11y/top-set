import { requireOptionalNativeModule } from 'expo';
export type Frame = { at: number; mode: 'rest' | 'work' | 'ready' | 'paused' | 'lift'; title: string; detail: string; start?: number; end?: number };
type Native = { show(name: string, since: number, frames: Frame[]): void; hide(): void; cardAllowed(): boolean; startWorkout(intervals: boolean, at: number): Promise<boolean>; resumeWorkout(intervals: boolean, at: number): Promise<boolean>; finishWorkout(at: number, title: string): Promise<boolean>; discardWorkout(): Promise<void> };
/** Missing in a browser, where all of this quietly does nothing. */
export const Live = requireOptionalNativeModule<Native>('TopSetLive');
