import type { Row } from './db';
export type { Row };
let dbp: Promise<IDBDatabase> | null = null;
const open = () => dbp ??= new Promise((ok, no) => { const r = indexedDB.open('top-set', 1); r.onupgradeneeded = () => { r.result.createObjectStore('docs'); r.result.createObjectStore('meta'); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const run = async (store: string, mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest | void): Promise<any> => { const db = await open(); return new Promise((ok, no) => { const t = db.transaction(store, mode), r = f(t.objectStore(store)); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error); }); };
export const DB = {
  all: (): Promise<Row[]> => run('docs', 'readonly', s => s.getAll()),
  put: (rows: Row[]) => run('docs', 'readwrite', s => { for (const r of rows) s.put(r, r.l + '/' + r.id); }),
  clean: (rows: Row[]) => run('docs', 'readwrite', s => { for (const r of rows) { const k = r.l + '/' + r.id, g = s.get(k); g.onsuccess = () => { if (g.result?.t === r.t) s.put({ ...g.result, dirty: 0 }, k); }; } }),
  get: async (k: string) => (await run('meta', 'readonly', s => s.get(k))) ?? null,
  set: (k: string, v: any) => run('meta', 'readwrite', s => s.put(v, k)),
};
