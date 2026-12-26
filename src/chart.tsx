import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { C, day, T } from '@/ui';

export type Pt = { t: number; v: number; label: string };
/** One measure over time. Touch and slide to read any point. */
export function LineChart({ pts, unit, h = 200 }: { pts: Pt[]; unit: (v: number) => string; h?: number }) {
  const [w, setW] = useState(0), [sel, setSel] = useState<number | null>(null), top = 14, bot = 26, left = 4, right = 46;
  const lo0 = Math.min(...pts.map(p => p.v)), hi0 = Math.max(...pts.map(p => p.v)), raw = (hi0 - lo0 || hi0 || 1) / 3, mag = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map(x => x * mag).find(x => x >= raw)!;
  const lo = Math.max(0, Math.floor(lo0 / step) * step - (hi0 === lo0 ? step : 0)), hi = Math.max(lo + step, Math.ceil(hi0 / step) * step), t0 = pts[0].t, t1 = pts[pts.length - 1].t;
  const X = (t: number) => left + (t1 === t0 ? .5 : (t - t0) / (t1 - t0)) * (w - left - right), Y = (v: number) => top + (1 - (v - lo) / (hi - lo)) * (h - top - bot), ticks: number[] = []; for (let v = lo; v <= hi + step / 9; v += step) ticks.push(+v.toFixed(4));
  const near = (x: number) => { let b = 0; pts.forEach((p, i) => { if (Math.abs(X(p.t) - x) < Math.abs(X(pts[b].t) - x)) b = i; }); setSel(b); }, p = pts[sel != null && sel < pts.length ? sel : pts.length - 1];
  return <View accessible accessibilityRole="image" accessibilityLabel={`${pts.length} workouts, from ${unit(pts[0].v)} on ${day(t0, true)} to ${unit(pts[pts.length - 1].v)} on ${day(t1, true)}`}>
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10 }}><T big s={48}>{unit(p.v)}</T><T c={C.dim} style={{ flex: 1 }}>{p.label ? p.label + ', ' : ''}{day(p.t, true)}</T></View>
    <View onLayout={e => setW(e.nativeEvent.layout.width)} onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true} onResponderTerminationRequest={() => false} onResponderGrant={e => near(e.nativeEvent.locationX)} onResponderMove={e => near(e.nativeEvent.locationX)} style={{ height: h, touchAction: 'pan-y' } as any}>
      {w > 0 && <View pointerEvents="none"><Svg width={w} height={h}>
        {ticks.map(v => <Line key={v} x1={0} x2={w - right + 6} y1={Y(v)} y2={Y(v)} stroke={C.line} strokeWidth={1} />)}
        {sel != null && <Line x1={X(p.t)} x2={X(p.t)} y1={top} y2={h - bot} stroke={C.edge} strokeWidth={1} />}
        <Path d={pts.map((q, i) => `${i ? 'L' : 'M'}${X(q.t).toFixed(1)} ${Y(q.v).toFixed(1)}`).join('')} stroke={C.work} strokeWidth={2} fill="none" strokeLinejoin="round" />
        {pts.length <= 24 && pts.map((q, i) => <Circle key={i} cx={X(q.t)} cy={Y(q.v)} r={3} fill={C.work} />)}
        <Circle cx={X(p.t)} cy={Y(p.v)} r={6} fill={C.work} stroke={C.bg} strokeWidth={2} />
      </Svg>{ticks.map(v => <T key={v} s={13} c={C.dim} style={{ position: 'absolute', right: 0, top: Y(v) - 9 }}>{v}</T>)}<View style={{ position: 'absolute', bottom: 0, left: 0, right, flexDirection: 'row', justifyContent: 'space-between' }}><T s={13} c={C.dim}>{day(t0, true)}</T>{t1 !== t0 && <T s={13} c={C.dim}>{day(t1, true)}</T>}</View></View>}
    </View>
  </View>;
}
export function Bars({ rows, h = 120 }: { rows: { t: number; v: number }[]; h?: number }) {
  const [w, setW] = useState(0), hi = Math.max(1, ...rows.map(r => r.v)), g = w / rows.length;
  return <View accessible accessibilityRole="image" accessibilityLabel={rows.map(r => `Week of ${day(r.t)}, ${r.v}`).join('. ')} onLayout={e => setW(e.nativeEvent.layout.width)} style={{ height: h }}>{w > 0 && <><Svg width={w} height={h - 20}>{rows.map((r, i) => { const b = r.v / hi * (h - 44); return <Rect key={i} x={i * g + 2} width={Math.max(2, g - 4)} y={h - 20 - Math.max(b, 1)} height={Math.max(b, 1)} rx={3} fill={r.v ? C.work : C.line} />; })}</Svg>
    {rows.map((r, i) => <View key={i} pointerEvents="none" style={{ position: 'absolute', left: i * g, width: g, top: 0, bottom: 0 }}>{!!r.v && <T s={13} style={{ position: 'absolute', left: 0, right: 0, textAlign: 'center', top: h - 20 - r.v / hi * (h - 44) - 20 }}>{r.v}</T>}{(rows.length - 1 - i) % 3 === 0 && <T s={12} c={C.dim} numberOfLines={1} style={{ position: 'absolute', bottom: 0, left: i ? -20 : 0, right: -30, ...(i && { textAlign: 'center' as const, right: -20 }) }}>{day(r.t)}</T>}</View>)}</>}</View>;
}
