import React from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { isWinterSeason } from '@/lib/season';
import { snowShape } from '@/lib/snowShape';

/**
 * Snow that settles on the top edge of a card, bar or button. Place it as a child of the element it
 * sits on. `puff` is a counter: raising it shakes the snow off and lets it settle again.
 */
export function SnowCap({ radius = 24, seed = 1, depth = 12, delay = 350, puff = 0, left = 0, right = 0 }: { radius?: number; seed?: number; depth?: number; delay?: number; puff?: number; left?: number | `${number}%`; right?: number | `${number}%` }) {
  const reduced = useReducedMotion();
  const [width, setWidth] = React.useState(0);
  const settle = useSharedValue(reduced ? 1 : 0);
  const burst = useSharedValue(0);
  const shape = React.useMemo(() => (width > 0 ? snowShape(width, radius, seed, depth) : null), [width, radius, seed, depth]);
  const placed = React.useRef(false);

  React.useEffect(() => {
    if (!shape || placed.current) return;
    placed.current = true;
    if (reduced) { settle.set(1); return; }
    settle.set(withDelay(delay, withSpring(1, { damping: 13, stiffness: 110, mass: 0.9 })));
  }, [shape, reduced, delay, settle]);

  const firstPuff = React.useRef(puff);
  React.useEffect(() => {
    if (puff === firstPuff.current || reduced) return;
    settle.set(withSequence(withTiming(0.12, { duration: 220, easing: Easing.out(Easing.quad) }), withDelay(1100, withSpring(1, { damping: 13, stiffness: 110 }))));
    burst.set(0);
    burst.set(withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) }));
  }, [puff, reduced, settle, burst]);

  const capStyle = useAnimatedStyle(() => ({ opacity: Math.min(1, settle.get() * 1.4), transform: [{ scaleY: Math.max(settle.get(), 0.01) }], transformOrigin: 'center bottom' }));
  const puffStyle = useAnimatedStyle(() => ({ opacity: burst.get() > 0 && burst.get() < 1 ? 1 - burst.get() : 0, transform: [{ translateY: burst.get() * 26 }] }));
  if (!isWinterSeason()) return null;
  const height = shape?.height ?? depth * 2.6;
  const edge = shape?.edge ?? Math.round(depth * 1.5) + 4;
  return <View pointerEvents="none" onLayout={(event) => setWidth(Math.round(event.nativeEvent.layout.width))} style={[styles.cap, { top: -edge, height, left, right }]}>
    {shape ? <>
      <Animated.View style={[StyleSheet.absoluteFill, capStyle]}>
        <Svg width={width} height={height}>
          <Defs>
            <LinearGradient id={`snow${seed}`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#FFFFFF" />
              <Stop offset="0.65" stopColor="#F3F8FF" />
              <Stop offset="1" stopColor="#CFE1F8" />
            </LinearGradient>
          </Defs>
          <Path d={shape.d} fill={`url(#snow${seed})`} stroke="rgba(110,150,215,0.65)" strokeWidth={1.2} />
          {shape.sparkles.map((sparkle, index) => <Circle key={index} cx={sparkle.x} cy={sparkle.y} r={sparkle.r} fill="#FFFFFF" opacity={0.95} />)}
        </Svg>
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, puffStyle]}>
        <Svg width={width} height={height}>
          {[0.18, 0.34, 0.5, 0.66, 0.82].map((at, index) => <Circle key={index} cx={width * at} cy={shape.edge - 2 + (index % 2) * 5} r={2.4 + (index % 3)} fill="#FFFFFF" />)}
        </Svg>
      </Animated.View>
    </> : null}
  </View>;
}

const FLAKES = Array.from({ length: 16 }).map((_, i) => ({
  left: ((i * 37 + 11) % 100) / 100,
  size: 2.5 + ((i * 7) % 4),
  duration: 9000 + ((i * 1300) % 6500),
  delay: (i * 620) % 5200,
  sway: 8 + ((i * 5) % 14),
  opacity: 0.5 + ((i * 11) % 45) / 100,
}));

function Flake({ flake, height, width }: { flake: (typeof FLAKES)[number]; height: number; width: number }) {
  const fall = useSharedValue(0);
  const sway = useSharedValue(0);
  React.useEffect(() => {
    fall.set(withDelay(flake.delay, withRepeat(withTiming(1, { duration: flake.duration, easing: Easing.linear }), -1, false)));
    sway.set(withDelay(flake.delay, withRepeat(withSequence(withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.sin) }), withTiming(-1, { duration: 2600, easing: Easing.inOut(Easing.sin) })), -1, true)));
  }, [fall, sway, flake]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: -12 + fall.get() * (height + 24) }, { translateX: sway.get() * flake.sway }] }));
  return <Animated.View style={[{ position: 'absolute', top: 0, left: flake.left * width, width: flake.size, height: flake.size, borderRadius: flake.size, backgroundColor: '#FFFFFF', opacity: flake.opacity }, style]} />;
}

/** A light, slow snowfall laid over a whole screen; it never takes touches. */
export function SnowFall() {
  const reduced = useReducedMotion();
  const { width, height } = useWindowDimensions();
  if (reduced || !isWinterSeason()) return null;
  return <View pointerEvents="none" style={styles.fall}>{FLAKES.map((flake, index) => <Flake key={index} flake={flake} height={height} width={width} />)}</View>;
}

/** A little red cap with a white band and pom-pom. `size` is the width of the hat. */
export function SantaHat({ size = 46 }: { size?: number }) {
  if (!isWinterSeason()) return null;
  return <Svg width={size} height={size * 0.86} viewBox="0 0 64 55" pointerEvents="none">
    <Path d="M6 40 C8 18 24 4 46 8 C42 14 44 24 52 34 Z" fill="#D7263D" />
    <Path d="M6 40 C20 34 40 34 56 40 C58 47 52 50 44 49 C30 46 16 46 8 49 C2 48 2 43 6 40 Z" fill="#FFFFFF" stroke="rgba(120,160,220,0.5)" strokeWidth={1} />
    <Path d="M46 8 C50 4 56 6 56 11 C56 16 50 17 47 14" fill="none" stroke="none" />
    <Circle cx={50} cy={9} r={7} fill="#FFFFFF" stroke="rgba(120,160,220,0.5)" strokeWidth={1} />
    <Path d="M12 30 C20 18 30 12 40 10" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth={3} strokeLinecap="round" />
  </Svg>;
}

const styles = StyleSheet.create({
  cap: { position: 'absolute', left: 0, right: 0, zIndex: 4 },
  fall: { ...({ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, zIndex: 3, overflow: 'hidden' } as const) },
});
