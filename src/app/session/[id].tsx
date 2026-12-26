import * as Haptics from 'expo-haptics';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { bumps, contacts, FIELD_NAME, FIELDS, fillSets, group, isDone, labels, last, missing, mmss, num, secs, setsText, setText, upNext, type Field, type Item, type Session } from '@/lib/logic';
import { drop, ex, index, main, S, save, useData } from '@/lib/store';
import { getRun, moreRest, startRest, startRun, stopRest, useNow, useTimers } from '@/lib/timers';
import { approve, edit, finish, itemName, itemText, logSet, move, patch, plainPlan, records, remove, setRest, toItem, unlog } from '@/lib/workout';
import { pickExercise } from '../pick';
import { pickGym } from '../(tabs)';
import { askText, Btn, C, choose, confirm, day, H, Ic, IcBtn, Num, Row, T, Tap, tell, WIDE } from '@/ui';

export default function SessionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>(); useData(); const { rest } = useTimers(), i = useSafeAreaInsets();
  const s = S.sessions[id], [at, setAt] = useState(0), [pr, setPr] = useState<Record<string, boolean>>({}); useNow(!!s && !s.end, rest ? 200 : 1000);
  if (!s) return <View style={{ flex: 1, padding: 24, gap: 14 }}><T>This workout was deleted.</T><Btn t="Go back" onPress={() => router.replace('/')} /></View>;
  const on = !s.end, nx = on ? upNext(s.items, at) : null, lab = labels(s.items);
  const log = async (k: number, q: number) => {
    const it = s.items[k], x = it.sets[q], e = ex(it.ex);
    if (isDone(x)) { if (s.end && !(await confirm('Remove this set?', 'Remove set'))) return; if (s.end) patch(s, c => { c.items[k].sets.splice(q, 1); if (!c.items[k].sets.length) remove(c.items, k); }); else unlog(s, k, q); return; }
    const f = missing(e.kind, x); if (f) return void tell(f === 'r' ? 'How many reps?' : f === 'd' ? 'How far did you go?' : 'How long did it take?', `Enter the ${f === 'r' ? 'reps' : f === 'd' ? 'distance' : 'time'}, then log the set.`);
    const best = logSet(s, k, q); setAt(k); if (Platform.OS === 'ios') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); if (best) setPr(p => ({ ...p, [it.id + q]: true }));
  };
  const add = async () => { const e = await pickExercise(); if (!e) return; if (e === 'intervals') patch(s, c => { c.items.push(toItem({ id: '', ex: 'intervals', sets: 1, lo: 0, hi: 0, rest: 0, int: { work: 30, rest: 90, rounds: 5 } })); }); else patch(s, c => { const it = toItem(plainPlan(e), c.gym); if (c.end) it.sets.forEach(x => { x.at = c.end!; }); c.items.push(it); }); };
  const end = async () => {
    const left = s.items.reduce((a, x) => a + (x.int ? +!x.done : x.sets.filter(q => !isDone(q)).length), 0), any = s.items.some(x => x.int ? x.done : x.sets.some(isDone));
    if (!any) { if (await confirm('Nothing logged yet', 'Delete this workout')) { stopRest(); drop('sessions', s.id); router.replace('/'); } return; }
    if (left && !(await choose(`Finish with ${left} ${left === 1 ? 'set' : 'sets'} left?`, [{ t: 'Finish workout', v: true }, { t: 'Keep going', v: false }]))) return;
    finish(s);
  };
  const ints = async (k: number) => { const it = s.items[k]; if (getRun() && !(await confirm('Another timer is running', 'Stop it and start this one'))) return; startRun(it.int!, itemName(it), { sid: s.id, item: it.id }); setAt(k); router.push('/run'); };
  return <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={undefined}>
    <Stack.Screen options={{ title: on ? mmss((Date.now() - s.at) / 1000) : day(s.at, true), headerRight: () => on ? <Tap onPress={end} style={{ paddingHorizontal: 12, minHeight: 40, justifyContent: 'center' }}><T b s={17} c={C.work}>Finish</T></Tap> : null }} />
    <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: on ? 24 : i.bottom + 40, width: '100%', maxWidth: WIDE, alignSelf: 'center' }}>
      <Tap label="Rename workout" onPress={async () => { const n = await askText('Workout name', s.name); if (n) patch(s, c => { c.name = n; }); }}><T big s={48} accessibilityRole="header">{s.name}</T></Tap>
      <Tap onPress={async () => { const g = await pickGym(); if (g !== undefined) patch(s, c => { c.gym = g || undefined; }); }} style={{ flexDirection: 'row', gap: 6, alignItems: 'center', minHeight: 44 }}><Ic n="pin" s={18} c={C.dim} /><T c={C.dim}>{s.gym ?? 'Add gym'}</T></Tap>
      {!on && <Summary s={s} />}
      {s.items.map((it, k) => <Line key={it.id} s={s} it={it} k={k} lab={lab[k]} cur={nx && nx[0] === k ? nx[1] : -1} pr={pr} log={log} ints={ints} />)}
      <View style={{ gap: 10, marginTop: 20 }}><Btn t="Add exercise" onPress={add} />
        <Tap onPress={async () => { const n = await askText('Workout note', s.note, 'Save', '', true); if (n != null) patch(s, c => { c.note = n || undefined; }); }} style={{ minHeight: 48, justifyContent: 'center' }}><T c={s.note ? C.text : C.dim}>{s.note || 'Add a workout note'}</T></Tap>
        {!on && <Btn kind="bad" t="Delete workout" onPress={async () => { if (await confirm('Delete this workout?', 'Delete workout', 'Its sets also leave your graphs and records.')) { router.back(); drop('sessions', s.id); } }} />}</View>
    </ScrollView>
    {on && <Dock s={s} nx={nx} log={log} ints={ints} end={end} add={add} />}
  </KeyboardAvoidingView>;
}

function Line({ s, it, k, lab, cur, pr, log, ints }: { s: Session; it: Item; k: number; lab: string; cur: number; pr: Record<string, boolean>; log: (k: number, q: number) => void; ints: (k: number) => void }) {
  const e = ex(it.ex), prev = last(index(), e.id, s.gym, s.id), old = prev && prev.at < s.at ? prev : undefined, gymNote = s.gym && e.notes?.[s.gym], F = FIELDS[e.kind], showRir = e.kind === 'lift';
  const menu = async () => {
    const v = await choose(itemName(it), [
      ...(it.int ? [] : [{ t: 'Add a set', v: 'add' }, { t: 'Remove last set', v: 'less' }, { t: 'Swap exercise', v: 'swap' }]),
      { t: 'Rest time', sub: mmss(it.rest), v: 'rest' }, ...(it.int ? [{ t: 'Change intervals', v: 'int' }] : []),
      ...(k ? [{ t: it.ss ? 'Separate from the exercise above' : 'Superset with the exercise above', v: 'ss' }] : []),
      ...(k ? [{ t: 'Move up', v: 'up' }] : []), ...(k < s.items.length - 1 ? [{ t: 'Move down', v: 'down' }] : []),
      { t: it.note ? 'Edit note for today' : 'Add note for today', v: 'note' }, ...(s.gym && !it.int ? [{ t: 'Machine setup at ' + s.gym, sub: gymNote || 'Seat, pad, pin or cable position', v: 'gym' }] : []),
      { t: 'Remove from workout', v: 'cut', bad: true }]);
    if (v === 'add') patch(s, c => { const x = c.items[k]; const sides = e.sides ? 2 : 1; for (let j = 0; j < sides; j++) { const p = x.sets[x.sets.length - sides] ?? fillSets(e, { ...x, sets: 1 }, prev, undefined)[j]; const { at: _a, rir: _r, note: _n, ...cp } = p; x.sets.push({ ...cp, ...(c.end && { at: c.end }) }); } });
    if (v === 'less') { const z = it.sets[it.sets.length - 1]; if (z && isDone(z) && !(await confirm('That set is already logged', 'Remove it anyway'))) return; patch(s, c => { c.items[k].sets.splice(e.sides ? -2 : -1); if (!c.items[k].sets.length) remove(c.items, k); }); }
    if (v === 'swap') { const id = await pickExercise(); if (id && id !== 'intervals') { if (it.sets.some(isDone)) patch(s, c => { const x = c.items[k], left = x.sets.filter(q => !isDone(q)).length; x.sets = x.sets.filter(isDone); c.items.splice(k + 1, 0, toItem({ ...x, ex: id, sets: Math.max(1, left), ss: false }, c.gym)); }); else patch(s, c => { const x = c.items[k]; c.items[k] = { ...toItem({ ...x, ex: id, sets: ex(it.ex).sides ? x.sets.length / 2 : x.sets.length, note: undefined }, c.gym), ...(x.ss && { ss: true }) }; }); } }
    if (v === 'rest') { const t = await askText('Rest time', mmss(it.rest), 'Save', '1:30'), n = t && secs(t); if (n != null && n !== '' ) patch(s, c => setRest(c.items, k, n)); }
    if (v === 'int') { const c0 = it.int!, t = await askText('Work, rest, rounds', `${c0.work}, ${c0.rest}, ${c0.rounds}`, 'Save', '30, 90, 5'), a = t?.split(/[,\s]+/).map(Number); if (a?.length === 3 && a.every(x => x >= 0 && x < 3601) && a[0] >= 5 && a[2] >= 1 && a[2] < 100) patch(s, c => { c.items[k].int = { work: a[0], rest: a[1], rounds: Math.round(a[2]) }; }); else if (t) tell('Use three numbers', 'Seconds of work, seconds of rest, then rounds. For example: 30, 90, 5'); }
    if (v === 'ss') patch(s, c => { const x = c.items[k]; if (x.ss) delete x.ss; else { x.ss = true; const [a, b] = group(c.items, k); setRest(c.items, k, c.items[a].rest || c.items[b].rest); } });
    if (v === 'up') patch(s, c => move(c.items, k, -1)); if (v === 'down') patch(s, c => move(c.items, k, 1));
    if (v === 'note') { const n = await askText('Note for today', it.note, 'Save', '', true); if (n != null) patch(s, c => { c.items[k].note = n || undefined; }); }
    if (v === 'gym') { const n = await askText('Machine setup at ' + s.gym, gymNote || '', 'Save', 'Seat 4, back pad 2, cable at chest height', true); if (n != null) save('exercises', { ...e, notes: { ...e.notes, [s.gym!]: n } }); }
    if (v === 'cut' && (!it.sets.some(isDone) || await confirm('Remove its logged sets too?', 'Remove exercise'))) patch(s, c => remove(c.items, k));
  };
  return <View style={{ borderTopWidth: it.ss ? 0 : 1, borderColor: C.line, paddingTop: it.ss ? 6 : 14, paddingBottom: 10 }}>
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
      <T b s={15} c={C.dim} style={{ width: 26, paddingTop: 3 }}>{lab}</T>
      <Tap disabled={it.ex === 'intervals'} onPress={() => router.push(`/exercise/${e.id}`)} style={{ flex: 1, opacity: 1 }}><T b s={19}>{itemName(it)}</T>
        {(!!it.hi || it.int) && <T s={15} c={C.dim}>{itemText(it)}</T>}
        {old && <T s={15} c={C.dim}>{day(old.at)}: {setsText(e.kind, old.sets)}{[...new Set(old.sets.map(x => x.note).filter(Boolean))].map(x => ` (${x})`).join('')}</T>}
        {!!gymNote && <T s={15} c={C.rest}>{gymNote}</T>}{!!it.note && <T s={15}>{it.note}</T>}</Tap>
      <IcBtn n="more" label={'Options for ' + itemName(it)} bg="transparent" s={44} c={C.dim} onPress={menu} />
    </View>
    {it.int ? <View style={{ marginLeft: 36, marginTop: 8 }}>{it.done ? <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', minHeight: 44 }}><Ic n="check" c={C.work} /><T b>Done</T></View> : <Btn t="Start intervals" onPress={() => ints(k)} />}</View> : <View style={{ marginTop: 8, gap: 6 }}>
      <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 6 }}><View style={{ width: 24 }} />{F.map(f => <T key={f} s={13} c={C.dim} style={{ flex: 1, textAlign: 'center' }}>{FIELD_NAME(f, e.kind)}</T>)}{showRir && <T s={13} c={C.dim} style={{ width: 48, textAlign: 'center' }}>RIR</T>}<View style={{ width: 48 }} /></View>
      {it.sets.map((x, q) => { const d = isDone(x), now = q === cur; return <View key={q} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 6, paddingVertical: 3, borderRadius: 14, backgroundColor: now ? C.card : 'transparent' }}>
        <T b s={15} c={now ? C.text : C.dim} style={{ width: 24, textAlign: 'center' }}>{e.sides ? Math.floor(q / 2) + 1 + (x.side ?? '') : q + 1}</T>
        {F.map(f => <Num key={f} label={`Set ${q + 1} ${FIELD_NAME(f, e.kind)}`} v={x[f]} on={v => edit(s, k, q, f, v)} parse={e.kind === 'time' && f === 't' ? secs : num} show={e.kind === 'time' && f === 't' ? mmss : undefined} placeholder={f === 'w' && e.kind === 'lift' ? 'BW' : '-'} style={{ flex: 1, minWidth: 0, borderColor: now ? C.edge : C.line, color: d ? C.work : C.text }} />)}
        {showRir && <Num label={`Set ${q + 1} reps in reserve`} v={x.rir} on={v => edit(s, k, q, 'rir', v)} parse={num} placeholder={it.rir != null ? String(it.rir) : '-'} style={{ width: 48, fontSize: 22, color: C.dim }} />}
        <Tap label={d ? `Undo set ${q + 1}` : `Log set ${q + 1}`} selected={d} onPress={() => log(k, q)} style={{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: d ? C.work : C.press }}>{pr[it.id + q] && d ? <T b s={15} c={C.ink}>PR</T> : <Ic n="check" c={d ? C.ink : C.dim} w={3} />}</Tap>
      </View>; })}
    </View>}
  </View>;
}

function Dock({ s, nx, log, ints, end, add }: { s: Session; nx: [number, number] | null; log: (k: number, q: number) => void; ints: (k: number) => void; end: () => void; add: () => void }) {
  const { rest, run } = useTimers(), i = useSafeAreaInsets(), it = nx && s.items[nx[0]], e = it && ex(it.ex), left = rest ? Math.max(0, rest.end - Date.now()) : 0;
  const c = rest ? C.ink : C.text, x = it && !it.int ? it.sets[nx![1]] : null;
  return <View style={{ backgroundColor: rest ? C.rest : C.card, overflow: 'hidden' }}>
    {rest && <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: `${Math.min(100, 100 - left / rest.total / 10)}%`, backgroundColor: C.restDeep }} />}
    <View style={{ paddingTop: 12, paddingBottom: i.bottom + 10, paddingHorizontal: 18, width: '100%', maxWidth: WIDE, alignSelf: 'center', gap: 8 }}>
      {rest && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <T big s={72} c={C.ink} accessibilityRole="timer" accessibilityLabel={`Rest, ${Math.ceil(left / 1000)} seconds left`} style={{ flex: 1 }}>{mmss(Math.ceil(left / 1000))}</T>
        {([['−15', -15], ['+15', 15]] as const).map(([t, d]) => <Tap key={t} label={d < 0 ? '15 seconds less rest' : '15 seconds more rest'} onPress={() => moreRest(d)} style={{ width: 56, height: 48, borderRadius: 24, borderWidth: 2, borderColor: C.ink, alignItems: 'center', justifyContent: 'center' }}><T b c={C.ink}>{t}</T></Tap>)}
        <Tap onPress={stopRest} style={{ height: 48, paddingHorizontal: 16, borderRadius: 24, borderWidth: 2, borderColor: C.ink, justifyContent: 'center' }}><T b c={C.ink}>Skip</T></Tap></View>}
      {run && <Btn t="Back to the interval timer" onPress={() => router.push('/run')} />}
      {it && e ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1 }}><T b s={15} c={c} numberOfLines={1}>{itemName(it)}{x ? `, set ${e.sides ? Math.floor(nx![1] / 2) + 1 + (x.side === 'L' ? ' left' : ' right') : nx![1] + 1} of ${e.sides ? it.sets.length / 2 : it.sets.length}` : ''}</T><T big s={rest || it.int ? 32 : 46} c={c} numberOfLines={1} adjustsFontSizeToFit>{x ? setText(e.kind, x) : itemText(it)}</T></View>
        <Tap onPress={() => x ? log(nx![0], nx![1]) : ints(nx![0])} style={{ height: 64, minWidth: 116, paddingHorizontal: 20, borderRadius: 32, backgroundColor: rest ? C.ink : C.work, alignItems: 'center', justifyContent: 'center' }}><T b s={19} c={rest ? C.text : C.ink}>{x ? 'Log set' : 'Start'}</T></Tap></View>
        : <Btn kind="go" t={s.items.length ? 'Finish workout' : 'Add exercise'} onPress={s.items.length ? end : add} />}
    </View>
  </View>;
}

function Summary({ s }: { s: Session }) {
  const sets = s.items.reduce((a, x) => a + x.sets.length, 0), vol = Math.round(s.items.reduce((a, x) => a + (['lift', 'power'].includes(ex(x.ex).kind) ? x.sets.reduce((b, q) => b + (q.w ?? 0) * (q.r ?? 0), 0) : 0), 0)), con = contacts(s, ex), pr = records(s);
  const loads = main().loads ?? {}, up = Date.now() - s.end! < 36 * 3600e3 && !s.from ? bumps(s, ex) : [];
  return <View style={{ marginBottom: 14 }}>
    <T s={17} c={C.dim}>{[mmss((s.end! - s.at) / 1000), sets && `${sets} sets`, vol && `${vol.toLocaleString('en-US')} lb lifted`, con && `${con} foot contacts`].filter(Boolean).join(', ')}</T>
    {!!pr.length && <><H t={pr.length === 1 ? '1 new record' : `${pr.length} new records`} />{pr.map((p, k) => <Row key={p.ex} first={!k} t={ex(p.ex).name} right={<T b c={C.work}>{setText(ex(p.ex).kind, p.s)}</T>} />)}</>}
    {!!up.length && <><H t="Go up next time?" /><T c={C.dim} style={{ marginBottom: 4 }}>You hit every rep on these.</T>{up.map((b, k) => { const ok = loads[b.ex]?.w === b.to && loads[b.ex].at >= s.at; return <Row key={b.ex} first={!k} t={ex(b.ex).name} sub={`${b.from} to ${b.to} lb`} right={<Btn t={ok ? `Set to ${b.to}` : `Use ${b.to}`} disabled={ok} onPress={() => approve(b.ex, b.to)} />} />; })}</>}
    <View style={{ height: 14 }} />
  </View>;
}
