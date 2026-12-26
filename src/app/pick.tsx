import { router, Stack } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { FlatList, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KIND_HELP, KIND_NAME, type Kind } from '@/lib/logic';
import { allEx, index, newExercise, useData } from '@/lib/store';
import { Btn, C, choose, day, Input, Row, T, WIDE } from '@/ui';

let res: ((id: string | null) => void) | null = null, plain = false;
/** Opens the exercise list and waits for a choice. */
export const pickExercise = (noIntervals = false): Promise<string | null> => new Promise(r => { res?.(null); res = r; plain = noIntervals; router.push('/pick'); });
export const pickKind = (on?: Kind) => choose('What do you record?', (Object.keys(KIND_NAME) as Kind[]).map(k => ({ t: KIND_NAME[k], sub: KIND_HELP[k], v: k, on: k === on })));

export default function Pick() {
  useData(); const [q, set] = useState(''), i = useSafeAreaInsets();
  useEffect(() => () => { const r = res; res = null; setTimeout(() => r?.(null), 0); }, []);
  const choice = (id: string) => { const r = res; res = null; router.back(); setTimeout(() => r?.(id), 60); };
  const all = useMemo(() => { const ix = index(); return allEx().map(e => ({ e, at: ix.get(e.id)?.[0].at ?? 0 })).sort((a, b) => b.at - a.at || a.e.name.localeCompare(b.e.name)); }, []);
  const words = q.toLowerCase().split(/\s+/).filter(Boolean), rows = all.filter(x => words.every(w => `${x.e.name} ${x.e.group ?? ''} ${KIND_NAME[x.e.kind]}`.toLowerCase().includes(w)));
  return <View style={{ flex: 1, backgroundColor: C.bg }}><Stack.Screen options={{ title: 'Choose an exercise' }} />
    <FlatList data={rows} keyExtractor={x => x.e.id} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: i.bottom + 40, width: '100%', maxWidth: WIDE, alignSelf: 'center' }}
      ListHeaderComponent={<View style={{ gap: 8, paddingBottom: 8 }}><Input value={q} onChangeText={set} placeholder="Search by name, muscle or type" accessibilityLabel="Search exercises" autoCorrect={false} clearButtonMode="while-editing" />{!plain && !q && <Btn t="Add an interval timer" onPress={() => choice('intervals')} />}</View>}
      renderItem={({ item: { e, at } }) => <Row t={e.name} sub={[KIND_NAME[e.kind], e.group].filter(Boolean).join(', ')} right={at ? day(at) : undefined} onPress={() => choice(e.id)} />}
      ListFooterComponent={q.trim() ? <View style={{ gap: 10, paddingTop: 16 }}>{!rows.length && <T c={C.dim}>No exercise matches “{q.trim()}”.</T>}<Btn t={`Create “${q.trim()}”`} onPress={async () => { const k = await pickKind(); if (k) choice(newExercise(q, k).id); }} /></View> : undefined} />
  </View>;
}
