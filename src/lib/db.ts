import * as SQLite from 'expo-sqlite';
// Everything is saved on this phone first. Row = one program, session, exercise or setting.
export type Row = { l: string; id: string; d: any; t: number; dirty: 0 | 1 };
let dbp: Promise<SQLite.SQLiteDatabase> | null = null;
const open = () => dbp ??= (async () => {
  const db = await SQLite.openDatabaseAsync('top-set.db');
  await db.execAsync(`PRAGMA journal_mode = WAL; CREATE TABLE IF NOT EXISTS docs (l TEXT NOT NULL, id TEXT NOT NULL, d TEXT, t INTEGER NOT NULL, dirty INTEGER NOT NULL, PRIMARY KEY (l, id)); CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT);`);
  return db;
})();
export const DB = {
  async all(): Promise<Row[]> { return (await (await open()).getAllAsync<any>('SELECT * FROM docs')).map(r => ({ ...r, d: r.d ? JSON.parse(r.d) : null })); },
  async put(rows: Row[]) {
    const db = await open();
    await db.withExclusiveTransactionAsync(async tx => { for (const r of rows) await tx.runAsync('INSERT OR REPLACE INTO docs (l, id, d, t, dirty) VALUES (?, ?, ?, ?, ?)', r.l, r.id, r.d ? JSON.stringify(r.d) : null, r.t, r.dirty); });
  },
  async clean(rows: Row[]) { const db = await open(); await db.withExclusiveTransactionAsync(async tx => { for (const r of rows) await tx.runAsync('UPDATE docs SET dirty = 0 WHERE l = ? AND id = ? AND t = ?', r.l, r.id, r.t); }); },
  async get(k: string) { const r = await (await open()).getFirstAsync<{ v: string }>('SELECT v FROM meta WHERE k = ?', k); return r ? JSON.parse(r.v) : null; },
  async set(k: string, v: any) { await (await open()).runAsync('INSERT OR REPLACE INTO meta (k, v) VALUES (?, ?)', k, JSON.stringify(v)); },
};
