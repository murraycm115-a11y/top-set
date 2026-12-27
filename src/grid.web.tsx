import { router, Stack } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type KeyboardEvent as KE } from 'react';
import { ScrollView } from 'react-native';
import { copyDay, KIND_NAME, labels, uid, type Plan, type Program } from '@/lib/logic';
import { cellText, fillGap, readCell, rowsOf, type Row, type View } from '@/lib/plan';
import { allEx, done, drop, ex, index, main, newExercise, S, save, setMain, status } from '@/lib/store';
import { itemName, move, plainPlan, remove, setRest } from '@/lib/workout';
import { pickKind } from '@/app/pick';
import { makeCopy } from '@/app/(tabs)/programs';
import { askText, choose, confirm } from '@/ui';

const CSS = `
.g{max-width:1500px;margin:0 auto;padding:8px 32px 120px;color:#f3f6f4;font:500 16px/1.35 Archivo_500Medium,sans-serif;font-variant-numeric:tabular-nums}
.g button{font:700 15px Archivo_700Bold,sans-serif;color:#f3f6f4;background:#1f2421;border:0;border-radius:20px;min-height:40px;padding:0 16px;cursor:pointer}
.g button:hover{background:#2c332f}.g button:disabled{opacity:.35;cursor:default}
.g button.go{background:#2fdc6a;color:#04120a}.g button.go:hover{background:#22ad52}
.g button.on{background:#f3f6f4;color:#000}
.g .ic{padding:0;width:32px;min-height:32px;border-radius:16px;background:transparent;color:#9ca5a0;font-size:17px;line-height:1}
.g .ic:hover{background:#1f2421;color:#f3f6f4}
.g :focus-visible{outline:2px solid #f3f6f4;outline-offset:1px}
.g .top{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.g .title{font:800 52px/1 SofiaSansExtraCondensed_800ExtraBold,sans-serif;flex:1;min-width:280px}
.g input{font:inherit;color:inherit;background:transparent;border:1px solid transparent;border-radius:8px;padding:6px 8px;width:100%;box-sizing:border-box}
.g input:hover{border-color:#262a28}.g input:focus{border-color:#2fdc6a;outline:none;background:#0b0e0c}
.g input::placeholder{color:#9ca5a0;opacity:1}
.g .bar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;position:sticky;top:0;background:#000;z-index:5;padding:12px 0}
.g .sp{flex:1}.g .dim{color:#9ca5a0}
.g .day{margin-top:26px}.g .dh{display:flex;align-items:center;gap:6px}.g .dh input{font:700 21px Archivo_700Bold,sans-serif;max-width:360px;margin-left:-8px}
.g .wrap{overflow-x:auto}
.g table{border-collapse:collapse;width:100%}
.g th{font:700 14px Archivo_700Bold,sans-serif;color:#9ca5a0;text-align:left;padding:6px 8px;white-space:nowrap}
.g td{border-top:1px solid #262a28;padding:3px 4px;vertical-align:middle}.g tr.ss td{border-top-color:transparent}
.g .l{width:34px;color:#9ca5a0;font:700 14px Archivo_700Bold,sans-serif;padding-left:0}
.g .n{min-width:230px;position:sticky;left:0;background:#000;font:700 16px Archivo_700Bold,sans-serif}
.g .n span{cursor:pointer}.g .n span:hover{text-decoration:underline}
.g .c{min-width:112px}.g .c input{text-align:center;padding:8px 4px}.g .c input[aria-invalid=true]{border-color:#ff8577}
.g .a{width:176px;white-space:nowrap;text-align:right}
.g .err{color:#ff8577;min-height:22px;margin-top:4px}
.g .add{position:relative;max-width:420px;margin-top:6px}.g .add input{border-color:#262a28}
.g .list{position:absolute;z-index:9;left:0;right:0;top:100%;margin-top:4px;background:#141715;border:1px solid #3a413d;border-radius:12px;max-height:320px;overflow:auto}
.g .list button{display:flex;justify-content:space-between;gap:12px;width:100%;text-align:left;background:transparent;border-radius:0;min-height:42px;align-items:center}
.g .list button.hi,.g .list button:hover{background:#262a28}.g .list small{font:500 14px Archivo_500Medium,sans-serif;color:#9ca5a0}
`;
const VIEWS: [View, string][] = [['reps', 'Sets × reps'], ['rest', 'Rest'], ['rir', 'Reps in reserve']];

export function Grid({ p }: { p: Program }) {
  const [view, setView] = useState<View>('reps'), past = useRef<string[]>([]), future = useRef<string[]>([]), [, tick] = useState(0), active = main().active === p.id;
  const put = (f: (c: Program) => void) => { const now = JSON.stringify(S.programs[p.id]); past.current = [...past.current.slice(-99), now]; future.current = []; const c: Program = JSON.parse(now); f(c); save('programs', c); };
  const step = (from: typeof past, to: typeof past) => { const x = from.current.pop(); if (!x) return; to.current.push(JSON.stringify(S.programs[p.id])); save('programs', JSON.parse(x)); tick(n => n + 1); };
  const undo = () => step(past, future), redo = () => step(future, past), keys = useRef({ undo, redo }); keys.current = { undo, redo };
  useEffect(() => { const k = (e: KeyboardEvent) => { if (!(e.ctrlKey || e.metaKey) || (e.target as HTMLElement).tagName === 'INPUT') return; const z = e.key.toLowerCase(); if (z === 'z') { e.preventDefault(); e.shiftKey ? keys.current.redo() : keys.current.undo(); } if (z === 'y') { e.preventDefault(); keys.current.redo(); } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  const more = async () => {
    const v = await choose(p.name, [{ t: 'Edit note', v: 'note' }, { t: 'Duplicate program', v: 'copy' }, ...(p.weeks.length > 1 ? [{ t: `Delete week ${p.weeks.length}`, v: 'week', bad: true }] : []), { t: 'Delete program', v: 'del', bad: true }]);
    if (v === 'note') { const n = await askText('Program note', p.note, 'Save', '', true); if (n != null) put(c => { c.note = n || undefined; }); }
    if (v === 'copy') { const c = makeCopy(p, p.name + ' copy'); save('programs', c); router.replace(`/program/${c.id}`); }
    if (v === 'week') put(c => { c.weeks.pop(); });
    if (v === 'del' && await confirm(`Delete ${p.name}?`, 'Delete program', 'Your logged workouts stay.')) { router.replace('/programs'); drop('programs', p.id); if (active) setMain({ active: undefined }); }
  };
  return <ScrollView style={{ backgroundColor: '#000' }}><Stack.Screen options={{ title: 'Program' }} /><style>{CSS}</style><div className="g">
    <div className="top"><Text className="title" label="Program name" v={p.name} on={n => put(c => { c.name = n; })} />
      {active ? <span className="dim">Current program</span> : <button className="go" onClick={() => setMain({ active: p.id, start: { ...main().start, [p.id]: { week: 0, day: 0, at: Date.now() } } })}>Use this program</button>}
      <button onClick={() => router.navigate('/programs')}>All programs</button><button onClick={more}>More</button></div>
    {!!p.note && <p className="dim" style={{ margin: '6px 0' }}>{p.note}</p>}
    <div className="bar">{VIEWS.map(([v, t]) => <button key={v} className={view === v ? 'on' : ''} aria-pressed={view === v} onClick={() => setView(v)}>{t}</button>)}
      <span className="sp" /><span className="dim" role="status">{!status.email ? 'Not signed in. Saved on this computer only.' : status.sync === 'Synced' ? 'Saved and synced' : status.sync || 'Saved'}</span>
      <button onClick={undo} disabled={!past.current.length}>Undo</button><button onClick={redo} disabled={!future.current.length}>Redo</button>
      <button onClick={() => put(c => { c.weeks.push({ days: c.weeks[c.weeks.length - 1].days.map(copyDay) }); })}>Add week</button></div>
    {p.weeks[0].days.map((_, d) => <DayGrid key={d} p={p} d={d} view={view} put={put} />)}
    <button style={{ marginTop: 28 }} onClick={() => put(c => c.weeks.forEach(w => w.days.push({ id: uid(), name: `Day ${String.fromCharCode(65 + w.days.length % 26)}`, items: [] })))}>Add a day</button>
  </div></ScrollView>;
}

/** A name that saves when you leave it, and goes back if you clear it. */
function Text({ v, on, label, className }: { v: string; on: (s: string) => void; label: string; className?: string }) {
  const [s, set] = useState<string | null>(null);
  return <input className={className} aria-label={label} value={s ?? v} onChange={e => set(e.target.value)} onBlur={() => { const n = s?.trim(); set(null); if (n && n !== v) on(n); }} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') set(null); }} />;
}

function DayGrid({ p, d, view, put }: { p: Program; d: number; view: View; put: (f: (c: Program) => void) => void }) {
  const rows = rowsOf(p, d), [err, setErr] = useState(''), box = useRef<HTMLDivElement>(null), name = p.weeks.find(w => w.days[d])?.days[d].name ?? '';
  const first = (r: Row) => { const w = r.at.findIndex(x => x != null); return p.weeks[w].days[d].items[r.at[w]!]; }, lab = labels(rows.map(first));
  /** The same change in every week that has this row. */
  const each = (r: Row, f: (items: Plan[], i: number) => void) => put(c => c.weeks.forEach((w, k) => { const i = r.at[k]; if (i != null && w.days[d]) f(w.days[d].items, i); }));
  const go = (r: number, w: number) => { const x = box.current?.querySelector<HTMLInputElement>(`[data-c="${r}-${w}"]`); if (x) { x.focus(); x.select(); } return !!x; };
  const commit = (r: number, w: number, t: string): boolean => {
    const row = rows[r], i = row.at[w], base = i != null ? p.weeks[w].days[d].items[i] : first(row), e = ex(row.ex);
    if (i == null && !t.trim()) return true;
    if (view === 'reps' && i != null && !t.trim()) { put(c => remove(c.weeks[w].days[d].items, i)); setErr(''); return true; }
    const x = readCell(view, e, base, t); if (typeof x === 'string') { setErr(x); return false; } setErr('');
    put(c => { const k = i ?? fillGap(c, d, rows, r, w, base), a = c.weeks[w].days[d]?.items; if (!a || k < 0) return; if (view === 'rest') setRest(a, k, x.rest!); else a[k] = { ...a[k], ...x }; }); return true;
  };
  const menu = async () => {
    const v = await choose(name, [...(d ? [{ t: 'Move this day earlier', v: 'up' }] : []), ...(d < p.weeks[0].days.length - 1 ? [{ t: 'Move this day later', v: 'down' }] : []), { t: 'Duplicate this day', v: 'copy' }, ...(p.weeks[0].days.length > 1 ? [{ t: 'Delete this day', v: 'del', bad: true }] : [])]);
    const swap = (a: number, b: number) => put(c => c.weeks.forEach(w => { if (w.days[a] && w.days[b]) [w.days[a], w.days[b]] = [w.days[b], w.days[a]]; }));
    if (v === 'up') swap(d - 1, d); if (v === 'down') swap(d, d + 1); if (v === 'copy') put(c => c.weeks.forEach(w => { if (w.days[d]) w.days.splice(d + 1, 0, { ...copyDay(w.days[d]), name: name + ' copy' }); })); if (v === 'del') put(c => c.weeks.forEach(w => w.days.splice(d, 1)));
  };
  return <section className="day" ref={box} aria-label={name}>
    <div className="dh"><Text label="Day name" v={name} on={n => put(c => c.weeks.forEach(w => { if (w.days[d]) w.days[d].name = n; }))} /><button className="ic" aria-label={'Options for ' + name} title="Day options" onClick={menu}>•••</button></div>
    {!!rows.length && <div className="wrap"><table><thead><tr><th className="l" /><th className="n">Exercise</th>{p.weeks.map((_, w) => <th key={w} className="c" style={{ textAlign: 'center' }}>Week {w + 1}</th>)}<th className="a" /></tr></thead>
      <tbody>{rows.map((r, k) => { const it = first(r), nm = itemName(it), e = ex(r.ex); return <tr key={r.key} className={it.ss ? 'ss' : ''}>
        <td className="l">{lab[k]}</td>
        <td className="n">{r.int && r.ex === 'intervals' ? nm : <span role="link" tabIndex={-1} title="See history and settings" onClick={() => router.push(`/exercise/${e.id}`)}>{nm}</span>}{!!it.note && <div className="dim" style={{ font: '500 14px Archivo_500Medium' }}>{it.note}</div>}</td>
        {p.weeks.map((w, j) => { const i = r.at[j], x = i != null ? w.days[d].items[i] : null, off = (view !== 'reps' && r.int) || (view === 'rir' && e.kind !== 'lift'); return <td key={j} className="c">{off ? null : <Cell id={`${k}-${j}`} label={`${nm}, week ${j + 1}`} v={x ? cellText(view, e, x) : ''} on={t => commit(k, j, t)} onDrop={() => setErr('')} move={(a, b) => go(k + a, j + b)} />}</td>; })}
        <td className="a">{p.weeks.length > 1 && <button className="ic" title={`Copy week 1’s ${view === 'reps' ? 'sets and reps' : view === 'rest' ? 'rest' : 'reps in reserve'} to every week`} aria-label={`Copy ${nm} from week 1 to every week`} disabled={r.at[0] == null} onClick={() => put(c => { const src = c.weeks[0].days[d].items[r.at[0]!]; c.weeks.forEach((w, j) => { if (!j || !w.days[d]) return; const i = r.at[j] ?? fillGap(c, d, rows, k, j, src); const a = w.days[d].items; if (view === 'rest') setRest(a, i, src.rest); else a[i] = { ...a[i], ...(view === 'rir' ? { rir: src.rir } : { sets: src.sets, lo: src.lo, hi: src.hi, int: src.int && { ...src.int } }) }; }); })}>⇥</button>}
          {k > 0 && <button className="ic" title={it.ss ? 'Separate from the exercise above' : 'Superset with the exercise above'} aria-label={(it.ss ? 'Separate ' : 'Superset ') + nm + (it.ss ? ' from the exercise above' : ' with the exercise above')} aria-pressed={!!it.ss} style={it.ss ? { color: '#2fdc6a' } : undefined} onClick={() => { const on = !it.ss; each(r, (a, i) => { if (!i) return; if (on) { a[i].ss = true; setRest(a, i, a[i - 1].rest || a[i].rest); } else delete a[i].ss; }); }}>&</button>}
          <button className="ic" title="Move up" aria-label={'Move up ' + nm} disabled={!k} onClick={() => each(r, (a, i) => move(a, i, -1))}>↑</button><button className="ic" title="Move down" aria-label={'Move down ' + nm} disabled={k === rows.length - 1} onClick={() => each(r, (a, i) => move(a, i, 1))}>↓</button>
          <button className="ic" title="Remove from every week" aria-label={'Remove ' + nm} onClick={() => each(r, (a, i) => remove(a, i))}>✕</button></td></tr>; })}</tbody></table></div>}
    {!!err && <div className="err" role="alert">{err}</div>}
    <Add onPick={id => { const x: Plan = id === 'intervals' ? { id: '', ex: 'intervals', sets: 1, lo: 0, hi: 0, rest: 0, int: { work: 30, rest: 90, rounds: 5 } } : plainPlan(id); put(c => c.weeks.forEach(w => w.days[d]?.items.push({ ...x, id: uid(), int: x.int && { ...x.int } }))); setTimeout(() => go(rows.length, 0), 60); }} />
  </section>;
}

function Cell({ id, v, on, label, move: mv, onDrop }: { id: string; v: string; on: (t: string) => boolean; label: string; move: (row: number, col: number) => boolean; onDrop: () => void }) {
  const [s, set] = useState<string | null>(null), [bad, setBad] = useState(false), cur = useRef<string | null>(null), put = (x: string | null) => { cur.current = x; set(x); };
  const save = () => { const t = cur.current; if (t == null || t === v) { put(null); setBad(false); return true; } const ok = on(t); setBad(!ok); if (ok) put(null); return ok; };
  const key = (e: KE<HTMLInputElement>) => {
    const el = e.currentTarget, whole = el.selectionStart === 0 && el.selectionEnd === el.value.length;
    if (e.key === 'Escape') { put(null); setBad(false); onDrop(); }
    else if (e.key === 'Enter' || e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (save()) mv(e.key === 'ArrowUp' || (e.key === 'Enter' && e.shiftKey) ? -1 : 1, 0); }
    else if (e.key === 'ArrowRight' && whole) { e.preventDefault(); if (save()) mv(0, 1); } else if (e.key === 'ArrowLeft' && whole) { e.preventDefault(); if (save()) mv(0, -1); }
  };
  return <input data-c={id} aria-label={label} aria-invalid={bad} value={s ?? v} placeholder="–" onFocus={e => e.currentTarget.select()} onChange={e => { put(e.target.value); setBad(false); }} onBlur={save} onKeyDown={key} spellCheck={false} autoComplete="off" />;
}

/** The exact name first, then names that start with what was typed, then the rest by how recently they were done. */
const rank = (name: string, q: string) => { const n = name.toLowerCase(), t = q.trim().toLowerCase(); return !t ? 0 : n === t ? 0 : n.startsWith(t) ? 1 : 2; };

function Add({ onPick }: { onPick: (id: string) => void }) {
  const [q, set] = useState(''), [open, setOpen] = useState(false), [hi, setHi] = useState(0);
  const all = useMemo(() => { if (!open) return []; const ix = index(); return allEx().map(e => ({ e, at: ix.get(e.id)?.[0].at ?? 0 })).sort((a, b) => b.at - a.at || a.e.name.localeCompare(b.e.name)); }, [open, done().length]);
  const words = q.toLowerCase().split(/\s+/).filter(Boolean), hits = all.filter(x => words.every(w => `${x.e.name} ${x.e.group ?? ''} ${KIND_NAME[x.e.kind]}`.toLowerCase().includes(w))).map((x, i) => ({ x, i, r: rank(x.e.name, q) })).sort((a, b) => a.r - b.r || a.i - b.i).map(y => y.x).slice(0, 30);
  const opts: { id: string; t: string; sub: string }[] = [...hits.map(x => ({ id: x.e.id, t: x.e.name, sub: KIND_NAME[x.e.kind] })), ...(!q || 'interval timer'.includes(q.toLowerCase()) ? [{ id: 'intervals', t: 'Interval timer', sub: 'Work and rest' }] : []), ...(q.trim() && !hits.some(x => x.e.name.toLowerCase() === q.trim().toLowerCase()) ? [{ id: '+', t: `Create “${q.trim()}”`, sub: 'New exercise' }] : [])];
  const take = async (o?: { id: string }) => { if (!o) return; const name = q; set(''); setOpen(false); setHi(0); if (o.id === '+') { const k = await pickKind(); if (k) onPick(newExercise(name, k).id); } else onPick(o.id); };
  return <div className="add"><input role="combobox" aria-expanded={open} aria-label="Add an exercise" placeholder="Add an exercise" value={q} autoComplete="off" onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)} onChange={e => { set(e.target.value); setHi(0); setOpen(true); }}
    onKeyDown={e => { if (e.key === 'ArrowDown') { e.preventDefault(); setHi(h => Math.min(h + 1, opts.length - 1)); } if (e.key === 'ArrowUp') { e.preventDefault(); setHi(h => Math.max(h - 1, 0)); } if (e.key === 'Enter') { e.preventDefault(); take(opts[hi]); } if (e.key === 'Escape') { set(''); e.currentTarget.blur(); } }} />
    {open && !!opts.length && <div className="list" role="listbox">{opts.map((o, i) => <button key={o.id} role="option" aria-selected={i === hi} tabIndex={-1} className={i === hi ? 'hi' : ''} ref={el => { if (i === hi) el?.scrollIntoView({ block: 'nearest' }); }} onMouseDown={e => e.preventDefault()} onClick={() => take(o)}>{o.t}<small>{o.sub}</small></button>)}</div>}</div>;
}
