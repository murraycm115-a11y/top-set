import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Platform, useWindowDimensions, View } from 'react-native';
import { Grid } from '@/grid';
import { copyDay, labels, mmss, nextUp, uid, type Plan, type Program } from '@/lib/logic';
import { done, drop, ex, main, S, save, setMain, useData } from '@/lib/store';
import { itemName, itemText, move, plainPlan, remove, setRest } from '@/lib/workout';
import { pickExercise } from '../pick';
import { makeCopy } from '../(tabs)/programs';
import { askText, Btn, C, Chip, choose, confirm, H, Ic, IcBtn, Page, Row, Sheet, StepRow, T, Tap, tell } from '@/ui';

/** On a computer this is a spreadsheet-style grid; on a phone or iPad it's a list. */
export default function ProgramPage() {
  const { id } = useLocalSearchParams<{ id: string }>(); useData(); const { width } = useWindowDimensions(), p = S.programs[id];
  return Platform.OS === 'web' && width >= 900 && p ? <Grid key={id} p={p} /> : <ProgramList id={id} />;
}
function ProgramList({ id }: { id: string }) {
  useData(); const p = S.programs[id], m = main(), here = p && nextUp(p, done(), m.start?.[p.id]);
  const [w0, setW] = useState(here?.week ?? 0), [ed, setEd] = useState<{ d: number; i: number } | null>(null), [ahead, setAhead] = useState(true);
  if (!p) return <Page><T>This program was deleted.</T></Page>;
  const w = Math.min(w0, p.weeks.length - 1), wk = p.weeks[w], cur = ed && wk.days[ed.d]?.items[ed.i];
  const put = (f: (c: Program) => void) => { const c: Program = JSON.parse(JSON.stringify(S.programs[id])); f(c); save('programs', c); };
  /** Runs the same change on this week, and on later weeks too when their lines match. */
  const each = (f: (items: Plan[], i: number) => void) => { if (!ed || !cur) return; put(c => { for (let k = w; k < (ahead ? c.weeks.length : w + 1); k++) { const a = c.weeks[k].days[ed.d]?.items; if (a?.[ed.i] && (k === w || a[ed.i].ex === cur.ex)) f(a, ed.i); } }); };
  const set = (x: Partial<Plan>) => each((a, i) => { a[i] = { ...a[i], ...x }; });
  const dayMenu = async (d: number) => {
    const v = await choose(wk.days[d].name, [{ t: 'Rename in every week', v: 'name' }, { t: 'Copy this day to later weeks', sub: 'Replaces the same day in the weeks after this one', v: 'copy' }, ...(d ? [{ t: 'Move earlier', v: 'up' }] : []), { t: 'Delete from every week', v: 'del', bad: true }]);
    if (v === 'name') { const n = await askText('Day name', wk.days[d].name); if (n) put(c => c.weeks.forEach(x => { if (x.days[d]) x.days[d].name = n; })); }
    if (v === 'copy') { put(c => { for (let k = w + 1; k < c.weeks.length; k++) if (c.weeks[k].days[d]) c.weeks[k].days[d] = copyDay(c.weeks[w].days[d]); }); tell('Copied to later weeks'); }
    if (v === 'up') put(c => c.weeks.forEach(x => { if (x.days[d]) [x.days[d - 1], x.days[d]] = [x.days[d], x.days[d - 1]]; }));
    if (v === 'del') { if (wk.days.length === 1) return void tell('A program needs at least one day'); if (await confirm(`Delete ${wk.days[d].name}?`, 'Delete day', 'It is removed from every week. Your logged workouts stay.')) put(c => c.weeks.forEach(x => x.days.splice(d, 1))); }
  };
  const menu = async () => { const v = await choose(p.name, [{ t: 'Rename', v: 'name' }, { t: 'Edit note', v: 'note' }, { t: 'Duplicate program', v: 'copy' }, ...(p.weeks.length > 1 ? [{ t: `Delete week ${w + 1}`, v: 'week', bad: true }] : []), { t: 'Delete program', v: 'del', bad: true }]);
    if (v === 'name') { const n = await askText('Program name', p.name); if (n) put(c => { c.name = n; }); } if (v === 'note') { const n = await askText('Program note', p.note, 'Save', '', true); if (n != null) put(c => { c.note = n || undefined; }); }
    if (v === 'copy') { const c = makeCopy(p, p.name + ' copy'); save('programs', c); router.replace(`/program/${c.id}`); }
    if (v === 'week' && await confirm(`Delete week ${w + 1}?`, 'Delete week')) put(c => { c.weeks.splice(w, 1); });
    if (v === 'del' && await confirm(`Delete ${p.name}?`, 'Delete program', 'Your logged workouts stay.')) { router.back(); drop('programs', p.id); if (main().active === p.id) setMain({ active: undefined }); } };
  const add = async (d: number) => { const e = await pickExercise(); if (!e) return; const x: Plan = e === 'intervals' ? { id: uid(), ex: 'intervals', sets: 1, lo: 0, hi: 0, rest: 0, int: { work: 30, rest: 90, rounds: 5 } } : plainPlan(e), i = wk.days[d].items.length; put(c => { for (let k = w; k < c.weeks.length; k++) c.weeks[k].days[d]?.items.push({ ...x, id: uid() }); }); setAhead(true); setEd({ d, i }); };
  const use = () => setMain({ active: p.id, start: { ...m.start, [p.id]: { week: w, day: 0, at: Date.now() } } });
  return <Page foot={p.id === m.active ? undefined : <Btn kind="go" t="Use this program" onPress={use} />}><Stack.Screen options={{ title: '', headerRight: () => <IcBtn n="more" label="Program options" bg="transparent" s={44} onPress={menu} /> }} />
    <T big s={48} accessibilityRole="header">{p.name}</T>{!!p.note && <T c={C.dim}>{p.note}</T>}
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>{p.weeks.map((_, i) => <Chip key={i} t={`Week ${i + 1}`} on={i === w} onPress={() => setW(i)} />)}<IcBtn n="plus" label="Add a week copied from the last one" s={44} onPress={() => { put(c => { c.weeks.push({ days: c.weeks[c.weeks.length - 1].days.map(copyDay) }); }); setW(p.weeks.length); }} /></View>
    {wk.days.map((d, k) => { const lab = labels(d.items); return <View key={d.id}><H t={d.name} right={<IcBtn n="more" label={'Options for ' + d.name} bg="transparent" s={44} c={C.dim} onPress={() => dayMenu(k)} />} />
      {d.items.map((it, i) => <Tap key={it.id} onPress={() => { setAhead(true); setEd({ d: k, i }); }} style={{ flexDirection: 'row', gap: 12, minHeight: 56, alignItems: 'center', borderTopWidth: it.ss ? 0 : 1, borderColor: C.line, paddingVertical: 6 }}><T b s={14} c={C.dim} style={{ width: 26 }}>{lab[i]}</T><View style={{ flex: 1 }}><T b s={17}>{itemName(it)}</T><T s={14} c={C.dim}>{itemText(it)}{it.int || d.items[i + 1]?.ss ? '' : `, rest ${mmss(it.rest)}`}</T></View><Ic n="right" s={18} c={C.dim} /></Tap>)}
      <Tap onPress={() => add(k)} style={{ minHeight: 48, justifyContent: 'center', borderTopWidth: 1, borderColor: C.line }}><T b c={C.work}>Add exercise</T></Tap></View>; })}
    <Btn style={{ marginTop: 20 }} t="Add a day" onPress={() => put(c => c.weeks.forEach(x => x.days.push({ id: uid(), name: `Day ${String.fromCharCode(65 + x.days.length % 26)}`, items: [] })))} />
    <Sheet open={!!cur} onClose={() => setEd(null)}>{ed && cur && <><T b s={20} accessibilityRole="header">{itemName(cur)}</T>
      {p.weeks.length > w + 1 && <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}><Chip t={`Week ${w + 1} on`} on={ahead} onPress={() => setAhead(true)} /><Chip t={`Only week ${w + 1}`} on={!ahead} onPress={() => setAhead(false)} /></View>}
      <View style={{ height: 8 }} />
      {cur.int ? <><StepRow first t="Work" label="work" v={cur.int.work} by={5} min={5} max={3600} show={mmss} on={work => each((a, i) => { a[i].int!.work = work; })} /><StepRow t="Rest" label="rest" v={cur.int.rest} by={5} max={3600} show={mmss} on={rest => each((a, i) => { a[i].int!.rest = rest; })} /><StepRow t="Rounds" label="rounds" v={cur.int.rounds} min={1} max={99} on={rounds => each((a, i) => { a[i].int!.rounds = rounds; })} /></> : <>
        <StepRow first t="Sets" label="sets" v={cur.sets} min={1} max={20} on={sets => set({ sets })} />
        {ex(cur.ex).kind === 'time' ? <StepRow t="Time" label="time" v={cur.hi} by={5} min={5} max={3600} show={mmss} on={hi => set({ lo: hi, hi })} /> : ex(cur.ex).kind !== 'sprint' && <><StepRow t="Reps" label="reps" v={cur.hi} min={1} max={100} on={hi => set({ hi, lo: cur.lo === cur.hi ? hi : Math.min(cur.lo, hi) })} /><StepRow t="Lowest reps" label="lowest reps" v={cur.lo} min={1} max={cur.hi} on={lo => set({ lo })} /></>}
        {ex(cur.ex).kind === 'lift' && <StepRow t="Reps in reserve" label="reps in reserve" v={cur.rir ?? -1} min={-1} max={6} show={n => n < 0 ? 'Any' : String(n)} on={n => set({ rir: n < 0 ? null : n })} />}</>}
      {!cur.int && <StepRow t="Rest after" label="rest after" v={cur.rest} by={5} max={900} show={n => n ? mmss(n) : 'None'} on={v => each((a, i) => setRest(a, i, v))} />}
      <Row t="Note" sub={cur.note || 'Shows during the workout'} right={<T b c={C.work}>Edit</T>} onPress={async () => { const at = ed; setEd(null); setTimeout(async () => { const n = await askText('Exercise note', cur.note, 'Save', '', true); if (n != null) put(c => { for (let k = w; k < (ahead ? c.weeks.length : w + 1); k++) { const x = c.weeks[k].days[at.d]?.items[at.i]; if (x?.ex === cur.ex) x.note = n || undefined; } }); }, 400); }} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
        {ed.i > 0 && <Btn t={cur.ss ? 'Separate from above' : 'Superset with above'} onPress={() => { const v = !cur.ss; each((a, i) => { if (v) { a[i].ss = true; setRest(a, i, a[i - 1].rest || a[i].rest); } else delete a[i].ss; }); }} />}
        {ed.i > 0 && <Btn t="Move up" onPress={() => { each((a, i) => move(a, i, -1)); setEd({ ...ed, i: ed.i - 1 }); }} />}{ed.i < wk.days[ed.d].items.length - 1 && <Btn t="Move down" onPress={() => { each((a, i) => move(a, i, 1)); setEd({ ...ed, i: ed.i + 1 }); }} />}
        <Btn kind="bad" t="Remove" onPress={() => { each((a, i) => remove(a, i)); setEd(null); }} /></View>
      <Btn kind="go" style={{ marginTop: 14 }} t="Done" onPress={() => setEd(null)} /></>}</Sheet>
  </Page>;
}
