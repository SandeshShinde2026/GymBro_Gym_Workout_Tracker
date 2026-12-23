import { create } from 'zustand';
import { Platform } from 'react-native';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import * as WebBrowser from 'expo-web-browser';
import { makeRedirectUri } from 'expo-auth-session';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { getDatabase, resetLocalUserTables } from '@/database/sqlite/client';
import { userRepository } from '@/database/repositories/userRepository';
import { getSupabaseClient, isSupabaseConfigured } from '@/services/supabase';
import { syncService } from '@/services/syncService';
import { usePreferencesStore } from '@/store/usePreferencesStore';
import type { ThemePreference, UserProfile } from '@/types/models';
import { getDeviceTimezone } from '@/utils/dates';

WebBrowser.maybeCompleteAuthSession();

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
  isPasswordRecovery: boolean;
  setPasswordRecovery: (value: boolean) => void;
  initialize: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signInWithGoogle: () => Promise<boolean>;
  signInWithApple: () => Promise<boolean>;
  signUp: (email: string, password: string, displayName: string) => Promise<{ needsEmailConfirmation: boolean }>;
  resetPassword: (email: string) => Promise<void>;
  updatePassword: (newPassword: string) => Promise<void>;
  handleAuthRedirectUrl: (url: string) => Promise<'recovery' | 'oauth' | 'none'>;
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

function parseUrlParams(url: string): Record<string, string> {
  const params: Record<string, string> = {};
  const [withoutHash, hash] = url.split('#');
  const query = withoutHash?.split('?')[1];
  for (const part of [query, hash]) {
    if (!part) continue;
    for (const pair of part.split('&')) {
      const idx = pair.indexOf('=');
      if (idx === -1) continue;
      const key = decodeURIComponent(pair.slice(0, idx));
      const val = decodeURIComponent(pair.slice(idx + 1).replace(/\+/g, ' '));
      if (key) params[key] = val;
    }
  }
  return params;
}

async function hydrateAuthenticatedUser(
  supabase: SupabaseClient,
  authUser: User,
  fallbackDisplayName?: string
): Promise<UserProfile> {
  const metaName =
    fallbackDisplayName ||
    (authUser.user_metadata?.display_name as string | undefined) ||
    (authUser.user_metadata?.full_name as string | undefined) ||
    (authUser.user_metadata?.name as string | undefined);

  const { data: remoteProfile } = await supabase
    .from('users')
    .select('*')
    .eq('id', authUser.id)
    .maybeSingle();

  if (remoteProfile) {
    return userRepository.upsertLocal(
      {
        id: remoteProfile.id,
        email: remoteProfile.email,
        displayName: remoteProfile.display_name || metaName || 'Athlete',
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
  }

  return userRepository.ensureLocalProfile({
    id: authUser.id,
    email: authUser.email ?? '',
    displayName: metaName,
  });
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
      themeStr === 'light' || themeStr === 'dark' || themeStr === 'system' ? themeStr : 'dark',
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
  isPasswordRecovery: false,

  setPasswordRecovery: (value) => set({ isPasswordRecovery: value }),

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
            profile = await hydrateAuthenticatedUser(supabase, authUser);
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
      throw new Error(
        'Supabase is not configured. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY or use Offline Local Mode.'
      );
    }
    set({ isLoading: true });
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) throw error;
      if (!data.user) throw new Error('Unable to sign in.');

      const profile = await hydrateAuthenticatedUser(supabase, data.user);
      set({ user: profile, isOfflineMode: false, isPasswordRecovery: false, isLoading: false });
    } catch (err) {
      set({ isLoading: false });
      throw err;
    }
  },

  signInWithGoogle: async () => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      throw new Error('Supabase is not configured.');
    }
    set({ isLoading: true });
    try {
      const redirectTo = makeRedirectUri({
        scheme: 'gymbro',
        path: 'auth/callback',
      });

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          skipBrowserRedirect: true,
          queryParams: {
            access_type: 'offline',
            prompt: 'select_account',
          },
        },
      });
      if (error) throw error;
      if (!data?.url) throw new Error('Could not initialize Google sign-in.');

      const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
      if (result.type !== 'success' || !result.url) {
        set({ isLoading: false });
        return false;
      }

      const params = parseUrlParams(result.url);
      if (params.error || params.error_description) {
        throw new Error(params.error_description || params.error);
      }

      let authUser: User | null = null;
      if (params.code) {
        const { data: exchanged, error: exErr } = await supabase.auth.exchangeCodeForSession(params.code);
        if (exErr) throw exErr;
        authUser = exchanged.user;
      } else if (params.access_token && params.refresh_token) {
        const { data: sessionData, error: sessErr } = await supabase.auth.setSession({
          access_token: params.access_token,
          refresh_token: params.refresh_token,
        });
        if (sessErr) throw sessErr;
        authUser = sessionData.user;
      } else {
        throw new Error('Google sign-in did not return an auth session.');
      }

      if (!authUser) throw new Error('Unable to complete Google sign-in.');
      const profile = await hydrateAuthenticatedUser(supabase, authUser);
      set({ user: profile, isOfflineMode: false, isPasswordRecovery: false, isLoading: false });
      return true;
    } catch (err) {
      set({ isLoading: false });
      throw err;
    }
  },

  signInWithApple: async () => {
    if (Platform.OS !== 'ios') {
      throw new Error('Apple Sign-In is only available on iOS devices.');
    }
    const supabase = getSupabaseClient();
    if (!supabase) {
      throw new Error('Supabase is not configured.');
    }
    set({ isLoading: true });
    try {
      const rawNonce = Crypto.randomUUID();
      const hashedNonce = await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        rawNonce
      );

      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
        nonce: hashedNonce,
      });

      if (!credential.identityToken) {
        throw new Error('Apple Sign-In did not return an identity token.');
      }

      const { data, error } = await supabase.auth.signInWithIdToken({
        provider: 'apple',
        token: credential.identityToken,
        nonce: rawNonce,
      });
      if (error) throw error;
      if (!data.user) throw new Error('Unable to complete Apple sign-in.');

      // Apple only provides fullName on the very first sign-in
      const given = credential.fullName?.givenName?.trim() ?? '';
      const family = credential.fullName?.familyName?.trim() ?? '';
      const appleFullName = [given, family].filter(Boolean).join(' ').trim();

      if (appleFullName) {
        await supabase.auth.updateUser({
          data: { full_name: appleFullName, display_name: appleFullName },
        });
        await supabase
          .from('users')
          .update({ display_name: appleFullName })
          .eq('id', data.user.id);
      }

      const profile = await hydrateAuthenticatedUser(
        supabase,
        data.user,
        appleFullName || undefined
      );
      set({ user: profile, isOfflineMode: false, isPasswordRecovery: false, isLoading: false });
      return true;
    } catch (err: unknown) {
      set({ isLoading: false });
      if (
        typeof err === 'object' &&
        err !== null &&
        'code' in err &&
        (err as { code?: string }).code === 'ERR_REQUEST_CANCELED'
      ) {
        return false;
      }
      throw err;
    }
  },

  signUp: async (email, password, displayName) => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      throw new Error(
        'Supabase is not configured. Add your project credentials in .env or use Offline Local Mode.'
      );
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
    const redirectTo = makeRedirectUri({
      scheme: 'gymbro',
      path: 'reset-password',
    });
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo,
    });
    if (error) throw error;
  },

  updatePassword: async (newPassword) => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      throw new Error('Supabase is not configured.');
    }
    const { data, error } = await supabase.auth.updateUser({
      password: newPassword,
    });
    if (error) throw error;

    if (data.user) {
      const profile = await hydrateAuthenticatedUser(supabase, data.user);
      set({ user: profile, isOfflineMode: false, isPasswordRecovery: false });
    } else {
      set({ isPasswordRecovery: false });
    }
  },

  handleAuthRedirectUrl: async (url) => {
    const supabase = getSupabaseClient();
    if (!supabase || !url) return 'none';
    const params = parseUrlParams(url);
    const isRecoveryUrl = url.includes('reset-password') || params.type === 'recovery';

    if (params.code) {
      const { error } = await supabase.auth.exchangeCodeForSession(params.code);
      if (error) throw error;
      if (isRecoveryUrl) {
        set({ isPasswordRecovery: true });
        return 'recovery';
      }
      const { data } = await supabase.auth.getUser();
      if (data.user) {
        const profile = await hydrateAuthenticatedUser(supabase, data.user);
        set({ user: profile, isOfflineMode: false });
      }
      return 'oauth';
    }

    if (params.access_token && params.refresh_token) {
      const { data, error } = await supabase.auth.setSession({
        access_token: params.access_token,
        refresh_token: params.refresh_token,
      });
      if (error) throw error;
      if (isRecoveryUrl) {
        set({ isPasswordRecovery: true });
        return 'recovery';
      }
      if (data.user) {
        const profile = await hydrateAuthenticatedUser(supabase, data.user);
        set({ user: profile, isOfflineMode: false });
      }
      return 'oauth';
    }

    if (isRecoveryUrl) {
      set({ isPasswordRecovery: true });
      return 'recovery';
    }

    return 'none';
  },

  signOut: async () => {
    const supabase = getSupabaseClient();
    if (supabase && !get().isOfflineMode) {
      await supabase.auth.signOut();
    }
    await userRepository.setPreference(OFFLINE_LOCAL_USER_KEY, '');
    set({ user: null, isOfflineMode: false, isPasswordRecovery: false });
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
    set({ user: null, isOfflineMode: false, isPasswordRecovery: false });
  },
}));
