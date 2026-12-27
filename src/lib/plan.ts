import { mmss, num, secs, uid, type Day, type Exercise, type Plan, type Program } from './logic';

/* The program grid: one row per exercise, one column per week. */
export type View = 'reps' | 'rest' | 'rir';
export type Row = { key: string; ex: string; int: boolean; at: (number | null)[] };

/** Lines up the same exercise across weeks, even when a week has extra or missing lines. */
export function rowsOf(p: Program, d: number): Row[] {
  const rows: Row[] = [], byKey = new Map<string, Row>();
  p.weeks.forEach((w, k) => {
    const seen = new Map<string, number>(); let after = -1;
    (w.days[d]?.items ?? []).forEach((it, i) => {
      const n = seen.get(it.ex) ?? 0; seen.set(it.ex, n + 1); const key = it.ex + '#' + n; let r = byKey.get(key);
      if (!r) { r = { key, ex: it.ex, int: !!it.int, at: p.weeks.map(() => null) }; byKey.set(key, r); rows.splice(after + 1, 0, r); }
      r.at[k] = i; after = rows.indexOf(r);
    });
  });
  return rows;
}
export function cellText(v: View, e: Exercise, it: Plan): string {
  if (v === 'rest') return it.int ? '' : mmss(it.rest);
  if (v === 'rir') return it.rir != null ? String(it.rir) : '';
  if (it.int) return `${it.int.rounds} × ${mmss(it.int.work)} / ${mmss(it.int.rest)}`;
  if (e.kind === 'sprint') return `${it.sets} sets`;
  if (e.kind === 'time') return `${it.sets} × ${mmss(it.hi)}`;
  return `${it.sets} × ${it.lo === it.hi ? it.hi : `${it.lo}-${it.hi}`}`;
}
/** Reads what was typed. Gives the change to make, or a sentence saying how to type it. */
export function readCell(v: View, e: Exercise, it: Plan, text: string): Partial<Plan> | string {
  const t = text.trim().toLowerCase().replace(/[×*]/g, 'x').replace(/[–—]/g, '-'), ok = (n: number | null | undefined, lo: number, hi: number): n is number => n != null && n >= lo && n <= hi;
  if (v === 'rest') { const s = t === '' ? null : secs(t.replace(/\s*(s|sec|secs)$/, '')); return ok(s, 0, 1800) ? { rest: Math.round(s) } : 'Type rest as seconds or minutes, like 90 or 1:30'; }
  if (v === 'rir') { if (t === '') return { rir: null }; const n = num(t); return ok(n, 0, 10) && Number.isInteger(n) ? { rir: n } : 'Type reps in reserve as a number, like 2'; }
  if (it.int) { const m = t.match(/^(\d+)\s*x\s*([\d:]+)\s*(?:\/\s*([\d:]+))?$/); if (!m) return 'Type intervals like 5 x 0:20 / 1:00'; const work = secs(m[2]), rest = m[3] ? secs(m[3]) : 0; return ok(+m[1], 1, 99) && ok(work, 5, 3600) && ok(rest, 0, 3600) ? { int: { rounds: +m[1], work, rest } } : 'Type intervals like 5 x 0:20 / 1:00'; }
  if (e.kind === 'sprint') { const n = parseInt(t); return ok(n, 1, 20) ? { sets: n } : 'Type how many sprints, like 4'; }
  const m = t.match(/^(?:(\d+)\s*x\s*)?([\d:]+)(?:\s*-\s*(\d+))?$/), how = e.kind === 'time' ? 'Type it like 3 x 0:45' : 'Type it like 4 x 6 or 3 x 6-8';
  if (!m || (m[1] && !ok(+m[1], 1, 20))) return how; const sets = m[1] ? +m[1] : it.sets;
  if (e.kind === 'time') { const s = m[3] ? null : secs(m[2]); return ok(s, 1, 3600) ? { sets, lo: s, hi: s } : how; }
  const a = +m[2], b = m[3] ? +m[3] : a; return ok(a, 1, 200) && ok(b, 1, 200) ? { sets, lo: Math.min(a, b), hi: Math.max(a, b) } : how;
}
/** Adds a line to one week, placed after the nearest line above it that the week already has. */
export function fillGap(p: Program, d: number, rows: Row[], r: number, week: number, from: Plan) {
  const day: Day | undefined = p.weeks[week].days[d]; if (!day) return -1; let i = 0;
  for (let k = r - 1; k >= 0; k--) if (rows[k].at[week] != null) { i = rows[k].at[week]! + 1; break; }
  const x: Plan = { ...from, id: uid(), int: from.int && { ...from.int } }; if (i === 0) delete x.ss; day.items.splice(i, 0, x); return i;
}
