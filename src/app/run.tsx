import { useKeepAwake } from 'expo-keep-awake';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { mmss, total } from '@/lib/logic';
import { runBegan, runEnded } from '@/lib/live';
import { endRun, getRun, jump, pauseRun, startRun, useNow, useTimers, view, type Run } from '@/lib/timers';
import { Btn, C, Ic, T, Tap } from '@/ui';
import { Strip } from './(tabs)/timer';

const back = () => router.canGoBack() ? router.back() : router.replace('/timer');
const NAME = { ready: 'Get ready', work: 'Work', rest: 'Rest' };
export default function RunScreen() {
  useKeepAwake(); const { run } = useTimers(), i = useSafeAreaInsets(), { width, height } = useWindowDimensions(), old = useRef<Run | null>(run), ended = useRef(false); if (run) old.current = run;
  useNow(!!run && run.paused == null, 50); const r = run ?? old.current, v = run && view(run), pad = { paddingTop: i.top + 14, paddingBottom: i.bottom + 16, paddingLeft: i.left + 20, paddingRight: i.right + 20 };
  if (!r) return <View style={{ flex: 1, justifyContent: 'center', padding: 20, gap: 14 }}><T b s={20}>No timer is running</T><Btn t="Go to Timer" onPress={() => router.replace('/timer')} /></View>;
  if (!v) return ended.current ? <View style={{ flex: 1 }} /> : <View style={{ flex: 1, ...pad }}>
    <View style={{ flex: 1, justifyContent: 'center' }}><T big s={120}>Done</T><T s={19} c={C.dim}>{r.title}, {r.cfg.rounds} {r.cfg.rounds === 1 ? 'round' : 'rounds'}, {mmss(total(r.cfg))} total</T></View>
    <View style={{ gap: 10, width: '100%', maxWidth: 520, alignSelf: 'center' }}><Btn kind="go" t={r.from ? 'Back to workout' : 'Back to timers'} onPress={back} />{!r.from && <Btn t="Repeat" onPress={() => { startRun(r.cfg, r.title); runBegan(getRun()!.start); }} />}</View></View>;
  const { p, q } = v, paused = r.paused != null, sec = Math.ceil(v.left / 1000), txt = sec < 60 ? String(sec) : mmss(sec), n = q[v.i + 1], wide = width > height;
  const full = paused || p.t === 'ready' ? C.bg : p.t === 'work' ? C.work : C.rest, deep = paused || p.t === 'ready' ? C.card : p.t === 'work' ? C.workDeep : C.restDeep, on = paused && p.t !== 'ready' ? (p.t === 'work' ? C.work : C.rest) : full === C.bg ? C.text : C.ink;
  const em = [...txt].reduce((a, c) => a + (c === ':' ? .24 : .48), 0), size = Math.min((width - 40) / em, (height - i.top - i.bottom - (wide ? 190 : 330)) / .86, 640);
  return <View style={{ flex: 1, backgroundColor: full }}>
    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: `${100 - v.left / p.d / 10}%`, backgroundColor: deep }} />
    <Pressable accessibilityRole="button" accessibilityLabel={paused ? 'Resume' : 'Pause'} onPress={pauseRun} style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }} />
    <View pointerEvents="box-none" style={{ flex: 1, ...pad }}>
      <View pointerEvents="none" style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}><T big s={wide ? 48 : 68} c={on} accessibilityLiveRegion="polite">{paused ? 'Paused' : NAME[p.t]}</T><T big s={wide ? 32 : 40} c={on}>{p.n ? `${p.n} of ${r.cfg.rounds}` : ''}</T></View>
      <View pointerEvents="none" style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><T big s={size} c={on} accessibilityRole="timer" allowFontScaling={false} numberOfLines={1} style={{ lineHeight: size * .92 }}>{txt}</T></View>
      <T pointerEvents="none" b s={20} c={on} style={{ textAlign: 'center' }}>{paused ? 'Tap to resume' : n ? `Next: ${NAME[n.t].toLowerCase()} ${mmss(n.d)}` : 'Last one'}</T>
      <View pointerEvents="none" style={{ marginVertical: wide ? 10 : 18 }}><Strip c={r.cfg} now={v.i - 1} color={on} h={12} /></View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Ring c={on} label="Back" onPress={() => jump(-1)}><Ic n="back" c={on} s={26} /></Ring>
        <HoldEnd c={on} onEnd={() => { ended.current = true; endRun(); if (!r.from) runEnded(null, r.title); back(); }} />
        <Ring c={on} label="Skip" onPress={() => jump(1)}><Ic n="skip" c={on} s={26} /></Ring></View>
    </View>
  </View>;
}
const Ring = ({ c, label, onPress, children }: any) => <Tap label={label} onPress={onPress} style={{ width: 76, height: 56, borderRadius: 28, borderWidth: 2, borderColor: c, alignItems: 'center', justifyContent: 'center' }}>{children}</Tap>;
function HoldEnd({ c, onEnd }: { c: string; onEnd: () => void }) {
  const [a] = useState(() => new Animated.Value(0)), t = useRef<any>(null); useEffect(() => () => clearTimeout(t.current), []);
  const down = () => { Animated.timing(a, { toValue: 1, duration: 800, easing: Easing.linear, useNativeDriver: false }).start(); t.current = setTimeout(onEnd, 800); }, up = () => { clearTimeout(t.current); Animated.timing(a, { toValue: 0, duration: 150, useNativeDriver: false }).start(); };
  return <Pressable accessibilityRole="button" accessibilityLabel="End timer" accessibilityHint="Press and hold" accessibilityActions={[{ name: 'activate' }]} onAccessibilityAction={onEnd} onPressIn={down} onPressOut={up} style={{ height: 56, paddingHorizontal: 22, borderRadius: 28, borderWidth: 2, borderColor: c, justifyContent: 'center', overflow: 'hidden' }}><Animated.View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, backgroundColor: c, opacity: .3, width: a.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }} /><T b s={17} c={c}>Hold to end</T></Pressable>;
}
