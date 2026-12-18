import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { AmbientGradientBackground } from '@/components/AmbientGradientBackground';
import { Badge, Button, ThemedText } from '@/components/ui';
import { gymBroService } from '@/services/gymBroService';
import { useTheme } from '@/theme/ThemeProvider';
import type { GymBroSearchResult } from '@/types/models';
import { hapticLight, hapticSuccess } from '@/utils/haptics';

export function AddGymBroModal({
  visible,
  myUsername,
  onClose,
  onChanged,
}: {
  visible: boolean;
  myUsername: string | null;
  onClose: () => void;
  onChanged: () => void;
}) {
  const { colors, radius, spacing } = useTheme();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GymBroSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [actingUserId, setActingUserId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) {
      setQuery('');
      setResults([]);
      setErrorMsg(null);
      return;
    }

    const trimmed = query.trim().replace(/^@+/, '');
    if (trimmed.length < 2) {
      setResults([]);
      setErrorMsg(null);
      return;
    }

    const timer = setTimeout(() => {
      setSearching(true);
      setErrorMsg(null);
      void gymBroService
        .searchUsers(trimmed)
        .then((rows) => setResults(rows))
        .catch((err) => setErrorMsg(err instanceof Error ? err.message : 'Search failed'))
        .finally(() => setSearching(false));
    }, 300);

    return () => clearTimeout(timer);
  }, [visible, query]);

  const handleSend = async (target: GymBroSearchResult) => {
    void hapticLight();
    setActingUserId(target.userId);
    try {
      const nextStatus = await gymBroService.sendRequest(target.userId);
      void hapticSuccess();
      setResults((prev) =>
        prev.map((r) =>
          r.userId === target.userId ? { ...r, relationStatus: nextStatus } : r
        )
      );
      onChanged();
    } catch (err) {
      Alert.alert('Request Failed', err instanceof Error ? err.message : 'Unable to send request.');
    } finally {
      setActingUserId(null);
    }
  };

  const handleAccept = async (target: GymBroSearchResult) => {
    if (!target.friendshipId) return;
    void hapticLight();
    setActingUserId(target.userId);
    try {
      await gymBroService.respondToRequest(target.friendshipId, true);
      void hapticSuccess();
      setResults((prev) =>
        prev.map((r) =>
          r.userId === target.userId ? { ...r, relationStatus: 'accepted' } : r
        )
      );
      onChanged();
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Unable to accept request.');
    } finally {
      setActingUserId(null);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <AmbientGradientBackground variant="minimal" />
        <SafeAreaView style={{ flex: 1 }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.md,
            borderBottomWidth: 1,
            borderBottomColor: colors.divider,
          }}
        >
          <ThemedText variant="title2">Add a Gym Bro</ThemedText>
          <Pressable onPress={onClose} style={{ padding: 6 }}>
            <Ionicons name="close" size={24} color={colors.textPrimary} />
          </Pressable>
        </View>

        <View style={{ padding: spacing.lg, gap: spacing.md }}>
          {myUsername ? (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                backgroundColor: colors.accentSoft,
                borderRadius: radius.md,
                paddingHorizontal: spacing.md,
                paddingVertical: spacing.sm,
              }}
            >
              <ThemedText variant="caption" color={colors.accent}>
                Your handle: @{myUsername}
              </ThemedText>
              <ThemedText variant="micro" color={colors.textSecondary}>
                Share with your bro
              </ThemedText>
            </View>
          ) : null}

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: colors.surface,
              borderRadius: radius.md,
              paddingHorizontal: spacing.md,
              height: 46,
              gap: 8,
            }}
          >
            <Ionicons name="search" size={18} color={colors.textSecondary} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              autoCapitalize="none"
              autoCorrect={false}
              autoFocus
              placeholder="Search @username, name, or exact email..."
              placeholderTextColor={colors.textTertiary}
              style={{ flex: 1, color: colors.textPrimary, fontSize: 15 }}
            />
            {query ? (
              <Pressable onPress={() => setQuery('')}>
                <Ionicons name="close-circle" size={18} color={colors.textTertiary} />
              </Pressable>
            ) : null}
          </View>

          {errorMsg ? (
            <ThemedText variant="caption" color={colors.danger}>
              {errorMsg}
            </ThemedText>
          ) : null}
        </View>

        {searching ? (
          <View style={{ paddingTop: 28, alignItems: 'center' }}>
            <ActivityIndicator color={colors.accent} />
          </View>
        ) : (
          <FlatList
            data={results}
            keyExtractor={(item) => item.userId}
            keyboardShouldPersistTaps="handled"
            ItemSeparatorComponent={() => (
              <View
                style={{
                  height: StyleSheet.hairlineWidth,
                  backgroundColor: colors.divider,
                  marginHorizontal: spacing.lg,
                }}
              />
            )}
            ListEmptyComponent={
              query.trim().replace(/^@+/, '').length >= 2 ? (
                <View style={{ padding: spacing.xl, alignItems: 'center', gap: 6 }}>
                  <Ionicons name="people-outline" size={32} color={colors.textTertiary} />
                  <ThemedText variant="body" color={colors.textSecondary}>
                    No matching Gym Bros found.
                  </ThemedText>
                  <ThemedText variant="caption" color={colors.textTertiary}>
                    Try their @username or exact sign-up email.
                  </ThemedText>
                </View>
              ) : (
                <View style={{ padding: spacing.xl, alignItems: 'center', gap: 6 }}>
                  <ThemedText variant="subheadline" color={colors.textSecondary}>
                    Find your training partner
                  </ThemedText>
                  <ThemedText variant="caption" color={colors.textTertiary}>
                    Type at least 2 characters to search by @username, display name, or exact email.
                  </ThemedText>
                </View>
              )
            }
            renderItem={({ item }) => {
              const busy = actingUserId === item.userId;
              const initial = (item.displayName[0] ?? 'A').toUpperCase();
              return (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingHorizontal: spacing.lg,
                    paddingVertical: 14,
                    gap: 12,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
                    <View
                      style={{
                        width: 42,
                        height: 42,
                        borderRadius: 21,
                        backgroundColor: colors.accentSoft,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <ThemedText variant="headline" color={colors.accent}>
                        {initial}
                      </ThemedText>
                    </View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <ThemedText variant="bodyMedium" numberOfLines={1}>
                        {item.displayName}
                      </ThemedText>
                      <ThemedText variant="caption" color={colors.textSecondary} numberOfLines={1}>
                        {item.username ? `@${item.username}` : 'Athlete'}
                      </ThemedText>
                    </View>
                  </View>

                  {item.relationStatus === 'accepted' ? (
                    <Badge label="Bros ✓" tone="success" />
                  ) : item.relationStatus === 'pending_sent' ? (
                    <Badge label="Requested" tone="accent" />
                  ) : item.relationStatus === 'pending_received' ? (
                    <Button
                      title="Accept"
                      variant="success"
                      size="sm"
                      loading={busy}
                      onPress={() => void handleAccept(item)}
                    />
                  ) : (
                    <Button
                      title="Add Bro"
                      variant="primary"
                      size="sm"
                      loading={busy}
                      onPress={() => void handleSend(item)}
                    />
                  )}
                </View>
              );
            }}
          />
        )}
        </SafeAreaView>
      </View>
    </Modal>
  );
}
