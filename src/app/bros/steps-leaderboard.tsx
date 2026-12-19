import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle } from 'react-native-svg';
import { Card, EmptyState, ScreenContainer, ThemedText } from '@/components/ui';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';
import { useStepTracker } from '@/hooks/useStepTracker';
import {
  formatRelativeStepSync,
  gymBroStepsService,
  type GymBroStepLeaderboardRow,
  type StepLeaderboardPeriod,
} from '@/services/gymBroStepsService';
import { syncService } from '@/services/syncService';
import { useAuthStore } from '@/store/useAuthStore';
import { useTheme } from '@/theme/ThemeProvider';
import { getLocalDateISO } from '@/utils/dates';
import { hapticLight } from '@/utils/haptics';

const HERO_IMAGE = require('../../../assets/images/step-leaderboard-hero.webp');

const PERIODS: Array<{ key: StepLeaderboardPeriod; label: string; heroTitle: string }> = [
  { key: 'today', label: 'Today', heroTitle: 'STEPS TODAY' },
  { key: 'yesterday', label: 'Yesterday', heroTitle: 'STEPS YESTERDAY' },
  { key: 'week', label: 'Week', heroTitle: 'STEPS THIS WEEK' },
  { key: 'month', label: 'Month', heroTitle: 'STEPS THIS MONTH' },
];

export default function GymBroStepsLeaderboardScreen() {
  const { colors, radius, spacing } = useTheme();
  const { horizontalPadding, contentMaxWidth } = useResponsiveLayout();
  const user = useAuthStore((s) => s.user);
  const stepTracker = useStepTracker(30);
  const { refreshSteps } = stepTracker;

  const [period, setPeriod] = useState<StepLeaderboardPeriod>('today');
  const [rows, setRows] = useState<GymBroStepLeaderboardRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const todayISO = user ? getLocalDateISO(new Date(), user.timezone) : getLocalDateISO();

  const loadLeaderboard = useCallback(
    async (selectedPeriod = period) => {
      setLoading(true);
      setErrorMsg(null);
      try {
        if (user) {
          await refreshSteps();
          await syncService.syncNow(user.id);
        }
        const data = await gymBroStepsService.getStepsLeaderboard(selectedPeriod, todayISO);
        setRows(data);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to load step leaderboard.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [period, refreshSteps, todayISO, user]
  );

  useFocusEffect(
    useCallback(() => {
      void loadLeaderboard(period);
    }, [loadLeaderboard, period])
  );

  const myRow = useMemo(() => rows.find((r) => r.isMe) ?? null, [rows]);
  const mySteps =
    period === 'today'
      ? Math.max(stepTracker.todaySteps, myRow?.steps ?? 0)
      : (myRow?.steps ?? 0);

  const periodGoal =
    period === 'week'
      ? stepTracker.dailyStepGoal * 7
      : period === 'month'
        ? stepTracker.dailyStepGoal * 30
        : stepTracker.dailyStepGoal;

  const progressRatio = Math.min(1, mySteps / Math.max(1, periodGoal));
  const progressPercent = Math.round(progressRatio * 100);
  const estKm = ((mySteps * 0.76) / 1000).toFixed(1);
  const estKcal = Math.round(mySteps * 0.04);
  const activeHeroTitle =
    PERIODS.find((p) => p.key === period)?.heroTitle ?? 'STEPS TODAY';

  const medalColor = (rank: number) => {
    if (rank === 1) return '#F59E0B';
    if (rank === 2) return '#94A3B8';
    if (rank === 3) return '#D97706';
    return colors.textTertiary;
  };

  // Ring geometry
  const ringSize = 96;
  const strokeWidth = 8;
  const ringRadius = (ringSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * ringRadius;
  const strokeDashoffset = circumference * (1 - progressRatio);
  const goalMet = mySteps >= periodGoal;

  return (
    <ScreenContainer ambientVariant="analytics">
      {/* Top Nav Bar */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: horizontalPadding,
          paddingVertical: spacing.md,
          borderBottomWidth: 1,
          borderBottomColor: colors.divider,
        }}
      >
        <Pressable
          onPress={() => router.back()}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 4, minWidth: 70 }}
        >
          <Ionicons name="chevron-back" size={22} color={colors.accentText} />
          <ThemedText variant="bodyMedium" color={colors.accentText}>
            Bros
          </ThemedText>
        </Pressable>

        <ThemedText variant="headline">Step Leaderboard</ThemedText>

        <View style={{ minWidth: 70, alignItems: 'flex-end' }}>
          <Pressable
            onPress={() => {
              void hapticLight();
              router.push('/steps/history' as never);
            }}
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              backgroundColor: colors.accentSoft,
              borderWidth: 1,
              borderColor: 'rgba(59, 130, 246, 0.35)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons name="calendar-outline" size={18} color={colors.accentText} />
          </Pressable>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: horizontalPadding,
          paddingTop: spacing.md,
          gap: spacing.lg,
          paddingBottom: spacing.xxxl,
          width: '100%',
          maxWidth: contentMaxWidth,
          alignSelf: 'center',
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={colors.accent}
            onRefresh={() => {
              setRefreshing(true);
              void loadLeaderboard(period);
            }}
          />
        }
      >
        {/* Electric Blue Running Shoe Hero Banner */}
        <View
          style={{
            height: 156,
            borderRadius: 18,
            overflow: 'hidden',
            borderWidth: 1,
            borderColor: 'rgba(59, 130, 246, 0.35)',
            backgroundColor: '#06132F',
          }}
        >
          <Image
            source={HERO_IMAGE}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              width: '100%',
              height: '100%',
            }}
            resizeMode="cover"
          />
          <View
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: 'rgba(6, 15, 36, 0.25)',
            }}
          />
          <View
            style={{
              flex: 1,
              justifyContent: 'center',
              paddingHorizontal: spacing.lg,
              gap: 6,
              maxWidth: '68%',
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Ionicons name="trophy" size={14} color="#38BDF8" />
              <ThemedText
                variant="micro"
                color="#60A5FA"
                style={{ fontWeight: '700', letterSpacing: 1 }}
              >
                STEP LEADERBOARD
              </ThemedText>
            </View>
            <View>
              <ThemedText
                variant="title1"
                color="#FFFFFF"
                style={{ fontSize: 25, lineHeight: 30, fontWeight: '800' }}
              >
                Move More.
              </ThemedText>
              <ThemedText
                variant="title1"
                color="#4F8BFF"
                style={{ fontSize: 25, lineHeight: 30, fontWeight: '800' }}
              >
                Top the Board.
              </ThemedText>
            </View>
          </View>
        </View>

        {/* Period Switcher: Today | Yesterday | Week | Month */}
        <View
          style={{
            flexDirection: 'row',
            backgroundColor: colors.surface,
            borderRadius: 14,
            padding: 4,
            gap: 4,
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          {PERIODS.map((p) => {
            const active = period === p.key;
            return (
              <Pressable
                key={p.key}
                onPress={() => {
                  void hapticLight();
                  setPeriod(p.key);
                  void loadLeaderboard(p.key);
                }}
                style={{
                  flex: 1,
                  paddingVertical: 8,
                  borderRadius: 10,
                  alignItems: 'center',
                  backgroundColor: active ? colors.accent : 'transparent',
                }}
              >
                <ThemedText
                  variant="caption"
                  color={active ? colors.onAccent : colors.textSecondary}
                  style={{ fontWeight: '600' }}
                >
                  {p.label}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>

        {/* Steps Summary Card with Circular Progress Ring -> Taps to /steps/history */}
        <Card
          onPress={() => {
            void hapticLight();
            router.push('/steps/history' as never);
          }}
          style={{
            borderRadius: 18,
            borderWidth: 1,
            borderColor: 'rgba(59, 130, 246, 0.28)',
            paddingVertical: spacing.lg,
            paddingHorizontal: spacing.lg,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 16,
            }}
          >
            {/* Left Side: Steps + Borderless Stats Row */}
            <View style={{ flex: 1, gap: 10 }}>
              <View style={{ gap: 2 }}>
                <ThemedText
                  variant="micro"
                  color={colors.textSecondary}
                  style={{ fontWeight: '600', letterSpacing: 0.9 }}
                >
                  {activeHeroTitle}
                </ThemedText>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <ThemedText
                    variant="largeTitle"
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    style={{
                      fontSize: 34,
                      lineHeight: 40,
                      fontWeight: '800',
                      fontVariant: ['tabular-nums'],
                    }}
                  >
                    {mySteps.toLocaleString()}
                  </ThemedText>
                  <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
                </View>
              </View>

              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                  <Ionicons name="flame" size={12} color="#F59E0B" />
                  <ThemedText variant="micro" color={colors.textSecondary} style={{ fontSize: 11 }}>
                    {stepTracker.summary.streakDays}d
                  </ThemedText>
                </View>
                <View style={{ width: 1, height: 10, backgroundColor: colors.divider }} />
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                  <Ionicons name="location" size={11} color="#60A5FA" />
                  <ThemedText variant="micro" color={colors.textSecondary} style={{ fontSize: 11 }}>
                    {estKm} km
                  </ThemedText>
                </View>
                <View style={{ width: 1, height: 10, backgroundColor: colors.divider }} />
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                  <Ionicons name="flash" size={11} color="#FACC15" />
                  <ThemedText variant="micro" color={colors.textSecondary} style={{ fontSize: 11 }}>
                    {estKcal.toLocaleString()} kcal
                  </ThemedText>
                </View>
              </View>
            </View>

            {/* Right Side: Circular SVG Ring */}
            <View
              style={{
                width: ringSize,
                height: ringSize,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Svg width={ringSize} height={ringSize} style={{ position: 'absolute' }}>
                <Circle
                  cx={ringSize / 2}
                  cy={ringSize / 2}
                  r={ringRadius}
                  stroke={colors.chartTrack}
                  strokeWidth={strokeWidth}
                  fill="none"
                />
                <Circle
                  cx={ringSize / 2}
                  cy={ringSize / 2}
                  r={ringRadius}
                  stroke={goalMet ? colors.success : '#3B82F6'}
                  strokeWidth={strokeWidth}
                  fill="none"
                  strokeDasharray={`${circumference} ${circumference}`}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  rotation="-90"
                  origin={`${ringSize / 2}, ${ringSize / 2}`}
                />
              </Svg>
              <View style={{ alignItems: 'center', gap: 1 }}>
                <Ionicons
                  name="footsteps"
                  size={15}
                  color={goalMet ? colors.success : '#60A5FA'}
                />
                <ThemedText
                  variant="headline"
                  style={{ fontWeight: '800', fontVariant: ['tabular-nums'] }}
                >
                  {progressPercent}%
                </ThemedText>
                <ThemedText variant="micro" color={colors.textTertiary} style={{ fontSize: 10 }}>
                  of {periodGoal >= 100000 ? `${Math.round(periodGoal / 1000)}k` : periodGoal.toLocaleString()}
                </ThemedText>
              </View>
            </View>
          </View>
        </Card>

        {/* GymBros Section Header */}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <ThemedText variant="title2" style={{ fontWeight: '700' }}>
            GymBros Ranking
          </ThemedText>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 5,
              paddingHorizontal: 10,
              paddingVertical: 5,
              borderRadius: radius.pill,
              backgroundColor: colors.accentSoft,
              borderWidth: 1,
              borderColor: 'rgba(59, 130, 246, 0.35)',
            }}
          >
            <Ionicons name="people-outline" size={13} color={colors.accentText} />
            <ThemedText variant="micro" color={colors.accentText} style={{ fontWeight: '600' }}>
              {rows.length} active
            </ThemedText>
          </View>
        </View>

        {errorMsg ? (
          <Card style={{ backgroundColor: colors.dangerSoft }}>
            <ThemedText variant="caption" color={colors.danger}>
              {errorMsg}
            </ThemedText>
          </Card>
        ) : null}

        {loading && rows.length === 0 ? (
          <View style={{ paddingVertical: spacing.xxxl, alignItems: 'center' }}>
            <ActivityIndicator size="large" color={colors.accent} />
          </View>
        ) : rows.length === 0 ? (
          <EmptyState
            title="No step data yet"
            description="Sync your daily steps and add GymBros to compete on the step leaderboard."
          />
        ) : (
          /* Flat, Containerless GymBros List */
          <View>
            {rows.map((entry, index) => {
              const rank = index + 1;
              const displaySteps =
                entry.isMe && period === 'today'
                  ? Math.max(stepTracker.todaySteps, entry.steps)
                  : entry.steps;
              const initials = (entry.displayName || 'GB')
                .split(/\s+/)
                .slice(0, 2)
                .map((p) => p[0]?.toUpperCase() ?? '')
                .join('');
              const syncLabel = formatRelativeStepSync(
                entry.updatedAt,
                period === 'yesterday'
              );

              return (
                <Pressable
                  key={entry.userId}
                  onPress={() => {
                    if (entry.isMe) {
                      router.push('/steps/history' as never);
                    } else {
                      void hapticLight();
                      router.push(`/bros/${entry.userId}`);
                    }
                  }}
                  style={({ pressed }) => ({
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingVertical: 14,
                    paddingHorizontal: 2,
                    opacity: pressed ? 0.65 : 1,
                    borderBottomWidth: index < rows.length - 1 ? 0.5 : 0,
                    borderBottomColor: colors.border,
                  })}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, flex: 1 }}>
                    <View
                      style={{
                        width: 26,
                        height: 28,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {rank <= 3 ? (
                        <View style={{ alignItems: 'center', justifyContent: 'center' }}>
                          <Ionicons name="bookmark" size={24} color={medalColor(rank)} />
                          <ThemedText
                            variant="micro"
                            color="#0B0F17"
                            style={{
                              position: 'absolute',
                              top: 3,
                              fontWeight: '800',
                              fontSize: 10,
                            }}
                          >
                            {rank}
                          </ThemedText>
                        </View>
                      ) : (
                        <ThemedText
                          variant="subheadline"
                          color={colors.textTertiary}
                          style={{ fontWeight: '700', fontVariant: ['tabular-nums'] }}
                        >
                          {rank}
                        </ThemedText>
                      )}
                    </View>

                    <View
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: 22,
                        backgroundColor: entry.isMe ? colors.accent : colors.surfaceElevated,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <ThemedText
                        variant="subheadline"
                        color={entry.isMe ? colors.onAccent : colors.textPrimary}
                        style={{ fontWeight: '700' }}
                      >
                        {initials || 'GB'}
                      </ThemedText>
                    </View>

                    <View style={{ flex: 1, gap: 2 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <ThemedText
                          variant="bodyMedium"
                          numberOfLines={1}
                          color={entry.isMe ? colors.accentText : colors.textPrimary}
                          style={{ fontWeight: '600' }}
                        >
                          {entry.displayName}
                        </ThemedText>
                        {entry.isMe ? (
                          <ThemedText variant="micro" color={colors.accentText} style={{ fontWeight: '600' }}>
                            · You
                          </ThemedText>
                        ) : null}
                      </View>
                      {entry.username ? (
                        <ThemedText variant="micro" color={colors.textTertiary}>
                          @{entry.username}
                        </ThemedText>
                      ) : null}
                    </View>
                  </View>

                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <View style={{ alignItems: 'flex-end', gap: 2 }}>
                      <ThemedText
                        variant="headline"
                        color={entry.isMe ? colors.accentText : colors.textPrimary}
                        style={{ fontWeight: '700', fontVariant: ['tabular-nums'] }}
                      >
                        {displaySteps.toLocaleString()}
                      </ThemedText>
                      {syncLabel ? (
                        <ThemedText variant="micro" color={colors.textTertiary}>
                          {syncLabel}
                        </ThemedText>
                      ) : null}
                    </View>
                    {!entry.isMe ? (
                      <Ionicons name="chevron-forward" size={15} color={colors.textTertiary} />
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}
