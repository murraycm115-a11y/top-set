import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { bests, better, KIND_NAME, mmss, num, score, setsText, setText, type SetRow } from '@/lib/logic';
import { ex, index, S, save, useData } from '@/lib/store';
import { LineChart, type Pt } from '@/chart';
import { pickExercise, pickKind } from '../pick';
import { askText, Btn, C, Chip, confirm, day, H, Page, Row, T, tell } from '@/ui';

const RANGE = [['3 months', 92], ['1 year', 366], ['All', 1e5]] as const;
export default function ExercisePage() {
  const { id } = useLocalSearchParams<{ id: string }>(); useData(); const e = ex(id), a = index().get(e.id) ?? [], [r, setR] = useState(1), [n, setN] = useState(12);
  const loaded = a.some(x => x.sets.some(s => s.w)), { top, reps } = bests(e.kind, a), k = e.kind, unit = (v: number) => k === 'time' ? mmss(v) : k === 'sprint' ? v.toFixed(2) + 's' : `${Math.round(v * 10) / 10}${k === 'jump' ? ' in' : k === 'throw' ? ' ft' : loaded ? ' lb' : ' reps'}`;
  const pts: Pt[] = []; for (const x of [...a].reverse()) { if (x.at < Date.now() - RANGE[r][1] * 864e5) continue; let b: { v: number; s: SetRow } | null = null; for (const s of x.sets) { if (k === 'lift' && loaded && !s.w) continue; const v = score(k, s); if (v != null && (!b || better(k, v, b.v))) b = { v, s }; } if (b) pts.push({ t: x.at, v: b.v, label: setText(k, b.s) }); }
  const merged = Object.values(S.exercises).filter(x => x.into === e.id), up = (x: object) => save('exercises', { ...e, ...x });
  const combine = async () => { const to = await pickExercise(true); if (!to || ex(to).id === e.id) return; const t = ex(to); if (await confirm(`Move “${e.name}” into “${t.name}”?`, 'Combine', 'Their history, graphs and records become one. You can undo this from the combined exercise.')) { save('exercises', { ...e, into: t.id }); router.replace(`/exercise/${t.id}`); } };
  return <Page><Stack.Screen options={{ title: '' }} />
    <T big s={48} accessibilityRole="header">{e.name}</T><T c={C.dim}>{[KIND_NAME[k], e.group].filter(Boolean).join(', ')}</T>
    {a.length ? <>
      <H t={k === 'lift' ? (loaded ? 'Estimated 1-rep max' : 'Most reps') : k === 'power' ? 'Heaviest set' : k === 'jump' ? 'Best height or distance' : k === 'throw' ? 'Farthest throw' : k === 'sprint' ? 'Fastest time' : 'Longest time'} />
      {pts.length ? <LineChart pts={pts} unit={unit} /> : <T c={C.dim}>{top ? 'Nothing logged in this range.' : k === 'jump' ? 'Add a height or distance to your sets to see a graph.' : k === 'throw' ? 'Add a distance to your sets to see a graph.' : 'Sets of 12 reps or fewer make this graph.'}</T>}
      {!!top && <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>{RANGE.map((x, i) => <Chip key={x[0]} t={x[0]} on={r === i} onPress={() => setR(i)} />)}</View>}
      {!!top && <Row first t="Best ever" sub={day(top.at, true)} right={<T b s={17} c={C.work}>{setText(k, top.s)}</T>} />}
      {!!reps.length && <><H t="Heaviest for at least this many reps" /><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{reps.map(([rep, x]) => <View key={rep} style={{ backgroundColor: C.card, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 8, minWidth: 92 }}><T big s={28}>{x.w}</T><T s={14} c={C.dim}>{rep} {rep === 1 ? 'rep' : 'reps'}</T></View>)}</View></>}
      <H t="History" />{a.slice(0, n).map((x, i) => <Row key={x.sid} first={!i} t={setsText(k, x.sets)} sub={[day(x.at, true), x.gym, ...new Set(x.sets.map(s => s.note).filter(Boolean))].filter(Boolean).join(', ')} onPress={() => router.push(`/session/${x.sid}`)} />)}
      {a.length > n && <Btn t="Show more" onPress={() => setN(n + 30)} />}</> : <T c={C.dim} style={{ marginTop: 20 }}>Nothing logged yet.</T>}
    <H t="Settings" />
    <Row first t="Name" right={e.name} onPress={async () => { const v = await askText('Exercise name', e.name); if (v) up({ name: v }); }} />
    <Row t="Type" sub={KIND_NAME[k]} right={<T c={C.work} b>Change</T>} onPress={async () => { const v = await pickKind(k); if (v) up({ kind: v }); }} />
    {(k === 'lift' || k === 'power') && <Row t="Weight jump" sub="How much to suggest adding" right={`${e.inc} lb`} onPress={async () => { const v = await askText('Weight jump in pounds', String(e.inc)), x = v && num(v); if (x) up({ inc: x }); else if (v) tell('Enter a number above zero'); }} />}
    {k === 'sprint' && <Row t="Distance" right={e.yards ? `${e.yards} yd` : 'Not set'} onPress={async () => { const v = await askText('Distance in yards', String(e.yards ?? '')), x = v && num(v); if (x) up({ yards: x }); }} />}
    <Row t="Log each side separately" sub={e.sides ? 'Left and right get their own rows' : 'One row covers both sides'} right={<T c={C.work} b>{e.sides ? 'Turn off' : 'Turn on'}</T>} onPress={() => up({ sides: !e.sides })} />
    {!!a.length && <Row t="Combine with another exercise" sub="For the same lift logged under two names" onPress={combine} />}
    {merged.map(m => <Row key={m.id} t={`Includes ${m.name}`} right={<T c={C.work} b>Separate</T>} onPress={() => { const { into: _, ...x } = m; save('exercises', x); }} />)}
  </Page>;
}
