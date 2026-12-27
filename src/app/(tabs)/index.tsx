import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Platform, useWindowDimensions, View } from 'react-native';
import { contacts, labels, mmss, nextUp, weekStart } from '@/lib/logic';
import { done, ex, live, main, S, setMain, useData } from '@/lib/store';
import { itemName, itemText, startSession } from '@/lib/workout';
import { askText, Btn, C, Chip, choose, Ic, IcBtn, Page, T, Tap } from '@/ui';
import { useNow } from '@/lib/timers';

export async function pickGym() {
  const m = main(), v = await choose('Where are you training?', [...(m.gyms ?? []).map(g => ({ t: g, v: g, on: g === m.gym })), { t: 'Add a gym', v: '+' }, ...(m.gym ? [{ t: 'No gym', v: '-' }] : [])], 'Last time’s numbers come from the same gym when there are any.');
  if (v === '+') { const g = await askText('Name this gym', '', 'Add'); if (g) setMain({ gyms: [...new Set([...(main().gyms ?? []), g])], gym: g }); return g ?? undefined; }
  if (v === '-') { setMain({ gym: undefined }); return ''; }
  if (v) setMain({ gym: v }); return v ?? undefined;
}

let landed = false;
/** A computer is for writing programs, so that's where it opens. Train is still one click away. */
export default function Home() {
  const { width } = useWindowDimensions(), go = Platform.OS === 'web' && width >= 900 && !landed; landed = true;
  const [first] = useState(go); return first ? <Redirect href="/programs" /> : <Train />;
}
function Train() {
  useData(); const [pick, setPick] = useState<{ week: number; day: number; for: string } | null>(null);
  const m = main(), p = m.active ? S.programs[m.active] : undefined, on = live(); useNow(!!on, 1000);
  const auto = p && nextUp(p, done(), m.start?.[p.id]), key = p && auto ? p.id + auto.week + auto.day : '', at = pick && pick.for === key ? pick : auto;
  const wk = p && at ? p.weeks[at.week] : undefined, d = at && wk?.days[at.day];
  const t0 = weekStart(Date.now()), week = done().filter(s => s.at >= t0), jumps = week.reduce((a, s) => a + contacts(s, ex), 0);
  const go = () => { const s = startSession(d ?? null, p && at && d ? { programId: p.id, week: at.week, day: at.day } : undefined); setPick(null); router.push(`/session/${s.id}`); };
  const lab = d ? labels(d.items) : [];
  const setWeek = (w: number) => p && at && setPick({ week: w, day: Math.min(at.day, Math.max(0, p.weeks[w].days.length - 1)), for: key });
  return <Page tab foot={on ? <Btn kind="go" t={`Resume ${on.name}, ${mmss((Date.now() - on.at) / 1000)}`} onPress={() => router.push(`/session/${on.id}`)} /> : <Btn kind="go" t={d?.items.length ? `Start ${d.name}` : 'Start empty workout'} onPress={go} />}>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
      <Tap onPress={pickGym} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 48, flexShrink: 1 }}><Ic n="pin" s={20} c={C.dim} /><T c={C.dim}>{m.gym ?? 'Choose gym'}</T></Tap>
      <IcBtn n="gear" label="Settings" onPress={() => router.push('/settings')} />
    </View>
    {p && wk && at ? <>
      <T big s={76} accessibilityRole="header" style={{ marginBottom: 2 }} numberOfLines={2} adjustsFontSizeToFit>{d?.name ?? 'No days yet'}</T>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <T c={C.dim} style={{ flex: 1 }}>{p.name}, week {at.week + 1} of {p.weeks.length}</T>
        <View style={{ flexDirection: 'row', gap: 8 }}><IcBtn n="left" label="Earlier week" s={44} disabled={at.week === 0} onPress={() => setWeek(at.week - 1)} /><IcBtn n="right" label="Later week" s={44} disabled={at.week === p.weeks.length - 1} onPress={() => setWeek(at.week + 1)} /></View>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14, marginBottom: 10 }}>{wk.days.map((x, i) => <Chip key={x.id} t={x.name.split(',')[0]} on={i === at.day} onPress={() => setPick({ week: at.week, day: i, for: key })} />)}</View>
      {d?.items.length ? d.items.map((it, i) => <View key={it.id} style={{ flexDirection: 'row', alignItems: 'baseline', gap: 12, paddingVertical: 9, borderTopWidth: it.ss ? 0 : 1, marginTop: it.ss ? -8 : 0, borderColor: C.line }}>
        <T b s={14} c={C.dim} style={{ width: 26 }}>{lab[i]}</T><T b s={17} style={{ flex: 1 }}>{itemName(it)}</T><T s={15} c={C.dim} style={{ textAlign: 'right', maxWidth: '42%' }}>{it.int ? `${it.int.rounds} × ${mmss(it.int.work)} / ${mmss(it.int.rest)}` : itemText(it)}</T>
      </View>) : <T c={C.dim} style={{ paddingVertical: 14 }}>Nothing planned for this day. Add exercises in Programs, or start empty.</T>}
      {!on && !!d?.items.length && <Tap onPress={() => { const s = startSession(null); router.push(`/session/${s.id}`); }} style={{ minHeight: 48, justifyContent: 'center', borderTopWidth: 1, borderColor: C.line }}><T b c={C.work}>Start an empty workout instead</T></Tap>}
    </> : <View style={{ gap: 12, marginTop: 20 }}>
      <T big s={64} accessibilityRole="header">Ready when you are</T>
      <T c={C.dim}>{done().length ? 'Choose a program to follow, or start an empty workout.' : 'Bring in your Setgraph history and programs, or start an empty workout.'}</T>
      <Btn t={done().length ? 'Choose a program' : 'Import my workouts'} onPress={() => router.push(done().length ? '/programs' : '/settings')} />
    </View>}
    {!!week.length && <T c={C.dim} style={{ marginTop: 18 }}>This week: {week.length} {week.length === 1 ? 'workout' : 'workouts'}{jumps ? `, ${jumps} foot contacts` : ''}</T>}
  </Page>;
}
