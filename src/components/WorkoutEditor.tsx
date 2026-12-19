import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AmbientGradientBackground } from '@/components/AmbientGradientBackground';
import { Badge, Button, Card, ConfirmDialog, ThemedText } from '@/components/ui';
import { ExercisePickerModal } from '@/components/ExercisePickerModal';
import { RestTimerBanner } from '@/components/RestTimerBanner';
import { workoutRepository } from '@/database/repositories/workoutRepository';
import { calculateSessionVolume } from '@/services/volumeService';
import { usePreferencesStore } from '@/store/usePreferencesStore';
import { useRestTimerStore } from '@/store/useRestTimerStore';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';
import { useTheme } from '@/theme/ThemeProvider';
import type {
  PRChange,
  RecordType,
  SetType,
  WeightUnit,
  WorkoutExerciseWithDetails,
  WorkoutSessionWithDetails,
  WorkoutSet,
} from '@/types/models';
import { formatDurationSeconds, formatShortDate, nowUTCISO } from '@/utils/dates';
import { hapticLight, hapticMedium, hapticSuccess } from '@/utils/haptics';
import { formatVolume, formatWeight, toCanonicalKg, toDisplayWeight } from '@/utils/units';

const SET_TYPE_ORDER: SetType[] = ['normal', 'warmup', 'dropset', 'failure'];
const SET_TYPE_LABEL: Record<SetType, string> = {
  normal: '',
  warmup: 'W',
  dropset: 'D',
  failure: 'F',
};

const PR_LABEL: Record<RecordType, string> = {
  max_weight: 'Max Weight PR',
  max_reps: 'Max Reps PR',
  best_volume: 'Best Set Volume PR',
  estimated_1rm: 'Est. 1RM PR',
};

function SetRow({
  setItem,
  prevSet,
  unit,
  onUpdate,
  onCommitValues,
  onDraftChange,
  onDelete,
  onMoveUp,
  onMoveDown,
  canMoveUp,
  canMoveDown,
}: {
  setItem: WorkoutSet;
  prevSet?: WorkoutSet;
  unit: WeightUnit;
  onUpdate: (
    setId: string,
    updates: Partial<Pick<WorkoutSet, 'weight' | 'actualReps' | 'setType' | 'notes'>>
  ) => void;
  onCommitValues: (setItem: WorkoutSet, kg: number, actualReps: number) => void;
  onDraftChange: (setId: string, draft: { weightText: string; repsText: string } | null) => void;
  onDelete: (setId: string) => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  canMoveUp: boolean;
  canMoveDown: boolean;
}) {
  const { colors, radius } = useTheme();
  const displayWeight = toDisplayWeight(setItem.weight, unit, 1);

  const [weightText, setWeightText] = useState(
    setItem.weight > 0 ? String(displayWeight) : ''
  );
  const [repsText, setRepsText] = useState(
    setItem.actualReps > 0 ? String(setItem.actualReps) : ''
  );
  const [showNote, setShowNote] = useState(Boolean(setItem.notes));
  const [noteText, setNoteText] = useState(setItem.notes);

  const weightFocusedRef = useRef(false);
  const repsFocusedRef = useRef(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestTextRef = useRef({ weightText, repsText });
  latestTextRef.current = { weightText, repsText };

  useEffect(() => {
    const d = toDisplayWeight(setItem.weight, unit, 1);
    if (!weightFocusedRef.current) {
      setWeightText(setItem.weight > 0 ? String(d) : '');
    }
    if (!repsFocusedRef.current) {
      setRepsText(setItem.actualReps > 0 ? String(setItem.actualReps) : '');
    }
    setNoteText(setItem.notes);
  }, [setItem.id, setItem.weight, setItem.actualReps, setItem.notes, unit]);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      onDraftChange(setItem.id, null);
    };
  }, [setItem.id, onDraftChange]);

  const flushCommit = useCallback(
    (nextWeightStr: string, nextRepsStr: string) => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
        debounceRef.current = null;
      }
      const parsedWeight = parseFloat(nextWeightStr);
      const kg =
        Number.isFinite(parsedWeight) && parsedWeight >= 0
          ? toCanonicalKg(parsedWeight, unit)
          : 0;
      const parsedReps = Math.max(0, parseInt(nextRepsStr, 10) || 0);
      onCommitValues(setItem, kg, parsedReps);
    },
    [onCommitValues, setItem, unit]
  );

  const scheduleCommit = (nextWeightStr: string, nextRepsStr: string) => {
    onDraftChange(setItem.id, { weightText: nextWeightStr, repsText: nextRepsStr });
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      flushCommit(nextWeightStr, nextRepsStr);
    }, 350);
  };

  const cycleSetType = () => {
    void hapticLight();
    const idx = SET_TYPE_ORDER.indexOf(setItem.setType);
    const next = SET_TYPE_ORDER[(idx + 1) % SET_TYPE_ORDER.length];
    onUpdate(setItem.id, { setType: next });
  };

  const badgeText =
    setItem.setType === 'normal'
      ? String(setItem.setNumber)
      : SET_TYPE_LABEL[setItem.setType];

  const badgeBg =
    setItem.setType === 'warmup'
      ? colors.warningSoft
      : setItem.setType === 'dropset'
        ? colors.accentSoft
        : setItem.setType === 'failure'
          ? colors.dangerSoft
          : colors.surface;

  const badgeColor =
    setItem.setType === 'warmup'
      ? colors.warning
      : setItem.setType === 'dropset'
        ? colors.accent
        : setItem.setType === 'failure'
          ? colors.danger
          : colors.textPrimary;

  return (
    <View
      style={{
        paddingVertical: 6,
        paddingHorizontal: 4,
        gap: 6,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Pressable
          onPress={cycleSetType}
          accessibilityLabel={`Set ${setItem.setNumber}, type ${setItem.setType}. Tap to change type`}
          style={{
            width: 32,
            height: 36,
            borderRadius: radius.sm,
            backgroundColor: badgeBg,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <ThemedText variant="subheadline" color={badgeColor}>
            {badgeText}
          </ThemedText>
        </Pressable>

        <View style={{ width: 62, alignItems: 'center' }}>
          <ThemedText variant="caption" color={colors.textSecondary} numberOfLines={1}>
            {prevSet ? `${formatWeight(prevSet.weight, unit, false)}×${prevSet.actualReps}` : '—'}
          </ThemedText>
        </View>

        <TextInput
          value={weightText}
          onFocus={() => {
            weightFocusedRef.current = true;
          }}
          onChangeText={(t) => {
            setWeightText(t);
            scheduleCommit(t, latestTextRef.current.repsText);
          }}
          onBlur={() => {
            weightFocusedRef.current = false;
            flushCommit(latestTextRef.current.weightText, latestTextRef.current.repsText);
          }}
          keyboardType="decimal-pad"
          placeholder="0"
          placeholderTextColor={colors.textTertiary}
          accessibilityLabel={`Set ${setItem.setNumber} weight in ${unit}`}
          style={{
            flex: 1,
            height: 38,
            borderRadius: radius.sm,
            backgroundColor: colors.background,
            borderWidth: 1,
            borderColor: colors.border,
            textAlign: 'center',
            color: colors.textPrimary,
            fontSize: 15,
            fontWeight: '600',
          }}
        />

        <TextInput
          value={repsText}
          onFocus={() => {
            repsFocusedRef.current = true;
          }}
          onChangeText={(t) => {
            setRepsText(t);
            scheduleCommit(latestTextRef.current.weightText, t);
          }}
          onBlur={() => {
            repsFocusedRef.current = false;
            flushCommit(latestTextRef.current.weightText, latestTextRef.current.repsText);
          }}
          keyboardType="number-pad"
          placeholder="0"
          placeholderTextColor={colors.textTertiary}
          accessibilityLabel={`Set ${setItem.setNumber} reps`}
          style={{
            flex: 1,
            height: 38,
            borderRadius: radius.sm,
            backgroundColor: colors.background,
            borderWidth: 1,
            borderColor: colors.border,
            textAlign: 'center',
            color: colors.textPrimary,
            fontSize: 15,
            fontWeight: '600',
          }}
        />
      </View>

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingLeft: 38,
        }}
      >
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Pressable onPress={() => setShowNote((v) => !v)}>
            <ThemedText variant="micro" color={colors.textSecondary}>
              {showNote ? 'Hide Note' : '+ Note'}
            </ThemedText>
          </Pressable>
          {canMoveUp ? (
            <Pressable onPress={onMoveUp}>
              <ThemedText variant="micro" color={colors.textSecondary}>
                ↑ Move
              </ThemedText>
            </Pressable>
          ) : null}
          {canMoveDown ? (
            <Pressable onPress={onMoveDown}>
              <ThemedText variant="micro" color={colors.textSecondary}>
                ↓ Move
              </ThemedText>
            </Pressable>
          ) : null}
        </View>
        <Pressable onPress={() => onDelete(setItem.id)}>
          <ThemedText variant="micro" color={colors.danger}>
            Delete
          </ThemedText>
        </Pressable>
      </View>

      {showNote ? (
        <TextInput
          value={noteText}
          onChangeText={setNoteText}
          onBlur={() => {
            if (noteText !== setItem.notes) onUpdate(setItem.id, { notes: noteText });
          }}
          placeholder="Set note (e.g., paused reps, assisted)..."
          placeholderTextColor={colors.textTertiary}
          style={{
            marginLeft: 38,
            paddingHorizontal: 10,
            paddingVertical: 6,
            borderRadius: radius.sm,
            backgroundColor: colors.background,
            borderWidth: 1,
            borderColor: colors.border,
            color: colors.textPrimary,
            fontSize: 13,
          }}
        />
      ) : null}
    </View>
  );
}

export function WorkoutEditor({
  sessionId,
  userId,
  unit,
  mode,
  onFinished,
  onAbandonOrBack,
}: {
  sessionId: string;
  userId: string;
  unit: WeightUnit;
  mode: 'active' | 'edit';
  onFinished: (sessionId: string, achievedPRs: PRChange[]) => void;
  onAbandonOrBack: () => void;
}) {
  const { colors, radius, spacing } = useTheme();
  const { horizontalPadding, contentMaxWidth } = useResponsiveLayout();
  const autoStartRestTimer = usePreferencesStore((s) => s.autoStartRestTimer);
  const startTimer = useRestTimerStore((s) => s.startTimer);

  const [session, setSession] = useState<WorkoutSessionWithDetails | null>(null);
  const [prevSetsByExercise, setPrevSetsByExercise] = useState<Record<string, WorkoutSet[]>>({});
  const [pickerVisible, setPickerVisible] = useState(false);
  const [confirmAbandon, setConfirmAbandon] = useState(false);
  const [prBanner, setPrBanner] = useState<PRChange[] | null>(null);
  const [sessionPRs, setSessionPRs] = useState<PRChange[]>([]);
  const [workoutNameInput, setWorkoutNameInput] = useState('');
  const [notesInput, setNotesInput] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const pendingDraftsRef = useRef<Record<string, { weightText: string; repsText: string }>>({});

  const loadSession = useCallback(async () => {
    const data = await workoutRepository.getSessionWithDetails(sessionId);
    if (!data) return;
    setSession(data);
    setWorkoutNameInput(data.workoutName);
    setNotesInput(data.notes);

    const prevMap: Record<string, WorkoutSet[]> = {};
    for (const ex of data.exercises) {
      prevMap[ex.exerciseId] = await workoutRepository.getPreviousExerciseSets(
        userId,
        ex.exerciseId,
        sessionId
      );
    }
    setPrevSetsByExercise(prevMap);
  }, [sessionId, userId]);

  useEffect(() => {
    void loadSession();
  }, [loadSession]);

  useEffect(() => {
    if (mode !== 'active' || !session || session.pausedAt) return;
    setNowMs(Date.now());
    const id = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(id);
  }, [mode, session]);

  const isPaused = Boolean(session?.pausedAt);
  const elapsedSeconds = useMemo(() => {
    if (!session) return 0;
    const endMs = session.pausedAt ? new Date(session.pausedAt).getTime() : nowMs;
    const startedMs = new Date(session.startedAt).getTime();
    return Math.max(
      0,
      Math.floor((endMs - startedMs) / 1000) - (session.accumulatedPauseSeconds ?? 0)
    );
  }, [session, nowMs]);

  const handleTogglePause = async () => {
    if (!session) return;
    void hapticLight();
    if (session.pausedAt) {
      const extraPaused = Math.max(
        0,
        Math.round((Date.now() - new Date(session.pausedAt).getTime()) / 1000)
      );
      await workoutRepository.updateSession(session.id, {
        pausedAt: null,
        accumulatedPauseSeconds: (session.accumulatedPauseSeconds ?? 0) + extraPaused,
      });
    } else {
      await workoutRepository.updateSession(session.id, {
        pausedAt: nowUTCISO(),
      });
    }
    setNowMs(Date.now());
    await loadSession();
  };

  const totalVolumeKg = useMemo(
    () => (session ? calculateSessionVolume(session) : 0),
    [session]
  );

  const handleAddExercises = async (exerciseIds: string[]) => {
    for (const exerciseId of exerciseIds) {
      await workoutRepository.addExerciseToSession(sessionId, exerciseId, true);
    }
    await loadSession();
  };

  const handleMoveExercise = async (index: number, direction: -1 | 1) => {
    if (!session) return;
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= session.exercises.length) return;
    const ids = session.exercises.map((e) => e.id);
    const [moved] = ids.splice(index, 1);
    ids.splice(nextIndex, 0, moved);
    await workoutRepository.reorderSessionExercises(session.id, ids);
    await loadSession();
  };

  const handleRemoveExercise = (we: WorkoutExerciseWithDetails) => {
    const hasCompleted = we.sets.some((s) => s.isCompleted);
    if (hasCompleted) {
      Alert.alert(
        'Remove Exercise',
        `Remove ${we.exercise.name} and its logged sets from this workout?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Remove',
            style: 'destructive',
            onPress: async () => {
              await workoutRepository.removeExerciseFromSession(we.id);
              await loadSession();
            },
          },
        ]
      );
    } else {
      void workoutRepository.removeExerciseFromSession(we.id).then(loadSession);
    }
  };

  const handleUpdateSet = async (
    setId: string,
    updates: Partial<Pick<WorkoutSet, 'weight' | 'targetReps' | 'actualReps' | 'setType' | 'notes'>>
  ) => {
    await workoutRepository.updateSet(setId, updates);
    await loadSession();
  };

  const handleDraftChange = useCallback(
    (setId: string, draft: { weightText: string; repsText: string } | null) => {
      if (draft) {
        pendingDraftsRef.current[setId] = draft;
      } else {
        delete pendingDraftsRef.current[setId];
      }
    },
    []
  );

  const handleCommitSetValues = useCallback(
    async (setItem: WorkoutSet, kg: number, actualReps: number) => {
      delete pendingDraftsRef.current[setItem.id];
      const nextCompleted = actualReps > 0;
      if (
        kg === setItem.weight &&
        actualReps === setItem.actualReps &&
        nextCompleted === setItem.isCompleted
      ) {
        return;
      }

      const res = await workoutRepository.updateSet(setItem.id, {
        weight: kg,
        actualReps,
        isCompleted: nextCompleted,
      });

      if (res && res.newPRs.length > 0) {
        void hapticMedium();
        setPrBanner(res.newPRs);
        setSessionPRs((prev) => [...prev, ...res.newPRs]);
      }

      if (!setItem.isCompleted && nextCompleted && mode === 'active' && autoStartRestTimer) {
        startTimer();
      }

      await loadSession();
    },
    [autoStartRestTimer, loadSession, mode, startTimer]
  );

  const handleFinish = async () => {
    if (!session) return;
    Keyboard.dismiss();

    const accumulatedPRs = [...sessionPRs];

    // Flush any unblurred input drafts so tapping Complete Workout immediately after typing saves the last set.
    const draftEntries = Object.entries(pendingDraftsRef.current);
    pendingDraftsRef.current = {};
    for (const [setId, draft] of draftEntries) {
      const parsedWeight = parseFloat(draft.weightText);
      const kg =
        Number.isFinite(parsedWeight) && parsedWeight >= 0
          ? toCanonicalKg(parsedWeight, unit)
          : 0;
      const parsedReps = Math.max(0, parseInt(draft.repsText, 10) || 0);
      const res = await workoutRepository.updateSet(setId, {
        weight: kg,
        actualReps: parsedReps,
        isCompleted: parsedReps > 0,
      });
      if (res && res.newPRs.length > 0) {
        accumulatedPRs.push(...res.newPRs);
      }
    }

    const latestSession = (await workoutRepository.getSessionWithDetails(session.id)) ?? session;
    let hasAnyCompleted = false;

    for (const ex of latestSession.exercises) {
      for (const s of ex.sets) {
        if (s.deletedAt) continue;
        if (s.isCompleted) {
          hasAnyCompleted = true;
        } else if (s.actualReps > 0) {
          const res = await workoutRepository.updateSet(s.id, { isCompleted: true });
          hasAnyCompleted = true;
          if (res && res.newPRs.length > 0) {
            accumulatedPRs.push(...res.newPRs);
          }
        }
      }
    }

    if (mode === 'active' && !hasAnyCompleted) {
      Alert.alert(
        'No Sets Logged',
        'Enter reps for at least one set before completing this workout.',
        [{ text: 'OK' }]
      );
      return;
    }

    const extraPaused = latestSession.pausedAt
      ? Math.max(0, Math.round((Date.now() - new Date(latestSession.pausedAt).getTime()) / 1000))
      : 0;

    await workoutRepository.updateSession(latestSession.id, {
      workoutName: workoutNameInput.trim() || latestSession.workoutName,
      notes: notesInput,
      status: 'completed',
      pausedAt: null,
      accumulatedPauseSeconds: (latestSession.accumulatedPauseSeconds ?? 0) + extraPaused,
      completedAt: latestSession.completedAt ?? nowUTCISO(),
    });
    useRestTimerStore.getState().skipTimer();
    void hapticSuccess();
    onFinished(latestSession.id, accumulatedPRs);
  };

  const handleAbandon = async () => {
    if (!session) return;
    await workoutRepository.updateSession(session.id, { status: 'abandoned' });
    useRestTimerStore.getState().skipTimer();
    setConfirmAbandon(false);
    onAbandonOrBack();
  };

  if (!session) return null;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <AmbientGradientBackground variant="minimal" />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
      {/* Top Bar */}
      <View
        style={{
          paddingHorizontal: spacing.lg,
          paddingVertical: spacing.md,
          borderBottomWidth: 1,
          borderBottomColor: colors.divider,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Pressable
            onPress={() => {
              if (mode === 'active') setConfirmAbandon(true);
              else onAbandonOrBack();
            }}
            style={{ padding: 4 }}
          >
            <Ionicons
              name={mode === 'active' ? 'close' : 'chevron-back'}
              size={24}
              color={colors.textPrimary}
            />
          </Pressable>
          <View>
            <ThemedText variant="headline">
              {mode === 'active' ? 'Log Workout' : 'Edit Workout'}
            </ThemedText>
            <ThemedText variant="caption" color={colors.textSecondary}>
              {formatShortDate(session.workoutDate)} · {formatVolume(totalVolumeKg, unit)} volume
            </ThemedText>
          </View>
        </View>

        {mode === 'active' ? (
          <Pressable
            onPress={() => void handleTogglePause()}
            accessibilityLabel={isPaused ? 'Resume workout timer' : 'Pause workout timer'}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              paddingHorizontal: 12,
              paddingVertical: 7,
              borderRadius: radius.pill,
              backgroundColor: isPaused ? colors.warningSoft : colors.surface,
              borderWidth: 1,
              borderColor: isPaused ? colors.warning : colors.border,
            }}
          >
            <Ionicons
              name={isPaused ? 'play' : 'pause'}
              size={14}
              color={isPaused ? colors.warning : colors.accent}
            />
            <ThemedText
              variant="subheadline"
              color={isPaused ? colors.warning : colors.textPrimary}
              style={{ fontVariant: ['tabular-nums'] }}
            >
              {formatDurationSeconds(elapsedSeconds)}
            </ThemedText>
          </Pressable>
        ) : null}
      </View>

      {/* PR Toast Banner */}
      {prBanner && prBanner.length > 0 ? (
        <Pressable
          onPress={() => setPrBanner(null)}
          style={{
            marginHorizontal: spacing.lg,
            marginTop: spacing.sm,
            backgroundColor: colors.success,
            borderRadius: radius.md,
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.sm,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
            <Ionicons name="trophy" size={18} color={colors.onAccent} />
            <ThemedText variant="subheadline" color={colors.onAccent} style={{ flex: 1 }}>
              New {prBanner.map((p) => PR_LABEL[p.recordType]).join(' & ')}! Tap to dismiss.
            </ThemedText>
          </View>
        </Pressable>
      ) : null}

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingHorizontal: horizontalPadding,
          paddingVertical: spacing.lg,
          width: '100%',
          maxWidth: contentMaxWidth,
          alignSelf: 'center',
          gap: spacing.lg,
          paddingBottom: 120,
        }}
      >
        <Card style={{ gap: spacing.sm }}>
          <TextInput
            value={workoutNameInput}
            onChangeText={setWorkoutNameInput}
            onBlur={() => {
              if (workoutNameInput.trim()) {
                void workoutRepository.updateSession(session.id, {
                  workoutName: workoutNameInput.trim(),
                });
              }
            }}
            placeholder="Workout Name"
            placeholderTextColor={colors.textTertiary}
            style={{
              fontSize: 20,
              fontWeight: '700',
              color: colors.textPrimary,
              paddingVertical: 4,
            }}
          />
          <TextInput
            value={notesInput}
            onChangeText={setNotesInput}
            onBlur={() => {
              void workoutRepository.updateSession(session.id, { notes: notesInput });
            }}
            placeholder="Session notes (energy, focus, form cues)..."
            placeholderTextColor={colors.textTertiary}
            multiline
            style={{
              fontSize: 14,
              color: colors.textSecondary,
              minHeight: 34,
            }}
          />
        </Card>

        {session.exercises.map((we, idx) => {
          const prevSets = prevSetsByExercise[we.exerciseId] ?? [];
          return (
            <Card key={we.id} style={{ gap: spacing.md }}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <View style={{ flex: 1, gap: 2 }}>
                  <ThemedText variant="headline">{we.exercise.name}</ThemedText>
                  <ThemedText variant="caption" color={colors.textSecondary}>
                    {we.exercise.primaryMuscleGroup} · {we.exercise.equipment}
                  </ThemedText>
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  {idx > 0 ? (
                    <Pressable onPress={() => void handleMoveExercise(idx, -1)} style={{ padding: 6 }}>
                      <Ionicons name="arrow-up" size={16} color={colors.textSecondary} />
                    </Pressable>
                  ) : null}
                  {idx < session.exercises.length - 1 ? (
                    <Pressable onPress={() => void handleMoveExercise(idx, 1)} style={{ padding: 6 }}>
                      <Ionicons name="arrow-down" size={16} color={colors.textSecondary} />
                    </Pressable>
                  ) : null}
                  <Pressable onPress={() => handleRemoveExercise(we)} style={{ padding: 6 }}>
                    <Ionicons name="trash-outline" size={18} color={colors.danger} />
                  </Pressable>
                </View>
              </View>

              <TextInput
                defaultValue={we.notes}
                onEndEditing={(e) =>
                  void workoutRepository.updateExerciseNotes(we.id, e.nativeEvent.text)
                }
                placeholder="Exercise note..."
                placeholderTextColor={colors.textTertiary}
                style={{
                  fontSize: 13,
                  color: colors.textSecondary,
                  backgroundColor: colors.background,
                  borderRadius: radius.sm,
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                }}
              />

              {/* Set Header */}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 4 }}>
                <ThemedText variant="micro" color={colors.textSecondary} style={{ width: 32, textAlign: 'center' }}>
                  SET
                </ThemedText>
                <ThemedText variant="micro" color={colors.textSecondary} style={{ width: 62, textAlign: 'center' }}>
                  PREV
                </ThemedText>
                <ThemedText variant="micro" color={colors.textSecondary} style={{ flex: 1, textAlign: 'center' }}>
                  {unit.toUpperCase()}
                </ThemedText>
                <ThemedText variant="micro" color={colors.textSecondary} style={{ flex: 1, textAlign: 'center' }}>
                  REPS
                </ThemedText>
              </View>

              <View style={{ gap: 6 }}>
                {we.sets.map((s, sIdx) => (
                  <SetRow
                    key={s.id}
                    setItem={s}
                    prevSet={prevSets[sIdx]}
                    unit={unit}
                    onUpdate={(id, updates) => void handleUpdateSet(id, updates)}
                    onCommitValues={(item, kg, reps) => void handleCommitSetValues(item, kg, reps)}
                    onDraftChange={handleDraftChange}
                    onDelete={(id) => void workoutRepository.deleteSet(id).then(loadSession)}
                    canMoveUp={sIdx > 0}
                    canMoveDown={sIdx < we.sets.length - 1}
                    onMoveUp={() => {
                      const ids = we.sets.map((x) => x.id);
                      const [m] = ids.splice(sIdx, 1);
                      ids.splice(sIdx - 1, 0, m);
                      void workoutRepository.reorderSets(we.id, ids).then(loadSession);
                    }}
                    onMoveDown={() => {
                      const ids = we.sets.map((x) => x.id);
                      const [m] = ids.splice(sIdx, 1);
                      ids.splice(sIdx + 1, 0, m);
                      void workoutRepository.reorderSets(we.id, ids).then(loadSession);
                    }}
                  />
                ))}
              </View>

              <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                <Button
                  title="+ Add Set"
                  variant="secondary"
                  size="sm"
                  style={{ flex: 1 }}
                  onPress={() => void workoutRepository.addSet(we.id).then(loadSession)}
                />
                {prevSets.length > 0 ? (
                  <Button
                    title="Copy Previous"
                    variant="ghost"
                    size="sm"
                    onPress={() =>
                      void workoutRepository
                        .copyPreviousSetsToExercise(userId, we.id, we.exerciseId, session.id)
                        .then(loadSession)
                    }
                  />
                ) : null}
              </View>
            </Card>
          );
        })}

        <View style={{ gap: spacing.sm }}>
          <Button
            title="+ Add Exercise"
            variant="secondary"
            size="lg"
            onPress={() => setPickerVisible(true)}
          />

          <Button
            title={mode === 'active' ? 'Complete Workout' : 'Save Changes'}
            variant="primary"
            size="lg"
            onPress={handleFinish}
          />

          {mode === 'active' ? (
            <Button
              title="Discard Workout"
              variant="ghost"
              textColor={colors.danger}
              onPress={() => setConfirmAbandon(true)}
            />
          ) : null}
        </View>
      </ScrollView>

      {mode === 'active' ? <RestTimerBanner /> : null}

      <ExercisePickerModal
        visible={pickerVisible}
        userId={userId}
        existingExerciseIds={session.exercises.map((e) => e.exerciseId)}
        onSelect={(selected) => void handleAddExercises(selected.map((e) => e.id))}
        onClose={() => setPickerVisible(false)}
      />

      <ConfirmDialog
        visible={confirmAbandon}
        title="Discard Workout?"
        message="This workout will be marked abandoned and won't count toward volume or PRs."
        confirmLabel="Discard"
        destructive
        onConfirm={() => void handleAbandon()}
        onCancel={() => setConfirmAbandon(false)}
      />
      </KeyboardAvoidingView>
    </View>
  );
}
