import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { PressableScale as Pressable } from '@/components/Motion';
import { Ionicons } from '@/components/AppIcon';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useFit } from '@/context/FitContext';
import { translate, type Language } from '@/lib/i18n';
import { useColors } from '@/hooks/useColors';
import { getMealsForRange } from '@/lib/nutritionDates';
import { getCurrentStreak } from '@/lib/streak';
import { getWorkoutForDate } from '@/lib/workoutPlan';
import { badges, badgeText, badgeUi } from '@/lib/badges';
import { BadgeMedal } from '@/components/BadgeMedal';
import { AnimatedNumber, GainModeWordmark, Screen, triggerHaptic } from '@/components/FitUI';
import { TodaySessionCard } from '@/components/HomeToday';
import { GameTimerCard } from '@/components/GameTimerCard';
import { StreakAvatarChip } from '@/components/StreakAvatarChip';

const HERO_DEEP = '#123A8F';

/** Macro bar colours that read on the blue calorie card. */
const MACRO_COLORS = { protein: '#7DD3FC', carbs: '#A3E635', fat: '#D8B4FE' } as const;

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
          onStreakPress={() => { triggerHaptic(); router.push('/streak'); }}
          onAvatarPress={() => { triggerHaptic(); router.push('/settings'); }}
          />
        </View>
      </View>

      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={[styles.greeting, { color: colors.foreground }]}>
        {greetingFor(language)}{username ? <Text style={{ color: colors.accent }}>{`, ${username}`}</Text> : null}
      </Text>

      <View style={styles.content}>
        <LinearGradient colors={[colors.accent, HERO_DEEP]} start={{ x: 0, y: 0 }} end={{ x: 0.9, y: 1 }} style={[styles.hero, { shadowColor: HERO_DEEP }]}>
          <Text style={styles.heroEyebrow}>{(calorieGoal ? t('remaining') : t('calories')).toLocaleUpperCase(language)}</Text>
          <View style={styles.heroNumberRow}>
            <AnimatedNumber value={calorieGoal ? Math.max(calorieGoal - calories, 0) : calories} style={styles.heroNumber} />
            <Text style={styles.heroMeta}>{calories.toLocaleString(language)} / {calorieGoal?.toLocaleString(language) ?? '—'} {t('caloriesShort')}</Text>
          </View>
          <View style={styles.heroBar}><View style={[styles.heroBarFill, { width: `${Math.min(calorieProgress, 1) * 100}%` }]} /></View>
          <View style={styles.macroBars}>
            {([['protein', macros.protein, proteinGoal], ['carbs', macros.carbs, carbsGoal], ['fat', macros.fat, fatGoal]] as const).map(([key, value, goal]) => (
              <View key={key}>
                <View style={styles.macroBarHead}>
                  <Text style={styles.macroBarLabel}>{t(key)}</Text>
                  <Text style={styles.macroBarValue}>{Math.round(value)}<Text style={styles.macroBarGoal}> / {goal ?? '—'} g</Text></Text>
                </View>
                <View style={styles.macroBarTrack}><View style={[styles.macroBarFill, { backgroundColor: MACRO_COLORS[key], width: `${goal ? Math.min(value / goal, 1) * 100 : 0}%` }]} /></View>
              </View>
            ))}
          </View>
          <Pressable
            testID="analyze-meal-photo"
            accessibilityRole="button"
            accessibilityLabel={t('analyzeMealPhoto')}
            onPress={() => router.push({ pathname: '/(tabs)/nutrition', params: { openCamera: 'meal' } })}
            scaleTo={0.98}
            style={styles.heroAction}
          >
            <View style={styles.finder}>
              {(['tl', 'tr', 'bl', 'br'] as const).map((corner) => <View key={corner} style={[styles.finderCorner, styles[`finder_${corner}`], { borderColor: colors.accent }]} />)}
              <Ionicons name="restaurant-outline" size={17} color={HERO_DEEP} />
            </View>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.heroActionText, { color: HERO_DEEP }]}>{t('analyzeMealPhoto')}</Text>
            <View style={[styles.shutter, { borderColor: colors.accent }]}>
              <View style={[styles.shutterCore, { backgroundColor: colors.accent }]}><Ionicons name="camera-outline" size={17} color="#FFFFFF" /></View>
            </View>
          </Pressable>
        </LinearGradient>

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
        <GameTimerCard language={language} />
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
  hero: { borderRadius: 34, padding: 22, marginBottom: 26, shadowOpacity: 0.28, shadowRadius: 26, shadowOffset: { width: 0, height: 16 }, elevation: 8 },
  heroEyebrow: { color: 'rgba(255,255,255,0.72)', fontFamily: 'Inter_700Bold', fontSize: 11, letterSpacing: 1.6 },
  heroNumberRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' },
  heroNumber: { color: '#FFFFFF', fontFamily: 'Inter_800ExtraBold', fontSize: 58, letterSpacing: -3, marginTop: 4, fontVariant: ['tabular-nums'] },
  heroMeta: { color: 'rgba(255,255,255,0.78)', fontFamily: 'Inter_600SemiBold', fontSize: 13 },
  heroBar: { height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.2)', marginTop: 8, overflow: 'hidden' },
  heroBarFill: { height: '100%', borderRadius: 3, backgroundColor: '#FFFFFF' },
  macroBars: { gap: 10, marginTop: 16 },
  macroBarHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 6 },
  macroBarLabel: { color: 'rgba(255,255,255,0.85)', fontFamily: 'Inter_600SemiBold', fontSize: 13 },
  macroBarValue: { color: '#FFFFFF', fontFamily: 'Inter_800ExtraBold', fontSize: 14, fontVariant: ['tabular-nums'] },
  macroBarGoal: { color: 'rgba(255,255,255,0.6)', fontFamily: 'Inter_600SemiBold', fontSize: 12 },
  macroBarTrack: { height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.14)', overflow: 'hidden' },
  macroBarFill: { height: '100%', borderRadius: 5 },
  heroAction: { marginTop: 18, height: 62, borderRadius: 22, backgroundColor: '#FFFFFF', flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 12, paddingRight: 7 },
  finder: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center' },
  finderCorner: { position: 'absolute', width: 12, height: 12, borderColor: '#000' },
  finder_tl: { top: 0, left: 0, borderTopWidth: 2.5, borderLeftWidth: 2.5, borderTopLeftRadius: 6 },
  finder_tr: { top: 0, right: 0, borderTopWidth: 2.5, borderRightWidth: 2.5, borderTopRightRadius: 6 },
  finder_bl: { bottom: 0, left: 0, borderBottomWidth: 2.5, borderLeftWidth: 2.5, borderBottomLeftRadius: 6 },
  finder_br: { bottom: 0, right: 0, borderBottomWidth: 2.5, borderRightWidth: 2.5, borderBottomRightRadius: 6 },
  shutter: { width: 48, height: 48, borderRadius: 24, borderWidth: 2.5, alignItems: 'center', justifyContent: 'center' },
  shutterCore: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  heroActionText: { flex: 1, fontFamily: 'Inter_800ExtraBold', fontSize: 14.5, letterSpacing: -0.4 },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  sectionTitle: { fontFamily: 'Inter_800ExtraBold', fontSize: 22, letterSpacing: -0.8 },
  sectionAction: { fontFamily: 'Inter_700Bold', fontSize: 13 },
});
