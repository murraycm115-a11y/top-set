import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Platform, View } from 'react-native';
import { alertsOn, askAlerts } from '@/lib/alerts';
import { readPicked, shareText } from '@/lib/files';
import { backup, importFile, main, setMain, signIn, signOut, status, sync, useData } from '@/lib/store';
import { healthOn } from '@/lib/live';
import { Live } from '@/lib/live-native';
import { startRest } from '@/lib/timers';
import { askText, Btn, C, choose, confirm, H, Input, Page, Row, T, tell } from '@/ui';

export default function Settings() {
  useData(); const m = main(), [email, setEmail] = useState(''), [pw, setPw] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(''), [ok, setOk] = useState<boolean | null>(null);
  useEffect(() => { alertsOn().then(setOk).catch(() => {}); }, []);
  let card = true; try { card = Live?.cardAllowed() ?? true; } catch {}
  const go = async () => { setErr(''); setBusy('in'); const e = await signIn(email, pw); setBusy(''); setErr(e); if (!e) setPw(''); };
  const bring = async () => { try { const t = await readPicked(); if (!t) return; setBusy('file'); await new Promise(r => setTimeout(r, 50)); const msg = await importFile(t); setBusy(''); tell('Import finished', msg); } catch (e: any) { setBusy(''); tell('That file didn’t import', e?.message); } };
  return <Page><Stack.Screen options={{ title: 'Settings' }} />
    <H t="Import and backup" />
    <Row first t="Import a file" sub="Your Top Set starter file, a backup, or a Setgraph export" right={<T b c={C.work}>{busy === 'file' ? 'Importing' : 'Choose'}</T>} onPress={busy ? undefined : bring} />
    <Row t="Save a backup" sub="Everything in one file" right={<T b c={C.work}>Save</T>} onPress={() => shareText(`top-set-backup-${new Date().toISOString().slice(0, 10)}.json`, backup()).catch(e => tell('The backup didn’t save', e?.message))} />
    <H t="Sync" />
    {status.email ? <><Row first t={status.email} sub={status.sync || 'Signed in'} right={<T b c={C.work}>Sync now</T>} onPress={sync} />
      <Btn t="Sign out" onPress={async () => { if (await confirm('Sign out?', 'Sign out', status.pending ? `${status.pending} changes haven’t synced yet. They stay on this device.` : 'Your workouts stay on this device.')) signOut(); }} /></>
      : <View style={{ gap: 10 }}><T c={C.dim}>Sign in with your Working Set email and password. Your training stays separate from your clients. Without this, workouts are saved on this device only.</T>
        <Input value={email} onChangeText={setEmail} placeholder="Email" accessibilityLabel="Email" autoCapitalize="none" autoCorrect={false} keyboardType="email-address" textContentType="username" autoComplete="email" />
        <Input value={pw} onChangeText={setPw} placeholder="Password" accessibilityLabel="Password" secureTextEntry textContentType="password" autoComplete="current-password" onSubmitEditing={go} returnKeyType="go" />
        {!!err && <T c={C.bad} accessibilityLiveRegion="assertive">{err}</T>}<Btn t={busy === 'in' ? 'Signing in' : 'Sign in'} disabled={!email || !pw || !!busy} onPress={go} /></View>}
    {!!Live && <><H t="Apple Health" />
      <Row first t={healthOn() ? 'Workouts go to Apple Health' : 'Not saving to Apple Health'} sub={healthOn() ? 'Starting a workout here also starts an Apple workout, which shows up in Fitness' : 'Workouts are only saved in Top Set'} right={<T b c={C.work}>{healthOn() ? 'Turn off' : 'Turn on'}</T>} onPress={() => setMain({ health: !healthOn() })} />
      <Row t="Lock screen and Dynamic Island" sub={card ? 'Shows your rest countdown and next set' : 'Off. Turn on Live Activities for Top Set in iPhone Settings'} right={card ? <T b c={C.work}>On</T> : <T b c={C.work}>Open Settings</T>} onPress={card ? undefined : () => Linking.openSettings()} /></>}
    {Platform.OS !== 'web' && <><H t="Timer alerts" />
    <Row first t={ok ? 'Alerts are on' : 'Alerts are off'} sub={ok ? 'Beeps reach you when the phone is locked, unless it’s on silent or in a Focus' : 'Without them, timers can’t beep when the phone is locked'} right={ok ? undefined : <T b c={C.work}>Turn on</T>} onPress={ok ? undefined : async () => { const r = await askAlerts(); setOk(r); if (!r) Linking.openSettings(); }} />
    <Row t="Test it" sub="Starts a 10-second rest. Lock your phone and listen." right={<T b c={C.work}>Start</T>} onPress={() => { startRest(10, 'The locked-phone alert works.'); tell('Lock your phone now', 'You should hear it in 10 seconds.'); }} /></>}
    <H t="Gyms" />
    {(m.gyms ?? []).map((g, i) => <Row key={g} first={!i} t={g} right={g === m.gym ? <T b c={C.work}>Current</T> : undefined} onPress={async () => { const v = await choose(g, [{ t: 'Train here', v: 1 }, { t: 'Remove from list', v: 2, bad: true }]); if (v === 1) setMain({ gym: g }); if (v === 2) setMain({ gyms: m.gyms!.filter(x => x !== g), ...(m.gym === g && { gym: undefined }) }); }} />)}
    <Btn t="Add a gym" onPress={async () => { const g = await askText('Name this gym', '', 'Add'); if (g) setMain({ gyms: [...new Set([...(m.gyms ?? []), g])], gym: m.gym ?? g }); }} />
  </Page>;
}
