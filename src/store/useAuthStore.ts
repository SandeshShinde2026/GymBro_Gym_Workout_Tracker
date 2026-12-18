import { create } from 'zustand';
import { getDatabase, resetLocalUserTables } from '@/database/sqlite/client';
import { userRepository } from '@/database/repositories/userRepository';
import { getSupabaseClient, isSupabaseConfigured } from '@/services/supabase';
import { syncService } from '@/services/syncService';
import { usePreferencesStore } from '@/store/usePreferencesStore';
import type { ThemePreference, UserProfile } from '@/types/models';
import { getDeviceTimezone } from '@/utils/dates';

const OFFLINE_LOCAL_USER_KEY = 'offline_local_user_id';
const THEME_PREF_KEY = 'theme_preference';
const REST_SECONDS_KEY = 'default_rest_seconds';
const AUTO_REST_KEY = 'auto_start_rest_timer';
const NOTIF_SETTINGS_KEY = 'notification_settings';
const DEFAULT_LOCAL_USER_ID = '00000000-0000-4000-8000-000000000001';

interface AuthState {
  isInitialized: boolean;
  isLoading: boolean;
  user: UserProfile | null;
  isOfflineMode: boolean;
  initialize: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, displayName: string) => Promise<{ needsEmailConfirmation: boolean }>;
  resetPassword: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
  continueOfflineLocal: (displayName?: string) => Promise<void>;
  updateProfile: (
    updates: Partial<
      Pick<
        UserProfile,
        'displayName' | 'username' | 'shareStatsWithBros' | 'preferredUnit' | 'heightCm' | 'timezone'
      >
    >
  ) => Promise<void>;
  saveThemePreference: (theme: ThemePreference) => Promise<void>;
  deleteLocalAndRemoteAccount: () => Promise<void>;
}

async function hydrateLocalPreferences(): Promise<void> {
  const [themeStr, restStr, autoRestStr, notifStr] = await Promise.all([
    userRepository.getPreference(THEME_PREF_KEY),
    userRepository.getPreference(REST_SECONDS_KEY),
    userRepository.getPreference(AUTO_REST_KEY),
    userRepository.getPreference(NOTIF_SETTINGS_KEY),
  ]);

  const parsedNotifs = notifStr ? JSON.parse(notifStr) : undefined;
  usePreferencesStore.getState().hydratePreferences({
    themePreference:
      themeStr === 'light' || themeStr === 'dark' || themeStr === 'system' ? themeStr : 'system',
    defaultRestSeconds: restStr ? Number(restStr) : 90,
    autoStartRestTimer: autoRestStr ? autoRestStr === 'true' : false,
    notifications: parsedNotifs,
  });
}

export const useAuthStore = create<AuthState>((set, get) => ({
  isInitialized: false,
  isLoading: false,
  user: null,
  isOfflineMode: false,

  initialize: async () => {
    if (get().isInitialized) return;
    set({ isLoading: true });
    try {
      await getDatabase();
      await hydrateLocalPreferences();

      const supabase = getSupabaseClient();
      if (supabase) {
        const { data } = await supabase.auth.getSession();
        if (data.session?.user) {
          const authUser = data.session.user;
          let profile = await userRepository.getById(authUser.id);
          if (!profile || !profile.username) {
            const { data: remoteProfile } = await supabase
              .from('users')
              .select('*')
              .eq('id', authUser.id)
              .maybeSingle();

            if (remoteProfile) {
              profile = await userRepository.upsertLocal(
                {
                  id: remoteProfile.id,
                  email: remoteProfile.email,
                  displayName: remoteProfile.display_name,
                  username: remoteProfile.username ?? null,
                  shareStatsWithBros: remoteProfile.share_stats_with_bros ?? true,
                  preferredUnit: remoteProfile.preferred_unit,
                  heightCm: remoteProfile.height_cm,
                  timezone: remoteProfile.timezone,
                  createdAt: remoteProfile.created_at,
                  updatedAt: remoteProfile.updated_at,
                },
                false
              );
            } else if (!profile) {
              profile = await userRepository.ensureLocalProfile({
                id: authUser.id,
                email: authUser.email ?? '',
                displayName: authUser.user_metadata?.display_name,
              });
            }
          }
          set({ user: profile, isOfflineMode: false, isInitialized: true, isLoading: false });
          return;
        }
      }

      // Check local offline session (useful offline or when Supabase keys are not yet configured)
      const offlineUserId = await userRepository.getPreference(OFFLINE_LOCAL_USER_KEY);
      if (offlineUserId) {
        const localProfile = await userRepository.getById(offlineUserId);
        if (localProfile) {
          set({ user: localProfile, isOfflineMode: true, isInitialized: true, isLoading: false });
          return;
        }
      }

      set({ user: null, isInitialized: true, isLoading: false });
    } catch {
      set({ user: null, isInitialized: true, isLoading: false });
    }
  },

  signIn: async (email, password) => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      throw new Error('Supabase is not configured. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY or use Offline Local Mode.');
    }
    set({ isLoading: true });
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;
      if (!data.user) throw new Error('Unable to sign in.');

      const { data: remoteProfile } = await supabase
        .from('users')
        .select('*')
        .eq('id', data.user.id)
        .maybeSingle();

      const profile = remoteProfile
        ? await userRepository.upsertLocal(
            {
              id: remoteProfile.id,
              email: remoteProfile.email,
              displayName: remoteProfile.display_name,
              username: remoteProfile.username ?? null,
              shareStatsWithBros: remoteProfile.share_stats_with_bros ?? true,
              preferredUnit: remoteProfile.preferred_unit,
              heightCm: remoteProfile.height_cm,
              timezone: remoteProfile.timezone,
              createdAt: remoteProfile.created_at,
              updatedAt: remoteProfile.updated_at,
            },
            false
          )
        : await userRepository.ensureLocalProfile({
            id: data.user.id,
            email: data.user.email ?? email.trim(),
            displayName: data.user.user_metadata?.display_name,
          });

      set({ user: profile, isOfflineMode: false, isLoading: false });
    } catch (err) {
      set({ isLoading: false });
      throw err;
    }
  },

  signUp: async (email, password, displayName) => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      throw new Error('Supabase is not configured. Add your project credentials in .env or use Offline Local Mode.');
    }
    set({ isLoading: true });
    try {
      const timezone = getDeviceTimezone();
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            display_name: displayName.trim(),
            preferred_unit: 'kg',
            timezone,
          },
        },
      });
      if (error) throw error;

      if (data.session && data.user) {
        const profile = await userRepository.ensureLocalProfile({
          id: data.user.id,
          email: data.user.email ?? email.trim(),
          displayName: displayName.trim(),
        });
        set({ user: profile, isOfflineMode: false, isLoading: false });
        return { needsEmailConfirmation: false };
      }

      set({ isLoading: false });
      return { needsEmailConfirmation: true };
    } catch (err) {
      set({ isLoading: false });
      throw err;
    }
  },

  resetPassword: async (email) => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      throw new Error('Supabase is not configured.');
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
    if (error) throw error;
  },

  signOut: async () => {
    const supabase = getSupabaseClient();
    if (supabase && !get().isOfflineMode) {
      await supabase.auth.signOut();
    }
    await userRepository.setPreference(OFFLINE_LOCAL_USER_KEY, '');
    set({ user: null, isOfflineMode: false });
  },

  continueOfflineLocal: async (displayName = 'Athlete') => {
    const profile = await userRepository.ensureLocalProfile({
      id: DEFAULT_LOCAL_USER_ID,
      email: 'athlete@local.gymbro',
      displayName,
    });
    await userRepository.setPreference(OFFLINE_LOCAL_USER_KEY, profile.id);
    set({ user: profile, isOfflineMode: !isSupabaseConfigured || true });
  },

  updateProfile: async (updates) => {
    const current = get().user;
    if (!current) return;
    const updated = await userRepository.updateProfile(current.id, updates);
    if (updated) {
      set({ user: updated });
      if (!get().isOfflineMode) {
        void syncService.syncNow(current.id);
      }
    }
  },

  saveThemePreference: async (theme) => {
    usePreferencesStore.getState().setThemePreference(theme);
    await userRepository.setPreference(THEME_PREF_KEY, theme);
  },

  deleteLocalAndRemoteAccount: async () => {
    const current = get().user;
    if (!current) return;
    const supabase = getSupabaseClient();
    if (supabase && !get().isOfflineMode) {
      const { error } = await supabase.functions.invoke('delete-account');
      if (error) throw error;
      await supabase.auth.signOut();
    }
    await resetLocalUserTables(current.id);
    await userRepository.setPreference(OFFLINE_LOCAL_USER_KEY, '');
    set({ user: null, isOfflineMode: false });
  },
}));
