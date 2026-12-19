import React from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type PressableProps,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AmbientGradientBackground } from '@/components/AmbientGradientBackground';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';
import type { AmbientVariant } from '@/theme/GradientPresets';
import { useTheme } from '@/theme/ThemeProvider';
import { typography } from '@/theme/tokens';
import { hapticLight } from '@/utils/haptics';

export function ScreenContainer({
  children,
  scroll = false,
  ambientVariant = 'analytics',
  style,
  contentContainerStyle,
  edges = ['top'],
}: {
  children: React.ReactNode;
  scroll?: boolean;
  ambientVariant?: AmbientVariant;
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
  edges?: ('top' | 'bottom' | 'left' | 'right')[];
}) {
  const { colors, spacing } = useTheme();
  const { contentMaxWidth, horizontalPadding } = useResponsiveLayout();

  if (scroll) {
    return (
      <View style={[{ flex: 1, backgroundColor: colors.background }, style]}>
        <AmbientGradientBackground variant={ambientVariant} />
        <SafeAreaView edges={edges} style={{ flex: 1 }}>
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={[
                {
                  paddingHorizontal: horizontalPadding,
                  paddingBottom: spacing.xxxl,
                  width: '100%',
                  maxWidth: contentMaxWidth,
                  alignSelf: 'center',
                },
                contentContainerStyle,
              ]}
            >
              {children}
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </View>
    );
  }

  return (
    <View style={[{ flex: 1, backgroundColor: colors.background }, style]}>
      <AmbientGradientBackground variant={ambientVariant} />
      <SafeAreaView edges={edges} style={{ flex: 1 }}>
        <View
          style={{
            flex: 1,
            width: '100%',
            maxWidth: contentMaxWidth,
            alignSelf: 'center',
          }}
        >
          {children}
        </View>
      </SafeAreaView>
    </View>
  );
}

type TextVariant = keyof typeof typography;

export function ThemedText({
  variant = 'body',
  color,
  style,
  ...props
}: TextProps & { variant?: TextVariant; color?: string }) {
  const { colors, typography: typeScale } = useTheme();
  return (
    <Text
      style={[typeScale[variant], { color: color ?? colors.textPrimary }, style]}
      {...props}
    />
  );
}

export function Card({
  children,
  style,
  elevated = false,
  onPress,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  elevated?: boolean;
  onPress?: () => void;
}) {
  const { colors, isDark, radius, spacing } = useTheme();
  const baseStyle: ViewStyle = {
    backgroundColor: elevated ? colors.surfaceElevated : colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...(isDark
      ? {}
      : {
          shadowColor: '#0F172A',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.05,
          shadowRadius: 8,
          elevation: 2,
        }),
  };

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [baseStyle, pressed && { opacity: 0.85 }, style]}
      >
        {children}
      </Pressable>
    );
  }

  return <View style={[baseStyle, style]}>{children}</View>;
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon,
  textColor,
  style,
  ...rest
}: Omit<PressableProps, 'style' | 'onPress'> & {
  title: string;
  onPress: (...args: never[]) => unknown;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  textColor?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors, radius } = useTheme();

  const bgMap = {
    primary: colors.accent,
    secondary: colors.surface,
    ghost: 'transparent',
    danger: colors.danger,
    success: colors.success,
  };

  const textMap = {
    primary: colors.onAccent,
    secondary: colors.textPrimary,
    ghost: colors.accentText,
    danger: '#FFFFFF',
    success: '#FFFFFF',
  };

  const heightMap = { sm: 38, md: 48, lg: 54 };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      disabled={disabled || loading}
      onPress={() => {
        void hapticLight();
        onPress();
      }}
      style={({ pressed }) => [
        {
          height: heightMap[size],
          borderRadius: radius.md,
          backgroundColor: bgMap[variant],
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: size === 'sm' ? 12 : 18,
          gap: 8,
          opacity: disabled ? 0.45 : pressed ? 0.85 : 1,
          borderWidth: variant === 'secondary' ? 1 : 0,
          borderColor: colors.border,
          ...(variant === 'primary'
            ? {
                shadowColor: colors.accent,
                shadowOffset: { width: 0, height: 6 },
                shadowOpacity: 0.35,
                shadowRadius: 12,
                elevation: 4,
              }
            : null),
        },
        style,
      ]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator color={textMap[variant]} size="small" />
      ) : (
        <>
          {icon}
          <Text
            style={{
              color: textColor ?? textMap[variant],
              fontSize: size === 'sm' ? 14 : 16,
              fontWeight: '600',
            }}
          >
            {title}
          </Text>
        </>
      )}
    </Pressable>
  );
}

export function Input({
  label,
  error,
  containerStyle,
  style,
  ...props
}: TextInputProps & {
  label?: string;
  error?: string;
  containerStyle?: StyleProp<ViewStyle>;
}) {
  const { colors, radius, spacing } = useTheme();
  return (
    <View style={[{ gap: 6 }, containerStyle]}>
      {label ? (
        <ThemedText variant="subheadline" color={colors.textSecondary}>
          {label}
        </ThemedText>
      ) : null}
      <TextInput
        placeholderTextColor={colors.textTertiary}
        style={[
          {
            minHeight: 48,
            borderRadius: radius.md,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: error ? colors.danger : colors.border,
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.sm,
            color: colors.textPrimary,
            fontSize: 15,
          },
          style,
        ]}
        {...props}
      />
      {error ? (
        <ThemedText variant="caption" color={colors.danger}>
          {error}
        </ThemedText>
      ) : null}
    </View>
  );
}

export function Badge({
  label,
  tone = 'neutral',
}: {
  label: string;
  tone?: 'neutral' | 'accent' | 'success' | 'warning' | 'danger';
}) {
  const { colors, radius } = useTheme();
  const bg = {
    neutral: colors.surface,
    accent: colors.accentSoft,
    success: colors.successSoft,
    warning: colors.warningSoft,
    danger: colors.dangerSoft,
  }[tone];
  const fg = {
    neutral: colors.textSecondary,
    accent: colors.accentText,
    success: colors.success,
    warning: colors.warning,
    danger: colors.danger,
  }[tone];

  return (
    <View
      style={{
        backgroundColor: bg,
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: radius.pill,
        alignSelf: 'flex-start',
      }}
    >
      <Text style={{ color: fg, fontSize: 12, fontWeight: '600' }}>{label}</Text>
    </View>
  );
}

export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  return (
    <View
      style={[{ height: StyleSheet.hairlineWidth, backgroundColor: colors.divider }, style]}
    />
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const { colors, spacing } = useTheme();
  return (
    <Card style={{ alignItems: 'center', paddingVertical: spacing.xxxl, gap: spacing.sm }}>
      <ThemedText variant="headline" style={{ textAlign: 'center' }}>
        {title}
      </ThemedText>
      <ThemedText
        variant="body"
        color={colors.textSecondary}
        style={{ textAlign: 'center', maxWidth: 280 }}
      >
        {description}
      </ThemedText>
      {actionLabel && onAction ? (
        <Button
          title={actionLabel}
          onPress={onAction}
          size="sm"
          style={{ marginTop: spacing.sm }}
        />
      ) : null}
    </Card>
  );
}

export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onCancel,
}: {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const { colors, radius, spacing } = useTheme();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View
        style={{
          flex: 1,
          backgroundColor: 'rgba(0,0,0,0.45)',
          justifyContent: 'center',
          padding: spacing.xl,
        }}
      >
        <View
          style={{
            backgroundColor: colors.surfaceElevated,
            borderRadius: radius.xl,
            padding: spacing.xl,
            gap: spacing.md,
          }}
        >
          <ThemedText variant="title2">{title}</ThemedText>
          <ThemedText variant="body" color={colors.textSecondary}>
            {message}
          </ThemedText>
          <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm }}>
            <Button
              title={cancelLabel}
              variant="secondary"
              onPress={onCancel}
              style={{ flex: 1 }}
            />
            <Button
              title={confirmLabel}
              variant={destructive ? 'danger' : 'primary'}
              onPress={onConfirm}
              style={{ flex: 1 }}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}
