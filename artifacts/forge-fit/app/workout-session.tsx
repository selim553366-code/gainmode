'use no memo';
import React from 'react';
import { offerQueuedWidget } from '@/components/WidgetOffer';
import { Animated, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { PressableScale as Pressable } from '@/components/Motion';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@/components/AppIcon';
import { MuscleAnatomy, type WorkoutMapKey } from '@/components/MuscleAnatomy';
import { Card, CelebrationBurst, triggerHaptic } from '@/components/FitUI';
import { SkyBackdrop } from '@/components/SkyBackdrop';
import { ExerciseFormGuide, hasExerciseFormGuide } from '@/components/ExerciseFormGuide';
import { ExerciseWeightProgressChart } from '@/components/ExerciseWeightProgressChart';
import { useFit } from '@/context/FitContext';
import { ExerciseEditSheet, draftWeight, type ExerciseDraft } from '@/components/ExerciseEditSheet';
import { useColors } from '@/hooks/useColors';
import { translate, type TranslationKey } from '@/lib/i18n';
import { getExerciseWeightHistory } from '@/lib/exerciseWeightHistory';
import { estimateExerciseCalories, parseExerciseWeight, type MuscleGroup } from '@/lib/workoutPlan';

type BodySide = 'front' | 'back';
const MUSCLE_TAP_HINT_SEEN_KEY = 'gainmode-muscle-tap-hint-seen';

function getWorkoutMapKey(workoutName: string | undefined, muscles: MuscleGroup[]): WorkoutMapKey {
  const groups = new Set(muscles);
  if (workoutName === 'workoutFullBody') return 'full';
  if (workoutName === 'workoutPushDay') return groups.has('core') ? 'push-core' : 'push';
  if (workoutName === 'workoutPullDay') return groups.has('triceps') ? 'pull-triceps' : 'pull';
  if (workoutName === 'workoutLegDay') return 'leg';
  if (workoutName === 'workoutLowerDay') return 'lower';
  if (workoutName === 'workoutUpperDay') return 'upper';
  if (groups.has('quadriceps') || groups.has('hamstrings') || groups.has('glutes') || groups.has('calves')) {
    return groups.has('chest') || groups.has('back') || groups.has('shoulders') ? 'full' : 'lower';
  }
  if (groups.has('chest')) return groups.has('core') ? 'push-core' : 'push';
  if (groups.has('back')) return groups.has('triceps') ? 'pull-triceps' : 'pull';
  return 'full';
}

const muscleLabels: Record<MuscleGroup, TranslationKey> = {
  chest: 'muscleChest',
  back: 'muscleBack',
  shoulders: 'muscleShoulders',
  biceps: 'muscleBiceps',
  triceps: 'muscleTriceps',
  core: 'muscleCore',
  quadriceps: 'muscleQuadriceps',
  hamstrings: 'muscleHamstrings',
  glutes: 'muscleGlutes',
  calves: 'muscleCalves',
  other: 'muscleOther',
};

function ExerciseCompletionButton({ completed, colors, label, onPress }: {
  completed: boolean;
  colors: ReturnType<typeof useColors>;
  label: string;
  onPress: () => void;
}) {
  const progress = React.useRef(new Animated.Value(completed ? 1 : 0)).current;
  React.useEffect(() => {
    Animated.spring(progress, {
      toValue: completed ? 1 : 0,
      friction: 6,
      tension: 170,
      useNativeDriver: true,
    }).start();
  }, [completed, progress]);
  const checkOpacity = progress;
  const arrowOpacity = progress.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });
  const checkScale = progress.interpolate({ inputRange: [0, 1], outputRange: [0.45, 1] });
  const arrowScale = progress.interpolate({ inputRange: [0, 1], outputRange: [1, 0.65] });
  return <Pressable
    accessibilityRole="checkbox"
    accessibilityState={{ checked: completed }}
    accessibilityLabel={label}
    onPress={onPress}
    style={[styles.checkButton, {
      backgroundColor: completed ? '#FFFFFF' : colors.secondary,
      borderColor: completed ? '#FFFFFF' : colors.border,
    }]}
  >
    <Animated.View style={[styles.completionIcon, { opacity: arrowOpacity, transform: [{ scale: arrowScale }] }]}>
      <Ionicons name="checkmark" size={18} color={colors.mutedForeground} />
    </Animated.View>
    <Animated.View style={[styles.completionIcon, styles.completionIconOverlay, { opacity: checkOpacity, transform: [{ scale: checkScale }] }]}>
      <Ionicons name="checkmark" size={19} color="#16A34A" />
    </Animated.View>
  </Pressable>;
}

export default function WorkoutSessionScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { workoutId } = useLocalSearchParams<{ workoutId?: string }>();
  const { language, profile, workouts, dumbbellWeightHistory, toggleExercise, updateExercise, addExercise, removeExercise } = useFit();
  const workout = workouts.find((item) => item.id === workoutId);
  const t = (key: Parameters<typeof translate>[1]) => translate(language, key);
  const label = (value: string) => translate(language, value as Parameters<typeof translate>[1]) || value;
  const [side, setSide] = React.useState<BodySide>('front');
  const [selectedMuscle, setSelectedMuscle] = React.useState<MuscleGroup | null>(null);
  const [celebrating, setCelebrating] = React.useState(false);
  const [showTapHint, setShowTapHint] = React.useState(false);
  const [guideExercise, setGuideExercise] = React.useState<string | null>(null);
  const [expandedWeightChartId, setExpandedWeightChartId] = React.useState<string | null>(null);
  const [weightDrafts, setWeightDrafts] = React.useState<Record<string, string>>({});
  const [sheet, setSheet] = React.useState<{ mode: 'add'; muscle: MuscleGroup } | { mode: 'edit'; exerciseId: string } | null>(null);
  const listAnimation = React.useRef(new Animated.Value(0)).current;
  const mapAnimation = React.useRef(new Animated.Value(1)).current;
  const scrollRef = React.useRef<React.ComponentRef<typeof ScrollView>>(null);
  const tapHintAnimation = React.useRef(new Animated.Value(0)).current;
  const activeMuscles = React.useMemo(() => {
    if (!workout) return [];
    const lowerBodyGroups = new Set(['quadriceps', 'hamstrings', 'glutes', 'calves']);
    const focusAreas = workout.focusAreas ?? workout.exercises.map((exercise) => exercise.muscleGroup).filter(Boolean);
    const isPushWorkout = workout.name === 'workoutPushDay'
      || (focusAreas.includes('chest') && focusAreas.includes('shoulders') && !focusAreas.includes('back') && !focusAreas.some((group) => lowerBodyGroups.has(group as string)));
    return Array.from(new Set(workout.exercises.map((exercise) => exercise.muscleGroup ?? 'other')))
      .filter((muscle) => !(isPushWorkout && muscle === 'biceps'));
  }, [workout]);
  const mapKey = React.useMemo(() => getWorkoutMapKey(workout?.name, activeMuscles), [workout?.name, activeMuscles]);
  const selectedExercises = selectedMuscle && workout
    ? workout.exercises.filter((exercise) => (exercise.muscleGroup ?? 'other') === selectedMuscle)
    : [];
  const completedCount = workout?.exercises.filter((exercise) => exercise.completed).length ?? 0;

  React.useEffect(() => {
    listAnimation.setValue(0);
    if (selectedMuscle) Animated.spring(listAnimation, { toValue: 1, friction: 8, tension: 70, useNativeDriver: true }).start();
  }, [listAnimation, selectedMuscle]);

  React.useEffect(() => {
    AsyncStorage.getItem(MUSCLE_TAP_HINT_SEEN_KEY)
      .then((value) => setShowTapHint(value !== 'true'))
      .catch(() => setShowTapHint(true));
  }, []);

  React.useEffect(() => {
    if (!showTapHint) {
      tapHintAnimation.stopAnimation();
      tapHintAnimation.setValue(0);
      return undefined;
    }
    const animation = Animated.loop(Animated.sequence([
      Animated.timing(tapHintAnimation, { toValue: 1, duration: 650, useNativeDriver: true }),
      Animated.timing(tapHintAnimation, { toValue: 0, duration: 650, useNativeDriver: true }),
      Animated.delay(250),
    ]));
    animation.start();
    return () => animation.stop();
  }, [showTapHint, tapHintAnimation]);

  if (!workout) {
    return <View style={[styles.missingPage, { backgroundColor: colors.background, paddingTop: insets.top + 20 }]}>
      <Text style={[styles.missingTitle, { color: colors.foreground }]}>{t('workoutNotFound')}</Text>
      <Pressable onPress={() => router.back()}><Text style={[styles.backLink, { color: colors.primary }]}>{t('backToPlan')}</Text></Pressable>
    </View>;
  }

  const selectMuscle = (muscle: MuscleGroup) => {
    triggerHaptic();
    Animated.timing(mapAnimation, { toValue: 0, duration: 160, useNativeDriver: true }).start(() => {
      scrollRef.current?.scrollTo({ y: 0, animated: false });
      setSelectedMuscle(muscle);
    });
    if (showTapHint) {
      setShowTapHint(false);
      AsyncStorage.setItem(MUSCLE_TAP_HINT_SEEN_KEY, 'true').catch(() => undefined);
    }
  };

  const closeMuscle = () => {
    triggerHaptic();
    scrollRef.current?.scrollTo({ y: 0, animated: false });
    setSelectedMuscle(null);
    mapAnimation.setValue(0);
    Animated.timing(mapAnimation, { toValue: 1, duration: 240, useNativeDriver: true }).start();
  };

  const editedExercise = sheet?.mode === 'edit' ? workout.exercises.find((item) => item.id === sheet.exerciseId) : undefined;
  const sheetInitial: ExerciseDraft = sheet?.mode === 'edit' && editedExercise
    ? { name: editedExercise.name, muscle: editedExercise.muscleGroup ?? 'other', sets: editedExercise.sets, reps: editedExercise.reps, weight: editedExercise.dumbbellWeightKg !== undefined ? String(editedExercise.dumbbellWeightKg) : '' }
    : { name: '', muscle: sheet?.mode === 'add' ? sheet.muscle : 'other', sets: 3, reps: 10, weight: '' };
  const saveSheet = (draft: ExerciseDraft) => {
    triggerHaptic();
    if (sheet?.mode === 'add') {
      addExercise(workout.id, draft.name, draft.sets, draft.reps, { muscleGroup: draft.muscle, dumbbellWeightKg: draftWeight(draft) });
    } else if (sheet?.mode === 'edit' && editedExercise) {
      updateExercise(workout.id, editedExercise.id, {
        ...(editedExercise.custom ? { name: draft.name } : {}),
        sets: draft.sets,
        reps: draft.reps,
        dumbbellWeightKg: draft.weight.trim() ? draftWeight(draft) ?? editedExercise.dumbbellWeightKg ?? null : null,
      });
    }
    setSheet(null);
  };
  const customExercises = workout.exercises.filter((item) => item.custom);

  const completeExercise = (exerciseId: string) => {
    const exercise = workout.exercises.find((item) => item.id === exerciseId);
    if (!exercise) return;
    const willComplete = !exercise.completed && workout.exercises.every((item) => item.id === exerciseId || item.completed);
    triggerHaptic();
    toggleExercise(workout.id, exerciseId);
    if (willComplete) setCelebrating(true);
  };

  const updateDumbbellWeight = (exerciseId: string, text: string) => {
    const parsed = parseExerciseWeight(text);
    if (!text.trim()) updateExercise(workout.id, exerciseId, { dumbbellWeightKg: null });
    else if (parsed !== undefined) updateExercise(workout.id, exerciseId, { dumbbellWeightKg: parsed });
    setWeightDrafts((current) => {
      if (!Object.prototype.hasOwnProperty.call(current, exerciseId)) return current;
      const next = { ...current };
      delete next[exerciseId];
      return next;
    });
  };

  const renderExercise = (exercise: (typeof workout.exercises)[number], index: number, animated: boolean) => {
          const revealStart = Math.min(0.65, index * 0.1);
          const revealEnd = Math.min(1, revealStart + 0.32);
          const exerciseCalories = estimateExerciseCalories(workout, exercise, profile ?? undefined);
           const exerciseWeightHistory = getExerciseWeightHistory(dumbbellWeightHistory, {
             workoutId: workout.id,
             exerciseId: exercise.id,
             exerciseName: exercise.name,
             muscleGroup: exercise.muscleGroup,
           });
           const previousDumbbellWeight = exerciseWeightHistory.length > 1
             ? exerciseWeightHistory[exerciseWeightHistory.length - 2].weightKg
             : null;
           const dumbbellWeightIncrease = previousDumbbellWeight !== null && exercise.dumbbellWeightKg !== undefined
             ? Math.round((exercise.dumbbellWeightKg - previousDumbbellWeight) * 10) / 10
             : null;
           const weightChartExpanded = expandedWeightChartId === exercise.id;
           const usesWeight = profile?.equipment !== 'bodyweight' || Boolean(exercise.custom) || exercise.dumbbellWeightKg !== undefined || exerciseWeightHistory.length > 0;
           const canShowWeightChart = usesWeight
             && (exercise.dumbbellWeightKg !== undefined || exerciseWeightHistory.length > 0);
          const ink = exercise.completed
            ? { fg: '#FFFFFF', mf: 'rgba(255,255,255,0.8)', line: 'rgba(255,255,255,0.28)', chip: 'rgba(255,255,255,0.2)', chipBorder: 'rgba(255,255,255,0.32)', unit: '#FFFFFF' }
            : { fg: colors.foreground, mf: colors.mutedForeground, line: colors.border, chip: colors.secondary, chipBorder: colors.border, unit: colors.accent };
          return <Animated.View key={exercise.id} style={!animated ? undefined : {
            opacity: listAnimation.interpolate({ inputRange: [revealStart, revealEnd], outputRange: [0, 1], extrapolate: 'clamp' }),
            transform: [{ translateY: listAnimation.interpolate({ inputRange: [revealStart, revealEnd], outputRange: [18, 0], extrapolate: 'clamp' }) }],
          }}>
           <Card style={[styles.exerciseCard, exercise.completed ? { backgroundColor: '#16A34A' } : null]}>
              <View style={styles.exerciseCardTop}>
                <View style={styles.exerciseInfo}>
                  <Text numberOfLines={2} style={[styles.exerciseName, { color: ink.fg }]}>{label(exercise.name)}</Text>
                </View>
                <Pressable testID={`exercise-edit-${exercise.id}`} accessibilityRole="button" accessibilityLabel={t('edit')} onPress={() => { triggerHaptic(); setSheet({ mode: 'edit', exerciseId: exercise.id }); }} hitSlop={6} scaleTo={0.94} style={[styles.editPill, { backgroundColor: ink.chip, borderColor: ink.chipBorder }]}>
                  <Text style={[styles.editPillText, { color: ink.fg }]}>{t('edit')}</Text>
                </Pressable>
                <ExerciseCompletionButton
                  completed={Boolean(exercise.completed)}
                  colors={colors}
                  label={t(exercise.completed ? 'markExerciseUndone' : 'markExerciseDone')}
                  onPress={() => completeExercise(exercise.id)}
                />
              </View>
              <View style={[styles.exerciseStats, { borderTopColor: ink.line }]}>
                <View style={styles.exerciseStat}>
                  <Text style={[styles.exerciseStatValue, { color: ink.fg }]}>{exercise.sets}</Text>
                  <Text style={[styles.exerciseStatLabel, { color: ink.mf }]}>{t('sets')}</Text>
                </View>
                <View style={[styles.exerciseStat, styles.exerciseStatDivided, { borderLeftColor: ink.line }]}>
                  <Text style={[styles.exerciseStatValue, { color: ink.fg }]}>{exercise.reps}</Text>
                  <Text style={[styles.exerciseStatLabel, { color: ink.mf }]}>{t('repetitions')}</Text>
                </View>
                <View accessibilityLabel={`${label(exercise.name)}: ${exerciseCalories} ${t('caloriesShort')}`} style={[styles.exerciseStat, styles.exerciseStatDivided, { borderLeftColor: ink.line }]}>
                  <Text style={[styles.exerciseStatValue, { color: ink.fg }]}>{exerciseCalories}</Text>
                  <Text style={[styles.exerciseStatLabel, { color: ink.mf }]}>{t('caloriesShort')}</Text>
                </View>
              </View>
              {hasExerciseFormGuide(exercise.name) ? <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('exerciseFormShow')}
                onPress={() => setGuideExercise(exercise.name)}
                style={[styles.formGuideButton, { borderTopColor: ink.line }]}
              >
                <Text style={[styles.formGuideButtonText, { color: ink.fg }]}>{t('exerciseFormShow')}</Text>
                <View style={[styles.rowChevron, { backgroundColor: ink.chip }]}><Ionicons name="chevron-forward" size={15} color={ink.fg} /></View>
              </Pressable> : null}
                {usesWeight ? <View style={[styles.dumbbellWeightRow, { borderTopColor: ink.line }]}>
                 <View style={styles.dumbbellWeightCopy}>
                   <Text style={[styles.dumbbellWeightTitle, { color: ink.fg }]}>{t('exerciseDumbbellWeight')}</Text>
                   <Text style={[styles.dumbbellWeightHint, { color: ink.mf }]}>{t('exerciseDumbbellWeightHint')}</Text>
                 </View>
                 <View style={[styles.dumbbellWeightInputShell, { backgroundColor: ink.chip, borderColor: ink.chipBorder }]}>
                   <TextInput
                     accessibilityLabel={t('exerciseDumbbellWeight')}
                      value={Object.prototype.hasOwnProperty.call(weightDrafts, exercise.id)
                        ? weightDrafts[exercise.id]
                        : exercise.dumbbellWeightKg !== undefined ? String(exercise.dumbbellWeightKg) : ''}
                      onChangeText={(text) => setWeightDrafts((current) => ({ ...current, [exercise.id]: text }))}
                      onEndEditing={({ nativeEvent }) => updateDumbbellWeight(exercise.id, nativeEvent.text)}
                     keyboardType="decimal-pad"
                     placeholder="—"
                     placeholderTextColor={ink.mf}
                     style={[styles.dumbbellWeightInput, { color: ink.fg }]}
                   />
                   <Text style={[styles.dumbbellWeightUnit, { color: ink.unit }]}>kg</Text>
                 </View>
               </View> : null}
               {usesWeight && dumbbellWeightIncrease !== null ? <Text style={[styles.dumbbellWeightIncrease, { color: dumbbellWeightIncrease >= 0 ? colors.success : colors.orange }]}>{t('exerciseDumbbellIncrease')}: {dumbbellWeightIncrease >= 0 ? '+' : ''}{dumbbellWeightIncrease} kg</Text> : null}
                 {canShowWeightChart ? <Pressable
                   testID={`exercise-weight-chart-toggle-${exercise.id}`}
                   accessibilityRole="button"
                   accessibilityState={{ expanded: weightChartExpanded }}
                   accessibilityLabel={t(weightChartExpanded ? 'exerciseWeightProgressHide' : 'exerciseWeightProgressShow')}
                   onPress={() => setExpandedWeightChartId(weightChartExpanded ? null : exercise.id)}
                   style={[styles.weightChartToggle, { borderColor: `${colors.accent}40`, backgroundColor: `${colors.accent}12` }]}
                 >
                   <Ionicons name={weightChartExpanded ? 'chevron-up' : 'analytics-outline'} size={14} color={colors.accent} />
                   <Text style={[styles.weightChartToggleText, { color: colors.accent }]}>{t(weightChartExpanded ? 'exerciseWeightProgressHide' : 'exerciseWeightProgressShow')}</Text>
                 </Pressable> : null}
             {weightChartExpanded ? <ExerciseWeightProgressChart entries={exerciseWeightHistory} language={language} /> : null}
          </Card>
        </Animated.View>;
  };

  return <View style={styles.page}>
    <SkyBackdrop />
    <ScrollView ref={scrollRef} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={[styles.content, { paddingTop: insets.top + 4, paddingBottom: insets.bottom + 36 }]}>
      <View style={styles.header}>
        <Pressable accessibilityLabel={t('backToPlan')} onPress={() => router.back()} style={[styles.iconButton, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Ionicons name="arrow-back" size={20} color={colors.foreground} />
        </Pressable>
        <View style={styles.headerText}>
          <Text numberOfLines={1} style={[styles.title, { color: colors.foreground }]}>{label(workout.name)}</Text>
        </View>
        <View style={[styles.counter, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.counterText, { color: colors.foreground }]}>{completedCount}/{workout.exercises.length}</Text>
        </View>
      </View>

      {!selectedMuscle ? <Animated.View style={{ opacity: mapAnimation, transform: [{ scale: mapAnimation.interpolate({ inputRange: [0, 1], outputRange: [0.97, 1] }) }] }}>
      <Card style={styles.anatomyCard}>
        <View style={styles.anatomyTop}>
          <View style={styles.anatomyTopCopy}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{t('muscleMap')}</Text>
          </View>
          <View style={[styles.sideSwitch, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {(['front', 'back'] as BodySide[]).map((item) => <Pressable
              key={item}
              testID={`body-side-${item}`}
              onPress={() => { triggerHaptic(); setSide(item); setSelectedMuscle(null); }}
              style={[styles.sideButton, side === item ? { backgroundColor: colors.accent } : null]}
            >
              <Text style={[styles.sideText, { color: side === item ? colors.accentForeground : colors.mutedForeground }]}>{t(item === 'front' ? 'frontBody' : 'backBody')}</Text>
            </Pressable>)}
          </View>
        </View>
        <View style={[styles.anatomyStage, { backgroundColor: colors.card }]}>
          <MuscleAnatomy
            side={side}
            activeMuscles={activeMuscles}
            mapKey={mapKey}
            selectedMuscle={selectedMuscle}
            onSelect={selectMuscle}
            activeColor={colors.accent}
            selectedColor={colors.blue}
            labelBackgroundColor={colors.card}
            labelTextColor={colors.foreground}
            muscleLabels={Object.fromEntries(Object.entries(muscleLabels).map(([muscle, translationKey]) => [muscle, t(translationKey)]))}
            isDark={colors.colorScheme === 'dark'}
          />
          {showTapHint ? <Animated.View pointerEvents="none" style={[styles.tapHint, {
            backgroundColor: colors.card,
            borderColor: colors.accent,
            opacity: tapHintAnimation.interpolate({ inputRange: [0, 1], outputRange: [0.78, 1] }),
            transform: [
              { translateY: tapHintAnimation.interpolate({ inputRange: [0, 1], outputRange: [-8, 8] }) },
              { scale: tapHintAnimation.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1.06] }) },
            ],
          }]}>
            <View style={[styles.tapHintIcon, { backgroundColor: colors.accent }]}>
              <Ionicons name="hand-pointer" size={23} color={colors.accentForeground} />
            </View>
            <Text style={[styles.tapHintText, { color: colors.foreground }]}>{t('tapMuscleHint')}</Text>
          </Animated.View> : null}
        </View>
        <View
          accessibilityLabel={t('clickToViewWorkouts')}
          style={styles.mapCta}
        >
          <Ionicons name="hand-pointer" size={15} color={colors.accent} />
          <Text style={[styles.mapCtaText, { color: colors.accent }]}>{t('clickToViewWorkouts')}</Text>
        </View>
      </Card>
      <Pressable testID="add-custom-exercise" accessibilityRole="button" onPress={() => { triggerHaptic(); setSheet({ mode: 'add', muscle: 'other' }); }} scaleTo={0.98} style={[styles.addExercise, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={[styles.addExerciseIcon, { backgroundColor: colors.accent }]}><Ionicons name="add" size={22} color={colors.accentForeground} /></View>
        <Text style={[styles.addExerciseText, { color: colors.foreground }]}>{t('customExerciseAdd')}</Text>
      </Pressable>
      {customExercises.length ? <View style={styles.myExercises}>
        <Text style={[styles.sectionTitle, styles.myExercisesTitle, { color: colors.foreground }]}>{t('customExerciseMine')}</Text>
        {customExercises.map((exercise, index) => renderExercise(exercise, index, false))}
      </View> : null}
      </Animated.View> : null}

      {selectedMuscle ? <Animated.View style={{
        opacity: listAnimation,
        transform: [{ translateY: listAnimation.interpolate({ inputRange: [0, 1], outputRange: [28, 0] }) }],
      }}>
        <View style={styles.exerciseHeading}>
          <View>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{t(muscleLabels[selectedMuscle])}</Text>
            <Text style={[styles.sectionHint, { color: colors.mutedForeground }]}>{selectedExercises.length} {t('exercises')}</Text>
          </View>
          <Pressable testID="add-muscle-exercise" accessibilityRole="button" accessibilityLabel={t('customExerciseAdd')} onPress={() => { triggerHaptic(); setSheet({ mode: 'add', muscle: selectedMuscle }); }} hitSlop={8} style={[styles.closeButton, { backgroundColor: colors.accent, marginRight: 8 }]}>
            <Ionicons name="add" size={22} color={colors.accentForeground} />
          </Pressable>
          <Pressable testID="close-muscle-exercises" accessibilityRole="button" accessibilityLabel={t('close')} onPress={closeMuscle} hitSlop={8} style={[styles.closeButton, { backgroundColor: colors.card }]}>
            <Ionicons name="close" size={20} color={colors.foreground} />
          </Pressable>
        </View>
        {selectedExercises.map((exercise, index) => renderExercise(exercise, index, true))}
      </Animated.View> : null}
    </ScrollView>
    <ExerciseEditSheet
      visible={sheet !== null}
      mode={sheet?.mode ?? 'add'}
      initial={sheetInitial}
      canRename={sheet?.mode === 'add' || Boolean(editedExercise?.custom)}
      showWeight
      onSave={saveSheet}
      onRemove={editedExercise ? () => { removeExercise(workout.id, editedExercise.id); setSheet(null); } : undefined}
      onClose={() => setSheet(null)}
    />
    <ExerciseFormGuide visible={Boolean(guideExercise)} exerciseName={guideExercise ?? 'exercisePlank'} language={language} onClose={() => setGuideExercise(null)} />
    <CelebrationBurst visible={celebrating} title={t('workoutCompleteTitle')} subtitle={t('workoutCompleteSubtitle')} onDone={() => { setCelebrating(false); void offerQueuedWidget({ afterWorkout: true }); }} />
  </View>;
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: { paddingHorizontal: 18 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 18 },
  iconButton: { width: 48, height: 48, borderRadius: 24, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  headerText: { flex: 1, minWidth: 0, alignItems: 'center' },
  title: { fontFamily: 'Inter_800ExtraBold', fontSize: 26, letterSpacing: -1.1, textAlign: 'center' },
  // Same footprint as the back button, so the title sits in the true centre.
  counter: { minWidth: 48, height: 48, borderRadius: 24, paddingHorizontal: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  counterText: { fontFamily: 'Inter_800ExtraBold', fontSize: 14 },
  anatomyCard: { padding: 18, marginBottom: 22, borderRadius: 34 },
  anatomyTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 13 },
  anatomyTopCopy: { flex: 1, minWidth: 0 },
  sectionTitle: { fontFamily: 'Inter_800ExtraBold', fontSize: 21, letterSpacing: -0.8, lineHeight: 28 },
  sectionHint: { fontFamily: 'Inter_400Regular', fontSize: 11, lineHeight: 16, marginTop: 3 },
  sideSwitch: { flexDirection: 'row', flexShrink: 0, padding: 2, borderRadius: 14, borderWidth: 1 },
  sideButton: { width: 50, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 },
  sideText: { fontFamily: 'Inter_800ExtraBold', fontSize: 10, lineHeight: 12 },
  anatomyStage: { height: 440, paddingHorizontal: 28, paddingVertical: 8 },
  mapCta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, marginTop: 12, paddingVertical: 4 },
  mapCtaText: { fontFamily: 'Inter_800ExtraBold', fontSize: 12 },
  tapHint: { position: 'absolute', right: 10, top: 118, maxWidth: 126, borderRadius: 16, borderWidth: 1, padding: 8, alignItems: 'center', shadowColor: '#000000', shadowOpacity: 0.18, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 5 },
  tapHintIcon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  tapHintText: { fontFamily: 'Inter_700Bold', fontSize: 10, lineHeight: 14, textAlign: 'center', marginTop: 6 },
  closeButton: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  exerciseHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, paddingHorizontal: 2 },
  exerciseCard: { padding: 16, marginBottom: 12, borderRadius: 28, borderWidth: 0 },
  editPill: { height: 34, paddingHorizontal: 13, borderRadius: 17, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  editPillText: { fontFamily: 'Inter_700Bold', fontSize: 12.5 },
  addExercise: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, borderRadius: 22, borderWidth: 1, paddingHorizontal: 14, marginBottom: 18 },
  addExerciseIcon: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  addExerciseText: { fontFamily: 'Inter_800ExtraBold', fontSize: 16 },
  myExercises: { marginTop: 4 },
  myExercisesTitle: { marginBottom: 12, paddingHorizontal: 2 },
  exerciseCardTop: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  exerciseInfo: { flex: 1, minWidth: 0 },
  exerciseName: { fontFamily: 'Inter_800ExtraBold', fontSize: 18, lineHeight: 22, letterSpacing: -0.6 },
  completedText: { opacity: 0.78 },
  exerciseStats: { flexDirection: 'row', marginTop: 16, paddingTop: 14, borderTopWidth: StyleSheet.hairlineWidth },
  exerciseStat: { flex: 1, alignItems: 'center' },
  exerciseStatDivided: { borderLeftWidth: StyleSheet.hairlineWidth },
  exerciseStatValue: { fontFamily: 'Inter_800ExtraBold', fontSize: 19, letterSpacing: -0.6, fontVariant: ['tabular-nums'] },
  exerciseStatLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 11.5, marginTop: 2 },
  rowChevron: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  formGuideButton: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth },
  formGuideButtonText: { flex: 1, fontFamily: 'Inter_700Bold', fontSize: 14.5 },
  dumbbellWeightRow: { flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: StyleSheet.hairlineWidth, marginTop: 12, paddingTop: 12, minWidth: 0 },
  dumbbellWeightCopy: { flex: 1, minWidth: 0 },
  dumbbellWeightTitle: { fontFamily: 'Inter_700Bold', fontSize: 14.5 },
  dumbbellWeightHint: { fontFamily: 'Inter_500Medium', fontSize: 11.5, marginTop: 2 },
  dumbbellWeightInputShell: { width: 92, minWidth: 92, height: 40, borderRadius: 13, borderWidth: 1, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, flexShrink: 0 },
  dumbbellWeightInput: { flex: 1, minWidth: 34, paddingVertical: 0, paddingHorizontal: 0, fontFamily: 'Inter_800ExtraBold', fontSize: 14, textAlign: 'right' },
  dumbbellWeightUnit: { fontFamily: 'Inter_700Bold', fontSize: 10, marginLeft: 3 },
  dumbbellWeightIncrease: { fontFamily: 'Inter_700Bold', fontSize: 11.5, marginTop: 6 },
  weightChartToggle: { minHeight: 34, flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 6, marginTop: 10, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, borderWidth: 1, maxWidth: '100%' },
  weightChartToggleText: { flexShrink: 1, fontFamily: 'Inter_700Bold', fontSize: 12 },
  checkButton: { width: 40, height: 40, borderRadius: 13, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  completionIcon: { position: 'absolute', alignItems: 'center', justifyContent: 'center', width: '100%', height: '100%' },
  completionIconOverlay: { top: 0, left: 0 },
  missingPage: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  missingTitle: { fontFamily: 'Inter_700Bold', fontSize: 20, textAlign: 'center' },
  backLink: { fontFamily: 'Inter_700Bold', fontSize: 14, marginTop: 14 },
});