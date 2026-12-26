import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { bests, contacts, KIND_NAME, setText, weekStart, type Kind } from '@/lib/logic';
import { done, ex, index, useData } from '@/lib/store';
import { Bars } from '@/chart';
import { C, Chip, day, H, Input, Row, T, TABS_TOP, WIDE } from '@/ui';

export default function Progress() {
  useData(); const i = useSafeAreaInsets(), [q, set] = useState(''), [k, setK] = useState<Kind | ''>('');
  const all = [...index()].map(([id, a]) => ({ e: ex(id), a })).sort((x, y) => y.a[0].at - x.a[0].at), kinds = [...new Set(all.map(x => x.e.kind))], words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const rows = all.filter(x => (!k || x.e.kind === k) && words.every(w => x.e.name.toLowerCase().includes(w)));
  const wk0 = weekStart(Date.now()), weeks = Array.from({ length: 10 }, (_, n) => { const d = new Date(wk0); d.setDate(d.getDate() - 7 * (9 - n)); return { t: d.getTime(), v: 0 }; });
  for (const s of done()) { if (s.at < weeks[0].t) break; const w = weekStart(s.at), r = weeks.find(x => x.t === w); if (r) r.v += contacts(s, ex); }
  return <FlatList style={{ backgroundColor: C.bg }} data={rows} keyExtractor={x => x.e.id} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={{ paddingTop: i.top + 12 + TABS_TOP, paddingBottom: i.bottom + 40, paddingHorizontal: 20, width: '100%', maxWidth: WIDE, alignSelf: 'center' }}
    ListHeaderComponent={<View style={{ gap: 10, marginBottom: 8 }}><T big s={44} accessibilityRole="header">Progress</T>
      {!q && !k && weeks.some(w => w.v) && <View><H t="Foot contacts by week" /><Bars rows={weeks} /></View>}
      {!!all.length && <Input value={q} onChangeText={set} placeholder="Search your exercises" accessibilityLabel="Search your exercises" autoCorrect={false} clearButtonMode="while-editing" />}
      {kinds.length > 1 && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}><Chip t="All" on={!k} onPress={() => setK('')} />{kinds.map(x => <Chip key={x} t={KIND_NAME[x]} on={k === x} onPress={() => setK(x)} />)}</View>}</View>}
    ListEmptyComponent={<T c={C.dim} style={{ paddingVertical: 20 }}>{all.length ? 'No exercises match.' : 'Finish a workout and your graphs and records show up here.'}</T>}
    renderItem={({ item: { e, a } }) => { const b = bests(e.kind, a).top; return <Row t={e.name} sub={`${a.length} ${a.length === 1 ? 'workout' : 'workouts'}, last ${day(a[0].at)}`} right={b ? <T b s={16} style={{ flexShrink: 0 }}>{setText(e.kind, b.s)}</T> : undefined} onPress={() => router.push(`/exercise/${e.id}`)} />; }} />;
}
