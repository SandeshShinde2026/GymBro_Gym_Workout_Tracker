import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Badge, Button, Card, ConfirmDialog, ThemedText } from '@/components/ui';
import { ExercisePickerModal } from '@/components/ExercisePickerModal';
import { RestTimerBanner } from '@/components/RestTimerBanner';
import { workoutRepository } from '@/database/repositories/workoutRepository';
import { calculateSessionVolume } from '@/services/volumeService';
import { usePreferencesStore } from '@/store/usePreferencesStore';
import { useRestTimerStore } from '@/store/useRestTimerStore';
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
import { formatShortDate, nowUTCISO } from '@/utils/dates';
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
  onToggleComplete,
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
  onToggleComplete: (setItem: WorkoutSet) => void;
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

  useEffect(() => {
    const d = toDisplayWeight(setItem.weight, unit, 1);
    setWeightText(setItem.weight > 0 ? String(d) : '');
    setRepsText(setItem.actualReps > 0 ? String(setItem.actualReps) : '');
    setNoteText(setItem.notes);
  }, [setItem.id, setItem.weight, setItem.actualReps, setItem.notes, unit]);

  const commitWeight = () => {
    const parsed = parseFloat(weightText);
    const kg = Number.isFinite(parsed) && parsed >= 0 ? toCanonicalKg(parsed, unit) : 0;
    if (kg !== setItem.weight) {
      onUpdate(setItem.id, { weight: kg });
    }
  };

  const commitReps = () => {
    const parsed = Math.max(0, parseInt(repsText, 10) || 0);
    if (parsed !== setItem.actualReps) {
      onUpdate(setItem.id, { actualReps: parsed });
    }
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
        borderRadius: radius.sm,
        backgroundColor: setItem.isCompleted ? colors.successSoft : 'transparent',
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
          onChangeText={setWeightText}
          onBlur={commitWeight}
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
          onChangeText={setRepsText}
          onBlur={commitReps}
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

        <Pressable
          onPress={() => {
            commitWeight();
            commitReps();
            const parsedWeight = parseFloat(weightText);
            const kg =
              Number.isFinite(parsedWeight) && parsedWeight >= 0
                ? toCanonicalKg(parsedWeight, unit)
                : setItem.weight;
            const parsedReps = Math.max(0, parseInt(repsText, 10) || 0);
            onToggleComplete({
              ...setItem,
              weight: kg,
              actualReps: parsedReps,
            });
          }}
          accessibilityLabel={setItem.isCompleted ? 'Mark set incomplete' : 'Complete set'}
          style={{
            width: 40,
            height: 38,
            borderRadius: radius.sm,
            backgroundColor: setItem.isCompleted ? colors.success : colors.surface,
            borderWidth: setItem.isCompleted ? 0 : 1,
            borderColor: colors.border,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons
            name="checkmark"
            size={20}
            color={setItem.isCompleted ? '#FFFFFF' : colors.textSecondary}
          />
        </Pressable>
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

  const handleToggleComplete = async (setItem: WorkoutSet) => {
    const nextCompleted = !setItem.isCompleted;
    if (nextCompleted) {
      void hapticSuccess();
    } else {
      void hapticLight();
    }

    const res = await workoutRepository.updateSet(setItem.id, {
      weight: setItem.weight,
      targetReps: setItem.targetReps,
      actualReps: setItem.actualReps,
      isCompleted: nextCompleted,
    });

    if (res && res.newPRs.length > 0) {
      void hapticMedium();
      setPrBanner(res.newPRs);
      setSessionPRs((prev) => [...prev, ...res.newPRs]);
    }

    if (nextCompleted && mode === 'active' && autoStartRestTimer) {
      startTimer();
    }

    await loadSession();
  };

  const handleFinish = async () => {
    if (!session) return;

    // Automatically mark any entered sets (actualReps > 0) as completed on Save
    // so users logging post-workout don't have to manually tap every checkmark.
    const accumulatedPRs = [...sessionPRs];
    let hasAnyCompleted = false;

    for (const ex of session.exercises) {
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
        'Enter reps for at least one set before saving this workout.',
        [{ text: 'OK' }]
      );
      return;
    }

    await workoutRepository.updateSession(session.id, {
      workoutName: workoutNameInput.trim() || session.workoutName,
      notes: notesInput,
      status: 'completed',
      pausedAt: null,
      completedAt: session.completedAt ?? nowUTCISO(),
    });
    useRestTimerStore.getState().skipTimer();
    onFinished(session.id, accumulatedPRs);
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
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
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

        <Button
          title="Save"
          variant="success"
          size="sm"
          onPress={handleFinish}
        />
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
            <Ionicons name="trophy" size={18} color="#FFFFFF" />
            <ThemedText variant="subheadline" color="#FFFFFF" style={{ flex: 1 }}>
              New {prBanner.map((p) => PR_LABEL[p.recordType]).join(' & ')}! Tap to dismiss.
            </ThemedText>
          </View>
        </Pressable>
      ) : null}

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          padding: spacing.lg,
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
                <ThemedText variant="micro" color={colors.textSecondary} style={{ width: 40, textAlign: 'center' }}>
                  DONE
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
                    onToggleComplete={(item) => void handleToggleComplete(item)}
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

        <Button
          title="+ Add Exercise"
          variant="primary"
          size="lg"
          onPress={() => setPickerVisible(true)}
        />

        {mode === 'active' ? (
          <Button
            title="Discard Workout"
            variant="ghost"
            onPress={() => setConfirmAbandon(true)}
          />
        ) : null}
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
  );
}
