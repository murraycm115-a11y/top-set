import { router } from 'expo-router';
import { useMemo } from 'react';
import { SectionList, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Session } from '@/lib/logic';
import { done, useData } from '@/lib/store';
import { itemName } from '@/lib/workout';
import { C, Row, T, TABS_TOP, WIDE } from '@/ui';

export default function History() {
  useData(); const i = useSafeAreaInsets(), list = done();
  const sections = useMemo(() => { const m = new Map<string, Session[]>(); for (const s of list) { const k = new Date(s.at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }); m.get(k)?.push(s) ?? m.set(k, [s]); } return [...m].map(([title, data]) => ({ title, data })); }, [list]);
  return <SectionList style={{ backgroundColor: C.bg }} sections={sections} keyExtractor={s => s.id} stickySectionHeadersEnabled={false} contentContainerStyle={{ paddingTop: i.top + 12 + TABS_TOP, paddingBottom: i.bottom + 40, paddingHorizontal: 20, width: '100%', maxWidth: WIDE, alignSelf: 'center' }}
    ListHeaderComponent={<T big s={44} accessibilityRole="header">History</T>} ListEmptyComponent={<T c={C.dim} style={{ paddingVertical: 20 }}>Finished workouts show up here.</T>}
    renderSectionHeader={({ section }) => <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', paddingTop: 24, paddingBottom: 6 }}><T b s={20} accessibilityRole="header">{section.title}</T><T c={C.dim}>{section.data.length} {section.data.length === 1 ? 'workout' : 'workouts'}</T></View>}
    renderItem={({ item: s, index }) => <Row first={!index} t={`${new Date(s.at).toLocaleDateString('en-US', { weekday: 'short' })} ${new Date(s.at).getDate()}${s.name === 'Workout' ? '' : ', ' + s.name}`} sub={s.items.slice(0, 4).map(itemName).join(', ') + (s.items.length > 4 ? ` and ${s.items.length - 4} more` : '')} right={s.gym} onPress={() => router.push(`/session/${s.id}`)} />} />;
}
