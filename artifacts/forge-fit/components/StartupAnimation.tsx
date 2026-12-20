import React, { useEffect, useRef } from 'react';
import { Image, StyleSheet } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import colors from '@/constants/colors';

const wordmark = require('@/assets/images/gainmode-splash-wordmark.png');

type StartupAnimationProps = {
  visible: boolean;
  readyToFade: boolean;
  reducedMotion: boolean;
};

export function StartupAnimation({ visible, readyToFade, reducedMotion }: StartupAnimationProps) {
  const progress = useSharedValue(0);
  const hasPlayed = useRef(false);

  useEffect(() => {
    if (!visible || !readyToFade || hasPlayed.current) return undefined;
    hasPlayed.current = true;
    progress.set(0);
    progress.set(withTiming(1, {
      duration: reducedMotion ? 560 : 2400,
      easing: Easing.linear,
    }));
    return () => cancelAnimation(progress);
  }, [progress, readyToFade, reducedMotion, visible]);

  const fadeStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.get(), [0, reducedMotion ? 0.16 : 0.25, 1], [1, 1, 0]),
  }));

  if (!visible) return null;

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, styles.overlay, { backgroundColor: colors.light.splashBackground }, fadeStyle]}
    >
      <Image source={wordmark} resizeMode="contain" style={styles.wordmark} />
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
  wordmark: {
    width: 307,
    height: 49,
  },
});
