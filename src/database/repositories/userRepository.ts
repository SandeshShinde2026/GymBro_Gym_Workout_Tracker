import { getDatabase } from '@/database/sqlite/client';
import { syncQueueRepository } from '@/database/repositories/syncQueueRepository';
import type { UserProfile, WeightUnit } from '@/types/models';
import { getDeviceTimezone, nowUTCISO } from '@/utils/dates';

interface UserRow {
  id: string;
  email: string;
  display_name: string;
  username?: string | null;
  share_stats_with_bros?: number | null;
  preferred_unit: WeightUnit;
  height_cm: number | null;
  timezone: string;
  created_at: string;
  updated_at: string;
}

function mapUserRow(row: UserRow): UserProfile {
  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    username: row.username ?? null,
    shareStatsWithBros: row.share_stats_with_bros !== 0,
    preferredUnit: row.preferred_unit === 'lbs' ? 'lbs' : 'kg',
    heightCm: row.height_cm,
    timezone: row.timezone || 'UTC',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export const userRepository = {
  async getById(userId: string): Promise<UserProfile | null> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<UserRow>(`SELECT * FROM users WHERE id = ?`, [userId]);
    return row ? mapUserRow(row) : null;
  },

  async upsertLocal(profile: UserProfile, enqueueSync = true): Promise<UserProfile> {
    const db = await getDatabase();
    await db.runAsync(
      `INSERT INTO users (id, email, display_name, username, share_stats_with_bros, preferred_unit, height_cm, timezone, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         email = excluded.email,
         display_name = excluded.display_name,
         username = excluded.username,
         share_stats_with_bros = excluded.share_stats_with_bros,
         preferred_unit = excluded.preferred_unit,
         height_cm = excluded.height_cm,
         timezone = excluded.timezone,
         updated_at = excluded.updated_at`,
      [
        profile.id,
        profile.email,
        profile.displayName,
        profile.username,
        profile.shareStatsWithBros ? 1 : 0,
        profile.preferredUnit,
        profile.heightCm,
        profile.timezone,
        profile.createdAt,
        profile.updatedAt,
      ]
    );

    if (enqueueSync) {
      await syncQueueRepository.enqueue('users', profile.id, 'upsert', {
        id: profile.id,
        email: profile.email,
        display_name: profile.displayName,
        username: profile.username,
        share_stats_with_bros: profile.shareStatsWithBros,
        preferred_unit: profile.preferredUnit,
        height_cm: profile.heightCm,
        timezone: profile.timezone,
        created_at: profile.createdAt,
        updated_at: profile.updatedAt,
      });
    }

    return profile;
  },

  async ensureLocalProfile(params: {
    id: string;
    email: string;
    displayName?: string;
    username?: string | null;
  }): Promise<UserProfile> {
    const existing = await this.getById(params.id);
    if (existing) return existing;
    const now = nowUTCISO();
    const rawSlug = (params.email.split('@')[0] || 'athlete')
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '');
    const profile: UserProfile = {
      id: params.id,
      email: params.email,
      displayName: params.displayName || params.email.split('@')[0] || 'Athlete',
      username: params.username !== undefined ? params.username : rawSlug || 'athlete',
      shareStatsWithBros: true,
      preferredUnit: 'kg',
      heightCm: null,
      timezone: getDeviceTimezone(),
      createdAt: now,
      updatedAt: now,
    };
    return this.upsertLocal(profile, true);
  },

  async updateProfile(
    userId: string,
    updates: Partial<
      Pick<
        UserProfile,
        'displayName' | 'username' | 'shareStatsWithBros' | 'preferredUnit' | 'heightCm' | 'timezone'
      >
    >
  ): Promise<UserProfile | null> {
    const existing = await this.getById(userId);
    if (!existing) return null;
    const updated: UserProfile = {
      ...existing,
      ...updates,
      updatedAt: nowUTCISO(),
    };
    return this.upsertLocal(updated, true);
  },

  async getPreference(key: string): Promise<string | null> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<{ value: string }>(
      `SELECT value FROM app_preferences WHERE key = ?`,
      [key]
    );
    return row?.value ?? null;
  },

  async setPreference(key: string, value: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      `INSERT INTO app_preferences (key, value) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
      [key, value]
    );
  },
};
