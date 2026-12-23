import React, { useEffect } from 'react';
import { ActivityIndicator, AppState, Pressable, Text, View } from 'react-native';
import { Stack, router, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { syncService } from '@/services/syncService';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';
import { useAuthStore } from '@/store/useAuthStore';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 15_000,
    },
  },
});

function RootNavigator() {
  const { colors, isDark } = useTheme();
  const segments = useSegments();
  const isInitialized = useAuthStore((s) => s.isInitialized);
  const user = useAuthStore((s) => s.user);
  const initialize = useAuthStore((s) => s.initialize);

  useEffect(() => {
    void initialize();
  }, [initialize]);

  useEffect(() => {
    if (!isInitialized || !user) return;
    void syncService.syncNow(user.id);
    const unsubscribeNet = syncService.startNetworkListener(() => useAuthStore.getState().user?.id ?? null);
    const appStateSub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        const uid = useAuthStore.getState().user?.id;
        if (uid) void syncService.syncNow(uid);
      }
    });
    return () => {
      unsubscribeNet();
      appStateSub.remove();
    };
  }, [isInitialized, user]);

  useEffect(() => {
    if (!isInitialized) return;
    const inAuthGroup = segments[0] === '(auth)';
    if (!user && !inAuthGroup) {
      router.replace('/(auth)/sign-in');
    } else if (user && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [isInitialized, user, segments]);

  if (!isInitialized) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: colors.background,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="profile" options={{ presentation: 'card' }} />
        <Stack.Screen name="settings" options={{ presentation: 'card' }} />
        <Stack.Screen name="workout/active" options={{ presentation: 'fullScreenModal' }} />
        <Stack.Screen name="workout/summary" options={{ presentation: 'modal' }} />
        <Stack.Screen name="workout/[id]" options={{ presentation: 'card' }} />
        <Stack.Screen name="exercises/[id]" options={{ presentation: 'card' }} />
        <Stack.Screen name="exercises/create" options={{ presentation: 'modal' }} />
        <Stack.Screen name="templates/index" options={{ presentation: 'card' }} />
        <Stack.Screen name="templates/create" options={{ presentation: 'modal' }} />
        <Stack.Screen name="weekly-plan/index" options={{ presentation: 'card' }} />
        <Stack.Screen name="weekly-plan/[day]" options={{ presentation: 'card' }} />
      </Stack>
    </>
  );
}

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Unexpected error occurred.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <View
          style={{
            flex: 1,
            backgroundColor: '#080A0D',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 24,
            gap: 12,
          }}
        >
          <Text style={{ color: '#F5F7FA', fontSize: 20, fontWeight: '700' }}>
            Something went wrong
          </Text>
          <Text style={{ color: '#94A3B8', fontSize: 14, textAlign: 'center' }}>
            {this.state.message}
          </Text>
          <Pressable
            onPress={() => this.setState({ hasError: false, message: '' })}
            style={{
              marginTop: 8,
              backgroundColor: '#075BFF',
              paddingHorizontal: 20,
              paddingVertical: 12,
              borderRadius: 12,
            }}
          >
            <Text style={{ color: '#FFFFFF', fontWeight: '600', fontSize: 15 }}>
              Try Again
            </Text>
          </Pressable>
        </View>
      );
    }
    return this.props.children;
  }
}

export default function RootLayout() {
  return (
    <AppErrorBoundary>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <QueryClientProvider client={queryClient}>
          <ThemeProvider>
            <RootNavigator />
          </ThemeProvider>
        </QueryClientProvider>
      </GestureHandlerRootView>
    </AppErrorBoundary>
  );
}
