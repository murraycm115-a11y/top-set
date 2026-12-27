import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import authStorage from './auth-storage';
import { DB, type Row } from './db';
import { buildIndex, importSetgraph, isDone, lib, slug, uid, type Exercise, type Index, type Interval, type Loads, type Pos, type Program, type Session } from './logic';

export type Preset = Interval & { id: string; name: string };
export type Main = { id: 'main'; active?: string; start?: Record<string, Pos & { at: number }>; loads?: Loads; gym?: string; gyms?: string[]; presets?: Preset[]; cur?: Interval; health?: boolean; updated?: number };
type Lists = { programs: Program; sessions: Session; exercises: Exercise; settings: Main };
type L = keyof Lists;
export const S: { [K in L]: Record<string, Lists[K]> } = { programs: {}, sessions: {}, exercises: {}, settings: {} };
export const PRESETS: Preset[] = [{ id: 'tabata', name: 'Tabata', work: 20, rest: 10, rounds: 8 }, { id: 'hiit', name: 'HIIT', work: 40, rest: 20, rounds: 10 }, { id: 'emom', name: 'EMOM', work: 60, rest: 0, rounds: 10 }];

let rev = 0; const subs = new Set<() => void>();
export const ping = () => { rev++; subs.forEach(f => f()); };
const sub = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const onData = sub;
export const useData = () => { useSyncExternalStore(sub, () => rev, () => rev); return S; };

export const status = { loaded: false, error: '', email: '', sync: '' as '' | 'Synced' | 'Syncing' | 'Offline, will sync later' | 'Sync failed, will retry', pending: 0 };

/* ---------- reading ---------- */
export const main = (): Main => S.settings.main ?? { id: 'main' };
export const setMain = (x: Partial<Main>) => save('settings', { ...main(), ...x });
export const resolve = (id: string): string => { for (let i = 0; i < 5; i++) { const to = S.exercises[id]?.into; if (!to || to === id) break; id = to; } return id; };
export const ex = (id: string): Exercise => { id = resolve(id); return S.exercises[id] ?? lib[id] ?? { id, name: 'Removed exercise', kind: 'lift', inc: 5 }; };
export const allEx = () => [...new Set([...Object.keys(S.exercises), ...Object.keys(lib)])].filter(id => resolve(id) === id).map(ex);
export const live = () => Object.values(S.sessions).find(s => !s.end);
let ixRev = 0, ixAt = -1, ix: Index = new Map(), doneList: Session[] = [];
const refresh = () => { if (ixAt !== ixRev) { doneList = Object.values(S.sessions).filter(s => s.end).sort((a, b) => b.at - a.at); ix = buildIndex(doneList, resolve); ixAt = ixRev; } };
export const index = () => { refresh(); return ix; };
export const done = () => { refresh(); return doneList; };

/* ---------- writing: phone first, then the database ---------- */
let chain: Promise<any> = Promise.resolve();
function write(rows: Row[]) {
  chain = chain.then(() => DB.put(rows)).catch(() => { status.error = 'This device couldn’t save your last change. It may be out of storage.'; ping(); });
  for (const r of rows) dirty.set(r.l + '/' + r.id, r); status.pending = dirty.size; later(); return chain;
}
const touch = (l: string, was: any, now: any) => { if (l === 'exercises' || (l === 'sessions' && (was?.end || now?.end))) ixRev++; };
export function save<K extends L>(l: K, d: Lists[K]) {
  const was: any = S[l][d.id], t = Math.max(Date.now(), (was?.updated ?? 0) + 1), x: any = { ...d, updated: t };
  (S[l] as any)[d.id] = x; touch(l, was, x); write([{ l, id: d.id, d: x, t, dirty: 1 }]); ping();
}
export function drop(l: L, id: string) {
  const was: any = S[l][id]; if (!was) return; delete S[l][id]; touch(l, was, null);
  write([{ l, id, d: null, t: Math.max(Date.now(), (was.updated ?? 0) + 1), dirty: 1 }]); ping();
}

/* ---------- syncing ---------- */
export const sb: SupabaseClient = createClient('https://bucddsxqcszaswkoytxb.supabase.co', 'sb_publishable_drTkeG5R_j6bZCN4-wEtew_WCEbzG1j', { auth: { storage: authStorage, storageKey: 'top-set-auth', autoRefreshToken: true, persistSession: true, detectSessionInUrl: false } });
const dirty = new Map<string, Row>(); let timer: any, busy = false, again = false;
const later = (ms = 800) => { clearTimeout(timer); timer = setTimeout(sync, ms); };
export async function sync() {
  if (!status.email || !status.loaded) return;
  if (busy) { again = true; return; }
  busy = true; status.sync = 'Syncing'; ping(); let offline = false;
  try {
    while (dirty.size) {
      const rows = [...dirty.values()].slice(0, 100);
      const { error } = await sb.rpc('top_set_push', { rows: rows.map(r => ({ list: r.l, id: r.id, doc: r.d, updated: r.t })) }); if (error) throw error;
      for (const r of rows) if (dirty.get(r.l + '/' + r.id) === r) dirty.delete(r.l + '/' + r.id);
      chain = chain.then(() => DB.clean(rows)); await chain; status.pending = dirty.size;
    }
    const since: string = (await DB.get('cursor')) ?? '1970-01-01T00:00:00Z', from = new Date(Math.max(0, new Date(since).getTime() - 15000)).toISOString(); let cursor = since;
    for (let p = 0; ; p += 500) {
      const { data, error } = await sb.from('top_set_docs').select('list,id,doc,updated,synced_at').gte('synced_at', from).order('synced_at').order('list').order('id').range(p, p + 499); if (error) throw error;
      const fresh: Row[] = [];
      for (const r of data) {
        cursor = r.synced_at; const l = r.list as L, mine: any = S[l]?.[r.id], waiting = dirty.get(l + '/' + r.id);
        if (!S[l] || (mine?.updated ?? 0) >= r.updated || (waiting && waiting.t >= r.updated) || (!mine && !r.doc)) continue;
        if (r.doc) (S[l] as any)[r.id] = { ...r.doc, updated: r.updated }; else delete S[l][r.id];
        touch(l, mine, r.doc); fresh.push({ l, id: r.id, d: r.doc, t: r.updated, dirty: 0 });
      }
      if (fresh.length) { chain = chain.then(() => DB.put(fresh)); await chain; }
      if (data.length < 500) break;
    }
    await DB.set('cursor', cursor); status.sync = 'Synced';
  } catch (e: any) { offline = true; status.sync = /network|fetch|load failed/i.test(String(e?.message)) ? 'Offline, will sync later' : 'Sync failed, will retry'; }
  busy = false; status.pending = dirty.size; ping();
  if (again) { again = false; later(200); } else if (offline) later(30000);
}
export async function signIn(email: string, password: string) { const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password }); if (error) return /invalid/i.test(error.message) ? 'That email or password isn’t right.' : /network|fetch/i.test(error.message) ? 'No connection. Try again when you’re online.' : error.message; return ''; }
export async function signOut() { await sb.auth.signOut({ scope: 'local' }); status.email = ''; status.sync = ''; ping(); }

/* ---------- starting ---------- */
export async function boot() {
  try {
    for (const r of await DB.all()) { if (r.d) (S as any)[r.l][r.id] = { ...r.d, updated: r.t }; if (r.dirty) dirty.set(r.l + '/' + r.id, r); }
    ixRev++; status.pending = dirty.size; status.loaded = true;
  } catch { status.error = 'Your saved workouts didn’t open. Close the app and open it again.'; }
  ping();
  sb.auth.onAuthStateChange((_e, s) => { const was = status.email; status.email = s?.user.email ?? ''; ping(); if (status.email && status.email !== was) setTimeout(sync, 0); });
  AppState.addEventListener('change', a => { if (a === 'active') { sb.auth.startAutoRefresh(); sync(); } else sb.auth.stopAutoRefresh(); });
}

/* ---------- import and backup ---------- */
export async function importFile(text: string): Promise<string> {
  const rows: Row[] = [], now = Date.now();
  const add = (l: L, d: any) => { const was: any = S[l][d.id], t = Math.max(now, (was?.updated ?? 0) + 1), x = { ...d, updated: t }; (S[l] as any)[d.id] = x; rows.push({ l, id: d.id, d: x, t, dirty: 1 }); };
  let msg = '';
  if (text.trimStart().startsWith('{')) {
    let f: any; try { f = JSON.parse(text); } catch { throw new Error('That file is damaged. Try exporting it again.'); }
    if (f.app !== 'top-set') throw new Error('That isn’t a Top Set file.');
    const newer = (l: L, d: any) => !S[l][d.id] || (d.updated ?? 0) > ((S[l][d.id] as any).updated ?? 0);
    let a = 0, p = 0; for (const s of f.sessions ?? []) if (newer('sessions', s)) { add('sessions', s); a++; }
    for (const x of f.programs ?? []) if (newer('programs', x)) { add('programs', x); p++; }
    for (const x of f.exercises ?? []) if (newer('exercises', x)) add('exercises', x);
    for (const x of f.settings ?? []) add('settings', { ...x, ...(S.settings[x.id] ?? {}) });
    msg = `Added ${a} workouts and ${p} programs.`;
  } else {
    const have = new Set<number>(); for (const s of Object.values(S.sessions)) for (const i of s.items) for (const x of i.sets) if (x.at) have.add(x.at);
    const r = importSetgraph(text, id => S.exercises[id] ?? lib[id], have);
    for (const e of Object.values(r.exercises)) add('exercises', e);
    for (const s of r.sessions) { while (S.sessions[s.id]) s.id += 'b'; add('sessions', s); }
    msg = r.count ? `Added ${r.count} sets in ${r.sessions.length} workouts.` : 'Everything in that file was already here.';
  }
  ixRev++; await write(rows); ping(); return msg;
}
export const backup = () => JSON.stringify({ app: 'top-set', version: 1, made: Date.now(), programs: Object.values(S.programs), sessions: Object.values(S.sessions), exercises: Object.values(S.exercises), settings: Object.values(S.settings) });
export function newExercise(name: string, kind: Exercise['kind']): Exercise { let id = slug(name); if (S.exercises[id] || lib[id]) id += '-' + uid().slice(-4); const e: Exercise = { id, name: name.trim(), kind, inc: 5 }; save('exercises', e); return e; }
export { isDone };
