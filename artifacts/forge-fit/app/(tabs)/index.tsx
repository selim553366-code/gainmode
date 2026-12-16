'use no memo';
import { WrappedDrop } from '@/components/WrappedDrop';
import { SnowCap, SnowFall } from '@/components/Snow';
import { countdownCopy, seasonGreeting } from '@/lib/season';
import React from 'react';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { PressableScale as Pressable } from '@/components/Motion';
import { Ionicons } from '@/components/AppIcon';
import { router } from 'expo-router';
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
  const seasonLine = seasonGreeting(language);
  const countdown = countdownCopy(language);

  return (
    <View style={{ flex: 1 }}>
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

      {seasonLine ? <Text style={[styles.seasonLine, { color: colors.mutedForeground }]}>{seasonLine}</Text> : null}

      <View style={styles.content}>
        <View style={styles.bento}>
          <View style={[styles.calorieTile, { backgroundColor: colors.accent }]}>
            <SnowCap radius={28} seed={3} depth={9} delay={500} />
            <View style={styles.calorieCopy}>
              <Text style={styles.heroEyebrow}>{(calorieGoal ? t('remaining') : t('calories')).toLocaleUpperCase(language)}</Text>
              <AnimatedNumber value={calorieGoal ? Math.max(calorieGoal - calories, 0) : calories} style={styles.heroNumber} />
            </View>
            <CalorieRing progress={calorieProgress} />
          </View>
          <View style={styles.macroRow}>
            {([['protein', macros.protein, proteinGoal], ['carbs', macros.carbs, carbsGoal], ['fat', macros.fat, fatGoal]] as const).map(([key, value, goal]) => (
              <View key={key} style={[styles.macroTile, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <SnowCap radius={24} seed={20 + key.length} depth={6} delay={700} />
                <View style={[styles.macroTileIcon, { backgroundColor: `${MACRO_TILE_COLORS[key]}1A` }]}><MacroIcon macro={key} size={23} color={MACRO_TILE_COLORS[key]} /></View>
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[styles.macroTileLabel, { color: colors.mutedForeground }]}>{t(key)}</Text>
                <Text style={[styles.macroTileValue, { color: colors.foreground }]}>{Math.round(value)}<Text style={[styles.macroTileUnit, { color: colors.mutedForeground }]}> g</Text></Text>
                <Text style={[styles.macroTileGoal, { color: colors.mutedForeground }]}>/ {goal ?? '—'} g</Text>
                <View style={[styles.macroTileTrack, { backgroundColor: `${MACRO_TILE_COLORS[key]}22` }]}><View style={[styles.macroTileFill, { backgroundColor: MACRO_TILE_COLORS[key], width: `${goal ? Math.min(value / goal, 1) * 100 : 0}%` }]} /></View>
              </View>
            ))}
          </View>
          <MealBar language={language} />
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
        {countdown ? (
          <View accessibilityRole="text" accessibilityLabel={countdown.title} style={[styles.countdown, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.countdownLabel, { color: colors.mutedForeground }]}>{countdown.label}</Text>
              <Text style={[styles.countdownTitle, { color: colors.foreground }]}>{countdown.title}</Text>
            </View>
            <View style={styles.countdownDots}>
              {Array.from({ length: 7 }, (_, i) => (
                <View key={i} style={[styles.countdownDot, { backgroundColor: i < 7 - Math.min(7, countdown.days) ? colors.accent : colors.border }]} />
              ))}
            </View>
          </View>
        ) : null}
      </View>
    </Screen>
    <SnowFall />
    {Platform.OS === 'web' ? null : <WrappedDrop language={language} />}
    </View>
  );
}

const HERO_WORDS: Record<string, [string, string]> = { tr: ['Analiz', 'Öğün'], en: ['Analyze', 'Meal'], de: ['Analyse', 'Mahlzeit'], fr: ['Analyser', 'Repas'], es: ['Analizar', 'Comida'] };

/** The Analyze + Meal action: a soft blue blur that rises from the bottom edge. */
function MealBar({ language }: { language: Language }) {
  const colors = useColors();
  const [puff, setPuff] = React.useState(0);
  const dark = colors.colorScheme === 'dark';
  const edge = { bottom: -42 };
  const wash = dark ? ['rgba(59,130,246,0.38)', 'rgba(59,130,246,0.1)', 'rgba(15,27,51,0)'] : ['rgba(59,130,246,0.34)', 'rgba(147,197,253,0.16)', 'rgba(255,255,255,0)'];
  return <View><Pressable
    testID="analyze-meal-photo"
    accessibilityRole="button"
    accessibilityLabel={translate(language, 'analyzeMealPhoto')}
    onPress={() => { setPuff((count) => count + 1); router.push({ pathname: '/(tabs)/nutrition', params: { openCamera: 'meal' } }); }}
    scaleTo={0.98}
    style={[styles.heroAction, { backgroundColor: dark ? '#0F1B33' : '#DCEBFF', borderColor: dark ? 'rgba(96,165,250,0.25)' : 'rgba(59,130,246,0.18)' }]}
  >
    <View style={styles.heroBlobs} pointerEvents="none">
      <View style={[styles.heroBlob, edge, { left: '8%', width: '54%', height: 78, backgroundColor: '#3B82F6', opacity: dark ? 0.7 : 0.6 }]} />
      <View style={[styles.heroBlob, edge, { right: '-6%', width: '48%', height: 70, backgroundColor: '#60A5FA', opacity: dark ? 0.55 : 0.6 }]} />
      <BlurView intensity={55} tint={dark ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
      <LinearGradient pointerEvents="none" colors={[...wash].reverse() as [string, string, string]} locations={[0, 0.45, 1]} style={StyleSheet.absoluteFill} />
    </View>
    <Text numberOfLines={1} style={[styles.heroActionSide, { color: colors.foreground, textAlign: 'right' }]}>{HERO_WORDS[language]?.[0] ?? HERO_WORDS.en[0]}</Text>
    <View style={styles.heroActionIcon}>
      <Ionicons name="add" size={30} color={colors.foreground} />
    </View>
    <Text numberOfLines={1} style={[styles.heroActionSide, { color: colors.foreground, textAlign: 'left' }]}>{HERO_WORDS[language]?.[1] ?? HERO_WORDS.en[1]}</Text>
  </Pressable><SnowCap radius={28} seed={41} depth={7} delay={1000} puff={puff} /></View>;
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  wordmarkSlot: { flexShrink: 1, minWidth: 0, maxWidth: 132, flexBasis: 132, alignItems: 'flex-start' },
  topActions: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 0 },
  badgeChip: { height: 46, borderRadius: 23, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 5, paddingLeft: 6, paddingRight: 12 },
  badgeChipText: { fontFamily: 'Inter_800ExtraBold', fontSize: 13, fontVariant: ['tabular-nums'] },
  greeting: { fontFamily: 'Inter_800ExtraBold', fontSize: 28, lineHeight: 34, letterSpacing: -1.1, marginTop: 22, marginBottom: 16 },
  countdown: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 12, marginTop: 18 },
  countdownLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 11, letterSpacing: 0.6, textTransform: 'uppercase' },
  countdownTitle: { fontFamily: 'Inter_700Bold', fontSize: 17, marginTop: 2 },
  countdownDots: { flexDirection: 'row', gap: 5 },
  countdownDot: { width: 8, height: 8, borderRadius: 4 },
  seasonLine: { fontFamily: 'Inter_600SemiBold', fontSize: 13, marginTop: 2, marginBottom: 14 },
  content: { paddingTop: 4 },
  heroEyebrow: { color: 'rgba(255,255,255,0.72)', fontFamily: 'Inter_700Bold', fontSize: 11, letterSpacing: 1.6 },
  heroNumber: { color: '#FFFFFF', fontFamily: 'Inter_800ExtraBold', fontSize: 46, letterSpacing: -2.4, marginTop: 4, fontVariant: ['tabular-nums'] },
  bento: { gap: 10, marginBottom: 26 },
  calorieTile: { borderRadius: 28, padding: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, },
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
  heroBlobs: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  heroBlob: { position: 'absolute', borderRadius: 999 },
  heroAction: { height: 56, borderRadius: 28, borderWidth: 1, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20 },
  heroActionIcon: { alignItems: 'center', justifyContent: 'center' },
  heroActionSide: { flex: 1, fontFamily: 'Inter_800ExtraBold', fontSize: 14.5, letterSpacing: -0.4 },
  heroActionText: { flex: 1, fontFamily: 'Inter_800ExtraBold', fontSize: 14.5, letterSpacing: -0.4 },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  sectionTitle: { fontFamily: 'Inter_800ExtraBold', fontSize: 22, letterSpacing: -0.8 },
  sectionAction: { fontFamily: 'Inter_700Bold', fontSize: 13 },
});
