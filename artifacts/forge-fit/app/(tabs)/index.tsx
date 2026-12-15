import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { PressableScale as Pressable } from '@/components/Motion';
import { Ionicons } from '@/components/AppIcon';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';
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
import { MACRO_RING_COLORS, MEAL_SLICE_COLORS, PlateDial } from '@/components/PlateDial';
import { GameTimerCard } from '@/components/GameTimerCard';
import { StreakAvatarChip } from '@/components/StreakAvatarChip';

const HERO_DEEP = '#123A8F';

/** Shown on the calorie card before the first meal, so the empty plate reads as an invitation. */
const PLATE_HINT: Record<Language, string> = {
  tr: 'Öğün ekledikçe tabağın renklenir',
  en: 'Your plate fills in as you log meals',
  de: 'Dein Teller füllt sich mit jeder Mahlzeit',
  fr: 'Ton assiette se remplit à chaque repas',
  es: 'Tu plato se llena con cada comida',
};

/** The medal drifts up and down a few pixels and sways, so the page feels alive without drawing the eye. */
function FloatingMedal({ children }: { children: React.ReactNode }) {
  const reduced = useReducedMotion();
  const drift = useSharedValue(0);
  React.useEffect(() => {
    if (reduced) return;
    drift.set(withRepeat(withTiming(1, { duration: 2800, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [drift, reduced]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: -4 + drift.get() * 8 }, { rotate: `${-9 + drift.get() * 4}deg` }] }));
  return <Animated.View style={style}>{children}</Animated.View>;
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
  const mealTotals = (['breakfast', 'lunch', 'dinner', 'snack'] as const)
    .map((type) => [type, todayMeals.filter((meal) => meal.type === type).reduce((sum, meal) => sum + meal.calories, 0)] as const)
    .filter(([, kcal]) => kcal > 0);
  const initial = (username?.trim()?.slice(0, 1) || '•').toLocaleUpperCase(language);

  return (
    <Screen sky bottomPadding={120}>
      <View style={styles.topRow}>
        <View accessibilityLabel="GainMode"><GainModeWordmark color={colors.foreground} width={150} height={22} /></View>
        <StreakAvatarChip
          streak={streak}
          initial={initial}
          streakLabel={t('streak')}
          onStreakPress={() => { triggerHaptic(); router.push('/streak'); }}
          onAvatarPress={() => { triggerHaptic(); router.push('/settings'); }}
        />
      </View>

      <View style={styles.greeting}>
        <View style={styles.greetingCopy}>
          <Text style={[styles.greetingTitle, { color: colors.foreground }]}>{`${t('goodMorning')},`}</Text>
          <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.greetingName, { color: colors.accent }]}>{username ?? ''}</Text>
          <Text style={[styles.greetingSub, { color: colors.mutedForeground }]}>{t('ready')}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={badgeText(badgeUi.title, language)}
          onPress={() => { triggerHaptic(); router.push('/badges'); }}
          scaleTo={0.94}
          style={styles.medalWrap}
        >
          <View pointerEvents="none" style={styles.medalShadow}>
            <Svg width={104} height={30}>
              <Defs><RadialGradient id="medalShadow" cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor="#0B2A66" stopOpacity={0.34} /><Stop offset="1" stopColor="#0B2A66" stopOpacity={0} /></RadialGradient></Defs>
              <Ellipse cx={52} cy={15} rx={50} ry={12} fill="url(#medalShadow)" />
            </Svg>
          </View>
          <View style={styles.medalDisc}>
            <FloatingMedal><BadgeMedal badge={latestBadge} size={92} locked={!unlockedBadgeIds.length} /></FloatingMedal>
          </View>
          <View style={[styles.medalCount, { backgroundColor: colors.foreground }]}>
            <Text style={[styles.medalCountText, { color: colors.background }]}>{unlockedBadgeIds.length} / {badges.length}</Text>
          </View>
        </Pressable>
      </View>

      <View style={styles.content}>
        <LinearGradient colors={[colors.accent, HERO_DEEP]} start={{ x: 0, y: 0 }} end={{ x: 0.9, y: 1 }} style={[styles.hero, { shadowColor: HERO_DEEP }]}>
          <View style={styles.heroTop}>
            <View style={styles.heroLead}>
              <Text style={styles.heroEyebrow}>{(calorieGoal ? t('remaining') : t('calories')).toLocaleUpperCase(language)}</Text>
              <AnimatedNumber value={calorieGoal ? Math.max(calorieGoal - calories, 0) : calories} style={styles.heroNumber} />
              <Text style={styles.heroMeta}>{calories.toLocaleString(language)} / {calorieGoal?.toLocaleString(language) ?? '—'} {t('caloriesShort')}</Text>
              <View style={styles.heroBar}><View style={[styles.heroBarFill, { width: `${Math.min(calorieProgress, 1) * 100}%` }]} /></View>
            </View>
            <PlateDial meals={todayMeals} calorieGoal={calorieGoal} macros={macros} goals={{ protein: proteinGoal, carbs: carbsGoal, fat: fatGoal }} />
          </View>
          <View style={styles.mealLegend}>
            {mealTotals.length
              ? mealTotals.map(([type, kcal]) => (
                <View key={type} style={styles.mealChip}>
                  <View style={[styles.mealDot, { backgroundColor: MEAL_SLICE_COLORS[type] }]} />
                  <Text numberOfLines={1} style={styles.mealChipText}>{t(type)} <Text style={styles.mealChipKcal}>{kcal}</Text></Text>
                </View>
              ))
              : <Text style={styles.mealHint}>{PLATE_HINT[language] ?? PLATE_HINT.en}</Text>}
          </View>
          <View style={styles.macroLegend}>
            {([['protein', macros.protein, proteinGoal], ['carbs', macros.carbs, carbsGoal], ['fat', macros.fat, fatGoal]] as const).map(([key, value, goal]) => (
              <View key={key} style={styles.macroItem}>
                <View style={styles.macroItemHead}>
                  <View style={[styles.macroDot, { backgroundColor: MACRO_RING_COLORS[key] }]} />
                  <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={styles.macroItemLabel}>{t(key)}</Text>
                </View>
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={styles.macroItemValue}>{Math.round(value)}<Text style={styles.macroItemGoal}> / {goal ?? '—'} g</Text></Text>
                <View style={styles.macroItemTrack}><View style={[styles.macroItemFill, { backgroundColor: MACRO_RING_COLORS[key], width: `${goal ? Math.min(value / goal, 1) * 100 : 0}%` }]} /></View>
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
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  greeting: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 26, marginBottom: 20 },
  greetingCopy: { flex: 1, minWidth: 0, paddingRight: 8 },
  greetingTitle: { fontFamily: 'Inter_800ExtraBold', fontSize: 34, lineHeight: 38, letterSpacing: -1.5 },
  greetingName: { fontFamily: 'Inter_800ExtraBold', fontSize: 34, lineHeight: 40, letterSpacing: -1.5 },
  greetingSub: { fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 20, marginTop: 6 },
  medalWrap: { width: 106, height: 116, alignItems: 'center' },
  medalShadow: { position: 'absolute', bottom: 6 },
  medalDisc: { width: 100, height: 100, alignItems: 'center', justifyContent: 'center' },
  medalCount: { position: 'absolute', bottom: 0, borderRadius: 999, paddingHorizontal: 11, paddingVertical: 4 },
  medalCountText: { fontFamily: 'Inter_800ExtraBold', fontSize: 11.5, letterSpacing: 0.2 },
  content: { paddingTop: 4 },
  hero: { borderRadius: 34, padding: 22, marginBottom: 26, shadowOpacity: 0.28, shadowRadius: 26, shadowOffset: { width: 0, height: 16 }, elevation: 8 },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heroLead: { flex: 1, minWidth: 0 },
  heroEyebrow: { color: 'rgba(255,255,255,0.72)', fontFamily: 'Inter_700Bold', fontSize: 11, letterSpacing: 1.6 },
  heroNumber: { color: '#FFFFFF', fontFamily: 'Inter_800ExtraBold', fontSize: 58, letterSpacing: -3, marginTop: 4, fontVariant: ['tabular-nums'] },
  heroMeta: { color: 'rgba(255,255,255,0.78)', fontFamily: 'Inter_600SemiBold', fontSize: 14, marginTop: -2 },
  heroBar: { height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.2)', marginTop: 12, marginRight: 14, overflow: 'hidden' },
  heroBarFill: { height: '100%', borderRadius: 3, backgroundColor: '#FFFFFF' },
  mealLegend: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 14 },
  mealChip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, paddingVertical: 5, paddingHorizontal: 10, backgroundColor: 'rgba(255,255,255,0.1)' },
  mealDot: { width: 8, height: 8, borderRadius: 4 },
  mealChipText: { color: 'rgba(255,255,255,0.85)', fontFamily: 'Inter_600SemiBold', fontSize: 11.5 },
  mealChipKcal: { color: '#FFFFFF', fontFamily: 'Inter_800ExtraBold' },
  mealHint: { color: 'rgba(255,255,255,0.7)', fontFamily: 'Inter_500Medium', fontSize: 12 },
  macroItemTrack: { height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.16)', marginTop: 7, overflow: 'hidden' },
  macroItemFill: { height: '100%', borderRadius: 2 },
  macroLegend: { flexDirection: 'row', gap: 8, marginTop: 12 },
  macroItem: { flex: 1, minWidth: 0, borderRadius: 16, paddingVertical: 9, paddingHorizontal: 10, backgroundColor: 'rgba(255,255,255,0.1)' },
  macroItemHead: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  macroDot: { width: 7, height: 7, borderRadius: 4 },
  macroItemLabel: { flexShrink: 1, color: 'rgba(255,255,255,0.75)', fontFamily: 'Inter_600SemiBold', fontSize: 11 },
  macroItemValue: { color: '#FFFFFF', fontFamily: 'Inter_800ExtraBold', fontSize: 15, marginTop: 3, fontVariant: ['tabular-nums'] },
  macroItemGoal: { color: 'rgba(255,255,255,0.6)', fontFamily: 'Inter_600SemiBold', fontSize: 11 },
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
