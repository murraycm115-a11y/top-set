import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { askAlerts, clearShown, MAX, setAlerts, type Alert } from './alerts';
import { DB } from './db';
import { mmss, phaseAt, phases, total, type Interval, type Phase } from './logic';

/* Both timers are worked out from clock times, so locking the phone or closing the app never throws them off. */
export type Rest = { end: number; total: number; next: string };
export type Run = { cfg: Interval; title: string; start: number; paused: number | null; from?: { sid: string; item: string } };
let rest: Rest | null = null, run: Run | null = null, rev = 0; const subs = new Set<() => void>();
const ping = () => { rev++; subs.forEach(f => f()); };
export const useTimers = () => { useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f); }; }, () => rev, () => rev); return { rest, run }; };
export const getRun = () => run;
export const getRest = () => rest;
export const onTimers = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };

/* ---------- sound ---------- */
const FILES = { tick: require('../../assets/sounds/tick.wav'), work: require('../../assets/sounds/work.wav'), rest: require('../../assets/sounds/rest.wav'), done: require('../../assets/sounds/done.wav'), go: require('../../assets/sounds/go.wav') };
type Snd = keyof typeof FILES; const players: Partial<Record<Snd, AudioPlayer>> = {};
export function warm() { setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'mixWithOthers' }).catch(() => {}); for (const k in FILES) try { players[k as Snd] ??= createAudioPlayer(FILES[k as Snd]); } catch {} }
export function play(k: Snd) { (globalThis as any).__sounds?.push(k); if (AppState.currentState !== 'active') return; try { const p = players[k]; p?.seekTo(0).then(() => p.play()).catch(() => {}); } catch {} }

/* ---------- alerts for a locked phone ---------- */
const VERB = { work: 'Work', rest: 'Rest', done: 'Done' };
function arm() {
  const list: Alert[] = [];
  if (run && run.paused == null) {
    let at = run.start; const q = phases(run.cfg);
    for (let i = 0; i < q.length; i++) { at += q[i].d * 1000; const n = q[i + 1], k = n ? n.t as 'work' | 'rest' : 'done'; if (at - 3000 > Date.now()) list.push({ at: at - 3000, title: n ? `${VERB[k]} ${mmss(n.d)}` : `${run.title} done`, body: n ? `Round ${n.n} of ${run.cfg.rounds}` : mmss(total(run.cfg)) + ' total', sound: `to_${k}` }); }
    if (list.length > MAX) list[MAX - 1].body += '. Open Top Set to keep the beeps going.';
  } else if (rest) list.push({ at: rest.end, title: 'Rest is over', body: rest.next, sound: 'go' });
  setAlerts(list);
}
const keep = () => { DB.set('timers', { rest, run }).catch(() => {}); };

/* ---------- controls ---------- */
export function startRest(sec: number, next: string) { rest = sec > 0 ? { end: Date.now() + sec * 1000, total: sec, next } : null; keep(); arm(); ping(); loop(); if (rest) askAlerts().then(ok => ok && arm()); }
export function moreRest(d: number) { if (!rest) return; const end = Math.max(Date.now(), rest.end + d * 1000); rest = end <= Date.now() ? null : { ...rest, end, total: Math.max(rest.total + d, Math.ceil((end - Date.now()) / 1000)) }; keep(); arm(); ping(); }
export const stopRest = () => { if (!rest) return; rest = null; keep(); arm(); ping(); };
export function startRun(cfg: Interval, title: string, from?: Run['from']) { rest = null; run = { cfg: { ...cfg }, title, start: Date.now(), paused: null, from }; lastSec = -1; lastPhase = 0; keep(); arm(); ping(); loop(); askAlerts().then(ok => ok && arm()); }
export function pauseRun() { if (!run) return; run = run.paused == null ? { ...run, paused: Date.now() } : { ...run, start: run.start + Date.now() - run.paused, paused: null }; keep(); arm(); ping(); }
export function jump(dir: 1 | -1) {
  if (!run) return; const q = phases(run.cfg), now = run.paused ?? Date.now(), p = phaseAt(q, now - run.start); if (!p) return;
  const i = dir > 0 ? p.i + 1 : q[p.i].d * 1000 - p.left < 2000 ? Math.max(0, p.i - 1) : p.i, at = q.slice(0, i).reduce((a, x) => a + x.d * 1000, 0);
  run = { ...run, start: now - at }; lastPhase = i; lastSec = -1; if (q[i] && q[i].t !== 'ready' && run.paused == null) play(q[i].t as Snd); keep(); arm(); ping(); beat();
}
export const endRun = () => { run = null; keep(); arm(); ping(); };
let onDone: ((r: Run) => void) | null = null; export const whenRunEnds = (f: typeof onDone) => { onDone = f; };

/* ---------- the beat: sounds while the app is open ---------- */
let lastSec = -1, lastPhase = 0, restSec = -1, id: any = null;
function beat() {
  const now = Date.now();
  if (run && run.paused == null) {
    const q = phases(run.cfg), el = now - run.start, p = phaseAt(q, el);
    if (!p) { const late = el - q.reduce((a, x) => a + x.d * 1000, 0), r = run; if (late < 1500) play('done'); endRun(); onDone?.(r); }
    else {
      const s = Math.ceil(p.left / 1000);
      if (p.i !== lastPhase) { if (p.i > lastPhase && q[p.i].d * 1000 - p.left < 1000 && q[p.i].t !== 'ready') play(q[p.i].t as Snd); lastPhase = p.i; }
      else if (s !== lastSec && s <= 3 && s > 0 && lastSec > 0) play('tick');
      lastSec = s;
    }
  }
  if (rest) { const l = rest.end - now, s = Math.ceil(l / 1000); if (l <= 0) { if (l > -1500) play('go'); rest = null; restSec = -1; keep(); ping(); } else { if (s !== restSec && s <= 3 && restSec > 0) play('tick'); restSec = s; } }
  if (!run && !rest) { clearInterval(id); id = null; }
}
const loop = () => { id ??= setInterval(beat, 60); };
export async function bootTimers() {
  warm(); const t = await DB.get('timers').catch(() => null);
  if (t?.rest && t.rest.end > Date.now()) rest = t.rest; if (t?.run) { run = t.run; const p = phaseAt(phases(run!.cfg), (run!.paused ?? Date.now()) - run!.start); lastPhase = p?.i ?? 0; }
  if (rest || run) { loop(); arm(); ping(); } else setAlerts([]);
  AppState.addEventListener('change', a => { if (a === 'active') { clearShown(); beat(); if (run) arm(); } });
}
export const view = (r: Run): { p: Phase; i: number; left: number; q: Phase[] } | null => { const q = phases(r.cfg), x = phaseAt(q, (r.paused ?? Date.now()) - r.start); return x && { p: q[x.i], i: x.i, left: x.left, q }; };
/** Redraws a few times a second while something is counting. */
export function useNow(on: boolean, ms = 200) { const [, set] = useState(0); useEffect(() => { if (!on) return; const i = setInterval(() => set(x => x + 1), ms); return () => clearInterval(i); }, [on, ms]); }
