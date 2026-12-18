import { getDatabase } from '@/database/sqlite/client';
import type { SyncEntityType, SyncOperation, SyncQueueItem } from '@/types/models';
import { nowUTCISO } from '@/utils/dates';
import { generateUUID } from '@/utils/uuid';

export const syncQueueRepository = {
  async enqueue(
    entityType: SyncEntityType,
    entityId: string,
    operation: SyncOperation,
    payload: Record<string, unknown>
  ): Promise<void> {
    const db = await getDatabase();
    const now = nowUTCISO();
    // Collapse redundant pending queue items for the same entity
    await db.runAsync(
      `DELETE FROM sync_queue WHERE entity_type = ? AND entity_id = ? AND status = 'pending'`,
      [entityType, entityId]
    );
    await db.runAsync(
      `INSERT INTO sync_queue (id, entity_type, entity_id, operation, payload, created_at, retry_count, status, last_error)
       VALUES (?, ?, ?, ?, ?, ?, 0, 'pending', NULL)`,
      [generateUUID(), entityType, entityId, operation, JSON.stringify(payload), now]
    );
  },

  async listPending(): Promise<SyncQueueItem[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<{
      id: string;
      entity_type: SyncEntityType;
      entity_id: string;
      operation: SyncOperation;
      payload: string;
      created_at: string;
      retry_count: number;
      status: 'pending' | 'failed';
      last_error: string | null;
    }>(
      `SELECT * FROM sync_queue ORDER BY created_at ASC`
    );

    return rows.map((r) => ({
      id: r.id,
      entityType: r.entity_type,
      entityId: r.entity_id,
      operation: r.operation,
      payload: r.payload,
      createdAt: r.created_at,
      retryCount: r.retry_count,
      status: r.status,
      lastError: r.last_error,
    }));
  },

  async getPendingCount(): Promise<number> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<{ count: number }>(
      `SELECT COUNT(*) as count FROM sync_queue`
    );
    return row?.count ?? 0;
  },

  async remove(id: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(`DELETE FROM sync_queue WHERE id = ?`, [id]);
  },

  async markFailed(id: string, errorMessage: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      `UPDATE sync_queue SET retry_count = retry_count + 1, status = 'failed', last_error = ? WHERE id = ?`,
      [errorMessage, id]
    );
  },

  async resetFailedToPending(): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(`UPDATE sync_queue SET status = 'pending' WHERE status = 'failed'`);
  },

  async getMeta(key: string): Promise<string | null> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<{ value: string }>(
      `SELECT value FROM sync_meta WHERE key = ?`,
      [key]
    );
    return row?.value ?? null;
  },

  async setMeta(key: string, value: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      `INSERT INTO sync_meta (key, value) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
      [key, value]
    );
  },
};
