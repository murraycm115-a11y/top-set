import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { mmss, total, uid, type Interval } from '@/lib/logic';
import { main, PRESETS, setMain, useData, type Preset } from '@/lib/store';
import { runBegan } from '@/lib/live';
import { getRun, startRun, useTimers } from '@/lib/timers';
import { askText, Btn, C, choose, H, Ic, IcBtn, Page, Row, StepRow, T, Tap } from '@/ui';

const spec = (c: Interval) => `${mmss(c.work)}${c.rest ? ' / ' + mmss(c.rest) : ''} × ${c.rounds}`;
const same = (a: Interval, b: Interval) => a.work === b.work && a.rest === b.rest && a.rounds === b.rounds;
/** The whole timer drawn to scale. */
export function Strip({ c, now = -1, color, h = 18 }: { c: Interval; now?: number; color?: string; h?: number }) {
  const gap = c.rounds > 30 ? 0 : 2; let k = 0;
  return <View accessible={false} style={{ flexDirection: 'row', gap, height: h }}>{Array.from({ length: c.rounds }, (_, i) => { const a = k++, b = c.rest ? k++ : -1; return [<View key={i} style={{ flex: c.work, backgroundColor: color ?? C.work, opacity: color && a > now ? .3 : 1 }} />, b >= 0 && <View key={i + 'r'} style={{ flex: c.rest, backgroundColor: color ?? C.rest, opacity: color && b > now ? .3 : 1, ...(color && { height: h / 2, alignSelf: 'flex-end' as const }) }} />]; })}</View>;
}
export default function Timer() {
  useData(); const { run } = useTimers(), m = main(), presets = m.presets ?? PRESETS, [c, setC] = useState<Interval>(() => m.cur ?? { work: 20, rest: 10, rounds: 8 });
  const put = (x: Partial<Interval>) => setC(o => ({ ...o, ...x })), hit = presets.find(p => same(p, c));
  const setP = (p: Preset[]) => setMain({ presets: p });
  const opts = async (p: Preset) => { const v = await choose(p.name, [{ t: 'Rename', v: 'name' }, { t: `Change to ${spec(c)}`, v: 'set' }, { t: 'Delete', v: 'del', bad: true }], spec(p)); if (v === 'name') { const n = await askText('Rename timer', p.name); if (n) setP(presets.map(x => x.id === p.id ? { ...x, name: n } : x)); } if (v === 'set') setP(presets.map(x => x.id === p.id ? { ...x, ...c } : x)); if (v === 'del') setP(presets.filter(x => x.id !== p.id)); };
  const go = () => { setMain({ cur: c }); startRun(c, hit?.name ?? 'Intervals'); runBegan(getRun()!.start); router.push('/run'); };
  return <Page tab foot={<Btn kind="go" t={run ? 'Back to the running timer' : 'Start'} onPress={run ? () => router.push('/run') : go} />}>
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10 }}><T big s={96} accessibilityRole="header">{mmss(total(c))}</T><T c={C.dim}>total</T></View>
    <View style={{ marginVertical: 14 }}><Strip c={c} /></View>
    <StepRow first t="Work" label="work" v={c.work} by={5} min={5} max={3600} show={mmss} on={work => put({ work })} />
    <StepRow t="Rest" label="rest" v={c.rest} by={5} max={3600} show={n => n ? mmss(n) : 'None'} on={rest => put({ rest })} />
    <StepRow t="Rounds" label="rounds" v={c.rounds} min={1} max={99} on={rounds => put({ rounds })} />
    {!hit && <Btn style={{ marginTop: 10 }} t="Save this timer" onPress={async () => { const n = await askText('Name this timer'); if (n) setP([...presets, { ...c, id: uid(), name: n }]); }} />}
    <H t="Saved timers" />
    {presets.map((p, i) => <View key={p.id} style={{ flexDirection: 'row', alignItems: 'center', borderTopWidth: i ? 1 : 0, borderColor: C.line }}><View style={{ flex: 1 }}><Row first t={p.name} onPress={() => setC({ work: p.work, rest: p.rest, rounds: p.rounds })} right={<View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}><T s={15} c={C.dim}>{spec(p)}</T><View style={{ width: 20 }}>{hit?.id === p.id && <Ic n="check" s={20} c={C.work} />}</View></View>} /></View><IcBtn n="more" label={'Options for ' + p.name} bg="transparent" c={C.dim} s={44} onPress={() => opts(p)} /></View>)}
    {!presets.length && <T c={C.dim}>Set your times above, then save them here.</T>}
  </Page>;
}
