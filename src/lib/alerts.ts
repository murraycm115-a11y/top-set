import * as N from 'expo-notifications';
// Alerts that still arrive when the phone is locked. iPhone keeps at most 64 waiting, so long interval timers are topped up when the app opens.
export type Alert = { at: number; title: string; body: string; sound: 'go' | 'to_work' | 'to_rest' | 'to_done' };
export const MAX = 60;
N.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: false, shouldShowList: false, shouldPlaySound: false, shouldSetBadge: false }) });
let run = 0, chain: Promise<any> = Promise.resolve();
/** Replaces every waiting alert with this list. */
export function setAlerts(list: Alert[]) {
  const me = ++run;
  chain = chain.then(async () => {
    if (me !== run) return;
    await N.cancelAllScheduledNotificationsAsync();
    const soon = list.filter(a => a.at > Date.now() + 300).slice(0, MAX);
    for (const a of soon) { if (me !== run) return; await N.scheduleNotificationAsync({ content: { title: a.title, body: a.body, sound: a.sound + '.wav' }, trigger: { type: N.SchedulableTriggerInputTypes.DATE, date: a.at } }); }
  }).catch(() => {});
}
export const clearShown = () => { N.dismissAllNotificationsAsync().catch(() => {}); };
export async function askAlerts(): Promise<boolean> { const p = await N.getPermissionsAsync(); if (p.granted) return true; return p.canAskAgain ? (await N.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } })).granted : false; }
export const alertsOn = async () => (await N.getPermissionsAsync()).granted;
