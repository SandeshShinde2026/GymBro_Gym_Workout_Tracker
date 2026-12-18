import { getDatabase } from '@/database/sqlite/client';
import { syncQueueRepository } from '@/database/repositories/syncQueueRepository';
import type { AnalyticsRange, BodyWeightEntry } from '@/types/models';
import { getRangeStartDateISO, nowUTCISO } from '@/utils/dates';
import { generateUUID } from '@/utils/uuid';

interface BodyWeightRow {
  id: string;
  user_id: string;
  weight: number;
  recorded_at: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

function mapRow(row: BodyWeightRow): BodyWeightEntry {
  return {
    id: row.id,
    userId: row.user_id,
    weight: row.weight,
    recordedAt: row.recorded_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  };
}

export const bodyWeightRepository = {
  async list(
    userId: string,
    range: AnalyticsRange = 'all',
    todayISO?: string
  ): Promise<BodyWeightEntry[]> {
    const db = await getDatabase();
    const startISO =
      todayISO && range !== 'all' ? getRangeStartDateISO(range, todayISO) : null;

    const rows = startISO
      ? await db.getAllAsync<BodyWeightRow>(
          `SELECT * FROM body_weight_entries
           WHERE user_id = ? AND deleted_at IS NULL AND substr(recorded_at, 1, 10) >= ?
           ORDER BY recorded_at DESC`,
          [userId, startISO]
        )
      : await db.getAllAsync<BodyWeightRow>(
          `SELECT * FROM body_weight_entries
           WHERE user_id = ? AND deleted_at IS NULL
           ORDER BY recorded_at DESC`,
          [userId]
        );

    return rows.map(mapRow);
  },

  async getLatest(userId: string): Promise<BodyWeightEntry | null> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<BodyWeightRow>(
      `SELECT * FROM body_weight_entries
       WHERE user_id = ? AND deleted_at IS NULL
       ORDER BY recorded_at DESC LIMIT 1`,
      [userId]
    );
    return row ? mapRow(row) : null;
  },

  async addEntry(
    userId: string,
    weightKg: number,
    recordedAt = nowUTCISO()
  ): Promise<BodyWeightEntry> {
    const db = await getDatabase();
    const now = nowUTCISO();
    const id = generateUUID();

    await db.runAsync(
      `INSERT INTO body_weight_entries (id, user_id, weight, recorded_at, created_at, updated_at, deleted_at)
       VALUES (?, ?, ?, ?, ?, ?, NULL)`,
      [id, userId, weightKg, recordedAt, now, now]
    );

    await syncQueueRepository.enqueue('body_weight_entries', id, 'upsert', {
      id,
      user_id: userId,
      weight: weightKg,
      recorded_at: recordedAt,
      created_at: now,
      updated_at: now,
      deleted_at: null,
    });

    return {
      id,
      userId,
      weight: weightKg,
      recordedAt,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };
  },

  async deleteEntry(id: string, userId: string): Promise<void> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<BodyWeightRow>(
      `SELECT * FROM body_weight_entries WHERE id = ? AND user_id = ?`,
      [id, userId]
    );
    if (!row) return;
    const now = nowUTCISO();
    await db.runAsync(
      `UPDATE body_weight_entries SET deleted_at = ?, updated_at = ? WHERE id = ? AND user_id = ?`,
      [now, now, id, userId]
    );
    await syncQueueRepository.enqueue('body_weight_entries', id, 'upsert', {
      id,
      user_id: userId,
      weight: row.weight,
      recorded_at: row.recorded_at,
      created_at: row.created_at,
      updated_at: now,
      deleted_at: now,
    });
  },
};
