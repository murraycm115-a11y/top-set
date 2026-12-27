import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Exercise, Plan, Program } from './logic';
import { cellText, fillGap, readCell, rowsOf } from './plan';
const lift: Exercise = { id: 'a', name: 'A', kind: 'lift', inc: 5 }, carry: Exercise = { ...lift, kind: 'time' }, it = (ex: string, x: Partial<Plan> = {}): Plan => ({ id: ex, ex, sets: 4, lo: 6, hi: 6, rest: 90, ...x });
const P = (...w: Plan[][]): Program => ({ id: 'p', name: '', created: 0, weeks: w.map(items => ({ days: [{ id: 'd', name: 'A', items }] })) });
test('reads reps the ways people type them', () => {
  for (const t of ['3x8', '3 X 8', '3×8', '3*8', ' 3 x 8 ']) assert.deepEqual(readCell('reps', lift, it('a'), t), { sets: 3, lo: 8, hi: 8 });
  assert.deepEqual(readCell('reps', lift, it('a'), '3x6-8'), { sets: 3, lo: 6, hi: 8 }); assert.deepEqual(readCell('reps', lift, it('a'), '3x8–6'), { sets: 3, lo: 6, hi: 8 }); assert.deepEqual(readCell('reps', lift, it('a'), '10'), { sets: 4, lo: 10, hi: 10 });
  assert.deepEqual(readCell('reps', carry, it('a'), '3x0:45'), { sets: 3, lo: 45, hi: 45 }); for (const t of ['', 'x', '3x', '0x5', '4x0', 'abc', '30x5']) assert.equal(typeof readCell('reps', lift, it('a'), t), 'string', t);
});
test('reads rest, reps in reserve and intervals', () => {
  assert.deepEqual(readCell('rest', lift, it('a'), '1:30'), { rest: 90 }); assert.deepEqual(readCell('rest', lift, it('a'), '75s'), { rest: 75 }); assert.equal(typeof readCell('rest', lift, it('a'), ''), 'string');
  assert.deepEqual(readCell('rir', lift, it('a'), ''), { rir: null }); assert.deepEqual(readCell('rir', lift, it('a'), '2'), { rir: 2 }); assert.equal(typeof readCell('rir', lift, it('a'), '1.5'), 'string');
  const i = it('i', { int: { work: 20, rest: 60, rounds: 5 } }); assert.deepEqual(readCell('reps', lift, i, '6x25/75'), { int: { rounds: 6, work: 25, rest: 75 } }); assert.deepEqual(readCell('reps', lift, i, cellText('reps', lift, i)), { int: i.int });
});
test('what a cell shows can be typed back', () => { for (const x of [it('a'), it('a', { lo: 6, hi: 8 })]) assert.deepEqual(readCell('reps', lift, x, cellText('reps', lift, x)), { sets: x.sets, lo: x.lo, hi: x.hi }); });
test('rows line up when weeks differ', () => {
  const p = P([it('a'), it('b'), it('a')], [it('a'), it('c'), it('b')]), r = rowsOf(p, 0); assert.deepEqual(r.map(x => [x.ex, x.at]), [['a', [0, 0]], ['c', [null, 1]], ['b', [1, 2]], ['a', [2, null]]]);
  assert.equal(fillGap(p, 0, r, 3, 1, it('a')), 3); assert.deepEqual(p.weeks[1].days[0].items.map(x => x.ex), ['a', 'c', 'b', 'a']); assert.equal(fillGap(p, 0, r, 1, 0, it('c')), 1);
});
