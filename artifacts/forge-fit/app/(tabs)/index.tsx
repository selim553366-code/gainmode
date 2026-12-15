import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { PressableScale as Pressable } from '@/components/Motion';
import { Ionicons } from '@/components/AppIcon';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle } from 'react-native-svg';
import { useFit } from '@/context/FitContext';
import { translate, type Language } from '@/lib/i18n';
import { useColors } from '@/hooks/useColors';
import { getMealsForRange } from '@/lib/nutritionDates';
import { getCurrentStreak } from '@/lib/streak';
import { getWorkoutForDate } from '@/lib/workoutPlan';
import { badges, badgeText, badgeUi } from '@/lib/badges';
import { BadgeMedal } from '@/components/BadgeMedal';
import { AnimatedNumber, GainModeWordmark, Screen, triggerHaptic } from '@/components/FitUI';
import { MacroIcon } from '@/components/MacroIcon';
import { TodaySessionCard } from '@/components/HomeToday';
import { StreakAvatarChip } from '@/components/StreakAvatarChip';

const HERO_DEEP = '#123A8F';

/** One colour per macro on the light tiles. */
const MACRO_TILE_COLORS = { protein: '#2F6BFF', carbs: '#16A34A', fat: '#8B5CF6' } as const;

/** Calorie progress as a ring on the blue tile; the share eaten is printed in the middle. */
function CalorieRing({ progress }: { progress: number }) {
  const size = 84;
  const stroke = 9;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const shown = Math.min(Math.max(progress, 0), 1);
  return <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
      <Circle cx={size / 2} cy={size / 2} r={radius} stroke="rgba(255,255,255,0.22)" strokeWidth={stroke} fill="none" />
      <Circle cx={size / 2} cy={size / 2} r={radius} stroke="#FFFFFF" strokeWidth={stroke} fill="none" strokeLinecap="round" strokeDasharray={`${circumference * shown} ${circumference}`} rotation={-90} origin={`${size / 2}, ${size / 2}`} />
    </Svg>
    <Text style={styles.ringText}>{Math.round(progress * 100)}%</Text>
  </View>;
}

const GREETINGS: Record<Language, [string, string, string, string]> = {
  tr: ['Günaydın', 'İyi günler', 'İyi akşamlar', 'İyi geceler'],
  en: ['Good morning', 'Good afternoon', 'Good evening', 'Good night'],
  de: ['Guten Morgen', 'Guten Tag', 'Guten Abend', 'Gute Nacht'],
  fr: ['Bonjour', 'Bon après-midi', 'Bonsoir', 'Bonne nuit'],
  es: ['Buenos días', 'Buenas tardes', 'Buenas noches', 'Buenas noches'],
};

/** Morning until noon, afternoon until six, evening until ten, then night. */
function greetingFor(language: Language, now = new Date()) {
  const hour = now.getHours();
  const index = hour >= 5 && hour < 12 ? 0 : hour >= 12 && hour < 18 ? 1 : hour >= 18 && hour < 22 ? 2 : 3;
  return (GREETINGS[language] ?? GREETINGS.en)[index];
}

export default function TodayScreen() {
  const colors = useColors();
  const {
    language,
    meals,
    username,
    calorieGoal,
    proteinGoal,
    carbsGoal,
    fatGoal,
    workouts,
    streakDates,
    unlockedBadgeIds,
  } = useFit();
  const latestBadge = badges.find((badge) => badge.id === unlockedBadgeIds.at(-1)) ?? badges[0];
  const t = (key: Parameters<typeof translate>[1]) => translate(language, key);
  const todayMeals = getMealsForRange(meals, 'daily');
  const calories = todayMeals.reduce((sum, meal) => sum + meal.calories, 0);
  const streak = getCurrentStreak(streakDates);
  const todayWorkout = getWorkoutForDate(workouts);
  const macros = todayMeals.reduce(
    (totals, meal) => ({ protein: totals.protein + meal.protein, carbs: totals.carbs + meal.carbs, fat: totals.fat + meal.fat }),
    { protein: 0, carbs: 0, fat: 0 },
  );
  const calorieProgress = calorieGoal ? calories / calorieGoal : 0;
  const initial = (username?.trim()?.slice(0, 1) || '•').toLocaleUpperCase(language);

  return (
    <Screen sky bottomPadding={120}>
      <View style={styles.topRow}>
        <View accessibilityLabel="GainMode" style={styles.wordmarkSlot}><GainModeWordmark color={colors.foreground} width="100%" height={19} /></View>
        <View style={styles.topActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${badgeText(badgeUi.title, language)} ${unlockedBadgeIds.length} / ${badges.length}`}
            onPress={() => { triggerHaptic(); router.push('/badges'); }}
            scaleTo={0.94}
            style={[styles.badgeChip, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <BadgeMedal badge={latestBadge} size={30} locked={!unlockedBadgeIds.length} />
            <Text style={[styles.badgeChipText, { color: colors.foreground }]}>{unlockedBadgeIds.length}/{badges.length}</Text>
          </Pressable>
          <StreakAvatarChip
          streak={streak}
          initial={initial}
          streakLabel={t('streak')}
          settingsLabel={t('settingsTitle')}
          onStreakPress={() => { triggerHaptic(); router.push('/streak'); }}
          onAvatarPress={() => { triggerHaptic(); router.push('/settings'); }}
          />
        </View>
      </View>

      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={[styles.greeting, { color: colors.foreground }]}>
        {greetingFor(language)}{username ? <Text style={{ color: colors.accent }}>{`, ${username}`}</Text> : null}
      </Text>

      <View style={styles.content}>
        <View style={styles.bento}>
          <LinearGradient colors={[colors.accent, HERO_DEEP]} start={{ x: 0, y: 0 }} end={{ x: 0.9, y: 1 }} style={[styles.calorieTile, { shadowColor: HERO_DEEP }]}>
            <View style={styles.calorieCopy}>
              <Text style={styles.heroEyebrow}>{(calorieGoal ? t('remaining') : t('calories')).toLocaleUpperCase(language)}</Text>
              <AnimatedNumber value={calorieGoal ? Math.max(calorieGoal - calories, 0) : calories} style={styles.heroNumber} />
              <Text style={styles.heroMeta}>{calories.toLocaleString(language)} / {calorieGoal?.toLocaleString(language) ?? '—'} {t('caloriesShort')}</Text>
            </View>
            <CalorieRing progress={calorieProgress} />
          </LinearGradient>
          <View style={styles.macroRow}>
            {([['protein', macros.protein, proteinGoal], ['carbs', macros.carbs, carbsGoal], ['fat', macros.fat, fatGoal]] as const).map(([key, value, goal]) => (
              <View key={key} style={[styles.macroTile, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={[styles.macroTileIcon, { backgroundColor: `${MACRO_TILE_COLORS[key]}1A` }]}><MacroIcon macro={key} size={23} color={MACRO_TILE_COLORS[key]} /></View>
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[styles.macroTileLabel, { color: colors.mutedForeground }]}>{t(key)}</Text>
                <Text style={[styles.macroTileValue, { color: colors.foreground }]}>{Math.round(value)}<Text style={[styles.macroTileUnit, { color: colors.mutedForeground }]}> g</Text></Text>
                <Text style={[styles.macroTileGoal, { color: colors.mutedForeground }]}>/ {goal ?? '—'} g</Text>
                <View style={[styles.macroTileTrack, { backgroundColor: `${MACRO_TILE_COLORS[key]}22` }]}><View style={[styles.macroTileFill, { backgroundColor: MACRO_TILE_COLORS[key], width: `${goal ? Math.min(value / goal, 1) * 100 : 0}%` }]} /></View>
              </View>
            ))}
          </View>
          <Pressable
            testID="analyze-meal-photo"
            accessibilityRole="button"
            accessibilityLabel={t('analyzeMealPhoto')}
            onPress={() => router.push({ pathname: '/(tabs)/nutrition', params: { openCamera: 'meal' } })}
            scaleTo={0.98}
            style={[styles.heroAction, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <View style={[styles.heroActionIcon, { backgroundColor: `${colors.accent}1A` }]}>
              <Ionicons name="camera-outline" size={19} color={colors.accent} />
            </View>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.heroActionText, { color: colors.foreground }]}>{t('analyzeMealPhoto')}</Text>
          </Pressable>
        </View>

        <View style={styles.sectionRow}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{t('todayWorkout')}</Text>
          <Pressable onPress={() => router.push('/(tabs)/plan')} hitSlop={10}><Text style={[styles.sectionAction, { color: colors.accent }]}>{t('viewAll')}</Text></Pressable>
        </View>
        <TodaySessionCard
          workout={todayWorkout}
          language={language}
          onOpen={() => (todayWorkout
            ? router.push({ pathname: '/(tabs)/plan', params: { day: todayWorkout.day } })
            : router.push('/(tabs)/plan'))}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  wordmarkSlot: { flexShrink: 1, minWidth: 0, maxWidth: 132, flexBasis: 132, alignItems: 'flex-start' },
  topActions: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 0 },
  badgeChip: { height: 46, borderRadius: 23, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 5, paddingLeft: 6, paddingRight: 12 },
  badgeChipText: { fontFamily: 'Inter_800ExtraBold', fontSize: 13, fontVariant: ['tabular-nums'] },
  greeting: { fontFamily: 'Inter_800ExtraBold', fontSize: 28, lineHeight: 34, letterSpacing: -1.1, marginTop: 22, marginBottom: 16 },
  content: { paddingTop: 4 },
  heroEyebrow: { color: 'rgba(255,255,255,0.72)', fontFamily: 'Inter_700Bold', fontSize: 11, letterSpacing: 1.6 },
  heroNumber: { color: '#FFFFFF', fontFamily: 'Inter_800ExtraBold', fontSize: 46, letterSpacing: -2.4, marginTop: 4, fontVariant: ['tabular-nums'] },
  heroMeta: { color: 'rgba(255,255,255,0.78)', fontFamily: 'Inter_600SemiBold', fontSize: 13 },
  bento: { gap: 10, marginBottom: 26 },
  calorieTile: { borderRadius: 28, padding: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, shadowOpacity: 0.22, shadowRadius: 22, shadowOffset: { width: 0, height: 12 }, elevation: 6 },
  calorieCopy: { flex: 1, minWidth: 0 },
  ringText: { color: '#FFFFFF', fontFamily: 'Inter_800ExtraBold', fontSize: 17, letterSpacing: -0.5 },
  macroRow: { flexDirection: 'row', gap: 10 },
  macroTile: { flex: 1, minWidth: 0, borderRadius: 24, borderWidth: 1, padding: 14 },
  macroTileIcon: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  macroTileLabel: { fontFamily: 'Inter_700Bold', fontSize: 12 },
  macroTileValue: { fontFamily: 'Inter_800ExtraBold', fontSize: 26, letterSpacing: -1, marginTop: 2, fontVariant: ['tabular-nums'] },
  macroTileUnit: { fontFamily: 'Inter_700Bold', fontSize: 13, letterSpacing: 0 },
  macroTileGoal: { fontFamily: 'Inter_600SemiBold', fontSize: 11, marginTop: 1 },
  macroTileTrack: { height: 8, borderRadius: 4, overflow: 'hidden', marginTop: 12 },
  macroTileFill: { height: '100%', borderRadius: 4 },
  heroAction: { height: 56, borderRadius: 28, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 9, paddingRight: 20 },
  heroActionIcon: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  heroActionText: { flex: 1, fontFamily: 'Inter_800ExtraBold', fontSize: 14.5, letterSpacing: -0.4 },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  sectionTitle: { fontFamily: 'Inter_800ExtraBold', fontSize: 22, letterSpacing: -0.8 },
  sectionAction: { fontFamily: 'Inter_700Bold', fontSize: 13 },
});
