import { bests, buildIndex, fillSets, group, isRecord, last, planText, restAfter, setText, uid, upNext, type Day, type Item, type Plan, type Session, type SetRow } from './logic';
import { done, ex, index, live, main, S, save, setMain } from './store';
import { begin, runEnded } from './live';
import { startRest, stopRest, type Run } from './timers';
import { total } from './logic';

export const plainPlan = (id: string): Plan => { const e = ex(id), l = last(index(), e.id); const reps = e.kind === 'time' ? 30 : l?.sets[0]?.r ?? (e.kind === 'lift' ? 8 : 5); return { id: uid(), ex: e.id, sets: e.kind === 'lift' ? 3 : 4, lo: reps, hi: reps, rest: 90 }; };
export function toItem(p: Plan, gym?: string): Item {
  const e = ex(p.ex); if (p.int) return { ...p, id: uid(), sets: [], done: false };
  return { ...p, id: uid(), ex: e.id, sets: fillSets(e, p, last(index(), e.id, gym), main().loads?.[e.id]) };
}
export function startSession(day: Day | null, from?: { programId: string; week: number; day: number }): Session {
  const on = live(); if (on) return on;
  const gym = main().gym, s: Session = { id: uid(), name: day?.name ?? 'Workout', at: Date.now(), end: null, gym, items: (day?.items ?? []).map(p => toItem(p, gym)), ...from };
  save('sessions', s); begin(s); return s;
}
export const patch = (s: Session, f: (c: Session) => void) => { const c: Session = JSON.parse(JSON.stringify(S.sessions[s.id] ?? s)); f(c); save('sessions', c); return c; };

/** Marks a set done, then starts the right rest, or none between superset partners. */
export function logSet(s: Session, i: number, q: number): boolean {
  const c = patch(s, x => { x.items[i].sets[q].at = Date.now(); });
  if (c.end) return false;
  const it = c.items[i], e = ex(it.ex), before = [...(index().get(e.id) ?? []).flatMap(x => x.sets), ...c.items.flatMap(o => ex(o.ex).id === e.id ? o.sets.filter(x => x.at && x !== it.sets[q]) : [])];
  const nx = upNext(c.items, i), r = restAfter(c.items, i, q);
  if (nx && r) { const n = c.items[nx[0]], ne = ex(n.ex); startRest(r, `Next: ${ne.name}${n.int ? ', intervals' : ', ' + setText(ne.kind, n.sets[nx[1]])}`); } else stopRest();
  return isRecord(e.kind, it.sets[q], before);
}
export const unlog = (s: Session, i: number, q: number) => patch(s, x => { delete x.items[i].sets[q].at; });
/** Changing a number carries down to the sets still to do that had the same number. */
export function edit(s: Session, i: number, q: number, f: 'w' | 'r' | 'h' | 'd' | 't' | 'rir', v: number | null) {
  patch(s, x => { const a = x.items[i].sets, old = a[q][f] ?? null; a[q][f] = v; if (f !== 'rir' && !a[q].at) for (let k = q + 1; k < a.length; k++) if (!a[k].at && (a[k][f] ?? null) === old) a[k][f] = v; });
}
export function finish(s: Session): Session { stopRest(); return patch(s, x => { x.end = Date.now(); x.items = x.items.map(i => ({ ...i, ...(!i.int && { plan: i.sets.length / (ex(i.ex).sides ? 2 : 1) }), sets: i.int ? [] : i.sets.filter(q => q.at) })).filter(i => i.int ? i.done : i.sets.length); fixLinks(x.items); }); }
/** After removing or moving lines, the first line can't be linked to nothing. */
export const fixLinks = (a: { ss?: boolean }[]) => { if (a[0]) delete a[0].ss; };
export function move<X extends { ss?: boolean; rest: number }>(a: X[], i: number, d: 1 | -1) { const j = i + d; if (j < 0 || j >= a.length) return; const ss = a.map(x => x.ss); [a[i], a[j]] = [a[j], a[i]]; a.forEach((x, k) => { if (ss[k]) x.ss = true; else delete x.ss; }); fixLinks(a); }
/** When a line leaves, the line after it only stays linked if it still has a partner above. */
export function remove<X extends { ss?: boolean }>(a: X[], i: number) { const head = !a[i].ss; a.splice(i, 1); if (head && a[i]?.ss) delete a[i].ss; fixLinks(a); }
/** Everyone in a superset rests for the same time after the last exercise. */
export function setRest<X extends { ss?: boolean; rest: number }>(a: X[], i: number, v: number) { const [p, q] = group(a, i); for (let k = p; k <= q; k++) a[k].rest = v; }

export function records(s: Session): { ex: string; s: SetRow }[] {
  const old = done().filter(x => x.id !== s.id && x.at < s.at), ix = buildIndex(old, id => ex(id).id), out: { ex: string; s: SetRow }[] = [], seen = new Set<string>();
  for (const it of s.items) {
    const e = ex(it.ex); if (it.int || seen.has(e.id)) continue; seen.add(e.id);
    const before = (ix.get(e.id) ?? []).flatMap(x => x.sets), now = s.items.filter(o => !o.int && ex(o.ex).id === e.id).flatMap(o => o.sets.filter(x => x.at && isRecord(e.kind, x, before)));
    const top = bests(e.kind, [{ sid: '', at: 0, name: '', sets: now }]).top; if (top) out.push({ ex: e.id, s: top.s });
  }
  return out;
}
export const approve = (id: string, w: number) => setMain({ loads: { ...main().loads, [id]: { w, at: Date.now() } } });

/** A finished interval timer ticks off its line in the workout, or saves itself to history. */
export function finishRun(r: Run) {
  const s = r.from && S.sessions[r.from.sid];
  if (s) { patch(s, x => { const it = x.items.find(i => i.id === r.from!.item); if (it) { it.done = true; it.int = r.cfg; } }); return; }
  const end = Math.min(Date.now(), r.start + (10 + total(r.cfg)) * 1000); runEnded(end, r.title);
  save('sessions', { id: uid(), name: r.title, at: r.start, end, gym: main().gym, items: [{ id: uid(), ex: 'intervals', lo: 0, hi: 0, rest: 0, sets: [], int: r.cfg, done: true }] });
}
export const itemText = (it: Plan | Item) => planText(ex(it.ex), it);
export const itemName = (it: Plan | Item) => it.ex === 'intervals' ? 'Intervals' : ex(it.ex).name;
