import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@/components/AppIcon';
import { triggerHaptic } from '@/components/FitUI';
import { useColors } from '@/hooks/useColors';
import type { Language } from '@/lib/i18n';

const HOLD_MS = 700;

const HINT: Record<Language, string> = {
  tr: 'Başlamak için basılı tut',
  en: 'Hold to start',
  de: 'Zum Starten gedrückt halten',
  fr: 'Maintiens pour commencer',
  es: 'Mantén pulsado para empezar',
};

/**
 * A start button you hold down: colour fills it from the left while you press, and the action
 * fires when it is full. Letting go early drains it again. Screen readers activate it directly.
 */
export function HoldToStart({ label, language, color, onComplete, testID }: { label: string; language: Language; color: string; onComplete: () => void; testID: string }) {
  const colors = useColors();
  const reduced = useReducedMotion();
  const [width, setWidth] = React.useState(0);
  const progress = useSharedValue(0);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const fired = React.useRef(false);
  React.useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const complete = () => {
    if (fired.current) return;
    fired.current = true;
    triggerHaptic(Haptics.ImpactFeedbackStyle.Heavy);
    onComplete();
    setTimeout(() => { fired.current = false; progress.set(0); }, 700);
  };
  const pressIn = () => {
    triggerHaptic();
    progress.set(withTiming(1, { duration: reduced ? 0 : HOLD_MS, easing: Easing.linear }));
    timer.current = setTimeout(complete, HOLD_MS);
  };
  const pressOut = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (!fired.current) progress.set(withTiming(0, { duration: 220, easing: Easing.out(Easing.quad) }));
  };
  const fillStyle = useAnimatedStyle(() => ({ width: progress.get() * width }));

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={HINT[language] ?? HINT.en}
      accessibilityActions={[{ name: 'activate' }]}
      onAccessibilityAction={(event) => { if (event.nativeEvent.actionName === 'activate') complete(); }}
      onPressIn={pressIn}
      onPressOut={pressOut}
    >
      <View onLayout={(event) => setWidth(Math.round(event.nativeEvent.layout.width))} style={[styles.bar, { backgroundColor: colors.foreground }]}>
        <Animated.View pointerEvents="none" style={[styles.fill, { backgroundColor: color }, fillStyle]} />
        <View style={[styles.icon, { borderColor: `${colors.background}40` }]}>
          <Ionicons name="barbell-outline" size={20} color={colors.background} />
        </View>
        <View style={styles.copy}>
          <Text numberOfLines={1} style={[styles.label, { color: colors.background }]}>{label}</Text>
          <Text numberOfLines={1} style={[styles.hint, { color: `${colors.background}B3` }]}>{HINT[language] ?? HINT.en}</Text>
        </View>
        <View style={styles.dots}>
          {[0, 1, 2].map((i) => <View key={i} style={[styles.dot, { backgroundColor: colors.background, opacity: 0.35 + i * 0.25 }]} />)}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: { height: 68, borderRadius: 24, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', gap: 14, paddingLeft: 12, paddingRight: 20 },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0 },
  icon: { width: 46, height: 46, borderRadius: 16, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  copy: { flex: 1, minWidth: 0 },
  label: { fontFamily: 'Inter_800ExtraBold', fontSize: 17, letterSpacing: -0.4 },
  hint: { fontFamily: 'Inter_600SemiBold', fontSize: 12, marginTop: 2 },
  dots: { flexDirection: 'row', gap: 4 },
  dot: { width: 6, height: 6, borderRadius: 3 },
});
