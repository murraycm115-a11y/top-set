import { useEffect, useRef, useState, type ReactNode } from 'react';
import { InputAccessoryView, Keyboard, Modal, Platform, Pressable, ScrollView, Text, TextInput, View, type StyleProp, type TextInputProps, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

export const C = { bg: '#000', card: '#141715', press: '#1f2421', line: '#262a28', edge: '#5b645f', text: '#f3f6f4', dim: '#9ca5a0', work: '#2fdc6a', workDeep: '#22ad52', rest: '#5fabff', restDeep: '#418bdf', ink: '#04120a', bad: '#ff8577' };
const F = { r: 'Archivo_500Medium', b: 'Archivo_700Bold', n: 'SofiaSansExtraCondensed_800ExtraBold' };
export const WIDE = 720;
/** In a browser the tabs float over the top of the page; on iPhone and iPad they are part of the safe area. */
export const TABS_TOP = Platform.OS === 'web' ? 64 : 0;

/** Text. big: condensed numerals and titles. */
export function T({ s = 16, b, big, c = C.text, style, ...p }: TextProps & { s?: number; b?: boolean; big?: boolean; c?: string }) {
  return <Text maxFontSizeMultiplier={big ? 1.1 : 1.5} {...p} style={[{ fontFamily: big ? F.n : b ? F.b : F.r, fontSize: s, lineHeight: Math.round(s * (big ? 1 : 1.35)), color: c, fontVariant: ['tabular-nums'] }, style]} />;
}
const P = { check: 'M4 12.5l5.5 5.5L20 7', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', back: 'M19 5v14L8 12zM5 5v14', skip: 'M5 5v14l11-7zM19 5v14', right: 'M9 5l7 7-7 7', left: 'M15 5l-7 7 7 7', more: 'M5 12h.01M12 12h.01M19 12h.01', gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5', x: 'M6 6l12 12M18 6L6 18', search: 'M11 18a7 7 0 100-14 7 7 0 000 14zM16 16l4.5 4.5', pin: 'M12 21s7-6.2 7-11.5a7 7 0 10-14 0C5 14.8 12 21 12 21zM12 12a2.5 2.5 0 100-5 2.5 2.5 0 000 5z', link: 'M9 15l6-6M10 6l1.5-1.5a4.5 4.5 0 016.4 6.4L16 13M8 11l-1.9 2.1a4.5 4.5 0 006.4 6.4L14 18' };
export const Ic = ({ n, s = 22, c = C.text, w = 2.4 }: { n: keyof typeof P; s?: number; c?: string; w?: number }) => <Svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={n === 'more' ? 3.4 : w} strokeLinecap="round" strokeLinejoin="round"><Path d={P[n]} /></Svg>;

type PressP = { onPress?: () => void; label?: string; disabled?: boolean; style?: StyleProp<ViewStyle>; children: ReactNode; selected?: boolean };
export const Tap = ({ onPress, label, disabled, style, children, selected }: PressP) => <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled, selected }} disabled={disabled} onPress={onPress} style={({ pressed }) => [style, pressed && { opacity: .6 }, disabled && { opacity: .35 }]}>{children}</Pressable>;
export const Btn = ({ t, onPress, kind = 'plain', style, disabled }: { t: string; onPress?: () => void; kind?: 'go' | 'plain' | 'bad'; style?: StyleProp<ViewStyle>; disabled?: boolean }) =>
  <Tap onPress={onPress} disabled={disabled} style={[{ minHeight: kind === 'go' ? 58 : 48, borderRadius: 29, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: kind === 'go' ? C.work : C.press }, style]}><T b s={kind === 'go' ? 19 : 16} c={kind === 'go' ? C.ink : kind === 'bad' ? C.bad : C.text}>{t}</T></Tap>;
export const IcBtn = ({ n, label, onPress, c, s = 48, bg = C.press, disabled }: { n: keyof typeof P; label: string; onPress?: () => void; c?: string; s?: number; bg?: string; disabled?: boolean }) => <Tap label={label} onPress={onPress} disabled={disabled} style={{ width: s, height: s, borderRadius: s / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}><Ic n={n} c={c} /></Tap>;
export const Chip = ({ t, on, onPress }: { t: string; on?: boolean; onPress?: () => void }) => <Tap selected={on} onPress={onPress} style={{ minHeight: 44, paddingHorizontal: 16, borderRadius: 22, justifyContent: 'center', backgroundColor: on ? C.text : C.press }}><T b s={15} c={on ? C.bg : C.text}>{t}</T></Tap>;
export const Row = ({ t, sub, right, onPress, children, first }: { t: string; sub?: string; right?: ReactNode; onPress?: () => void; children?: ReactNode; first?: boolean }) => {
  const body = <><View style={{ flex: 1, gap: 1 }}><T b s={17}>{t}</T>{!!sub && <T s={14} c={C.dim}>{sub}</T>}{children}</View>{typeof right === 'string' ? <T s={15} c={C.dim} style={{ flexShrink: 0 }}>{right}</T> : right}</>;
  const st: ViewStyle = { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingVertical: 10, borderTopWidth: first ? 0 : 1, borderColor: C.line };
  return onPress ? <Tap onPress={onPress} style={st}>{body}</Tap> : <View style={st}>{body}</View>;
};
export const H = ({ t, right }: { t: string; right?: ReactNode }) => <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44, marginTop: 24 }}><T b s={20} accessibilityRole="header">{t}</T>{right}</View>;

/** A scrolling page. top: tab pages draw their own title; pushed pages get the phone's header. */
export function Page({ title, right, children, foot, tab }: { title?: string; right?: ReactNode; children: ReactNode; foot?: ReactNode; tab?: boolean }) {
  const i = useSafeAreaInsets();
  return <View style={{ flex: 1, backgroundColor: C.bg }}>
    <ScrollView automaticallyAdjustKeyboardInsets keyboardDismissMode="interactive" keyboardShouldPersistTaps="handled" contentInsetAdjustmentBehavior="never" contentContainerStyle={{ paddingTop: tab ? i.top + 12 + TABS_TOP : 12, paddingBottom: foot ? 20 : 40 + i.bottom, paddingLeft: i.left + 20, paddingRight: i.right + 20, width: '100%', maxWidth: WIDE, alignSelf: 'center' }}>
      {!!title && <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48 }}><T big s={44} accessibilityRole="header" style={{ flexShrink: 1 }}>{title}</T>{right}</View>}
      {children}
    </ScrollView>
    {foot && <View style={{ borderTopWidth: 1, borderColor: C.line, paddingTop: 12, paddingBottom: i.bottom + 12, paddingLeft: i.left + 20, paddingRight: i.right + 20, backgroundColor: C.bg }}><View style={{ width: '100%', maxWidth: WIDE - 40, alignSelf: 'center', gap: 8 }}>{foot}</View></View>}
  </View>;
}

/* ---------- typing ---------- */
const BAR = 'done-bar';
export const inputStyle: TextStyle = { fontFamily: F.r, fontSize: 17, color: C.text, minHeight: 48, borderWidth: 1, borderColor: C.edge, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10 };
export const Input = (p: TextInputProps) => <TextInput placeholderTextColor={C.dim} selectionColor={C.work} keyboardAppearance="dark" {...p} style={[inputStyle, p.style]} />;
/** The number keypad has no Done key, so one is added above it. */
export const DoneBar = () => Platform.OS === 'ios' ? <InputAccessoryView nativeID={BAR} backgroundColor={C.card}><View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}><Tap onPress={() => Keyboard.dismiss()} style={{ paddingHorizontal: 22, height: 46, justifyContent: 'center' }}><T b s={17} c={C.work}>Done</T></Tap></View></InputAccessoryView> : null;
/** A number that saves when you leave it. */
export function Num({ v, on, label, parse, show, style, placeholder = '0' }: { v: number | null | undefined; on: (n: number | null) => void; label: string; parse: (s: string) => number | null; show?: (n: number) => string; style?: StyleProp<TextStyle>; placeholder?: string }) {
  const txt = v == null ? '' : show ? show(v) : String(v), [s, set] = useState<string | null>(null), cur = useRef<string | null>(null);
  const push = (x: string | null) => { cur.current = x; set(x); };
  const commit = () => { const x = cur.current; if (x != null) { const n = x.trim() === '' ? null : parse(x); push(null); if (x.trim() === '' || n != null) { if (n !== (v ?? null)) on(n); } } };
  const last = useRef(commit); last.current = commit; useEffect(() => () => last.current(), []);
  return <TextInput accessibilityLabel={label} value={s ?? txt} onChangeText={push} onBlur={commit} onSubmitEditing={commit} keyboardType={show ? 'numbers-and-punctuation' : 'decimal-pad'} inputAccessoryViewID={BAR} selectTextOnFocus keyboardAppearance="dark" selectionColor={C.work} placeholder={placeholder} placeholderTextColor={C.dim} maxFontSizeMultiplier={1.1}
    style={[{ fontFamily: F.n, fontSize: 28, color: C.text, textAlign: 'center', minHeight: 46, borderWidth: 1, borderColor: C.line, borderRadius: 10, padding: 0 }, style]} />;
}
export function Step({ v, on, by = 1, min = 0, max = 9999, label, show }: { v: number; on: (n: number) => void; by?: number; min?: number; max?: number; label: string; show?: (n: number) => string }) {
  const cur = useRef(v); cur.current = v; const t = useRef<any>(null), held = useRef(false);
  const bump = (d: number) => { const n = Math.min(max, Math.max(min, cur.current + d * by)); if (n !== cur.current) { cur.current = n; on(n); } };
  const hold = (d: number) => { held.current = true; let w = 140; const go = () => { bump(d); w = Math.max(45, w - 6); t.current = setTimeout(go, w); }; go(); }, stop = () => clearTimeout(t.current);
  useEffect(() => stop, []);
  const B = (d: number) => <Pressable accessibilityRole="button" accessibilityLabel={(d < 0 ? 'Less ' : 'More ') + label} disabled={d < 0 ? v <= min : v >= max} onPressIn={() => { held.current = false; }} onPress={() => { if (!held.current) bump(d); }} delayLongPress={350} onLongPress={() => hold(d)} onPressOut={stop} style={({ pressed }) => ({ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? C.edge : C.press, opacity: (d < 0 ? v <= min : v >= max) ? .35 : 1 })}><Ic n={d < 0 ? 'minus' : 'plus'} /></Pressable>;
  return <View style={{ flexDirection: 'row', alignItems: 'center' }}>{B(-1)}<T big s={32} style={{ minWidth: 80, textAlign: 'center' }}>{show ? show(v) : v}</T>{B(1)}</View>;
}
export const StepRow = (p: Parameters<typeof Step>[0] & { t: string; first?: boolean }) => <Row t={p.t} first={p.first} right={<Step {...p} />} />;

/* ---------- questions: one sheet at a time, from anywhere ---------- */
export type Opt<V> = { t: string; sub?: string; v: V; bad?: boolean; on?: boolean };
type Ask = { title: string; sub?: string; opts?: Opt<any>[]; text?: { v: string; ok: string; ph?: string; lines?: boolean }; res: (v: any) => void };
let show: ((a: Ask) => void) | null = null;
export const choose = <V,>(title: string, opts: Opt<V>[], sub?: string): Promise<V | null> => new Promise(res => show?.({ title, sub, opts, res }));
export const askText = (title: string, v = '', ok = 'Save', ph?: string, lines?: boolean): Promise<string | null> => new Promise(res => show?.({ title, text: { v, ok, ph, lines }, res }));
export const confirm = async (title: string, yes: string, sub?: string) => (await choose(title, [{ t: yes, v: true, bad: true }], sub)) === true;
export const tell = (title: string, sub?: string) => choose(title, [{ t: 'OK', v: true }], sub);
export function Sheets() {
  const [a, set] = useState<Ask | null>(null), [v, setV] = useState(''); const i = useSafeAreaInsets(), wait = useRef<Ask[]>([]), open = useRef(false);
  const put = (x: Ask) => { open.current = true; setV(x.text?.v ?? ''); set(x); };
  show = x => { if (open.current) wait.current.push(x); else put(x); };
  const close = (r: any) => { const x = a; open.current = false; set(null); setTimeout(() => { x?.res(r); setTimeout(() => { const n = wait.current.shift(); if (n && !open.current) put(n); }, 0); }, Platform.OS === 'ios' ? 320 : 0); };
  return <Sheet open={!!a} onClose={() => close(null)}>{a && <>
    <T b s={20} accessibilityRole="header">{a.title}</T>{!!a.sub && <T s={15} c={C.dim} style={{ marginTop: 4 }}>{a.sub}</T>}
    {a.text ? <View style={{ gap: 12, marginTop: 14, paddingBottom: i.bottom ? 0 : 4 }}><Input autoFocus accessibilityLabel={a.title} value={v} onChangeText={setV} placeholder={a.text.ph} multiline={a.text.lines} returnKeyType={a.text.lines ? 'default' : 'done'} onSubmitEditing={a.text.lines ? undefined : () => v.trim() && close(v.trim())} style={a.text.lines && { minHeight: 110, textAlignVertical: 'top' }} /><Btn kind="go" t={a.text.ok} disabled={!a.text.lines && !v.trim()} onPress={() => close(v.trim())} /></View>
      : <View style={{ marginTop: 8 }}>{a.opts!.map((o, k) => <Tap key={k} selected={o.on} onPress={() => close(o.v)} style={{ minHeight: 56, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: k ? 1 : 0, borderColor: C.line }}><View style={{ flex: 1 }}><T b s={17} c={o.bad ? C.bad : C.text}>{o.t}</T>{!!o.sub && <T s={14} c={C.dim}>{o.sub}</T>}</View>{o.on && <Ic n="check" c={C.work} />}</Tap>)}</View>}
  </>}</Sheet>;
}
export function Sheet({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  const i = useSafeAreaInsets(), [kb, setKb] = useState(0);
  useEffect(() => { const a = Keyboard.addListener('keyboardWillShow', e => setKb(e.endCoordinates.height)), b = Keyboard.addListener('keyboardWillHide', () => setKb(0)); return () => { a.remove(); b.remove(); }; }, []);
  return <Modal visible={open} transparent animationType="slide" onRequestClose={onClose} supportedOrientations={['portrait', 'landscape']}>
    <View style={{ flex: 1, justifyContent: 'flex-end' }}>
      <Pressable accessibilityLabel="Close" onPress={onClose} style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(0,0,0,.6)' }} />
      <View style={{ backgroundColor: C.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, borderCurve: 'continuous', maxHeight: '88%', width: '100%', maxWidth: 560, alignSelf: 'center', marginBottom: kb }}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 22, paddingBottom: (kb ? 0 : i.bottom) + 18 }}>{children}</ScrollView>
      </View>
    </View>
    <DoneBar />
  </Modal>;
}
export const day = (t: number, y = false) => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...((y || new Date(t).getFullYear() !== new Date().getFullYear()) && { year: 'numeric' }) });
