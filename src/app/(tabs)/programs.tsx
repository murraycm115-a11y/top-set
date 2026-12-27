import { router } from 'expo-router';
import { copyDay, uid, type Program } from '@/lib/logic';
import { main, S, save, setMain, status, useData } from '@/lib/store';
import { askText, Btn, C, Page, Row, T } from '@/ui';
import { Platform, View } from 'react-native';

export const makeCopy = (p: Program, name: string): Program => ({ ...p, id: uid(), name, created: Date.now(), weeks: p.weeks.map(w => ({ days: w.days.map(copyDay) })) });
export default function Programs() {
  useData(); const m = main(), list = Object.values(S.programs).sort((a, b) => +(b.id === m.active) - +(a.id === m.active) || a.name.localeCompare(b.name));
  const add = async () => { const n = await askText('Name this program', '', 'Create', 'Off-season block 1'); if (!n) return; const p: Program = { id: uid(), name: n, created: Date.now(), weeks: [{ days: [{ id: uid(), name: 'Day A', items: [] }] }] }; save('programs', p); if (!m.active) setMain({ active: p.id }); router.push(`/program/${p.id}`); };
  return <Page tab title="Programs"><View style={{ height: 8 }} />
    {list.map((p, i) => <Row key={p.id} first={!i} t={p.name} sub={`${p.weeks.length} ${p.weeks.length === 1 ? 'week' : 'weeks'}, ${p.weeks[0].days.length} ${p.weeks[0].days.length === 1 ? 'day' : 'days'} a week`} right={p.id === m.active ? <T b c={C.work}>Current</T> : undefined} onPress={() => router.push(`/program/${p.id}`)} />)}
    {!list.length && <T c={C.dim} style={{ marginBottom: 14 }}>{status.email || Platform.OS !== 'web' ? 'A program holds your weeks and days, so Train always knows what’s next.' : 'Sign in to see the programs and workouts from your phone.'}</T>}
    {Platform.OS === 'web' && !status.email && <Btn kind="go" t="Sign in" onPress={() => router.push('/settings')} />}
    <Btn style={{ marginTop: 14 }} t="New program" onPress={add} /></Page>;
}
