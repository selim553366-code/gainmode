import React, { useEffect, useRef } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  cancelAnimation,
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import colors from '@/constants/colors';
import { useTheme } from '@/context/ThemeContext';

const mascot = require('@/assets/images/coach-wave-transparent.png');
const wordmark = require('@/assets/images/gainmode-wordmark.png');

type StartupAnimationProps = {
  visible: boolean;
  reducedMotion: boolean;
};

export function StartupAnimation({ visible, reducedMotion }: StartupAnimationProps) {
  const { resolvedTheme } = useTheme();
  const palette = colors[resolvedTheme];
  const progress = useSharedValue(0);
  const hasPlayed = useRef(false);

  useEffect(() => {
    if (!visible || hasPlayed.current) return undefined;
    hasPlayed.current = true;
    progress.set(0);
    progress.set(withTiming(1, {
      duration: reducedMotion ? 560 : 1780,
      easing: Easing.linear,
    }));
    return () => cancelAnimation(progress);
  }, [progress, reducedMotion, visible]);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.get(), [0, 0.82, 1], [1, 1, 0]),
  }));
  const haloStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.get(), [0, 0.18, 0.66, 1], [0, 0.62, 0.3, 0]),
    transform: reducedMotion ? [] : [{ scale: interpolate(progress.get(), [0, 0.38, 1], [0.64, 1, 1.48]) }],
  }));
  const orbitStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.get(), [0, 0.24, 0.78, 1], [0, 0.7, 0.46, 0]),
    transform: reducedMotion ? [] : [{ rotate: `${interpolate(progress.get(), [0, 1], [-26, 104])}deg` }],
  }));
  const stageStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.get(), [0, 0.12, 0.78, 1], [0, 1, 1, 0]),
    transform: reducedMotion ? [] : [
      { translateY: interpolate(progress.get(), [0, 0.26, 0.68, 1], [26, 0, -3, -15]) },
      { scale: interpolate(progress.get(), [0, 0.2, 0.38, 1], [0.75, 1.06, 1, 0.96]) },
    ],
  }));
  const mascotStyle = useAnimatedStyle(() => ({
    transform: reducedMotion
      ? []
      : [
        { translateY: interpolate(progress.get(), [0, 0.3, 0.58, 0.82, 1], [10, 0, -5, 0, -3]) },
        { rotate: `${interpolate(progress.get(), [0, 0.24, 0.5, 0.76, 1], [-3, 0, 1.4, 0, -1])}deg` },
      ],
  }));
  const wordmarkStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.get(), [0, 0.28, 0.46, 0.82, 1], [0, 0, 1, 1, 0]),
    transform: reducedMotion ? [] : [{ translateY: interpolate(progress.get(), [0, 0.44, 0.84, 1], [12, 0, 0, -7]) }],
  }));

  if (!visible) return null;

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, styles.overlay, backdropStyle]}
    >
      <LinearGradient
        colors={[palette.background, palette.surfaceSoft]}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.center}>
        <Animated.View
          style={[
            styles.halo,
            { backgroundColor: `${palette.accent}15` },
            haloStyle,
          ]}
        />
        <Animated.View
          style={[
            styles.orbit,
            { borderColor: `${palette.accent}36` },
            orbitStyle,
          ]}
        >
          <View style={[styles.orbitDot, { backgroundColor: palette.accent }]} />
          <View style={[styles.orbitDotSmall, { backgroundColor: palette.accent }]} />
        </Animated.View>
        <Animated.View style={[styles.stage, stageStyle]}>
          <Animated.Image
            source={mascot}
            resizeMode="contain"
            style={[styles.mascot, mascotStyle]}
          />
          <Animated.Image
            source={wordmark}
            resizeMode="contain"
            tintColor={palette.foreground}
            style={[styles.wordmark, wordmarkStyle]}
          />
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
    elevation: 30,
  },
  center: {
    width: 320,
    height: 350,
    alignItems: 'center',
    justifyContent: 'center',
  },
  halo: {
    position: 'absolute',
    width: 270,
    height: 270,
    borderRadius: 135,
  },
  orbit: {
    position: 'absolute',
    width: 294,
    height: 294,
    borderRadius: 147,
    borderWidth: 1,
  },
  orbitDot: {
    position: 'absolute',
    top: 38,
    right: 42,
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  orbitDotSmall: {
    position: 'absolute',
    left: 16,
    bottom: 72,
    width: 5,
    height: 5,
    borderRadius: 3,
    opacity: 0.7,
  },
  stage: {
    width: 280,
    height: 330,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mascot: {
    width: 252,
    height: 274,
    marginTop: -4,
  },
  wordmark: {
    width: 226,
    height: 20,
    marginTop: -8,
  },
});
