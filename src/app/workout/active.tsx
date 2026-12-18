import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { WorkoutEditor } from '@/components/WorkoutEditor';
import { goalRepository } from '@/database/repositories/goalRepository';
import { workoutRepository } from '@/database/repositories/workoutRepository';
import { notificationService } from '@/services/notificationService';
import { syncService } from '@/services/syncService';
import { useAuthStore } from '@/store/useAuthStore';
import { usePreferencesStore } from '@/store/usePreferencesStore';
import { useTheme } from '@/theme/ThemeProvider';
import type { PRChange } from '@/types/models';

export default function ActiveWorkoutScreen() {
  const { colors } = useTheme();
  const params = useLocalSearchParams<{
    sessionId?: string;
    templateId?: string;
    weeklyPlanDayId?: string;
    name?: string;
    date?: string;
  }>();
  const user = useAuthStore((s) => s.user);
  const goalAlerts = usePreferencesStore((s) => s.notifications.goalAchievements);
  const [resolvedSessionId, setResolvedSessionId] = useState<string | null>(
    params.sessionId ?? null
  );

  useEffect(() => {
    if (!user) return;
    let active = true;
    const init = async () => {
      if (params.sessionId) {
        if (active) setResolvedSessionId(params.sessionId);
        return;
      }
      if (!params.templateId && !params.weeklyPlanDayId && !params.date) {
        const existing = await workoutRepository.getInProgressSession(user.id);
        if (existing) {
          if (active) setResolvedSessionId(existing.id);
          return;
        }
      }
      const created = await workoutRepository.startSession({
        userId: user.id,
        workoutName: params.name || 'Today’s Workout',
        timezone: user.timezone,
        workoutDateOverride: params.date,
        templateId: params.templateId,
        weeklyPlanDayId: params.weeklyPlanDayId,
      });
      if (active) setResolvedSessionId(created.id);
    };
    void init();
    return () => {
      active = false;
    };
  }, [user, params.sessionId, params.templateId, params.weeklyPlanDayId, params.name, params.date]);

  if (!user || !resolvedSessionId) {
    return (
      <SafeAreaView
        style={{
          flex: 1,
          backgroundColor: colors.background,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <ActivityIndicator size="large" color={colors.accent} />
      </SafeAreaView>
    );
  }

  const handleFinished = async (finishedSessionId: string, achievedPRs: PRChange[]) => {
    const newlyAchievedGoals = await goalRepository.refreshGoalsProgress(user.id, user.timezone);
    if (goalAlerts && newlyAchievedGoals.length > 0) {
      for (const title of newlyAchievedGoals) {
        void notificationService.notifyGoalAchieved(title);
      }
    }
    void syncService.syncNow(user.id);
    router.replace({
      pathname: '/workout/summary',
      params: {
        sessionId: finishedSessionId,
        prCount: String(achievedPRs.length),
        goalsAchieved: newlyAchievedGoals.join(' | '),
      },
    });
  };

  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ flex: 1 }}>
        <WorkoutEditor
          sessionId={resolvedSessionId}
          userId={user.id}
          unit={user.preferredUnit}
          mode="active"
          onFinished={(id, prs) => void handleFinished(id, prs)}
          onAbandonOrBack={() => router.replace('/(tabs)')}
        />
      </View>
    </SafeAreaView>
  );
}
