'use no memo';
import React from 'react';
import { PanResponder, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import type { Language } from '@/lib/i18n';
import { giftCopy } from '@/lib/santaGift';
import { PressableScale as Pressable } from '@/components/Motion';
import { SnowFall } from '@/components/Snow';
import { GiftBottom, GiftLid, Reindeer, ReachingHands, SleighBody, WavingArm } from '@/components/SantaArt';

const STAGE_W = 400;
const STAGE_H = 270;
const COLS = 14;
const ROWS = 5;
const SCRATCH_H = 104;
const STARS = Array.from({ length: 34 }, (_, i) => ({ x: ((i * 97) % 100) / 100, y: ((i * 53 + 11) % 100) / 100, r: 1 + (i % 3) * 0.7, o: 0.35 + ((i * 7) % 6) / 10 }));
const BURST = Array.from({ length: 12 }, (_, i) => ({ angle: (i / 12) * Math.PI * 2, dist: 90 + (i % 3) * 34, color: i % 3 === 0 ? '#FFE08A' : i % 3 === 1 ? '#FFFFFF' : '#FF8A80' }));

type Props = {
  language: Language;
  /** Prices as they will be charged, already formatted for the person's currency. */
  monthlyGift: string;
  annualGift: string;
  monthlyRegular: string;
  annualRegular: string;
  percent: number;
  onClaim: () => void;
  onSkip: () => void;
};

function BurstDot({ angle, dist, color, progress }: { angle: number; dist: number; color: string; progress: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const p = progress.get();
    return { opacity: p < 0.05 ? 0 : 1 - p, transform: [{ translateX: Math.cos(angle) * dist * p }, { translateY: Math.sin(angle) * dist * p }, { scale: 1 - p * 0.5 }] };
  });
  return <Animated.View pointerEvents="none" style={[styles.burstDot, { backgroundColor: color }, style]} />;
}

export function SantaGift({ language, monthlyGift, annualGift, monthlyRegular, annualRegular, percent, onClaim, onSkip }: Props) {
  const copy = giftCopy(language);
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const k = Math.min(1, (width * 0.98) / STAGE_W);
  const stageW = STAGE_W * k;
  const stageH = STAGE_H * k;
  const sceneTop = Math.max(insets.top + 40, height * 0.1);
  const giftSize = 132;
  const giftFinalTop = height * 0.5;
  const handsScreenY = sceneTop + 208 * k;

  // ---- animation values
  const sleighX = useSharedValue(width * 0.34);
  const sleighY = useSharedValue(-height * 0.07);
  const sleighScale = useSharedValue(0.12);
  const sleighOpacity = useSharedValue(0);
  const bob = useSharedValue(0);
  const hands = useSharedValue(0);
  const giftDrop = useSharedValue(0);
  const giftVisible = useSharedValue(0);
  const giftWobble = useSharedValue(0);
  const lid = useSharedValue(0);
  const body = useSharedValue(1);
  const burst = useSharedValue(0);
  const ticket = useSharedValue(0);
  const wave = useSharedValue(0);
  const scratchFade = useSharedValue(1);
  const claimIn = useSharedValue(0);
  const shimmer = useSharedValue(0);
  const pulse = useSharedValue(0);

  const [phase, setPhase] = React.useState<'scene' | 'scratch' | 'revealed'>(reduced ? 'scratch' : 'scene');

  React.useEffect(() => {
    if (reduced) {
      sleighOpacity.set(0); giftVisible.set(0); body.set(0); lid.set(1); ticket.set(1);
      return undefined;
    }
    const timers: ReturnType<typeof setTimeout>[] = [];
    const at = (ms: number, fn: () => void) => { timers.push(setTimeout(fn, ms)); };
    const smooth = Easing.out(Easing.cubic);
    sleighOpacity.set(withTiming(1, { duration: 700 }));
    sleighX.set(withTiming(0, { duration: 2300, easing: smooth }));
    sleighY.set(withTiming(0, { duration: 2300, easing: smooth }));
    sleighScale.set(withTiming(1, { duration: 2300, easing: smooth }));
    bob.set(withRepeat(withSequence(withTiming(1, { duration: 520, easing: Easing.inOut(Easing.sin) }), withTiming(-1, { duration: 520, easing: Easing.inOut(Easing.sin) })), -1, true));
    wave.set(withRepeat(withSequence(withTiming(1, { duration: 320 }), withTiming(-1, { duration: 320 })), -1, true));
    at(2500, () => { hands.set(withTiming(1, { duration: 500, easing: Easing.out(Easing.cubic) })); giftVisible.set(withDelay(150, withTiming(1, { duration: 200 }))); });
    at(3150, () => {
      Haptics.selectionAsync().catch(() => undefined);
      giftDrop.set(withSpring(1, { damping: 9, stiffness: 120, mass: 0.9 }));
      hands.set(withDelay(250, withTiming(0, { duration: 450 })));
    });
    at(3500, () => {
      sleighX.set(withTiming(-width * 0.95, { duration: 950, easing: Easing.in(Easing.cubic) }));
      sleighY.set(withTiming(-height * 0.22, { duration: 950, easing: Easing.in(Easing.cubic) }));
      sleighScale.set(withTiming(1.9, { duration: 950, easing: Easing.in(Easing.cubic) }));
      sleighOpacity.set(withDelay(500, withTiming(0, { duration: 450 })));
    });
    at(4600, () => { giftWobble.set(withSequence(withTiming(1, { duration: 120 }), withRepeat(withSequence(withTiming(-1, { duration: 140 }), withTiming(1, { duration: 140 })), 5, true), withTiming(0, { duration: 120 }))); });
    at(5500, () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
      lid.set(withTiming(1, { duration: 650, easing: Easing.out(Easing.cubic) }));
      burst.set(withTiming(1, { duration: 900, easing: Easing.out(Easing.quad) }));
    });
    at(5750, () => { ticket.set(withSpring(1, { damping: 13, stiffness: 90 })); });
    at(6150, () => { body.set(withTiming(0, { duration: 450 })); });
    at(6700, () => setPhase('scratch'));
    return () => timers.forEach(clearTimeout);
  }, [reduced]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- animated styles
  const sleighStyle = useAnimatedStyle(() => ({ opacity: sleighOpacity.get(), transform: [{ translateX: sleighX.get() }, { translateY: sleighY.get() + bob.get() * 5 * sleighScale.get() }, { scale: sleighScale.get() }, { rotate: `${bob.get() * 1.2 - sleighX.get() / width * 8}deg` }] }));
  const deerLeft = useAnimatedStyle(() => ({ transform: [{ translateY: bob.get() * -5 }, { rotate: `${bob.get() * -2}deg` }] }));
  const deerRight = useAnimatedStyle(() => ({ transform: [{ translateY: bob.get() * 5 }, { rotate: `${bob.get() * 2}deg` }] }));
  const armStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${wave.get() * 12 - 22}deg` }] }));
  const handsStyle = useAnimatedStyle(() => ({ opacity: hands.get(), transform: [{ translateY: (1 - hands.get()) * 30 }, { scale: 0.7 + hands.get() * 0.3 }] }));
  const giftStyle = useAnimatedStyle(() => {
    const d = giftDrop.get();
    const startY = handsScreenY - giftFinalTop - giftSize * 0.3;
    return {
      opacity: giftVisible.get() * (0.25 + 0.75 * body.get() + 0.0),
      transform: [{ translateY: startY * (1 - d) }, { scale: 0.45 + 0.55 * d }, { rotate: `${giftWobble.get() * 7}deg` }, { scale: 0.85 + body.get() * 0.15 }],
    };
  });
  const bodyOnly = useAnimatedStyle(() => ({ opacity: body.get() }));
  const lidStyle = useAnimatedStyle(() => ({ opacity: 1 - lid.get() * 0.95, transform: [{ translateY: -lid.get() * 130 }, { rotate: `${-lid.get() * 32}deg` }] }));
  const ticketStyle = useAnimatedStyle(() => {
    const p = ticket.get();
    return { opacity: Math.min(1, p * 1.6), transform: [{ translateY: (1 - p) * (giftFinalTop - sceneTop) * 0.7 }, { scale: 0.35 + 0.65 * p }, { rotate: `${(1 - p) * -6}deg` }] };
  });
  const scratchStyle = useAnimatedStyle(() => ({ opacity: scratchFade.get() }));
  const claimStyle = useAnimatedStyle(() => ({ opacity: claimIn.get(), transform: [{ translateY: (1 - claimIn.get()) * 26 }] }));
  const shimmerStyle = useAnimatedStyle(() => ({ transform: [{ translateX: -120 + shimmer.get() * 520 }, { skewX: '-20deg' }] }));
  const pulseStyle = useAnimatedStyle(() => ({ transform: [{ scale: 1 + pulse.get() * 0.04 }] }));

  // ---- scratching
  const tw = Math.min(width - 40, 340);
  const areaW = tw - 32;
  const cw = areaW / COLS;
  const ch = SCRATCH_H / ROWS;
  const clearedRef = React.useRef<boolean[]>(Array(COLS * ROWS).fill(false));
  const [cleared, setCleared] = React.useState<boolean[]>(clearedRef.current);
  const lastTick = React.useRef(0);
  const doneRef = React.useRef(false);
  const origin = React.useRef({ x: 0, y: 0 });
  const reveal = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    setPhase('revealed');
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    scratchFade.set(withTiming(0, { duration: 380 }));
    pulse.set(withSequence(withTiming(1, { duration: 200 }), withTiming(0, { duration: 420 })));
    burst.set(0);
    burst.set(withTiming(1, { duration: 900, easing: Easing.out(Easing.quad) }));
    claimIn.set(withDelay(450, withSpring(1, { damping: 14, stiffness: 110 })));
    shimmer.set(withDelay(900, withRepeat(withSequence(withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.quad) }), withDelay(1300, withTiming(0, { duration: 0 }))), -1)));
  };
  const scratchAt = (x: number, y: number) => {
    if (doneRef.current) return;
    const c = Math.floor(x / cw);
    const r = Math.floor(y / ch);
    const next = clearedRef.current;
    let changed = false;
    for (let dr = -1; dr <= 1; dr += 1) {
      for (let dc = -2; dc <= 2; dc += 1) {
        const cc = c + dc;
        const rr = r + dr;
        if (cc < 0 || cc >= COLS || rr < 0 || rr >= ROWS) continue;
        if (Math.abs(dc) === 2 && dr !== 0) continue;
        if (!next[rr * COLS + cc]) { next[rr * COLS + cc] = true; changed = true; }
      }
    }
    if (!changed) return;
    setCleared([...next]);
    const now = Date.now();
    if (now - lastTick.current > 90) { lastTick.current = now; Haptics.selectionAsync().catch(() => undefined); }
    if (next.filter(Boolean).length / next.length >= 0.45) reveal();
  };
  const pan = React.useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (e) => { origin.current = { x: e.nativeEvent.locationX, y: e.nativeEvent.locationY }; scratchRef.current(origin.current.x, origin.current.y); },
    onPanResponderMove: (_e, g) => scratchRef.current(origin.current.x + g.dx, origin.current.y + g.dy),
  })).current;
  const scratchRef = React.useRef(scratchAt);
  scratchRef.current = scratchAt;

  const ticketTop = Math.max(insets.top + 56, height * 0.5 - 175);

  return (
    <View style={styles.root}>
      <LinearGradient colors={['#040A1E', '#0A1F5C', '#1646B8']} style={StyleSheet.absoluteFill} />
      {STARS.map((s, i) => <View key={i} pointerEvents="none" style={[styles.star, { left: s.x * width, top: s.y * height * 0.7, width: s.r * 2, height: s.r * 2, borderRadius: s.r, opacity: s.o }]} />)}
      <SnowFall />

      <Pressable accessibilityRole="button" onPress={onSkip} hitSlop={12} style={[styles.skip, { top: insets.top + 14 }]}>
        <Text style={styles.skipText}>{copy.skip}</Text>
      </Pressable>

      {phase === 'scene' && !reduced ? (
        <Animated.View pointerEvents="none" style={[styles.scene, { top: sceneTop, left: (width - stageW) / 2, width: stageW, height: stageH }, sleighStyle]}>
          <View style={{ width: STAGE_W, height: STAGE_H, transform: [{ scale: k }] }}>
            <View style={{ position: 'absolute', left: 50, top: 0 }}><SleighBody width={300} /></View>
            <Animated.View style={[{ position: 'absolute', left: 128, top: 66, transformOrigin: '50% 95%' }, armStyle]}><WavingArm /></Animated.View>
            <Animated.View style={[{ position: 'absolute', left: 115, top: 178 }, handsStyle]}><ReachingHands /></Animated.View>
            <Animated.View style={[{ position: 'absolute', left: 2, top: 118 }, deerLeft]}><Reindeer size={132} /></Animated.View>
            <Animated.View style={[{ position: 'absolute', left: 266, top: 118 }, deerRight]}><Reindeer size={132} /></Animated.View>
          </View>
        </Animated.View>
      ) : null}

      {/* the present Santa leaves behind */}
      <Animated.View pointerEvents="none" style={[styles.gift, { top: giftFinalTop, left: (width - giftSize) / 2, width: giftSize }, giftStyle]}>
        <Animated.View style={lidStyle}><GiftLid size={giftSize} /></Animated.View>
        <Animated.View style={[{ marginTop: -2 }, bodyOnly]}><GiftBottom size={giftSize} /></Animated.View>
      </Animated.View>
      <View pointerEvents="none" style={[styles.burstOrigin, { top: giftFinalTop + giftSize * 0.25, left: width / 2 }]}>
        {BURST.map((b, i) => <BurstDot key={i} angle={b.angle} dist={b.dist} color={b.color} progress={burst} />)}
      </View>

      {/* the ticket */}
      <Animated.View style={[styles.ticketWrap, { top: ticketTop, left: (width - tw) / 2, width: tw }, ticketStyle, pulseStyle]} pointerEvents={phase === 'scene' ? 'none' : 'auto'}>
        <View style={styles.ticket}>
          <LinearGradient colors={['#2563EB', '#38BDF8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.ticketBand}>
            <Text style={styles.eyebrow}>{copy.eyebrow}</Text>
          </LinearGradient>
          <View style={styles.ticketBody}>
            <Text style={styles.ticketTitle}>{copy.title}</Text>
            <Text style={styles.ticketHint}>{copy.scratchHint}</Text>
            <View style={[styles.scratchArea, { width: areaW, height: SCRATCH_H }]}>
              <View style={styles.reveal}>
                <Text style={styles.revealBig}>{`${percent}%`}<Text style={styles.revealOff}>{` ${copy.off}`}</Text></Text>
                <Text style={styles.revealPrices}>{`${monthlyGift}${copy.perMonth}  ·  ${annualGift}${copy.perYear}`}</Text>
                <Text style={styles.revealWas}>{`${monthlyRegular}${copy.perMonth}  ·  ${annualRegular}${copy.perYear}`}</Text>
              </View>
              <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, scratchStyle]}>
                {Array.from({ length: ROWS * COLS }, (_, i) => {
                  const r = Math.floor(i / COLS);
                  const c = i % COLS;
                  return <View key={i} style={{ position: 'absolute', left: c * cw, top: r * ch, width: cw + 0.5, height: ch + 0.5, backgroundColor: (r + c) % 2 ? '#C3CBD6' : '#B4BDCA', opacity: cleared[i] ? 0 : 1 }} />;
                })}
                {!cleared.some(Boolean) ? <View style={styles.scratchLabelWrap}><Text style={styles.scratchLabel}>{copy.scratchHere}</Text></View> : null}
              </Animated.View>
              {phase === 'scratch' ? <View style={StyleSheet.absoluteFill} {...pan.panHandlers} /> : null}
            </View>
            <Text style={styles.until}>{copy.until}</Text>
          </View>
        </View>
      </Animated.View>

      {/* the reward */}
      <Animated.View pointerEvents={phase === 'revealed' ? 'auto' : 'none'} style={[styles.claimWrap, { bottom: insets.bottom + 26 }, claimStyle]}>
        <Pressable accessibilityRole="button" onPress={onClaim} scaleTo={0.97} style={styles.claim}>
          <LinearGradient colors={['#2563EB', '#38BDF8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
          <Animated.View pointerEvents="none" style={[styles.shimmer, shimmerStyle]} />
          <Text style={styles.claimText}>{copy.claim}</Text>
        </Pressable>
        <Text style={styles.claimSub}>{copy.claimSub}</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, overflow: 'hidden', backgroundColor: '#0A1F5C' },
  star: { position: 'absolute', backgroundColor: '#FFFFFF' },
  skip: { position: 'absolute', right: 20, zIndex: 20, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.12)' },
  skipText: { color: 'rgba(255,255,255,0.85)', fontFamily: 'Inter_600SemiBold', fontSize: 13 },
  scene: { position: 'absolute', zIndex: 6, alignItems: 'center', justifyContent: 'center' },
  gift: { position: 'absolute', zIndex: 5, alignItems: 'center' },
  burstOrigin: { position: 'absolute', width: 0, height: 0, zIndex: 9 },
  burstDot: { position: 'absolute', width: 10, height: 10, borderRadius: 5, left: -5, top: -5 },
  ticketWrap: { position: 'absolute', zIndex: 8 },
  ticket: { borderRadius: 22, overflow: 'hidden', backgroundColor: '#F7FBFF', borderWidth: 3, borderColor: '#38BDF8', userSelect: 'none' },
  ticketBand: { height: 42, alignItems: 'center', justifyContent: 'center' },
  eyebrow: { color: '#FFFFFF', fontFamily: 'Inter_700Bold', fontSize: 12, letterSpacing: 2.2 },
  ticketBody: { padding: 16, alignItems: 'center', gap: 6 },
  ticketTitle: { color: '#0F1B3D', fontFamily: 'Inter_700Bold', fontSize: 21, lineHeight: 26, textAlign: 'center', letterSpacing: -0.4 },
  ticketHint: { color: '#6B6478', fontFamily: 'Inter_500Medium', fontSize: 12.5, textAlign: 'center', marginBottom: 6 },
  scratchArea: { borderRadius: 14, overflow: 'hidden', backgroundColor: '#1D4ED8' },
  reveal: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', gap: 2, backgroundColor: '#1D4ED8' },
  revealBig: { color: '#DCEEFF', fontFamily: 'Inter_700Bold', fontSize: 40, letterSpacing: -1.2 },
  revealOff: { fontSize: 18, letterSpacing: 1 },
  revealPrices: { color: '#FFFFFF', fontFamily: 'Inter_700Bold', fontSize: 15, fontVariant: ['tabular-nums'] },
  revealWas: { color: 'rgba(220,238,255,0.7)', fontFamily: 'Inter_500Medium', fontSize: 12, textDecorationLine: 'line-through', fontVariant: ['tabular-nums'] },
  scratchLabelWrap: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  scratchLabel: { color: 'rgba(60,70,90,0.55)', fontFamily: 'Inter_700Bold', fontSize: 20, letterSpacing: 6 },
  until: { color: '#8A8296', fontFamily: 'Inter_500Medium', fontSize: 11.5, marginTop: 4 },
  claimWrap: { position: 'absolute', left: 24, right: 24, zIndex: 10, alignItems: 'center', gap: 10 },
  claim: { alignSelf: 'stretch', height: 60, borderRadius: 20, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.7)' },
  claimText: { color: '#FFFFFF', fontFamily: 'Inter_700Bold', fontSize: 18, letterSpacing: -0.2 },
  shimmer: { position: 'absolute', top: -10, bottom: -10, width: 46, backgroundColor: 'rgba(255,255,255,0.28)' },
  claimSub: { color: 'rgba(255,255,255,0.8)', fontFamily: 'Inter_500Medium', fontSize: 13 },
});
