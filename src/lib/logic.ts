import { LIBRARY, slug } from './library';

export type Kind = 'lift' | 'power' | 'jump' | 'throw' | 'sprint' | 'time';
export type Field = 'w' | 'r' | 'h' | 'd' | 't' | 'rir';
/** w pounds, r reps, h inches, d feet (throws) or yards (sprints), t seconds, rir reps in reserve */
export type SetRow = { w?: number | null; r?: number | null; h?: number | null; d?: number | null; t?: number | null; rir?: number | null; side?: 'L' | 'R'; note?: string; at?: number };
export type Exercise = { id: string; name: string; group?: string; kind: Kind; inc: number; yards?: number; sides?: boolean; into?: string; note?: string; notes?: Record<string, string>; updated?: number };
export type Interval = { work: number; rest: number; rounds: number };
/** One planned line. ss: done back to back with the line above it. */
export type Plan = { id: string; ex: string; sets: number; lo: number; hi: number; rir?: number | null; rest: number; ss?: boolean; note?: string; int?: Interval };
export type Day = { id: string; name: string; items: Plan[] };
export type Program = { id: string; name: string; note?: string; weeks: { days: Day[] }[]; created: number; updated?: number };
/** plan: how many sets were planned, kept when unfinished sets are dropped. */
export type Item = Omit<Plan, 'sets'> & { sets: SetRow[]; plan?: number; done?: boolean };
export type Session = { id: string; name: string; at: number; end?: number | null; programId?: string; week?: number; day?: number; gym?: string; items: Item[]; note?: string; from?: string; updated?: number };
export type Loads = Record<string, { w: number; at: number }>;

export const FIELDS: Record<Kind, Field[]> = { lift: ['w', 'r'], power: ['w', 'r'], jump: ['r', 'h'], throw: ['w', 'r', 'd'], sprint: ['d', 't'], time: ['w', 't'] };
export const KIND_NAME: Record<Kind, string> = { lift: 'Strength', power: 'Power lift', jump: 'Jump', throw: 'Throw', sprint: 'Sprint', time: 'Timed' };
export const KIND_HELP: Record<Kind, string> = { lift: 'Weight and reps', power: 'Weight and reps, best is heaviest', jump: 'Reps, plus height or distance', throw: 'Ball weight, reps and distance', sprint: 'Distance and time', time: 'Weight and time' };
export const FIELD_NAME = (f: Field, k: Kind) => ({ w: 'lb', r: k === 'jump' ? 'contacts' : 'reps', h: 'in', d: k === 'sprint' ? 'yd' : 'ft', t: 'sec', rir: 'RIR' })[f];

let n = 0;
export const uid = () => Date.now().toString(36) + (n++ % 1296).toString(36).padStart(2, '0') + Math.random().toString(36).slice(2, 8);
export const mmss = (s: number) => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600); return (h ? h + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') : Math.floor(s / 60)) + ':' + String(s % 60).padStart(2, '0'); };
export const num = (v: string) => { const x = parseFloat(v.replace(',', '.')); return isFinite(x) && x >= 0 ? Math.round(x * 100) / 100 : null; };
export const secs = (v: string) => { const m = v.trim().match(/^(\d+):(\d{1,2})$/); return m ? +m[1] * 60 + +m[2] : num(v); };
export const isDone = (s: SetRow) => !!s.at;

/* ---------- describing sets ---------- */
export function setText(k: Kind, s: SetRow): string {
  const w = s.w ? s.w + ' lb' : '';
  if (k === 'jump') return `${s.r ?? 0}${s.h ? ` × ${s.h} in` : ' contacts'}${w && `, ${w}`}`;
  if (k === 'throw') return [w, `${s.r ?? 0} reps`, s.d ? `${s.d} ft` : ''].filter(Boolean).join(', ');
  if (k === 'sprint') return `${s.d ?? 0} yd in ${s.t ?? 0}s`;
  if (k === 'time') return [w, mmss(s.t ?? 0)].filter(Boolean).join(' × ');
  return s.w ? `${s.w} × ${s.r ?? 0}` : `${s.r ?? 0} reps`;
}
export function setsText(k: Kind, sets: SetRow[]): string {
  if (!sets.length) return '';
  if ((k === 'lift' || k === 'power') && sets.every(s => (s.w ?? 0) === (sets[0].w ?? 0))) return (sets[0].w ? sets[0].w + ' lb × ' : '') + sets.map(s => s.r ?? 0).join(', ') + (sets[0].w ? '' : ' reps');
  return sets.map(s => setText(k, s)).join(', ');
}
export function planText(e: Exercise, p: { sets: number | SetRow[]; lo: number; hi: number; rir?: number | null; int?: Interval; plan?: number }): string {
  if (p.int) return `${p.int.rounds} rounds, ${mmss(p.int.work)} on, ${p.int.rest ? mmss(p.int.rest) + ' off' : 'no rest'}`;
  const c = p.plan ?? (typeof p.sets === 'number' ? p.sets : p.sets.length);
  if (e.kind === 'sprint') return `${c} × ${e.yards ?? p.hi} yd`;
  const v = e.kind === 'time' ? mmss(p.hi) : p.lo === p.hi ? p.hi : `${p.lo}-${p.hi}`;
  return `${c} × ${v}${p.rir != null ? `, ${p.rir} RIR` : ''}`;
}

/* ---------- records ---------- */
export const e1rm = (s: SetRow) => s.w && s.r && s.r <= 12 ? s.w * (s.r === 1 ? 1 : 1 + s.r / 30) : 0;
/** One comparable number per set; bigger is better except for sprints. Null when there is nothing to compare. */
export function score(k: Kind, s: SetRow): number | null {
  if (k === 'lift') return s.w ? e1rm(s) || null : s.r || null;
  if (k === 'power') return s.w || null;
  if (k === 'jump') return s.h || null;
  if (k === 'throw') return s.d || null;
  if (k === 'time') return s.t || null;
  return s.t || null;
}
export const better = (k: Kind, a: number, b: number) => k === 'sprint' ? a < b - 1e-9 : a > b + 1e-9;
/** Only like is compared with like: loaded with loaded, the same ball, the same sprint distance, the same carry weight. */
const lane = (k: Kind, s: SetRow) => k === 'lift' ? (s.w ? 'w' : 'bw') : k === 'sprint' ? 'd' + s.d : k === 'throw' || k === 'time' ? 'w' + (s.w ?? 0) : '';
export function isRecord(k: Kind, s: SetRow, before: SetRow[]): boolean {
  const v = score(k, s); if (v == null) return false;
  const l = lane(k, s), old = before.filter(b => lane(k, b) === l).map(b => score(k, b)).filter((x): x is number => x != null);
  return old.length > 0 && old.every(o => better(k, v, o));
}
export type Entry = { sid: string; at: number; gym?: string; name: string; sets: SetRow[] };
export type Index = Map<string, Entry[]>; // newest first
export function buildIndex(sessions: Session[], resolve: (id: string) => string): Index {
  const ix: Index = new Map();
  for (const s of [...sessions].sort((a, b) => b.at - a.at)) {
    const here = new Map<string, Entry>();
    for (const it of s.items) {
      if (it.int) continue;
      const sets = it.sets.filter(isDone); if (!sets.length) continue;
      const id = resolve(it.ex); let e = here.get(id);
      if (!e) { e = { sid: s.id, at: s.at, gym: s.gym, name: s.name, sets: [] }; here.set(id, e); const a = ix.get(id); if (a) a.push(e); else ix.set(id, [e]); }
      e.sets.push(...sets);
    }
  }
  return ix;
}
/** Last time at this gym if there is one, because machines differ; otherwise last time anywhere. */
export function last(ix: Index, ex: string, gym?: string, notSid?: string): Entry | undefined {
  const a = (ix.get(ex) ?? []).filter(e => e.sid !== notSid);
  return (gym && a.find(e => e.gym === gym)) || a[0];
}
export function bests(k: Kind, entries: Entry[]) {
  let top: { v: number; s: SetRow; at: number } | null = null; const reps = new Map<number, { w: number; at: number }>();
  const loaded = entries.some(e => e.sets.some(s => s.w));
  for (const e of entries) for (const s of e.sets) {
    if (k === 'lift' && loaded && !s.w) continue;
    const v = score(k, s);
    if (v != null && (!top || better(k, v, top.v))) top = { v, s, at: e.at };
    if ((k === 'lift' || k === 'power') && s.w && s.r && s.r <= 20 && s.w > (reps.get(s.r)?.w ?? 0)) reps.set(s.r, { w: s.w, at: e.at });
  }
  // Lifting more for extra reps also counts for fewer.
  const list = [...reps].sort((a, b) => a[0] - b[0]); for (let i = list.length - 2; i >= 0; i--) if (list[i + 1][1].w > list[i][1].w) list[i] = [list[i][0], list[i + 1][1]];
  return { top, reps: list };
}

/* ---------- a live session ---------- */
/** First and last position of the superset that holds item i. */
export function group(items: { ss?: boolean }[], i: number): [number, number] {
  let a = i, b = i; while (a && items[a].ss) a--; while (b + 1 < items.length && items[b + 1].ss) b++; return [a, b];
}
export function labels(items: { ss?: boolean }[]): string[] {
  let L = -1, k = 0;
  return items.map((it, i) => { if (i && it.ss) k++; else { L++; k = 1; } const [a, b] = group(items, i); const c = String.fromCharCode(65 + L % 26); return a === b ? c : c + k; });
}
/** The next set to do: supersets go around in rounds, in order. */
export function upNext(items: Item[], from = 0): [number, number] | null {
  const starts: number[] = []; for (let i = 0; i < items.length; i = group(items, i)[1] + 1) starts.push(i);
  const g0 = items.length ? starts.indexOf(group(items, Math.min(from, items.length - 1))[0]) : 0;
  for (let g = 0; g < starts.length; g++) {
    const [a, b] = group(items, starts[(g0 + g) % starts.length]);
    const rounds = Math.max(...items.slice(a, b + 1).map(x => x.int ? 1 : x.sets.length), 0);
    for (let q = 0; q < rounds; q++) for (let i = a; i <= b; i++) {
      if (items[i].int) { if (q === 0 && !items[i].done) return [i, 0]; } else if (items[i].sets[q] && !isDone(items[i].sets[q])) return [i, q];
    }
  }
  return null;
}
/** Seconds of rest after finishing set q of item i. Zero means go straight on to the partner exercise or other side. */
export function restAfter(items: Item[], i: number, q: number): number {
  const nx = upNext(items, i); if (!nx) return 0;
  const [a, b] = group(items, i);
  if (nx[0] >= a && nx[0] <= b && nx[0] > i && nx[1] === q) return 0;
  if (nx[0] === i && items[i].sets[q].side === 'L' && items[i].sets[nx[1]].side === 'R') return 0;
  return items[b].rest;
}
export function fillSets(e: Exercise, p: Plan, prev: Entry | undefined, load: { w: number; at: number } | undefined): SetRow[] {
  const w = load && load.at >= (prev?.at ?? 0) ? load.w : undefined, F = FIELDS[e.kind], out: SetRow[] = [];
  const sides: (undefined | 'L' | 'R')[] = e.sides ? ['L', 'R'] : [undefined];
  for (let k = 0; k < p.sets; k++) for (const side of sides) {
    const mine = (prev?.sets ?? []).filter(x => !side || !x.side || x.side === side), o = mine[Math.min(k, mine.length - 1)] ?? {}, s: SetRow = {};
    if (side) s.side = side;
    if (F.includes('w')) s.w = w ?? o.w ?? null;
    if (F.includes('r')) s.r = p.hi || o.r || null;
    if (F.includes('h')) s.h = o.h ?? null;
    if (F.includes('d')) s.d = e.kind === 'sprint' ? e.yards ?? o.d ?? null : null;
    if (F.includes('t')) s.t = e.kind === 'time' ? p.hi || o.t || null : null;
    out.push(s);
  }
  return out;
}
/** What is missing before a set can count, or null. */
export const missing = (k: Kind, s: SetRow): Field | null => (k === 'sprint' ? (['d', 't'] as Field[]) : k === 'time' ? (['t'] as Field[]) : (['r'] as Field[])).find(f => !s[f]) ?? null;

export type Bump = { ex: string; from: number; to: number };
/** Suggests more weight only when every planned set hit its reps, and effort was no harder than planned. Never applied without a tap. */
export function bumps(s: Session, ex: (id: string) => Exercise): Bump[] {
  const out: Bump[] = [];
  for (const it of s.items) {
    const e = ex(it.ex); if (it.int || (e.kind !== 'lift' && e.kind !== 'power') || !it.hi || !it.sets.length || out.some(o => o.ex === e.id)) continue;
    const w = Math.max(...it.sets.map(x => x.w ?? 0)); if (!w) continue;
    if (it.sets.length >= (it.plan ?? 0) * (it.sets[0].side ? 2 : 1) && it.sets.every(x => isDone(x) && (x.r ?? 0) >= it.hi && (x.w ?? 0) === w && (it.rir == null || x.rir == null || x.rir >= it.rir))) out.push({ ex: e.id, from: w, to: w + e.inc });
  }
  return out;
}

/* ---------- programs ---------- */
export type Pos = { week: number; day: number };
/** The workout after the last one finished. Missed days never skip ahead. */
export function nextUp(p: Program, sessions: Session[], start?: Pos & { at: number }): Pos {
  let l: (Pos & { at: number }) | undefined = start; let done = false;
  for (const s of sessions) if (s.programId === p.id && s.end && s.week != null && s.day != null && s.at > (l?.at ?? 0)) { l = { week: s.week, day: s.day, at: s.at }; done = true; }
  const fix = (q: Pos): Pos => { const week = Math.min(q.week, p.weeks.length - 1); return { week, day: Math.min(q.day, Math.max(0, p.weeks[week].days.length - 1)) }; };
  if (!l) return { week: 0, day: 0 };
  if (!done) return fix(l);
  if (l.week < p.weeks.length && l.day + 1 < p.weeks[l.week].days.length) return { week: l.week, day: l.day + 1 };
  return l.week + 1 < p.weeks.length ? { week: l.week + 1, day: 0 } : { week: 0, day: 0 };
}
export const copyDay = (d: Day): Day => ({ ...d, id: uid(), items: d.items.map(i => ({ ...i, id: uid(), int: i.int && { ...i.int } })) });

/* ---------- jumps ---------- */
export const weekStart = (t: number) => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getTime(); };
export const contacts = (s: Session, ex: (id: string) => Exercise) => s.items.reduce((a, it) => a + (!it.int && ex(it.ex).kind === 'jump' ? it.sets.filter(isDone).reduce((b, x) => b + (x.r ?? 0), 0) : 0), 0);

/* ---------- interval timer ---------- */
export type Phase = { t: 'ready' | 'work' | 'rest'; d: number; n: number };
export const READY = 10;
export const phases = (c: Interval): Phase[] => [{ t: 'ready', d: READY, n: 0 }, ...Array.from({ length: c.rounds }, (_, i) => [{ t: 'work' as const, d: c.work, n: i + 1 }, ...(c.rest ? [{ t: 'rest' as const, d: c.rest, n: i + 1 }] : [])]).flat()];
export const total = (c: Interval) => (c.work + c.rest) * c.rounds;
/** Which phase is showing at a moment, from the start time alone, so nothing drifts. */
export function phaseAt(q: Phase[], elapsed: number): { i: number; left: number } | null {
  let e = 0; for (let i = 0; i < q.length; i++) { e += q[i].d * 1000; if (elapsed < e) return { i, left: e - elapsed }; } return null;
}

/* ---------- Setgraph import ---------- */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = [], cell = '', q = false; text = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true; else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.length > 1);
}
export function guessKind(name: string): Kind {
  const s = name.toLowerCase();
  if (/med ball.*(throw|slam|toss|pass)/.test(s)) return 'throw';
  if (/snatch|clean|jerk|hex bar jump|weighted jump|kettlebell swing/.test(s)) return 'power';
  if (/jump|bound|pogo/.test(s)) return 'jump';
  if (/carry|farmer/.test(s)) return 'time';
  return 'lift';
}
const GAP = 3 * 3600e3;
/** Weights converted from kilograms arrive as 149.91; anything within a tenth of a whole pound is that pound. */
const tidy = (w: number) => Math.abs(w - Math.round(w)) <= .1 ? Math.round(w) : +w.toFixed(1);
/** Turns a Setgraph set export into sessions. A break of three hours starts a new one. Running it again only adds sets that are new. */
export function importSetgraph(text: string, known: (id: string) => Exercise | undefined, have: Set<number>) {
  const [head, ...rows] = parseCsv(text), col = (h: string) => head.indexOf(h);
  const c = { ex: col('Exercise'), at: col('Date'), r: col('Repetitions'), w: col('Weight (lb)'), t: col('Duration (seconds)'), note: col('Note') };
  if (c.ex < 0 || c.at < 0 || c.r < 0 || c.w < 0) throw new Error('This isn’t a Setgraph set export. Export again from Setgraph’s Account settings.');
  const exercises: Record<string, Exercise> = {}, sets: { ex: string; s: SetRow; at: number }[] = []; let swapped = 0, skipped = 0;
  for (const x of rows) {
    const m = x[c.at]?.match(/(\d+)-(\d+)-(\d+) (\d+):(\d+):(\d+)/), name = x[c.ex]?.trim().replace(/\s+/g, ' '); if (!m || !name) { skipped++; continue; }
    const at = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]).getTime(); if (have.has(at)) continue;
    const id = slug(name), old = known(id), kind = old?.kind ?? guessKind(name);
    if (!old || old.name !== name) exercises[id] = { ...(old ?? { id, kind, inc: 5 }), name };
    let w = x[c.w] ? tidy(+x[c.w]) : null, r = x[c.r] ? +x[c.r] : null; const t = c.t >= 0 && x[c.t] ? +x[c.t] : null, note = c.note >= 0 ? x[c.note].trim() : '';
    if (w != null && r != null && r >= 90 && w <= 10) { [w, r] = [r, w]; swapped++; }
    const s: SetRow = { at }; if (note) s.note = note;
    if (kind === 'time') { s.w = w; s.t = t ?? r; } else if (kind === 'jump') { s.r = r; if (w) s.w = w; const h = note.match(/^(\d+)\s*[’'"”]/); if (h) s.h = +h[1]; } else { s.w = w || null; s.r = r; }
    sets.push({ ex: id, s, at });
  }
  sets.sort((a, b) => a.at - b.at);
  const sessions: Session[] = [];
  for (const x of sets) {
    let s = sessions[sessions.length - 1];
    if (!s || x.at - s.end! > GAP) sessions.push(s = { id: 'sg-' + x.at, name: 'Workout', at: x.at, end: x.at, from: 'setgraph', items: [] });
    s.end = x.at; let it = s.items.find(i => i.ex === x.ex);
    if (!it) s.items.push(it = { id: x.ex, ex: x.ex, lo: 0, hi: 0, rest: 90, sets: [] });
    it.sets.push(x.s);
  }
  return { sessions, exercises, count: sets.length, swapped, skipped };
}
export const lib = LIBRARY;
export { slug };
