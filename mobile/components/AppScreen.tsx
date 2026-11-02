import { useEffect, useRef, useState } from 'react';
import type { PropsWithChildren, ReactNode, RefObject } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, radii, shadows, spacing } from '@/theme';

type AppScreenProps = PropsWithChildren<{
  title: string;
  eyebrow?: string;
  description?: string;
  scroll?: boolean;
  rightAction?: ReactNode;
  headerBadge?: string;
  scrollViewRef?: RefObject<ScrollView | null>;
}>;

export function AppScreen({
  title,
  eyebrow = 'FTMS Driver · Oxford Suites',
  description,
  scroll = true,
  rightAction,
  headerBadge,
  scrollViewRef: externalRef,
  children,
}: AppScreenProps) {
  const insets = useSafeAreaInsets();
  const internalRef = useRef<ScrollView | null>(null);
  const activeScrollViewRef = externalRef || internalRef;
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, (e) => {
      setKeyboardHeight(e.endCoordinates.height);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const content = (
    <View style={styles.content}>
      <View style={styles.headingCard}>
        <View style={styles.headingTopRow}>
          <View style={styles.eyebrowContainer}>
            <View style={styles.eyebrowDot} />
            <Text style={styles.eyebrow}>{eyebrow}</Text>
          </View>
          {headerBadge ? (
            <View style={styles.statusBadge}>
              <Text style={styles.statusBadgeText}>{headerBadge}</Text>
            </View>
          ) : rightAction ? (
            rightAction
          ) : null}
        </View>

        <Text style={styles.title}>{title}</Text>
        {description ? <Text style={styles.description}>{description}</Text> : null}
      </View>

      {children}
    </View>
  );

  const bottomPadding = keyboardHeight > 0
    ? keyboardHeight + 120
    : Math.max(insets.bottom, 16) + spacing.xl;

  return (
    <View style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardContainer}>
        {scroll ? (
          <ScrollView
            ref={activeScrollViewRef as any}
            contentContainerStyle={[
              styles.scrollContent,
              { paddingBottom: bottomPadding },
            ]}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets={true}
            keyboardDismissMode="interactive">
            {content}
          </ScrollView>
        ) : (
          content
        )}
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  keyboardContainer: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  content: {
    flex: 1,
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    gap: spacing.lg,
  },
  headingCard: {
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    gap: spacing.xs,
    ...shadows.card,
  },
  headingTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xxs,
  },
  eyebrowContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  eyebrowDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.gold,
  },
  eyebrow: {
    color: colors.maroon,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  statusBadge: {
    backgroundColor: colors.goldLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.gold,
  },
  statusBadgeText: {
    color: colors.goldDark,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  title: {
    color: colors.ink,
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  description: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
  },
});
