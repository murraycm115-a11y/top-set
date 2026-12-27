import { DB } from './db';
import { Live, type Frame } from './live-native';
import { mmss, phases, setText, upNext, type Session } from './logic';
import { ex, main, onData, S } from './store';
import { getRest, getRun, onTimers } from './timers';

/* The lock screen card, the Dynamic Island and the Apple workout. Only for a workout started on this device,
   so an iPad that syncs the same workout doesn't record it twice. */
type Mine = { sid?: string; run?: number };
let mine: Mine = {};
const keep = () => { DB.set('live', mine).catch(() => {}); };
const session = (): Session | undefined => { const s = mine.sid ? S.sessions[mine.sid] : undefined; return s && !s.end ? s : undefined; };

export function nextLine(s: Session): string {
  const n = upNext(s.items, at(s)); if (!n) return s.items.length ? 'All sets done' : 'No exercises yet';
  const it = s.items[n[0]], name = it.ex === 'intervals' ? 'Intervals' : ex(it.ex).name;
  return it.int ? `${name}, ${it.int.rounds} rounds` : `${name}, ${setText(ex(it.ex).kind, it.sets[n[1]])}`;
}
/** Where the last logged set was, so the card follows the same superset as the workout screen. */
const at = (s: Session) => { let i = 0, t = 0; s.items.forEach((it, k) => it.sets.forEach(x => { if (x.at && x.at >= t) { t = x.at; i = k; } })); return i; };

/** Everything the card will need to show from now on, so it keeps up while the app is asleep. */
export function frames(now: number): { name: string; since: number; list: Frame[] } | null {
  const s = session(), run = getRun(), rest = getRest(); if (!s && !run) return null;
  const lift: Omit<Frame, 'at'> | null = s ? { mode: 'lift', title: s.name, detail: nextLine(s) } : null, list: Frame[] = [];
  if (run && run.paused != null) list.push({ at: now, mode: 'paused', title: 'Paused', detail: run.title });
  else if (run) {
    let t = run.start; const q = phases(run.cfg);
    q.forEach((p, i) => { const start = t, end = t += p.d * 1000; if (end <= now) return; const n = q[i + 1]; list.push({ at: Math.max(now, start), mode: p.t, title: p.t === 'ready' ? 'Get ready' : p.t === 'work' ? 'Work' : 'Rest', detail: p.n ? `Round ${p.n} of ${run.cfg.rounds}${n ? `, then ${n.t} ${mmss(n.d)}` : ', last one'}` : run.title, start, end }); });
    list.push({ at: Math.max(now, t), ...(lift ?? { mode: 'lift', title: 'Done', detail: run.title }) });
  } else if (rest && rest.end > now) {
    list.push({ at: now, mode: 'rest', title: 'Rest', detail: s ? 'Next: ' + nextLine(s) : rest.next, start: rest.end - rest.total * 1000, end: rest.end });
    if (lift) list.push({ at: rest.end, ...lift, title: 'Go' });
  } else if (lift) list.push({ at: now, ...lift });
  return { name: s?.name ?? run!.title, since: s?.at ?? run!.start, list };
}
let last = '', timer: any;
function push() {
  if (!Live) return;
  const f = frames(Date.now()), key = f ? JSON.stringify([f.name, f.since, f.list.map(({ at: _, ...x }) => x)]) : '';
  if (key === last) return; last = key;
  try { if (f) Live.show(f.name, f.since, f.list); else Live.hide(); } catch {}
}
const soon = () => { clearTimeout(timer); timer = setTimeout(push, 60); };

/* ---------- Apple workout ---------- */
export const healthOn = () => main().health !== false;
let chain: Promise<any> = Promise.resolve();
const health = (f: (n: NonNullable<typeof Live>) => Promise<any>) => { const n = Live; if (n) chain = chain.then(() => f(n)).catch(() => {}); return chain; };
export function begin(s: Session) { mine = { sid: s.id }; keep(); soon(); if (healthOn()) health(n => n.startWorkout(false, s.at)); }
export function done(s: Session) { if (mine.sid !== s.id) return; mine = {}; keep(); soon(); health(n => n.finishWorkout(s.end ?? Date.now(), s.name)); }
export function dropped(sid: string) { if (mine.sid !== sid) return; mine = {}; keep(); soon(); health(n => n.discardWorkout()); }
/** A timer started by itself is its own workout. Inside a workout it's already being recorded. */
export function runBegan(start: number) { if (session()) return; mine = { run: start }; keep(); if (healthOn()) health(n => n.startWorkout(true, start)); }
export function runEnded(end: number | null, title: string) { if (mine.run == null) return; mine = {}; keep(); soon(); health(n => end ? n.finishWorkout(end, title) : n.discardWorkout()); }

export async function bootLive() {
  if (!Live) return;
  mine = (await DB.get('live').catch(() => null)) ?? {};
  const s = session(), run = getRun();
  if (s && Date.now() - s.at < 12 * 3600e3) { if (healthOn()) health(n => n.resumeWorkout(false, s.at)); }
  else if (mine.run != null && run) { if (healthOn()) health(n => n.resumeWorkout(true, mine.run!)); }
  else if (mine.sid || mine.run != null) {
    // Finished on another device, or left open: keep it only if it was finished.
    const old = mine.sid ? S.sessions[mine.sid] : undefined; mine = {}; keep();
    health(n => old?.end ? n.finishWorkout(old.end, old.name) : n.discardWorkout());
  }
  onData(() => { const o = mine.sid ? S.sessions[mine.sid] : undefined; if (mine.sid && o?.end) done(o); else if (mine.sid && !o) dropped(mine.sid); soon(); });
  onTimers(soon); last = '?'; push();
}
