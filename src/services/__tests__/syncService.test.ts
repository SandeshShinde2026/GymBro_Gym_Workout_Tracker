import { syncService } from '@/services/syncService';
import { syncQueueRepository } from '@/database/repositories/syncQueueRepository';
import { useSyncStore } from '@/store/useSyncStore';
import { getSupabaseClient } from '@/services/supabase';

const mockUpsert = jest.fn();
const mockUpdateEq = jest.fn();
const mockUpdate = jest.fn((..._args: unknown[]) => ({ eq: mockUpdateEq }));
const mockDeleteEq = jest.fn();
const mockDelete = jest.fn(() => ({ eq: mockDeleteEq }));
const mockGetFirstAsync = jest.fn(async (): Promise<unknown> => null);

jest.mock('@react-native-community/netinfo', () => ({
  fetch: jest.fn(async () => ({ isConnected: true, isInternetReachable: true })),
  addEventListener: jest.fn(() => jest.fn()),
}));

jest.mock('@/database/sqlite/client', () => ({
  getDatabase: jest.fn(async () => ({
    getFirstAsync: mockGetFirstAsync,
  })),
}));

jest.mock('@/database/repositories/syncQueueRepository', () => ({
  syncQueueRepository: {
    getPendingCount: jest.fn(async () => 0),
    resetFailedToPending: jest.fn(async () => undefined),
    listPending: jest.fn(async () => []),
    markFailed: jest.fn(async () => undefined),
    remove: jest.fn(async () => undefined),
    getMeta: jest.fn(async () => null),
    setMeta: jest.fn(async () => undefined),
  },
}));

jest.mock('@/services/supabase', () => ({
  isSupabaseConfigured: true,
  getSupabaseClient: jest.fn(),
}));

describe('syncService.syncNow', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useSyncStore.getState().setSyncState({
      status: 'idle',
      pendingCount: 0,
      lastSyncedAt: null,
      lastError: null,
    });
    (getSupabaseClient as jest.Mock).mockReturnValue({
      auth: {
        getSession: jest.fn(async () => ({ data: { session: { user: { id: 'u1' } } } })),
      },
      from: jest.fn((table: string) => ({
        upsert: (payload: unknown, opts: unknown) => mockUpsert(table, payload, opts),
        update: (payload: unknown) => mockUpdate(table, payload),
        delete: mockDelete,
      })),
    });
  });

  it('continues syncing workouts, sets, and PRs even if an earlier weekly_plan_days item fails', async () => {
    (syncQueueRepository.listPending as jest.Mock).mockResolvedValue([
      {
        id: 'q1',
        entityType: 'weekly_plan_days',
        entityId: 'wpd-1',
        operation: 'upsert',
        payload: JSON.stringify({ id: 'wpd-1', user_id: 'u1', day_of_week: 4 }),
        createdAt: '2026-12-18T10:00:00Z',
      },
      {
        id: 'q2',
        entityType: 'workout_sessions',
        entityId: 'ws-1',
        operation: 'upsert',
        payload: JSON.stringify({ id: 'ws-1', user_id: 'u1', status: 'completed' }),
        createdAt: '2026-12-18T10:05:00Z',
      },
      {
        id: 'q3',
        entityType: 'personal_records',
        entityId: 'pr-1',
        operation: 'upsert',
        payload: JSON.stringify({
          id: 'pr-1',
          user_id: 'u1',
          exercise_id: 'ex-1',
          record_type: 'max_weight',
        }),
        createdAt: '2026-12-18T10:06:00Z',
      },
    ]);

    mockUpsert.mockImplementation(async (table: string) => {
      if (table === 'weekly_plan_days') {
        return { error: { message: 'fk violation' } };
      }
      return { error: null };
    });
    (syncQueueRepository.getPendingCount as jest.Mock).mockResolvedValue(1);
    const pullSpy = jest.spyOn(syncService, 'pullRemoteDeltas').mockResolvedValue(undefined);

    await syncService.syncNow('u1');

    expect(mockUpsert).toHaveBeenCalledTimes(3);
    expect(syncQueueRepository.markFailed).toHaveBeenCalledWith('q1', 'fk violation');
    expect(syncQueueRepository.remove).toHaveBeenCalledWith('q2');
    expect(syncQueueRepository.remove).toHaveBeenCalledWith('q3');
    expect(pullSpy).toHaveBeenCalledTimes(1);
    expect(useSyncStore.getState().status).toBe('error');
    expect(useSyncStore.getState().lastError).toContain('weekly_plan_days: fk violation');

    pullSpy.mockRestore();
  });

  it('sets synced status when all queue items succeed', async () => {
    (syncQueueRepository.listPending as jest.Mock).mockResolvedValue([
      {
        id: 'q1',
        entityType: 'workout_sessions',
        entityId: 'ws-1',
        operation: 'upsert',
        payload: JSON.stringify({ id: 'ws-1', user_id: 'u1', status: 'completed' }),
        createdAt: '2026-12-18T10:05:00Z',
      },
    ]);
    mockUpsert.mockResolvedValue({ error: null });
    (syncQueueRepository.getPendingCount as jest.Mock).mockResolvedValue(0);
    const pullSpy = jest.spyOn(syncService, 'pullRemoteDeltas').mockResolvedValue(undefined);

    await syncService.syncNow('u1');

    expect(syncQueueRepository.remove).toHaveBeenCalledWith('q1');
    expect(syncQueueRepository.setMeta).toHaveBeenCalled();
    expect(useSyncStore.getState().status).toBe('synced');
    expect(useSyncStore.getState().lastError).toBeNull();

    pullSpy.mockRestore();
  });

  it('hydrates partial legacy exercises delete payloads with is_custom=true before upserting', async () => {
    (syncQueueRepository.listPending as jest.Mock).mockResolvedValue([
      {
        id: 'q-ex-del',
        entityType: 'exercises',
        entityId: 'ex-custom-1',
        operation: 'upsert',
        payload: JSON.stringify({
          id: 'ex-custom-1',
          user_id: 'u1',
          deleted_at: '2026-12-18T17:50:00Z',
          updated_at: '2026-12-18T17:50:00Z',
        }),
        createdAt: '2026-12-18T17:50:00Z',
      },
    ]);
    mockGetFirstAsync.mockResolvedValue({
      id: 'ex-custom-1',
      user_id: 'u1',
      name: 'My Custom Curl',
      primary_muscle_group: 'Biceps',
      secondary_muscle_groups: '["Forearms"]',
      equipment: 'Cable',
      category: 'Arms',
      instructions: '',
      media_url: null,
      is_custom: 1,
      created_at: '2026-12-18T12:00:00Z',
      updated_at: '2026-12-18T17:50:00Z',
      deleted_at: '2026-12-18T17:50:00Z',
    });
    mockUpsert.mockResolvedValue({ error: null });
    (syncQueueRepository.getPendingCount as jest.Mock).mockResolvedValue(0);
    const pullSpy = jest.spyOn(syncService, 'pullRemoteDeltas').mockResolvedValue(undefined);

    await Promise.all([syncService.syncNow('u1'), syncService.syncNow('u1')]);

    expect(mockUpsert).toHaveBeenCalledTimes(1);
    expect(mockUpsert).toHaveBeenCalledWith(
      'exercises',
      expect.objectContaining({
        id: 'ex-custom-1',
        is_custom: true,
        name: 'My Custom Curl',
        deleted_at: '2026-12-18T17:50:00Z',
      }),
      { onConflict: 'id' }
    );
    expect(syncQueueRepository.remove).toHaveBeenCalledWith('q-ex-del');

    pullSpy.mockRestore();
  });
});
