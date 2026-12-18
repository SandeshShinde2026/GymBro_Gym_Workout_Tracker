import * as SQLite from 'expo-sqlite';
import { runMigrations } from './migrations';

let dbInstance: SQLite.SQLiteDatabase | null = null;
let initPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (dbInstance) return dbInstance;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const db = await SQLite.openDatabaseAsync('gymbro.db');
    await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
    await runMigrations(db);
    dbInstance = db;
    return db;
  })();

  try {
    return await initPromise;
  } catch (err) {
    initPromise = null;
    throw err;
  }
}

export async function resetLocalUserTables(userId: string): Promise<void> {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM personal_records WHERE user_id = ?', [userId]);
    await db.runAsync('DELETE FROM body_weight_entries WHERE user_id = ?', [userId]);
    await db.runAsync('DELETE FROM fitness_goals WHERE user_id = ?', [userId]);
    await db.runAsync('DELETE FROM workout_templates WHERE user_id = ?', [userId]);
    await db.runAsync('DELETE FROM weekly_plan_days WHERE user_id = ?', [userId]);
    await db.runAsync('DELETE FROM workout_sessions WHERE user_id = ?', [userId]);
    await db.runAsync('DELETE FROM exercises WHERE user_id = ? AND is_custom = 1', [userId]);
    await db.runAsync('DELETE FROM users WHERE id = ?', [userId]);
    await db.runAsync('DELETE FROM sync_queue');
    await db.runAsync('DELETE FROM sync_meta');
  });
}
