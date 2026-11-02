import type { ComponentProps, ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radii, shadows, spacing } from '@/theme';

type AppButtonProps = Omit<ComponentProps<typeof Pressable>, 'style'> & {
  label: string;
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'gold';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  style?: ComponentProps<typeof Pressable>['style'];
};

export function AppButton({
  label,
  variant = 'primary',
  size = 'md',
  loading = false,
  leftIcon,
  rightIcon,
  disabled,
  style,
  ...props
}: AppButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      disabled={isDisabled}
      style={(state) => [
        styles.base,
        styles[variant],
        styles[`size_${size}`],
        shadows.card,
        state.pressed && !isDisabled && styles.pressed,
        isDisabled && styles[`disabled_${variant}`],
        typeof style === 'function' ? style(state) : style,
      ]}
      {...props}>
      {loading ? (
        <ActivityIndicator
          color={
            variant === 'outline' || variant === 'secondary'
              ? colors.maroon
              : variant === 'gold'
                ? colors.ink
                : colors.surface
          }
          size="small"
        />
      ) : (
        <View style={styles.contentRow}>
          {leftIcon ? <View style={styles.iconContainer}>{leftIcon}</View> : null}
          <Text
            style={[
              styles.baseLabel,
              styles[`label_${variant}`],
              styles[`labelSize_${size}`],
              isDisabled && styles[`disabledLabel_${variant}`],
            ]}>
            {label}
          </Text>
          {rightIcon ? <View style={styles.iconContainer}>{rightIcon}</View> : null}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
    borderWidth: 1.5,
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  iconContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  baseLabel: {
    fontWeight: '700',
    letterSpacing: 0.2,
  },

  // Variants
  primary: {
    backgroundColor: colors.maroon,
    borderColor: colors.maroon,
  },
  secondary: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
  },
  outline: {
    backgroundColor: 'transparent',
    borderColor: colors.maroon,
  },
  danger: {
    backgroundColor: colors.danger,
    borderColor: colors.danger,
  },
  gold: {
    backgroundColor: colors.gold,
    borderColor: colors.gold,
  },

  // Sizes
  size_sm: {
    minHeight: 38,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  size_md: {
    minHeight: 48,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  size_lg: {
    minHeight: 52,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },

  // Label sizes
  labelSize_sm: {
    fontSize: 13,
  },
  labelSize_md: {
    fontSize: 15,
  },
  labelSize_lg: {
    fontSize: 16,
    fontWeight: '800',
  },

  // Label variant colors
  label_primary: {
    color: colors.surface,
  },
  label_secondary: {
    color: colors.ink,
  },
  label_outline: {
    color: colors.maroon,
  },
  label_danger: {
    color: colors.surface,
  },
  label_gold: {
    color: colors.ink,
  },

  // States
  pressed: {
    opacity: 0.88,
    transform: [{ scale: 0.99 }],
  },
  
  // High-contrast, clean disabled states
  disabled_primary: {
    backgroundColor: '#E4DDD4',
    borderColor: '#D8CFC5',
  },
  disabled_secondary: {
    backgroundColor: '#F3EFE9',
    borderColor: '#E8E2D9',
  },
  disabled_outline: {
    borderColor: '#D8CFC5',
  },
  disabled_danger: {
    backgroundColor: '#FEE2E2',
    borderColor: '#FECACA',
  },
  disabled_gold: {
    backgroundColor: '#F4ECE0',
    borderColor: '#E5DAC8',
  },

  disabledLabel_primary: {
    color: '#9E9287',
  },
  disabledLabel_secondary: {
    color: '#A89E95',
  },
  disabledLabel_outline: {
    color: '#B0A59C',
  },
  disabledLabel_danger: {
    color: '#F87171',
  },
  disabledLabel_gold: {
    color: '#A89980',
  },
});
