import type { Alert } from './alerts';
export type { Alert };
export const MAX = 60;
export const setAlerts = (list: Alert[]) => { (globalThis as any).__alerts = list.filter(a => a.at > Date.now() + 300).slice(0, MAX); };
export const clearShown = () => {};
export const askAlerts = async () => true;
export const alertsOn = async () => true;
