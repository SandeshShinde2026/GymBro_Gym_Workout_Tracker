import type { SQLiteDatabase } from 'expo-sqlite';
import { SEEDED_EXERCISES } from '@/database/seeds/exercises';

const SCHEMA_VERSION = 5;

async function seedBuiltInExercises(db: SQLiteDatabase): Promise<void> {
  const now = new Date().toISOString();
  await db.withTransactionAsync(async () => {
    for (const ex of SEEDED_EXERCISES) {
      await db.runAsync(
        `INSERT OR IGNORE INTO exercises (
          id, user_id, name, primary_muscle_group, secondary_muscle_groups,
          equipment, category, instructions, media_url, is_custom, created_at, updated_at, deleted_at
        ) VALUES (?, NULL, ?, ?, ?, ?, ?, ?, NULL, 0, ?, ?, NULL)`,
        [
          ex.id,
          ex.name,
          ex.primaryMuscleGroup,
          JSON.stringify(ex.secondaryMuscleGroups),
          ex.equipment,
          ex.category,
          ex.instructions,
          now,
          now,
        ]
      );
    }
  });
}

export async function runMigrations(db: SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version;');
  const currentVersion = row?.user_version ?? 0;

  if (currentVersion < 1) {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY NOT NULL,
        email TEXT NOT NULL,
        display_name TEXT NOT NULL DEFAULT 'Athlete',
        preferred_unit TEXT NOT NULL DEFAULT 'kg',
        height_cm REAL,
        timezone TEXT NOT NULL DEFAULT 'UTC',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS exercises (
        id TEXT PRIMARY KEY NOT NULL,
        user_id TEXT,
        name TEXT NOT NULL,
        primary_muscle_group TEXT NOT NULL,
        secondary_muscle_groups TEXT NOT NULL DEFAULT '[]',
        equipment TEXT NOT NULL DEFAULT 'Barbell',
        category TEXT NOT NULL,
        instructions TEXT NOT NULL DEFAULT '',
        media_url TEXT,
        is_custom INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT
      );
      CREATE INDEX IF NOT EXISTS idx_exercises_category ON exercises(category);
      CREATE INDEX IF NOT EXISTS idx_exercises_user ON exercises(user_id);

      CREATE TABLE IF NOT EXISTS workout_sessions (
        id TEXT PRIMARY KEY NOT NULL,
        user_id TEXT NOT NULL,
        workout_name TEXT NOT NULL,
        workout_date TEXT NOT NULL,
        started_at TEXT NOT NULL,
        completed_at TEXT,
        paused_at TEXT,
        accumulated_pause_seconds INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'in_progress',
        notes TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT
      );
      CREATE INDEX IF NOT EXISTS idx_sessions_user_date ON workout_sessions(user_id, workout_date);
      CREATE INDEX IF NOT EXISTS idx_sessions_status ON workout_sessions(user_id, status);

      CREATE TABLE IF NOT EXISTS workout_exercises (
        id TEXT PRIMARY KEY NOT NULL,
        workout_session_id TEXT NOT NULL REFERENCES workout_sessions(id) ON DELETE CASCADE,
        exercise_id TEXT NOT NULL REFERENCES exercises(id),
        exercise_order INTEGER NOT NULL DEFAULT 0,
        notes TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT
      );
      CREATE INDEX IF NOT EXISTS idx_we_session ON workout_exercises(workout_session_id);
      CREATE INDEX IF NOT EXISTS idx_we_exercise ON workout_exercises(exercise_id);

      CREATE TABLE IF NOT EXISTS workout_sets (
        id TEXT PRIMARY KEY NOT NULL,
        workout_exercise_id TEXT NOT NULL REFERENCES workout_exercises(id) ON DELETE CASCADE,
        set_number INTEGER NOT NULL,
        weight REAL NOT NULL DEFAULT 0,
        target_reps INTEGER,
        actual_reps INTEGER NOT NULL DEFAULT 0,
        set_type TEXT NOT NULL DEFAULT 'normal',
        is_completed INTEGER NOT NULL DEFAULT 0,
        notes TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT
      );
      CREATE INDEX IF NOT EXISTS idx_ws_we ON workout_sets(workout_exercise_id);

      CREATE TABLE IF NOT EXISTS personal_records (
        id TEXT PRIMARY KEY NOT NULL,
        user_id TEXT NOT NULL,
        exercise_id TEXT NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
        record_type TEXT NOT NULL,
        weight REAL NOT NULL,
        reps INTEGER NOT NULL,
        value REAL NOT NULL,
        achieved_at TEXT NOT NULL,
        workout_set_id TEXT NOT NULL REFERENCES workout_sets(id) ON DELETE CASCADE,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        UNIQUE(user_id, exercise_id, record_type)
      );
      CREATE INDEX IF NOT EXISTS idx_pr_user_exercise ON personal_records(user_id, exercise_id);

      CREATE TABLE IF NOT EXISTS workout_templates (
        id TEXT PRIMARY KEY NOT NULL,
        user_id TEXT NOT NULL,
        name TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT
      );

      CREATE TABLE IF NOT EXISTS template_exercises (
        id TEXT PRIMARY KEY NOT NULL,
        template_id TEXT NOT NULL REFERENCES workout_templates(id) ON DELETE CASCADE,
        exercise_id TEXT NOT NULL REFERENCES exercises(id),
        exercise_order INTEGER NOT NULL DEFAULT 0,
        target_sets INTEGER NOT NULL DEFAULT 3,
        target_reps INTEGER,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT
      );
      CREATE INDEX IF NOT EXISTS idx_te_template ON template_exercises(template_id);

      CREATE TABLE IF NOT EXISTS fitness_goals (
        id TEXT PRIMARY KEY NOT NULL,
        user_id TEXT NOT NULL,
        title TEXT NOT NULL,
        goal_type TEXT NOT NULL,
        exercise_id TEXT,
        muscle_group TEXT,
        starting_value REAL NOT NULL DEFAULT 0,
        target_value REAL NOT NULL,
        current_value REAL NOT NULL DEFAULT 0,
        target_date TEXT,
        status TEXT NOT NULL DEFAULT 'active',
        achieved_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT
      );

      CREATE TABLE IF NOT EXISTS body_weight_entries (
        id TEXT PRIMARY KEY NOT NULL,
        user_id TEXT NOT NULL,
        weight REAL NOT NULL,
        recorded_at TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT
      );
      CREATE INDEX IF NOT EXISTS idx_bw_user_recorded ON body_weight_entries(user_id, recorded_at);

      CREATE TABLE IF NOT EXISTS sync_queue (
        id TEXT PRIMARY KEY NOT NULL,
        entity_type TEXT NOT NULL,
        entity_id TEXT NOT NULL,
        operation TEXT NOT NULL,
        payload TEXT NOT NULL,
        created_at TEXT NOT NULL,
        retry_count INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'pending',
        last_error TEXT
      );

      CREATE TABLE IF NOT EXISTS sync_meta (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS app_preferences (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL
      );
    `);

    await db.execAsync(`PRAGMA user_version = 1;`);
  }

  if (currentVersion < 2) {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS weekly_plan_days (
        id TEXT PRIMARY KEY NOT NULL,
        user_id TEXT NOT NULL,
        day_of_week INTEGER NOT NULL CHECK (day_of_week >= 0 AND day_of_week <= 6),
        day_name TEXT NOT NULL DEFAULT '',
        is_rest_day INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        UNIQUE(user_id, day_of_week)
      );
      CREATE INDEX IF NOT EXISTS idx_wpd_user ON weekly_plan_days(user_id);

      CREATE TABLE IF NOT EXISTS weekly_plan_exercises (
        id TEXT PRIMARY KEY NOT NULL,
        weekly_plan_day_id TEXT NOT NULL REFERENCES weekly_plan_days(id) ON DELETE CASCADE,
        exercise_id TEXT NOT NULL REFERENCES exercises(id),
        exercise_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT
      );
      CREATE INDEX IF NOT EXISTS idx_wpe_day ON weekly_plan_exercises(weekly_plan_day_id);
    `);

    await db.execAsync(`PRAGMA user_version = 2;`);
  }

  if (currentVersion < 3) {
    await db.execAsync(`
      CREATE INDEX IF NOT EXISTS idx_exercises_category ON exercises(category);
      CREATE INDEX IF NOT EXISTS idx_exercises_equipment ON exercises(equipment);
    `);
    await seedBuiltInExercises(db);
    await db.execAsync(`PRAGMA user_version = 3;`);
  }

  if (currentVersion < 4) {
    const cols = await db.getAllAsync<{ name: string }>(`PRAGMA table_info(users);`);
    const names = new Set(cols.map((c) => c.name));
    if (!names.has('username')) {
      await db.execAsync(`ALTER TABLE users ADD COLUMN username TEXT;`);
    }
    if (!names.has('share_stats_with_bros')) {
      await db.execAsync(
        `ALTER TABLE users ADD COLUMN share_stats_with_bros INTEGER NOT NULL DEFAULT 1;`
      );
    }
    await db.execAsync(`PRAGMA user_version = 4;`);
  }

  if (currentVersion < 5) {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS daily_steps (
        id TEXT PRIMARY KEY NOT NULL,
        user_id TEXT NOT NULL,
        date TEXT NOT NULL,
        steps INTEGER NOT NULL DEFAULT 0,
        goal INTEGER NOT NULL DEFAULT 10000,
        source TEXT NOT NULL DEFAULT 'sensor',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        synced_at TEXT,
        UNIQUE(user_id, date)
      );
      CREATE INDEX IF NOT EXISTS idx_daily_steps_user_date ON daily_steps(user_id, date DESC);

      CREATE TABLE IF NOT EXISTS step_hourly_buckets (
        date TEXT NOT NULL,
        hour INTEGER NOT NULL CHECK (hour >= 0 AND hour <= 23),
        hardware_steps INTEGER NOT NULL DEFAULT 0,
        health_connect_steps INTEGER NOT NULL DEFAULT 0,
        fused_steps INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL,
        PRIMARY KEY (date, hour)
      );

      CREATE TABLE IF NOT EXISTS step_sensor_state (
        id TEXT PRIMARY KEY NOT NULL,
        last_raw_steps INTEGER NOT NULL DEFAULT 0,
        last_boot_time_ms INTEGER NOT NULL DEFAULT 0,
        last_snapshot_at TEXT NOT NULL
      );
    `);
    await db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION};`);
  }
}
