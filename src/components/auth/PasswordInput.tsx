import React, { useState } from 'react';
import { Pressable, TextInput, View, type TextInputProps } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemedText } from '@/components/ui';
import { useTheme } from '@/theme/ThemeProvider';

interface PasswordInputProps extends Omit<TextInputProps, 'secureTextEntry'> {
  label?: string;
  error?: string;
  hint?: string;
}

export function PasswordInput({
  label = 'Password',
  error,
  hint,
  style,
  ...props
}: PasswordInputProps) {
  const { colors, radius, spacing } = useTheme();
  const [visible, setVisible] = useState(false);

  return (
    <View style={{ gap: 6 }}>
      {label ? (
        <ThemedText variant="subheadline" color={colors.textSecondary}>
          {label}
        </ThemedText>
      ) : null}
      <View
        style={{
          minHeight: 48,
          borderRadius: radius.md,
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: error ? colors.danger : colors.border,
          flexDirection: 'row',
          alignItems: 'center',
          paddingLeft: spacing.md,
          paddingRight: spacing.xs,
        }}
      >
        <TextInput
          placeholderTextColor={colors.textTertiary}
          secureTextEntry={!visible}
          autoCapitalize="none"
          autoCorrect={false}
          style={[
            {
              flex: 1,
              color: colors.textPrimary,
              fontSize: 15,
              paddingVertical: spacing.sm,
            },
            style,
          ]}
          {...props}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={visible ? 'Hide password' : 'Show password'}
          onPress={() => setVisible((v) => !v)}
          hitSlop={8}
          style={{
            padding: 8,
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <Ionicons
            name={visible ? 'eye-off-outline' : 'eye-outline'}
            size={20}
            color={colors.textSecondary}
          />
        </Pressable>
      </View>
      {error ? (
        <ThemedText variant="caption" color={colors.danger}>
          {error}
        </ThemedText>
      ) : hint ? (
        <ThemedText variant="caption" color={colors.textTertiary}>
          {hint}
        </ThemedText>
      ) : null}
    </View>
  );
}
