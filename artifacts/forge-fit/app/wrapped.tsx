'use no memo';
import React from 'react';
import { Animated as RNAnimated, Easing, Image, Platform, Pressable as RNPressable, Share, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn, FadeInDown, SlideInUp, ZoomIn } from 'react-native-reanimated';
import { X } from 'lucide-react-native';
import { TOPIC_NAMES, TOPIC_PERSONA } from '@/lib/coachTopics';
import { EXTRA_COPY } from '@/lib/wrappedExtra';
import { streakComparison, weightComparison } from '@/lib/wrappedCompare';
import { MoodVisual, BalanceVisual, CoachVisual, PhotosVisual, StreakCompareCard, WeightCompareCard, ConfettiVisual, FoodVisual, IntroVisual, MuscleVisual, ProteinVisual, RecordVisual, StreakVisual, WeightVisual, WorkoutsVisual } from '@/components/WrappedVisuals';
import { PressableScale as Pressable, EASE_OUT } from '@/components/Motion';
import { triggerHaptic } from '@/components/FitUI';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getCoachMessagesStorageKey, parseStoredCoachMessages } from '@/lib/coachMessages';
import { useFit } from '@/context/FitContext';
import { translate, type Language, type TranslationKey } from '@/lib/i18n';
import { getCurrentStreak } from '@/lib/streak';
import { getWeeklySummary } from '@/lib/weeklyAnalysis';
import { buildWrappedSlides, demoWrappedSlides, weekLabel, WRAPPED_COPY, wrappedWindowKey, type WrappedSlide } from '@/lib/weeklyWrapped';
import { markWrappedSeen } from '@/lib/wrappedStore';
import { localDateKey } from '@/lib/nutritionDates';
import type { MuscleGroup } from '@/lib/workoutPlan';

const SLIDE_MS = 5200;
const MUSCLE_KEYS: Record<MuscleGroup, TranslationKey> = {
  chest: 'muscleChest', back: 'muscleBack', shoulders: 'muscleShoulders', biceps: 'muscleBiceps', triceps: 'muscleTriceps', core: 'muscleCore',
  quadriceps: 'muscleQuadriceps', hamstrings: 'muscleHamstrings', glutes: 'muscleGlutes', calves: 'muscleCalves', other: 'muscleOther',
};

/** A number that counts up from zero when its slide appears. */
function CountUp({ value, decimals = 0, style, prefix = '' }: { value: number; decimals?: number; style: object; prefix?: string }) {
  const anim = React.useRef(new RNAnimated.Value(0)).current;
  const [shown, setShown] = React.useState(0);
  React.useEffect(() => {
    const id = anim.addListener(({ value: v }) => setShown(v));
    RNAnimated.timing(anim, { toValue: value, duration: 1100, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
    return () => anim.removeListener(id);
  }, [anim, value]);
  return <Text style={style}>{prefix}{shown.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}</Text>;
}

export default function WrappedScreen() {
  const insets = useSafeAreaInsets();
  const fit = useFit();
  const { accountId, dailyMoodLog, language, weight, weightLogs, meals, workouts, calorieGoal, proteinGoal, profile, dumbbellWeightHistory, streakDates } = fit;
  const copy = WRAPPED_COPY[language] ?? WRAPPED_COPY.en;
  const t = (key: TranslationKey) => translate(language, key);
  const [coachTexts, setCoachTexts] = React.useState<string[]>([]);
  React.useEffect(() => {
    let alive = true;
    void (async () => {
      try {
        const raw = await AsyncStorage.getItem(getCoachMessagesStorageKey(accountId));
        const sinceMs = Date.now() - 7 * 24 * 3600 * 1000;
        const mine = (parseStoredCoachMessages(raw) ?? []).filter((m) => m.from === 'user' && !m.variant && /^\d{12,}$/.test(m.id) && Number(m.id) >= sinceMs).map((m) => m.text);
        if (alive) setCoachTexts(mine);
      } catch { /* the story simply skips the coach slide */ }
    })();
    return () => { alive = false; };
  }, [accountId]);
  const slides = React.useMemo(() => Platform.OS === 'web' ? demoWrappedSlides() : buildWrappedSlides({
    summary: getWeeklySummary({ weight, weightLogs, meals, workouts, calorieGoal, goal: profile?.goal, profile: profile ?? undefined, dumbbellWeightHistory }),
    workouts, meals, proteinGoal, streak: getCurrentStreak(streakDates), calorieGoal, coachTexts, fitnessGoal: profile?.goal, moodLog: dailyMoodLog,
  }), [dailyMoodLog, coachTexts, weight, weightLogs, meals, workouts, calorieGoal, proteinGoal, profile, dumbbellWeightHistory, streakDates]);
  const [index, setIndex] = React.useState(0);
  const progress = React.useRef(new RNAnimated.Value(0)).current;
  const held = React.useRef(false);
  const holdTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const done = React.useRef(0);
  const slide = slides[index];
  const last = index === slides.length - 1;
  const label = weekLabel(new Date(), language);

  React.useEffect(() => { markWrappedSeen(wrappedWindowKey() ?? localDateKey(new Date())); }, []);

  const run = React.useCallback((from: number) => {
    progress.setValue(from);
    RNAnimated.timing(progress, { toValue: 1, duration: SLIDE_MS * (1 - from), easing: (x) => x, useNativeDriver: false }).start(({ finished }) => {
      if (finished) setIndex((i) => Math.min(i + 1, slides.length - 1));
    });
  }, [progress, slides.length]);

  React.useEffect(() => {
    done.current = 0;
    if (last) { progress.setValue(1); return undefined; }
    run(0);
    const id = progress.addListener(({ value }) => { done.current = value; });
    return () => { progress.stopAnimation(); progress.removeListener(id); };
  }, [index, last, progress, run]);

  const go = (next: number) => { triggerHaptic(); setIndex(Math.max(0, Math.min(next, slides.length - 1))); };
  const pressIn = () => { holdTimer.current = setTimeout(() => { held.current = true; progress.stopAnimation(); }, 220); };
  const pressOut = (side: 'left' | 'right') => {
    if (holdTimer.current) clearTimeout(holdTimer.current);
    if (held.current) { held.current = false; if (!last) run(done.current); return; }
    if (side === 'left') go(index - 1); else if (!last) go(index + 1);
  };
  const close = () => { triggerHaptic(); router.back(); };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const cardRef = React.useRef<any>(null);
  const finalSlide = slides[slides.length - 1];
  const facts = shareFacts(slides, copy, language).slice(0, 4);
  const share = async () => {
    const message = `${copy.shareText} ${label}`;
    if (Platform.OS !== 'web') {
      try {
        // Loaded on demand so a build without these native modules still shares text.
        const { captureRef } = require('react-native-view-shot') as typeof import('react-native-view-shot');
        const Sharing = require('expo-sharing') as typeof import('expo-sharing');
        if (cardRef.current && await Sharing.isAvailableAsync()) {
          const uri = await captureRef(cardRef, { format: 'png', quality: 1, result: 'tmpfile', width: 1080, height: 1920 });
          await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: message });
          return;
        }
      } catch { /* falls back to text below */ }
    }
    void Share.share({ message }).catch(() => undefined);
  };

  return <Animated.View entering={SlideInUp.duration(520).easing(EASE_OUT)} style={[styles.root, { backgroundColor: slide.color }]}>
    <Animated.View key={slide.id} entering={FadeIn.duration(420)} style={[StyleSheet.absoluteFill, { backgroundColor: slide.color }]} />
    <Animated.View key={`ring-${slide.id}`} entering={ZoomIn.duration(900).easing(EASE_OUT)} style={styles.ring} />
    <View style={[styles.topBar, { paddingTop: insets.top + 10 }]}>
      <View style={styles.segments}>
        {slides.map((item, i) => <View key={item.id} style={styles.segment}>
          <RNAnimated.View style={[styles.segmentFill, { width: i < index ? '100%' : i === index ? (last ? '100%' : progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] })) : '0%' }]} />
        </View>)}
      </View>
      <View style={styles.topRow}>
        <Text style={styles.week}>{label}</Text>
        <Pressable accessibilityRole="button" onPress={close} hitSlop={10} style={styles.close}><X size={20} color="#FFFFFF" strokeWidth={2.4} /></Pressable>
      </View>
    </View>

    <View style={[styles.touchLayer, { top: insets.top + 64 }]} pointerEvents="box-none">
      <RNPressable accessibilityLabel="previous" style={styles.zoneLeft} onPressIn={pressIn} onPressOut={() => pressOut('left')} />
      <RNPressable accessibilityLabel="next" style={styles.zoneRight} onPressIn={pressIn} onPressOut={() => pressOut('right')} />
    </View>

    <View key={slide.id} pointerEvents="box-none" style={styles.body}>
      <SlideBody slide={slide} copy={copy} t={t} language={language} />
    </View>

    {finalSlide?.id === 'final' ? <View ref={cardRef} collapsable={false} pointerEvents="none" style={styles.shareCard}>
      <Image accessibilityLabel="GainMode" source={require('@/assets/images/gainmode-wordmark.webp')} resizeMode="contain" style={{ width: 150, height: 18, tintColor: '#FFFFFF' }} />
      <View style={styles.shareMiddle}>
        <Text style={styles.shareWeek}>{label}</Text>
        <Text style={styles.shareTitle}>{copy.titles[finalSlide.title]}</Text>
        <Text style={styles.shareLine}>{copy.titleLine[finalSlide.title]}</Text>
        <View style={styles.shareGrid}>{facts.map((fact, i) => <View key={i} style={styles.shareTile}><Text style={styles.shareValue}>{fact.value}</Text><Text style={styles.shareLabel}>{fact.label}</Text></View>)}</View>
      </View>
      <Text style={styles.shareFoot}>gainmode</Text>
    </View> : null}

    {last ? <Animated.View entering={FadeInDown.delay(500).duration(450)} style={[styles.actions, { paddingBottom: insets.bottom + 20 }]}>
      <Pressable accessibilityRole="button" onPress={close} style={styles.ghost}><Text style={styles.ghostText}>{copy.close}</Text></Pressable>
      <Pressable accessibilityRole="button" onPress={share} style={styles.primary}><Text style={[styles.primaryText, { color: slide.color }]}>{copy.share}</Text></Pressable>
    </Animated.View> : null}
  </Animated.View>;
}

/** Up to four headline numbers for the share picture, taken from the slides that exist. */
function shareFacts(slides: WrappedSlide[], copy: typeof WRAPPED_COPY.en, language: Language) {
  const x = EXTRA_COPY[language] ?? EXTRA_COPY.en;
  const out: { value: string; label: string }[] = [];
  slides.forEach((slide) => {
    if (slide.id === 'workouts') { out.push({ value: String(slide.count), label: copy.workoutsUnit }); out.push({ value: String(slide.minutes), label: copy.minutes }); }
    if (slide.id === 'streak') out.push({ value: String(slide.days), label: copy.days });
    if (slide.id === 'protein') out.push({ value: `${slide.avg} ${copy.grams}`, label: copy.proteinEyebrow });
    if (slide.id === 'weight' && slide.outcome !== 'steady') out.push({ value: `${slide.changeKg > 0 ? '+' : '-'}${Math.abs(slide.changeKg).toFixed(1)} ${copy.kg}`, label: copy.weightEyebrow });
    if (slide.id === 'photos') out.push({ value: String(slide.count), label: x.photosEyebrow });
    if (slide.id === 'coach') out.push({ value: String(slide.sent), label: x.coachUnit });
  });
  return out;
}

function SlideBody({ slide, copy, t, language }: { slide: WrappedSlide; copy: typeof WRAPPED_COPY.en; t: (key: TranslationKey) => string; language: Language }) {
  const enter = (delay: number) => FadeInDown.delay(delay).duration(520).easing(EASE_OUT);
  switch (slide.id) {
    case 'intro':
      return <>
        <IntroVisual />
        <Animated.Text entering={enter(80)} style={styles.eyebrow}>{copy.introEyebrow}</Animated.Text>
        <Animated.Text entering={enter(200)} style={styles.hugeTitle}>{copy.introTitle}</Animated.Text>
        <Animated.Text entering={enter(380)} style={styles.line}>{copy.introSub}</Animated.Text>
      </>;
    case 'workouts':
      return <>
        <WorkoutsVisual week={slide.week} />
        <Animated.Text entering={enter(80)} style={styles.eyebrow}>{copy.workoutsEyebrow}</Animated.Text>
        <Animated.View entering={enter(180)}><CountUp value={slide.count} style={styles.bigNumber} /></Animated.View>
        <Animated.Text entering={enter(320)} style={styles.line}>{copy.workoutsUnit}{slide.planned > 0 ? ` · ${slide.planned} ${copy.workoutsOf}` : ''}</Animated.Text>
        <Animated.View entering={enter(460)} style={styles.statRow}>
          <View style={styles.stat}><Text style={styles.statValue}>{slide.minutes}</Text><Text style={styles.statLabel}>{copy.minutes}</Text></View>
          <View style={styles.stat}><Text style={styles.statValue}>{slide.sets}</Text><Text style={styles.statLabel}>{copy.sets}</Text></View>
        </Animated.View>
      </>;
    case 'muscle':
      return <>
        <MuscleVisual group={slide.group} />
        <Animated.Text entering={enter(80)} style={styles.eyebrow}>{copy.muscleEyebrow}</Animated.Text>
        <Animated.Text entering={enter(200)} style={styles.hugeTitle}>{t(MUSCLE_KEYS[slide.group])}</Animated.Text>
        <Animated.Text entering={enter(360)} style={styles.line}>{copy.muscleLine}</Animated.Text>
        <Animated.Text entering={enter(500)} style={styles.statLabel}>{slide.moves} {copy.moves}</Animated.Text>
      </>;
    case 'record':
      return <>
        <RecordVisual fromKg={slide.fromKg} toKg={slide.toKg} />
        <Animated.Text entering={enter(80)} style={styles.eyebrow}>{copy.recordEyebrow}</Animated.Text>
        <Animated.Text entering={enter(200)} style={styles.midTitle}>{slide.name}</Animated.Text>
        <Animated.View entering={enter(340)} style={styles.recordRow}>
          <Text style={styles.recordOld}>{slide.fromKg} kg</Text>
          <Text style={styles.recordArrow}>→</Text>
          <CountUp value={slide.toKg} decimals={slide.toKg % 1 ? 1 : 0} style={styles.recordNew} />
          <Text style={styles.recordNew}> kg</Text>
        </Animated.View>
        <Animated.Text entering={enter(520)} style={styles.line}>{copy.recordLine}</Animated.Text>
      </>;
    case 'food':
      return <>
        <FoodVisual days={slide.days} goal={slide.goal} />
        <Animated.Text entering={enter(80)} style={styles.eyebrow}>{copy.foodEyebrow}</Animated.Text>
        <Animated.View entering={enter(180)} style={styles.inline}><CountUp value={slide.onTarget} style={styles.bigNumber} /><Text style={styles.ofText}>/{slide.tracked}</Text></Animated.View>
        <Animated.Text entering={enter(320)} style={styles.line}>{copy.foodLine}</Animated.Text>
        <Animated.Text entering={enter(460)} style={styles.statLabel}>{slide.avgKcal.toLocaleString()} {copy.kcal} · {copy.foodAvg}</Animated.Text>
      </>;
    case 'protein':
      return <>
        <ProteinVisual avg={slide.avg} goal={slide.goal} />
        <Animated.Text entering={enter(80)} style={styles.eyebrow}>{copy.proteinEyebrow}</Animated.Text>
        <Animated.View entering={enter(180)} style={styles.inline}><CountUp value={slide.avg} style={styles.bigNumber} /><Text style={styles.ofText}> {copy.grams}</Text></Animated.View>
        <Animated.Text entering={enter(320)} style={styles.line}>{copy.proteinLine}</Animated.Text>
        {slide.goal ? <Animated.Text entering={enter(460)} style={styles.statLabel}>{copy.proteinGoal}: {slide.goal} {copy.grams}</Animated.Text> : null}
      </>;
    case 'weight':
      return <>
        {slide.outcome !== 'steady' ? <WeightVisual fromKg={slide.fromKg} toKg={slide.toKg} /> : null}
        <Animated.Text entering={enter(80)} style={styles.eyebrow}>{copy.weightEyebrow}</Animated.Text>
        {slide.outcome === 'steady'
          ? <Animated.Text entering={enter(200)} style={styles.hugeTitle}>{copy.weightSteady}</Animated.Text>
          : <>
            <Animated.Text entering={enter(200)} style={styles.line}>{slide.outcome === 'lost' ? copy.weightLost : copy.weightGained}</Animated.Text>
            <Animated.View entering={enter(320)} style={styles.inline}><CountUp value={Math.abs(slide.changeKg)} decimals={1} style={styles.bigNumber} /><Text style={styles.ofText}> {copy.kg}</Text></Animated.View>
            {(() => { const c = weightComparison(slide.changeKg, language); return c ? <Animated.View entering={enter(560)}><WeightCompareCard icon={c.icon} count={c.count} line={c.line} /></Animated.View> : null; })()}
          </>}
      </>;
    case 'coach': {
      const x = EXTRA_COPY[language] ?? EXTRA_COPY.en;
      const top = slide.top[0];
      return <>
        <CoachVisual rows={slide.top.map((item) => ({ label: TOPIC_NAMES[item.id][language] ?? TOPIC_NAMES[item.id].en, value: item.count }))} />
        <Animated.Text entering={enter(80)} style={styles.eyebrow}>{x.coachEyebrow}</Animated.Text>
        <Animated.View entering={enter(180)}><CountUp value={slide.sent} style={styles.bigNumber} /></Animated.View>
        <Animated.Text entering={enter(320)} style={styles.line}>{x.coachUnit}{slide.avgWords > 0 ? ` · ${slide.avgWords} ${x.coachAvg}` : ''}</Animated.Text>
        {top ? <Animated.View entering={enter(520)} style={styles.statCard}>
          <Text style={styles.statLabel}>{x.coachFavorite}</Text>
          <Text style={styles.cardTitle}>{TOPIC_PERSONA[top.id][language] ?? TOPIC_PERSONA[top.id].en}</Text>
          <Text style={styles.statLabel}>{TOPIC_NAMES[top.id][language] ?? TOPIC_NAMES[top.id].en} · {Math.round((top.count / slide.sent) * 100)}%</Text>
        </Animated.View> : null}
      </>;
    }
    case 'mood': {
      const x = EXTRA_COPY[language] ?? EXTRA_COPY.en;
      const verdict = slide.avg >= 2.4 ? x.moodHigh : slide.avg >= 1.7 ? x.moodMid : x.moodLow;
      return <>
        <MoodVisual week={slide.week} />
        <Animated.Text entering={enter(80)} style={styles.eyebrow}>{x.moodEyebrow}</Animated.Text>
        <Animated.Text entering={enter(200)} style={styles.line}>{x.moodQuestion}</Animated.Text>
        <Animated.Text entering={enter(340)} style={styles.hugeTitle}>{verdict}</Animated.Text>
        <Animated.View entering={enter(520)} style={styles.statCard}>
          <Text style={styles.statLabel}>{x.moodBest}</Text>
          <Text style={styles.cardTitle}>{x.moodDims[slide.best]}</Text>
          {slide.best !== slide.weakest ? <><Text style={[styles.statLabel, { marginTop: 8 }]}>{x.moodWeak}</Text><Text style={styles.cardTitle}>{x.moodDims[slide.weakest]}</Text></> : null}
          <Text style={[styles.statLabel, { marginTop: 8 }]}>{slide.days} {x.moodDays}</Text>
        </Animated.View>
      </>;
    }
    case 'photos': {
      const x = EXTRA_COPY[language] ?? EXTRA_COPY.en;
      return <>
        <PhotosVisual count={slide.count} />
        <Animated.Text entering={enter(80)} style={styles.eyebrow}>{x.photosEyebrow}</Animated.Text>
        <Animated.View entering={enter(180)}><CountUp value={slide.count} style={styles.bigNumber} /></Animated.View>
        <Animated.Text entering={enter(320)} style={styles.line}>{x.photosLine}</Animated.Text>
        <Animated.Text entering={enter(460)} style={styles.statLabel}>{x.photosNote}</Animated.Text>
      </>;
    }
    case 'balance': {
      const x = EXTRA_COPY[language] ?? EXTRA_COPY.en;
      const under = slide.kcal < 0;
      const fat = Math.round((Math.abs(slide.kcal) / 7700) * 1000);
      const note = under && slide.goal === 'cut' ? x.balanceGoodCut : !under && slide.goal === 'gain' ? x.balanceGoodGain : x.balanceNeutral;
      return <>
        <BalanceVisual kcal={slide.kcal} days={slide.days} />
        <Animated.Text entering={enter(80)} style={styles.eyebrow}>{x.balanceEyebrow}</Animated.Text>
        <Animated.View entering={enter(180)} style={styles.inline}><CountUp value={Math.abs(slide.kcal)} style={[styles.bigNumber, { fontSize: 96, lineHeight: 100 }]} /><Text style={styles.ofText}> {x.balanceUnit}</Text></Animated.View>
        <Animated.Text entering={enter(320)} style={styles.line}>{under ? x.balanceUnder : x.balanceOver}</Animated.Text>
        <Animated.View entering={enter(520)} style={styles.statCard}>
          <Text style={styles.cardTitle}>{x.balanceFat} {fat.toLocaleString()} {x.balanceFatUnit}</Text>
          <Text style={styles.statLabel}>{note}</Text>
        </Animated.View>
      </>;
    }
    case 'streak':
      return <>
        <StreakVisual days={slide.days} />
        <Animated.Text entering={enter(80)} style={styles.eyebrow}>{copy.streakEyebrow}</Animated.Text>
        <Animated.View entering={enter(180)}><CountUp value={slide.days} style={styles.bigNumber} /></Animated.View>
        <Animated.Text entering={enter(320)} style={styles.line}>{copy.streakLine}</Animated.Text>
        {(() => { const c = streakComparison(slide.days, language); return c ? <Animated.View entering={enter(520)}><StreakCompareCard icon={c.icon} line={c.line} /></Animated.View> : null; })()}
      </>;
    case 'final':
      return <>
        <ConfettiVisual />
        <Animated.Text entering={enter(80)} style={styles.eyebrow}>{copy.finalEyebrow}</Animated.Text>
        <Animated.Text entering={enter(220)} style={styles.hugeTitle}>{copy.titles[slide.title]}</Animated.Text>
        <Animated.Text entering={enter(420)} style={styles.line}>{copy.titleLine[slide.title]}</Animated.Text>
      </>;
    default:
      return null;
  }
}

const styles = StyleSheet.create({
  root: { flex: 1, overflow: 'hidden' },
  ring: { position: 'absolute', width: 520, height: 520, borderRadius: 260, borderWidth: 70, borderColor: 'rgba(255,255,255,0.1)', right: -190, bottom: -140 },
  topBar: { paddingHorizontal: 18, zIndex: 5 },
  segments: { flexDirection: 'row', gap: 4 },
  segment: { flex: 1, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.3)', overflow: 'hidden' },
  segmentFill: { height: '100%', borderRadius: 2, backgroundColor: '#FFFFFF' },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14 },
  week: { fontFamily: 'Inter_700Bold', fontSize: 12, letterSpacing: 1.2, color: 'rgba(255,255,255,0.85)', textTransform: 'uppercase' },
  close: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.18)' },
  touchLayer: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', zIndex: 4 },
  zoneLeft: { flex: 1 },
  zoneRight: { flex: 2 },
  body: { flex: 1, justifyContent: 'flex-end', paddingHorizontal: 28, paddingBottom: 150, zIndex: 3 },
  eyebrow: { fontFamily: 'Inter_700Bold', fontSize: 12, letterSpacing: 2, color: 'rgba(255,255,255,0.8)', marginBottom: 14 },
  hugeTitle: { fontFamily: 'Inter_800ExtraBold', fontSize: 52, lineHeight: 56, letterSpacing: -2, color: '#FFFFFF' },
  midTitle: { fontFamily: 'Inter_800ExtraBold', fontSize: 34, lineHeight: 38, letterSpacing: -1, color: '#FFFFFF' },
  bigNumber: { fontFamily: 'Inter_800ExtraBold', fontSize: 120, lineHeight: 124, letterSpacing: -5, color: '#FFFFFF' },
  ofText: { fontFamily: 'Inter_700Bold', fontSize: 36, color: 'rgba(255,255,255,0.75)' },
  inline: { flexDirection: 'row', alignItems: 'flex-end' },
  line: { fontFamily: 'Inter_600SemiBold', fontSize: 22, lineHeight: 29, color: '#FFFFFF', marginTop: 10 },
  statRow: { flexDirection: 'row', gap: 12, marginTop: 28 },
  stat: { borderRadius: 22, paddingHorizontal: 18, paddingVertical: 14, backgroundColor: 'rgba(255,255,255,0.18)' },
  statValue: { fontFamily: 'Inter_800ExtraBold', fontSize: 30, letterSpacing: -1, color: '#FFFFFF' },
  statLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 14, color: 'rgba(255,255,255,0.85)', marginTop: 6 },
  statCard: { marginTop: 22, borderRadius: 22, padding: 16, backgroundColor: 'rgba(255,255,255,0.18)', gap: 2 },
  cardTitle: { fontFamily: 'Inter_800ExtraBold', fontSize: 22, letterSpacing: -0.5, color: '#FFFFFF', marginVertical: 2 },
  shareCard: { position: 'absolute', left: -4000, top: 0, width: 360, height: 640, backgroundColor: '#3B82F6', padding: 28, justifyContent: 'space-between' },
  shareMiddle: { gap: 10 },
  shareWeek: { fontFamily: 'Inter_700Bold', fontSize: 13, letterSpacing: 2, color: 'rgba(255,255,255,0.85)', textTransform: 'uppercase' },
  shareTitle: { fontFamily: 'Inter_800ExtraBold', fontSize: 52, lineHeight: 54, letterSpacing: -2, color: '#FFFFFF' },
  shareLine: { fontFamily: 'Inter_600SemiBold', fontSize: 17, lineHeight: 22, color: '#FFFFFF' },
  shareGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 18 },
  shareTile: { flexBasis: '47%', flexGrow: 1, borderRadius: 20, padding: 14, backgroundColor: 'rgba(255,255,255,0.2)' },
  shareValue: { fontFamily: 'Inter_800ExtraBold', fontSize: 28, letterSpacing: -1, color: '#FFFFFF' },
  shareLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 12, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  shareFoot: { fontFamily: 'Inter_700Bold', fontSize: 12, letterSpacing: 2, color: 'rgba(255,255,255,0.7)', textTransform: 'uppercase' },
  recordRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: 18 },
  recordOld: { fontFamily: 'Inter_700Bold', fontSize: 28, color: 'rgba(255,255,255,0.6)', textDecorationLine: 'line-through' },
  recordArrow: { fontFamily: 'Inter_700Bold', fontSize: 28, color: '#FFFFFF', marginHorizontal: 12 },
  recordNew: { fontFamily: 'Inter_800ExtraBold', fontSize: 58, letterSpacing: -2, color: '#FFFFFF' },
  actions: { flexDirection: 'row', gap: 10, paddingHorizontal: 20, zIndex: 6 },
  ghost: { height: 56, borderRadius: 18, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.6)', paddingHorizontal: 22, alignItems: 'center', justifyContent: 'center' },
  ghostText: { fontFamily: 'Inter_600SemiBold', fontSize: 14, color: '#FFFFFF' },
  primary: { flex: 1, height: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' },
  primaryText: { fontFamily: 'Inter_700Bold', fontSize: 15 },
});
