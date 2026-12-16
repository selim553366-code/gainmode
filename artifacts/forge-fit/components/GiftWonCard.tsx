'use no memo';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import type { Language } from '@/lib/i18n';
import { giftCopy } from '@/lib/santaGift';
import { GiftBottom, GiftLid } from '@/components/SantaArt';
import { Ionicons } from '@/components/AppIcon';

/** The card that celebrates the discount the person won, shown on the paywall. */
export function GiftWonCard({ language, percent, monthlyPercent, annualPercent }: { language: Language; percent: number; monthlyPercent: number; annualPercent: number }) {
  const copy = giftCopy(language);
  const reduced = useReducedMotion();
  const sweep = useSharedValue(0);
  const arrow = useSharedValue(0);
  const hop = useSharedValue(0);
  React.useEffect(() => {
    if (reduced) return;
    arrow.set(withRepeat(withSequence(withTiming(1, { duration: 700, easing: Easing.inOut(Easing.quad) }), withTiming(0, { duration: 700, easing: Easing.inOut(Easing.quad) })), -1));
    sweep.set(withDelay(600, withRepeat(withSequence(withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.quad) }), withDelay(1800, withTiming(0, { duration: 0 }))), -1)));
    hop.set(withRepeat(withSequence(withTiming(1, { duration: 700, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 700, easing: Easing.in(Easing.quad) }), withDelay(1400, withTiming(0, { duration: 0 }))), -1));
  }, [reduced, sweep, hop, arrow]);
  const sweepStyle = useAnimatedStyle(() => ({ transform: [{ translateX: -120 + sweep.get() * 520 }, { skewX: '-20deg' }] }));
  const arrowOne = useAnimatedStyle(() => ({ opacity: 0.45 + arrow.get() * 0.55, transform: [{ translateY: arrow.get() * 6 }] }));
  const arrowTwo = useAnimatedStyle(() => ({ opacity: 0.9 - arrow.get() * 0.55, transform: [{ translateY: arrow.get() * 6 }] }));
  const giftStyle = useAnimatedStyle(() => ({ transform: [{ translateY: -hop.get() * 6 }, { rotate: `${hop.get() * -6}deg` }] }));
  return (
    <View style={styles.wrap}>
    <View style={styles.card} accessibilityRole="text" accessibilityLabel={`${copy.wonTitle} ${percent}% ${copy.off}`}>
      <LinearGradient colors={['#1E40AF', '#2563EB', '#38BDF8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <Animated.View pointerEvents="none" style={[styles.sweep, sweepStyle]} />
      <Animated.View style={[styles.gift, giftStyle]}>
        <GiftLid size={44} />
        <View style={{ marginTop: -2 }}><GiftBottom size={44} /></View>
      </Animated.View>
      <View style={styles.copy}>
        <Text style={styles.eyebrow}>{copy.wonEyebrow}</Text>
        <Text style={styles.title}>{copy.wonTitle}</Text>
        <Text style={styles.sub}>{copy.wonSub}</Text>
        <View style={styles.chips}>
          <Text style={styles.chip}>{`${language === 'tr' ? 'Aylık' : language === 'de' ? 'Monat' : language === 'fr' ? 'Mois' : language === 'es' ? 'Mes' : 'Monthly'} -${monthlyPercent}%`}</Text>
          <Text style={styles.chip}>{`${language === 'tr' ? 'Yıllık' : language === 'de' ? 'Jahr' : language === 'fr' ? 'An' : language === 'es' ? 'Año' : 'Annual'} -${annualPercent}%`}</Text>
        </View>
      </View>
      <View style={styles.percent}>
        <Text style={styles.percentNumber}>{`${percent}%`}</Text>
        <Text style={styles.percentLabel}>{copy.off}</Text>
      </View>
    </View>
    <View pointerEvents="none" style={styles.arrows}>
      <Animated.View style={arrowOne}><Ionicons name="chevron-down" size={34} color="#1D4ED8" /></Animated.View>
      <Animated.View style={[arrowTwo, { marginTop: -16 }]}><Ionicons name="chevron-down" size={34} color="#1D4ED8" /></Animated.View>
    </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: 40 },
  arrows: { alignItems: 'center', marginTop: 12 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 11, borderRadius: 20, overflow: 'hidden', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.65)' },
  sweep: { position: 'absolute', top: -20, bottom: -20, width: 50, backgroundColor: 'rgba(255,255,255,0.25)' },
  gift: { width: 44, alignItems: 'center' },
  copy: { flex: 1, minWidth: 0, gap: 2 },
  eyebrow: { color: '#BFE6FF', fontFamily: 'Inter_700Bold', fontSize: 10.5, letterSpacing: 1.4 },
  title: { color: '#FFFFFF', fontFamily: 'Inter_700Bold', fontSize: 15.5, letterSpacing: -0.3 },
  sub: { color: 'rgba(255,255,255,0.88)', fontFamily: 'Inter_500Medium', fontSize: 11 },
  chips: { flexDirection: 'row', gap: 6, marginTop: 4, flexWrap: 'wrap' },
  chip: { color: '#0B2A6B', backgroundColor: '#FFFFFF', fontFamily: 'Inter_700Bold', fontSize: 10, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 7, overflow: 'hidden', fontVariant: ['tabular-nums'] },
  percent: { alignItems: 'center', minWidth: 62 },
  percentNumber: { color: '#FFFFFF', fontFamily: 'Inter_700Bold', fontSize: 30, letterSpacing: -1.2, textShadowColor: 'rgba(8,30,100,0.35)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 6 },
  percentLabel: { color: '#FFFFFF', fontFamily: 'Inter_700Bold', fontSize: 10.5, letterSpacing: 1.2, textAlign: 'center' },
});
