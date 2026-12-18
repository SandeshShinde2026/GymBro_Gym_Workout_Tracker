import { create } from 'zustand';

export type SyncStatusType = 'idle' | 'syncing' | 'synced' | 'offline' | 'error';

interface SyncState {
  status: SyncStatusType;
  isOnline: boolean;
  pendingCount: number;
  lastSyncedAt: string | null;
  lastError: string | null;
  setOnline: (online: boolean) => void;
  setSyncState: (partial: Partial<Omit<SyncState, 'setOnline' | 'setSyncState'>>) => void;
}

export const useSyncStore = create<SyncState>((set) => ({
  status: 'idle',
  isOnline: true,
  pendingCount: 0,
  lastSyncedAt: null,
  lastError: null,
  setOnline: (isOnline) =>
    set((state) => ({
      isOnline,
      status: !isOnline ? 'offline' : state.status === 'offline' ? 'idle' : state.status,
    })),
  setSyncState: (partial) => set((state) => ({ ...state, ...partial })),
}));
