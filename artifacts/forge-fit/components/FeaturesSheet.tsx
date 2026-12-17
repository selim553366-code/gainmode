'use no memo';
import React from 'react';
import { Modal, Pressable as RNPressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { useFit } from '@/context/FitContext';
import { translate, type TranslationKey } from '@/lib/i18n';
import { giftCopy } from '@/lib/santaGift';
import { FEATURE_TONES } from '@/lib/featureTones';
import { Ionicons } from '@/components/AppIcon';
import { PressableScale as Pressable } from '@/components/Motion';

type IconName = React.ComponentProps<typeof Ionicons>['name'];
const FEATURES: Array<{ icon: IconName; title: TranslationKey; body: TranslationKey }> = [
  { icon: 'coach-outline', title: 'paywallFeature1Title', body: 'paywallFeature1Body' },
  { icon: 'camera-outline', title: 'paywallFeature2Title', body: 'paywallFeature2Body' },
  { icon: 'barbell-outline', title: 'paywallFeature3Title', body: 'paywallFeature3Body' },
  { icon: 'analytics-outline', title: 'paywallFeature4Title', body: 'paywallFeature4Body' },
];

/** A bottom sheet on the paywall that lists what GainMode Access unlocks. */
export function FeaturesSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { language } = useFit();
  const copy = giftCopy(language);
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <RNPressable accessibilityLabel={copy.close} onPress={onClose} style={styles.backdrop} />
      <View style={[styles.sheet, { backgroundColor: colors.background, paddingBottom: insets.bottom + 18 }]}>
        <View style={[styles.grab, { backgroundColor: colors.border }]} />
        <Text style={[styles.title, { color: colors.foreground }]}>{copy.featuresTitle}</Text>
        <View style={styles.list}>
          {FEATURES.map((f, index) => (
            <View key={f.title} style={[styles.row, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <LinearGradient colors={FEATURE_TONES[index]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.icon}>
                <Ionicons name={f.icon} size={20} color="#FFFFFF" />
              </LinearGradient>
              <View style={styles.copy}>
                <Text style={[styles.rowTitle, { color: colors.foreground }]}>{translate(language, f.title)}</Text>
                <Text style={[styles.rowBody, { color: colors.mutedForeground }]}>{translate(language, f.body)}</Text>
              </View>
              <Ionicons name="checkmark" size={20} color="#16A34A" />
            </View>
          ))}
        </View>
        <Pressable accessibilityRole="button" onPress={onClose} scaleTo={0.97} style={[styles.close, { backgroundColor: colors.foreground }]}>
          <Text style={[styles.closeText, { color: colors.background }]}>{copy.close}</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(5,12,40,0.55)' },
  sheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 18, paddingTop: 10 },
  grab: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, marginBottom: 14 },
  title: { fontFamily: 'Inter_700Bold', fontSize: 20, letterSpacing: -0.4, marginBottom: 14 },
  list: { gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 18, padding: 12 },
  icon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  copy: { flex: 1, minWidth: 0 },
  rowTitle: { fontFamily: 'Inter_700Bold', fontSize: 15, letterSpacing: -0.2 },
  rowBody: { fontFamily: 'Inter_400Regular', fontSize: 12.5, lineHeight: 17, marginTop: 1 },
  close: { height: 52, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginTop: 16 },
  closeText: { fontFamily: 'Inter_700Bold', fontSize: 16 },
});
