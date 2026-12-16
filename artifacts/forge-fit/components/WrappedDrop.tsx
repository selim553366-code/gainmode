import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { router, usePathname } from 'expo-router';
import Animated, { SlideInUp, SlideOutUp } from 'react-native-reanimated';
import { ChevronRight, X } from 'lucide-react-native';
import { BlurView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PressableScale as Pressable, EASE_OUT } from '@/components/Motion';
import { triggerHaptic } from '@/components/FitUI';
import type { Language } from '@/lib/i18n';
import { weekLabel, WRAPPED_COPY, wrappedWindowKey } from '@/lib/weeklyWrapped';
import { markWrappedSeen, wrappedSeen } from '@/lib/wrappedStore';

/** Drops in from the top of Home on Sunday evening and Monday, until the story is opened or dismissed. */
export function WrappedDrop({ language }: { language: Language }) {
  const insets = useSafeAreaInsets();
  const [visible, setVisible] = React.useState(false);
  // The web build is a preview, so the banner always shows there; on devices it follows the Sunday-evening window.
  const preview = Platform.OS === 'web';
  const weekKey = wrappedWindowKey() ?? (preview ? 'preview' : null);
  React.useEffect(() => {
    let alive = true;
    if (!weekKey) return undefined;
    if (preview) return undefined;
    void wrappedSeen(weekKey).then((seen) => { if (alive && !seen) setTimeout(() => alive && setVisible(true), 500); });
    return () => { alive = false; };
  }, [weekKey, preview]);
  // In the web preview the banner drops in again on every screen change, except inside the story itself.
  const pathname = usePathname();
  React.useEffect(() => {
    if (!preview) return undefined;
    if (pathname.startsWith('/wrapped')) { setVisible(false); return undefined; }
    const t = setTimeout(() => setVisible(true), 900);
    return () => { clearTimeout(t); setVisible(false); };
  }, [preview, pathname]);
  if (!visible || !weekKey) return null;
  const copy = WRAPPED_COPY[language] ?? WRAPPED_COPY.en;
  const dismiss = () => { if (!preview) markWrappedSeen(weekKey); setVisible(false); };
  return <Animated.View entering={SlideInUp.duration(650).easing(EASE_OUT)} exiting={SlideOutUp.duration(300)} style={[styles.card, { top: insets.top + 8 }]}>
    <View style={styles.blobs} pointerEvents="none">
      <View style={[styles.blob, { left: -40, top: -50, width: 150, height: 150, backgroundColor: '#2F6BFF' }]} />
      <View style={[styles.blob, { left: 170, top: 20, width: 130, height: 110, backgroundColor: '#3B82F6', opacity: 0.7 }]} />
      <View style={[styles.blob, { right: -50, top: -40, width: 130, height: 130, backgroundColor: '#1D4ED8' }]} />
      <BlurView intensity={42} tint="dark" style={StyleSheet.absoluteFill} />
    </View>
    <Pressable accessibilityRole="button" onPress={() => { triggerHaptic(); router.push('/wrapped'); setVisible(false); }} scaleTo={0.98} style={styles.main}>
      <View style={styles.copy}>
        <Text style={styles.eyebrow}>{copy.introEyebrow}</Text>
        <Text numberOfLines={1} style={styles.title}>{`${weekLabel(new Date(), language)} ${copy.bannerReady}`}</Text>
        <Text style={styles.hint}>{copy.bannerOpen}</Text>
      </View>
      <View style={styles.dot}><ChevronRight size={18} color="#0B1220" strokeWidth={2.8} /></View>
    </Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel={copy.close} onPress={dismiss} hitSlop={8} style={styles.x}><X size={14} color="#FFFFFF" strokeWidth={2.6} /></Pressable>
  </Animated.View>;
}

const styles = StyleSheet.create({
  card: { position: 'absolute', left: 12, right: 12, zIndex: 100, backgroundColor: '#0B1220', borderRadius: 24, overflow: 'hidden', shadowColor: '#000000', shadowOpacity: 0.35, shadowRadius: 24, shadowOffset: { width: 0, height: 12 }, elevation: 12 },
  main: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 16, paddingLeft: 18, paddingRight: 44 },
  copy: { flex: 1, minWidth: 0 },
  eyebrow: { fontFamily: 'Inter_700Bold', fontSize: 10, letterSpacing: 1.6, color: 'rgba(255,255,255,0.8)' },
  title: { fontFamily: 'Inter_800ExtraBold', fontSize: 16, letterSpacing: -0.4, color: '#FFFFFF', marginTop: 2 },
  blobs: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  blob: { position: 'absolute', borderRadius: 999 },
  dot: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' },
  hint: { fontFamily: 'Inter_600SemiBold', fontSize: 12, color: 'rgba(255,255,255,0.72)', marginTop: 4 },
  open: { flexDirection: 'row', alignItems: 'center', gap: 2, height: 38, paddingLeft: 14, paddingRight: 8, borderRadius: 14, backgroundColor: '#FFFFFF' },
  openText: { fontFamily: 'Inter_700Bold', fontSize: 12, color: '#3B82F6' },
  x: { position: 'absolute', top: 8, right: 8, width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.22)' },
});
