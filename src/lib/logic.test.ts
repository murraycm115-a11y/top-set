import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bests, buildIndex, bumps, contacts, e1rm, fillSets, group, importSetgraph, isRecord, labels, last, lib, nextUp, parseCsv, phaseAt, phases, restAfter, total, upNext, type Exercise, type Item, type Plan, type Program, type Session } from './logic';

const lift: Exercise = { id: 'x', name: 'X', kind: 'lift', inc: 5 }, ex = (id: string) => lib[id] ?? { ...lift, id };
const item = (id: string, n: number, rest: number, ss = false): Item => ({ id, ex: id, lo: 5, hi: 5, rest, ...(ss && { ss }), sets: Array.from({ length: n }, () => ({ w: 100, r: 5 })) });
const walk = (items: Item[]) => { const o: string[] = []; for (let p = upNext(items); p; p = upNext(items, p[0])) { const [i, q] = p; if (items[i].int) { items[i].done = true; o.push(items[i].id); continue; } items[i].sets[q].at = 1; o.push(items[i].id + (q + 1) + ':' + restAfter(items, i, q)); } return o; };

test('supersets alternate and only rest after the pair', () => {
  assert.deepEqual(walk([item('a', 2, 90), item('b', 2, 90, true), item('c', 1, 60)]), ['a1:0', 'b1:90', 'a2:0', 'b2:90', 'c1:0']);
  assert.deepEqual(walk([item('a', 1, 90), item('b', 3, 90, true)]), ['a1:0', 'b1:90', 'b2:90', 'b3:0']);
  assert.deepEqual(labels([{}, { ss: true }, {}, {}, { ss: true }]), ['A1', 'A2', 'B', 'C1', 'C2']);
  assert.deepEqual(group([{}, { ss: true }, { ss: true }, {}], 1), [0, 2]);
});
test('intervals take their turn as one block', () => { const i: Item = { ...item('i', 0, 0), sets: [], int: { work: 20, rest: 60, rounds: 5 } }; assert.deepEqual(walk([item('a', 1, 30), i]), ['a1:30', 'i']); });
test('each side: no rest between left and right', () => {
  const s = fillSets({ ...lift, sides: true }, { id: '', ex: 'x', sets: 2, lo: 8, hi: 8, rest: 60 }, undefined, undefined); assert.deepEqual(s.map(x => x.side), ['L', 'R', 'L', 'R']);
  assert.deepEqual(walk([{ ...item('a', 0, 60), sets: s }]), ['a1:0', 'a2:60', 'a3:0', 'a4:0']);
});
test('records compare like with like', () => {
  assert.equal(isRecord('lift', { w: 200, r: 5 }, [{ w: 190, r: 5 }]), true); assert.equal(isRecord('lift', { w: 190, r: 5 }, [{ w: 190, r: 5 }]), false); assert.equal(isRecord('lift', { w: 190, r: 5 }, []), false);
  assert.equal(isRecord('sprint', { d: 20, t: 2.9 }, [{ d: 20, t: 3 }, { d: 10, t: 1.7 }]), true); assert.equal(isRecord('sprint', { d: 40, t: 5 }, [{ d: 20, t: 3 }]), false);
  assert.equal(isRecord('jump', { r: 3, h: 31 }, [{ r: 3, h: 30 }]), true); assert.equal(e1rm({ w: 100, r: 30 }), 0); assert.equal(e1rm({ w: 300, r: 1 }), 300);
});
test('suggests more weight only when every set was hit', () => {
  const S = (sets: any[], rir?: number): Session => ({ id: 's', name: '', at: 1, end: 2, items: [{ ...item('x', 0, 0), sets, rir }] });
  assert.deepEqual(bumps(S([{ w: 185, r: 5, at: 1 }, { w: 185, r: 6, at: 1 }]), ex), [{ ex: 'x', from: 185, to: 190 }]);
  assert.equal(bumps(S([{ w: 185, r: 5, at: 1 }, { w: 185, r: 4, at: 1 }]), ex).length, 0); assert.equal(bumps(S([{ w: 175, r: 5, at: 1 }, { w: 185, r: 5, at: 1 }]), ex).length, 0);
  assert.equal(bumps(S([{ w: 185, r: 5, at: 1, rir: 0 }], 2), ex).length, 0);
  const cut = S([{ w: 185, r: 5, at: 1 }]); cut.items[0].plan = 4; assert.equal(bumps(cut, ex).length, 0);
});
test('the rotation moves on only when a workout is finished', () => {
  const d = (n: string) => ({ id: n, name: n, items: [] }), p: Program = { id: 'p', name: '', created: 0, weeks: [{ days: [d('A'), d('B')] }, { days: [d('A'), d('B')] }] }, s = (at: number, week: number, day: number, end: number | null = at): Session => ({ id: 's' + at, name: '', at, end, programId: 'p', week, day, items: [] });
  assert.deepEqual(nextUp(p, []), { week: 0, day: 0 }); assert.deepEqual(nextUp(p, [s(5, 0, 0)]), { week: 0, day: 1 }); assert.deepEqual(nextUp(p, [s(5, 0, 1), s(4, 0, 0)]), { week: 1, day: 0 }); assert.deepEqual(nextUp(p, [s(5, 1, 1)]), { week: 0, day: 0 });
  assert.deepEqual(nextUp(p, [s(5, 0, 0, null)]), { week: 0, day: 0 }); assert.deepEqual(nextUp(p, [s(5, 0, 0)], { week: 1, day: 1, at: 9 }), { week: 1, day: 1 }); assert.deepEqual(nextUp(p, [s(10, 1, 0)], { week: 1, day: 0, at: 9 }), { week: 1, day: 1 });
});
test('last time prefers the same gym', () => {
  const s = (id: string, at: number, gym: string, w: number): Session => ({ id, name: '', at, end: at, gym, items: [{ ...item('x', 0, 0), sets: [{ w, r: 5, at }] }] }), ix = buildIndex([s('1', 1, 'A', 100), s('2', 2, 'B', 200)], x => x);
  assert.equal(last(ix, 'x', 'A')!.sets[0].w, 100); assert.equal(last(ix, 'x', 'C')!.sets[0].w, 200);
  const plan: Plan = { id: '', ex: 'x', sets: 3, lo: 6, hi: 6, rest: 0 }; assert.deepEqual(fillSets(lift, plan, last(ix, 'x', 'A'), undefined).map(x => [x.w, x.r]), [[100, 6], [100, 6], [100, 6]]); assert.equal(fillSets(lift, plan, last(ix, 'x'), { w: 205, at: 9 })[0].w, 205);
});
test('interval timing', () => {
  const c = { work: 20, rest: 10, rounds: 8 }, q = phases(c); assert.equal(total(c), 240); assert.equal(q.length, 17); assert.deepEqual(phaseAt(q, 0), { i: 0, left: 10000 }); assert.deepEqual(phaseAt(q, 10000), { i: 1, left: 20000 }); assert.equal(phaseAt(q, 249999)!.i, 16); assert.equal(phaseAt(q, 250000), null);
  assert.equal(phases({ work: 60, rest: 0, rounds: 3 }).length, 4);
});
test('Setgraph import: quotes, swapped numbers, sessions, no repeats', () => {
  const h = 'Exercise,Date,Repetitions,Weight (lb),Weight (kg),Duration (seconds),Duration (formatted),Note,Label\n', t = h + '"Row, ""heavy""",2026-01-02 10:00:00,8.0,100.0,,,,"a, b",\nFront Squat,2026-01-02 10:05:00,115.0,5.0,,,,,\nBox Jump,2026-01-02 18:00:00,5.0,,,,,24’,\nFarmer Walk,2026-01-02 18:05:00,,105.0,,45,,,\n';
  assert.equal(parseCsv(t).length, 5); const r = importSetgraph(t, id => lib[id], new Set()); assert.equal(r.sessions.length, 2); assert.equal(r.swapped, 1);
  assert.deepEqual(r.sessions[0].items[1].sets[0], { at: r.sessions[0].items[1].sets[0].at, w: 115, r: 5 }); assert.equal(r.sessions[0].items[0].sets[0].note, 'a, b'); assert.equal(r.sessions[1].items[0].sets[0].h, 24); assert.equal(r.sessions[1].items[1].sets[0].t, 45);
  assert.equal(importSetgraph(t, id => lib[id], new Set(r.sessions.flatMap(s => s.items.flatMap(i => i.sets.map(x => x.at!))))).count, 0); assert.throws(() => importSetgraph('a,b\n1,2', () => undefined, new Set()));
  assert.equal(contacts(r.sessions[1], ex), 5); assert.equal(bests('lift', buildIndex(r.sessions, x => x).get('front-squat')!).reps[0][1].w, 115);
});
