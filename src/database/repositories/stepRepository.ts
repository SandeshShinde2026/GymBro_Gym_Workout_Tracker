import { getDatabase } from '@/database/sqlite/client';
import { syncQueueRepository } from '@/database/repositories/syncQueueRepository';
import type {
  DailyStepsEntry,
  StepHourlyBucket,
  StepSensorState,
  StepSource,
} from '@/types/models';
import { addDaysISO, getTodayDeviceDateISO, nowUTCISO } from '@/utils/dates';
import { generateUUID } from '@/utils/uuid';

interface DailyStepsRow {
  id: string;
  user_id: string;
  date: string;
  steps: number;
  goal: number;
  source: string;
  created_at: string;
  updated_at: string;
  synced_at: string | null;
}

interface HourlyBucketRow {
  date: string;
  hour: number;
  hardware_steps: number;
  health_connect_steps: number;
  fused_steps: number;
  updated_at: string;
}

interface SensorStateRow {
  id: string;
  last_raw_steps: number;
  last_boot_time_ms: number;
  last_snapshot_at: string;
}

function mapDailyRow(row: DailyStepsRow): DailyStepsEntry {
  return {
    id: row.id,
    userId: row.user_id,
    date: row.date,
    steps: Number(row.steps ?? 0),
    goal: Number(row.goal ?? 10000),
    source: (row.source as StepSource) ?? 'sensor',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    syncedAt: row.synced_at,
  };
}

function mapBucketRow(row: HourlyBucketRow): StepHourlyBucket {
  return {
    date: row.date,
    hour: Number(row.hour),
    hardwareSteps: Number(row.hardware_steps ?? 0),
    healthConnectSteps: Number(row.health_connect_steps ?? 0),
    fusedSteps: Number(row.fused_steps ?? 0),
    updatedAt: row.updated_at,
  };
}

export function fuseHourlyBucketValues(hardwareSteps: number, healthConnectSteps: number): number {
  return Math.max(0, Math.round(Math.max(hardwareSteps, healthConnectSteps)));
}

export const stepRepository = {
  async getByDate(userId: string, date = getTodayDeviceDateISO()): Promise<DailyStepsEntry | null> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<DailyStepsRow>(
      `SELECT * FROM daily_steps WHERE user_id = ? AND date = ?`,
      [userId, date]
    );
    return row ? mapDailyRow(row) : null;
  },

  async listRecent(
    userId: string,
    days = 30,
    todayISO = getTodayDeviceDateISO()
  ): Promise<DailyStepsEntry[]> {
    const db = await getDatabase();
    const startISO = addDaysISO(todayISO, -(days - 1));
    const rows = await db.getAllAsync<DailyStepsRow>(
      `SELECT * FROM daily_steps
       WHERE user_id = ? AND date >= ? AND date <= ?
       ORDER BY date ASC`,
      [userId, startISO, todayISO]
    );
    return rows.map(mapDailyRow);
  },

  async upsertDailySteps(
    userId: string,
    date: string,
    steps: number,
    goal: number,
    source: StepSource
  ): Promise<DailyStepsEntry> {
    const db = await getDatabase();
    const cleanSteps = Math.max(0, Math.round(steps));
    const cleanGoal = Math.max(500, Math.round(goal));
    const existing = await this.getByDate(userId, date);
    const now = nowUTCISO();

    if (
      existing &&
      existing.steps === cleanSteps &&
      existing.goal === cleanGoal &&
      existing.source === source
    ) {
      return existing;
    }

    const id = existing?.id ?? generateUUID();
    const createdAt = existing?.createdAt ?? now;

    await db.runAsync(
      `INSERT INTO daily_steps (id, user_id, date, steps, goal, source, created_at, updated_at, synced_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL)
       ON CONFLICT(user_id, date) DO UPDATE SET
         steps = excluded.steps,
         goal = excluded.goal,
         source = excluded.source,
         updated_at = excluded.updated_at,
         synced_at = NULL`,
      [id, userId, date, cleanSteps, cleanGoal, source, createdAt, now]
    );

    await syncQueueRepository.enqueue('daily_steps', id, 'upsert', {
      id,
      user_id: userId,
      date,
      steps: cleanSteps,
      goal: cleanGoal,
      source,
      created_at: createdAt,
      updated_at: now,
    });

    return {
      id,
      userId,
      date,
      steps: cleanSteps,
      goal: cleanGoal,
      source,
      createdAt,
      updatedAt: now,
      syncedAt: null,
    };
  },

  async getHourlyBuckets(date: string): Promise<StepHourlyBucket[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<HourlyBucketRow>(
      `SELECT * FROM step_hourly_buckets WHERE date = ? ORDER BY hour ASC`,
      [date]
    );
    return rows.map(mapBucketRow);
  },

  async mergeHourlyBuckets(
    date: string,
    updates: Array<{
      hour: number;
      hardwareSteps?: number;
      healthConnectSteps?: number;
    }>
  ): Promise<{ buckets: StepHourlyBucket[]; totalSteps: number }> {
    const db = await getDatabase();
    const now = nowUTCISO();
    const existingRows = await this.getHourlyBuckets(date);
    const byHour = new Map<number, StepHourlyBucket>();
    for (const b of existingRows) {
      byHour.set(b.hour, b);
    }

    await db.withTransactionAsync(async () => {
      for (const u of updates) {
        if (u.hour < 0 || u.hour > 23) continue;
        const prev = byHour.get(u.hour);
        const hardwareSteps = Math.max(
          prev?.hardwareSteps ?? 0,
          Math.max(0, Math.round(u.hardwareSteps ?? 0))
        );
        const healthConnectSteps = Math.max(
          prev?.healthConnectSteps ?? 0,
          Math.max(0, Math.round(u.healthConnectSteps ?? 0))
        );
        const fusedSteps = fuseHourlyBucketValues(hardwareSteps, healthConnectSteps);

        await db.runAsync(
          `INSERT INTO step_hourly_buckets (
            date, hour, hardware_steps, health_connect_steps, fused_steps, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?)
          ON CONFLICT(date, hour) DO UPDATE SET
            hardware_steps = excluded.hardware_steps,
            health_connect_steps = excluded.health_connect_steps,
            fused_steps = excluded.fused_steps,
            updated_at = excluded.updated_at`,
          [date, u.hour, hardwareSteps, healthConnectSteps, fusedSteps, now]
        );

        byHour.set(u.hour, {
          date,
          hour: u.hour,
          hardwareSteps,
          healthConnectSteps,
          fusedSteps,
          updatedAt: now,
        });
      }
    });

    const buckets = Array.from(byHour.values()).sort((a, b) => a.hour - b.hour);
    const totalSteps = buckets.reduce((sum, b) => sum + b.fusedSteps, 0);
    return { buckets, totalSteps };
  },

  async addHardwareDeltaToCurrentHour(
    date: string,
    hour: number,
    deltaSteps: number
  ): Promise<number> {
    if (deltaSteps <= 0) {
      const existing = await this.getHourlyBuckets(date);
      return existing.reduce((sum, b) => sum + b.fusedSteps, 0);
    }
    const existing = await this.getHourlyBuckets(date);
    const current = existing.find((b) => b.hour === hour);
    const nextHardware = (current?.hardwareSteps ?? 0) + Math.round(deltaSteps);
    const res = await this.mergeHourlyBuckets(date, [
      { hour, hardwareSteps: nextHardware },
    ]);
    return res.totalSteps;
  },

  async clearHourlyBucketsForDate(date: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(`DELETE FROM step_hourly_buckets WHERE date = ?`, [date]);
  },

  async getSensorState(): Promise<StepSensorState | null> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<SensorStateRow>(
      `SELECT * FROM step_sensor_state WHERE id = 'default'`
    );
    if (!row) return null;
    return {
      lastRawSteps: Number(row.last_raw_steps ?? 0),
      lastBootTimeMs: Number(row.last_boot_time_ms ?? 0),
      lastSnapshotAt: row.last_snapshot_at,
    };
  },

  async saveSensorState(lastRawSteps: number, lastBootTimeMs: number): Promise<void> {
    const db = await getDatabase();
    const now = nowUTCISO();
    await db.runAsync(
      `INSERT INTO step_sensor_state (id, last_raw_steps, last_boot_time_ms, last_snapshot_at)
       VALUES ('default', ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         last_raw_steps = excluded.last_raw_steps,
         last_boot_time_ms = excluded.last_boot_time_ms,
         last_snapshot_at = excluded.last_snapshot_at`,
      [Math.max(0, Math.round(lastRawSteps)), Math.round(lastBootTimeMs), now]
    );
  },
};
