import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Defs, LinearGradient as SvgGradient, Path, Stop } from 'react-native-svg';
import { PressableScale as Pressable } from '@/components/Motion';
import { Ionicons } from '@/components/AppIcon';
import { FIRE_PALETTES } from '@/components/StreakFire';
import { useColors } from '@/hooks/useColors';
import { fireScale, fireTier } from '@/lib/streakFire';

const OUTER = 'M12 1 C15 6 21 10 21 17 C21 23 17 27 12 27 C7 27 3 23 3 17 C3 12 6.5 9 8 4.5 C9.4 7.2 10.4 8.8 12 10 C12 7 11.6 4 12 1 Z';
const MID = 'M12 10.5 C14.6 13.4 17 16.2 17 20.2 C17 24 14.8 26 12 26 C9.2 26 7 24 7 20.6 C7 17 9.8 14.2 12 10.5 Z';
const CORE = 'M12 17 C13.4 19 14.6 20.6 14.6 22.4 C14.6 24.2 13.4 25.4 12 25.4 C10.6 25.4 9.4 24.2 9.4 22.4 C9.4 20.8 10.8 19 12 17 Z';

/** A still, small version of the streak fire: same colours per milestone, bigger at each one. */
function MiniFlame({ days, dim }: { days: number; dim: string }) {
  const tier = fireTier(days);
  const height = tier === 'none' ? 18 : Math.round(18 + 9 * fireScale(days));
  if (tier === 'none') {
    return <Svg width={height * (24 / 28)} height={height} viewBox="0 0 24 28"><Path d={OUTER} fill={dim} /></Svg>;
  }
  const p = FIRE_PALETTES[tier];
  return (
    <Svg width={height * (24 / 28)} height={height} viewBox="0 0 24 28">
      <Defs>
        <SvgGradient id={`mf-o-${tier}`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={p.outer[0]} /><Stop offset="1" stopColor={p.outer[1]} /></SvgGradient>
        <SvgGradient id={`mf-m-${tier}`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={p.mid[1]} /><Stop offset="1" stopColor={p.mid[0]} /></SvgGradient>
      </Defs>
      <Path d={OUTER} fill={`url(#mf-o-${tier})`} />
      <Path d={MID} fill={`url(#mf-m-${tier})`} />
      <Path d={CORE} fill={p.core[1]} />
    </Svg>
  );
}

/**
 * Streak and profile in one capsule. The flame grows and changes colour at each streak
 * milestone, and the avatar wears a ring in the same fire colours while the streak is alive.
 */
export function StreakAvatarChip({ streak, initial, streakLabel, settingsLabel = 'Settings', onStreakPress, onAvatarPress }: {
  streak: number;
  initial: string;
  streakLabel: string;
  settingsLabel?: string;
  onStreakPress: () => void;
  onAvatarPress: () => void;
}) {
  const colors = useColors();
  const tier = fireTier(streak);
  const ring = tier === 'none' ? [colors.border, colors.border] : [FIRE_PALETTES[tier].outer[0], FIRE_PALETTES[tier].outer[2]];
  return (
    <View style={styles.row}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${streak} ${streakLabel}`} onPress={onStreakPress} hitSlop={4} style={[styles.streakPill, { backgroundColor: colors.foreground }]}>
        <MiniFlame days={streak} dim={`${colors.background}59`} />
        <Text style={[styles.value, { color: colors.background }]}>{streak}</Text>
      </Pressable>
      <Pressable testID="header-action" accessibilityRole="button" accessibilityLabel={settingsLabel} onPress={onAvatarPress} hitSlop={4}>
        <LinearGradient colors={ring as [string, string]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.ring}>
          <View style={[styles.avatar, { backgroundColor: colors.foreground }]}>
            <Text style={[styles.initial, { color: colors.background }]}>{initial}</Text>
          </View>
        </LinearGradient>
        <View style={[styles.gear, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Ionicons name="settings-outline" size={11} color={colors.foreground} />
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  streakPill: { height: 46, borderRadius: 23, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 15 },
  value: { fontFamily: 'Inter_800ExtraBold', fontSize: 16, letterSpacing: -0.3, minWidth: 10 },
  ring: { width: 46, height: 46, borderRadius: 23, padding: 3 },
  avatar: { flex: 1, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  initial: { fontFamily: 'Inter_800ExtraBold', fontSize: 16 },
  gear: { position: 'absolute', right: -3, bottom: -3, width: 20, height: 20, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
