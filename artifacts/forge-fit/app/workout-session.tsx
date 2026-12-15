import React from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { offerQueuedWidget } from '@/components/WidgetOffer';
import { Animated, Image, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { PressableScale as Pressable } from '@/components/Motion';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@/components/AppIcon';
import { MuscleAnatomy, type WorkoutMapKey } from '@/components/MuscleAnatomy';
import { Card, CelebrationBurst, ProgressBar, triggerHaptic } from '@/components/FitUI';
import { SkyBackdrop } from '@/components/SkyBackdrop';
import { ExerciseFormGuide, hasExerciseFormGuide } from '@/components/ExerciseFormGuide';
import { ExerciseWeightProgressChart } from '@/components/ExerciseWeightProgressChart';
import { useFit } from '@/context/FitContext';
import { useColors } from '@/hooks/useColors';
import { translate, type TranslationKey } from '@/lib/i18n';
import { getExerciseWeightHistory } from '@/lib/exerciseWeightHistory';
import { estimateExerciseCalories, type MuscleGroup } from '@/lib/workoutPlan';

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

type ExerciseIconName = React.ComponentProps<typeof Ionicons>['name'];

/** Movement patterns first, so two exercises for the same muscle still get different icons. */
const MOVEMENT_ICONS: [RegExp, ExerciseIconName][] = [
  [/burpee|jump|jack|skater|sprint|cardio/, 'ex-pulse'],
  [/mountain/, 'body-outline'],
  [/plank|dead.?bug|bird.?dog|hollow|side.?bridge/, 'ex-stretch'],
  [/crunch|sit.?up|twist|leg.?raise|v.?up/, 'body-outline'],
  [/curl/, 'ex-biceps'],
  [/dip|extension|kickback|skull|triceps/, 'ex-zap'],
  [/overhead|shoulder.?press|military|arnold|pike/, 'ex-press'],
  [/lateral|front.?raise|rear.?delt|face.?pull/, 'flash-outline'],
  [/push.?up|bench|chest|fly|floor.?press/, 'ex-dumbbell'],
  [/pull.?up|chin.?up|pulldown|lat.?pull/, 'ex-pull'],
  [/row|superman/, 'barbell-outline'],
  [/deadlift|rdl|good.?morning|hamstring/, 'ex-weight'],
  [/lunge|step.?up|split/, 'ex-footprints'],
  [/calf/, 'ex-vertical'],
  [/bridge|thrust|glute|kickback|clam|abduct/, 'ex-standing'],
  [/wall.?sit|hold/, 'time-outline'],
  [/leg.?press/, 'ex-press'],
  [/squat/, 'ex-up'],
];

const MUSCLE_ICONS: Record<MuscleGroup, ExerciseIconName> = {
  chest: 'ex-dumbbell',
  back: 'barbell-outline',
  shoulders: 'ex-press',
  biceps: 'ex-biceps',
  triceps: 'ex-zap',
  core: 'ex-stretch',
  quadriceps: 'ex-up',
  hamstrings: 'ex-weight',
  glutes: 'ex-standing',
  calves: 'ex-vertical',
  other: 'activity',
};

function exerciseIconFor(name: string, muscleGroup?: MuscleGroup): ExerciseIconName {
  const movement = name.toLowerCase();
  const match = MOVEMENT_ICONS.find(([pattern]) => pattern.test(movement));
  return match ? match[1] : MUSCLE_ICONS[muscleGroup ?? 'other'];
}

/** Each muscle group gets its own colour so the exercise list is not one blue block. */
const MUSCLE_TONES: Record<MuscleGroup, [string, string]> = {
  chest: ['#F43F5E', '#9F1239'],
  back: ['#14B8A6', '#0F766E'],
  shoulders: ['#F59E0B', '#B45309'],
  biceps: ['#8B5CF6', '#5B21B6'],
  triceps: ['#6366F1', '#3730A3'],
  core: ['#EAB308', '#A16207'],
  quadriceps: ['#F97316', '#C2410C'],
  hamstrings: ['#EF4444', '#991B1B'],
  glutes: ['#EC4899', '#9D174D'],
  calves: ['#06B6D4', '#0E7490'],
  other: ['#64748B', '#334155'],
};

function ExerciseVisual({ muscle, icon }: { muscle: MuscleGroup; icon: ExerciseIconName }) {
  return <LinearGradient colors={MUSCLE_TONES[muscle] ?? MUSCLE_TONES.other} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.exerciseVisual}>
    <Ionicons name={icon} size={26} color="#FFFFFF" />
  </LinearGradient>;
}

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
      backgroundColor: completed ? colors.success : colors.secondary,
      borderColor: completed ? colors.success : colors.border,
    }]}
  >
    <Animated.View style={[styles.completionIcon, { opacity: arrowOpacity, transform: [{ scale: arrowScale }] }]}>
      <Ionicons name="checkmark" size={18} color={colors.mutedForeground} />
    </Animated.View>
    <Animated.View style={[styles.completionIcon, styles.completionIconOverlay, { opacity: checkOpacity, transform: [{ scale: checkScale }] }]}>
      <Ionicons name="checkmark" size={19} color="#FFFFFF" />
    </Animated.View>
  </Pressable>;
}

export default function WorkoutSessionScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { workoutId } = useLocalSearchParams<{ workoutId?: string }>();
  const { language, profile, workouts, dumbbellWeightHistory, toggleExercise, updateExercise } = useFit();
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
  const listAnimation = React.useRef(new Animated.Value(0)).current;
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
    setSelectedMuscle(muscle);
    if (showTapHint) {
      setShowTapHint(false);
      AsyncStorage.setItem(MUSCLE_TAP_HINT_SEEN_KEY, 'true').catch(() => undefined);
    }
  };

  const completeExercise = (exerciseId: string) => {
    const exercise = workout.exercises.find((item) => item.id === exerciseId);
    if (!exercise) return;
    const willComplete = !exercise.completed && workout.exercises.every((item) => item.id === exerciseId || item.completed);
    triggerHaptic();
    toggleExercise(workout.id, exerciseId);
    if (willComplete) setCelebrating(true);
  };

  const updateDumbbellWeight = (exerciseId: string, text: string) => {
    const normalized = text.replace(',', '.').trim();
    if (!normalized) {
      updateExercise(workout.id, exerciseId, { dumbbellWeightKg: null });
    } else {
      const parsed = Number(normalized);
      if (Number.isFinite(parsed) && parsed > 0 && parsed <= 100) {
        updateExercise(workout.id, exerciseId, { dumbbellWeightKg: Math.round(parsed * 10) / 10 });
      }
    }
    setWeightDrafts((current) => {
      if (!Object.prototype.hasOwnProperty.call(current, exerciseId)) return current;
      const next = { ...current };
      delete next[exerciseId];
      return next;
    });
  };

  return <View style={styles.page}>
    <SkyBackdrop />
    <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={[styles.content, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 36 }]}>
      <View style={styles.header}>
        <Pressable accessibilityLabel={t('backToPlan')} onPress={() => router.back()} style={[styles.iconButton, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Ionicons name="arrow-back" size={20} color={colors.foreground} />
        </Pressable>
        <View style={styles.headerText}>
          <Text style={[styles.eyebrow, { color: colors.mutedForeground }]}>{t('activeMuscles').toUpperCase()}</Text>
          <Text style={[styles.title, { color: colors.foreground }]}>{label(workout.name)}</Text>
        </View>
        <View style={[styles.counter, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.counterText, { color: colors.foreground }]}>{completedCount}/{workout.exercises.length}</Text>
        </View>
      </View>

      <Card style={styles.anatomyCard}>
        <View style={styles.anatomyTop}>
          <View style={styles.anatomyTopCopy}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{t('muscleMap')}</Text>
            <Text style={[styles.sectionHint, { color: colors.mutedForeground }]}>{t('tapHighlightedMuscle')}</Text>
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
        <View style={[styles.anatomyStage, { backgroundColor: colors.secondary }]}>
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
          style={[styles.mapCta, { backgroundColor: `${colors.accent}14`, borderColor: `${colors.accent}40` }]}
        >
          <Ionicons name="hand-pointer" size={15} color={colors.accent} />
          <Text style={[styles.mapCtaText, { color: colors.accent }]}>{t('clickToViewWorkouts')}</Text>
        </View>
        <View style={styles.legend}>
          <View style={[styles.legendDot, { backgroundColor: colors.accent }]} />
          <Text style={[styles.legendText, { color: colors.mutedForeground }]}>{t('todayTargetMuscles')}</Text>
        </View>
        <ProgressBar value={workout.exercises.length ? completedCount / workout.exercises.length : 0} color={colors.success} />
      </Card>

      {selectedMuscle ? <Animated.View style={{
        opacity: listAnimation,
        transform: [{ translateY: listAnimation.interpolate({ inputRange: [0, 1], outputRange: [28, 0] }) }],
      }}>
        <View style={styles.exerciseHeading}>
          <View>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{t(muscleLabels[selectedMuscle])}</Text>
            <Text style={[styles.sectionHint, { color: colors.mutedForeground }]}>{selectedExercises.length} {t('exercises')}</Text>
          </View>
          <Ionicons name="barbell-outline" size={22} color={colors.accent} />
        </View>
        {selectedExercises.map((exercise, index) => {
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
           const canShowWeightChart = profile?.equipment !== 'bodyweight'
             && (exercise.dumbbellWeightKg !== undefined || exerciseWeightHistory.length > 0);
          return <Animated.View key={exercise.id} style={{
            opacity: listAnimation.interpolate({ inputRange: [revealStart, revealEnd], outputRange: [0, 1], extrapolate: 'clamp' }),
            transform: [{ translateY: listAnimation.interpolate({ inputRange: [revealStart, revealEnd], outputRange: [18, 0], extrapolate: 'clamp' }) }],
          }}>
           <Card style={styles.exerciseCard}>
              <View style={styles.exerciseCardTop}>
                <ExerciseVisual
                  muscle={exercise.muscleGroup ?? selectedMuscle}
                  icon={exerciseIconFor(exercise.name, exercise.muscleGroup ?? selectedMuscle)}
                />
                <View style={styles.exerciseInfo}>
                  <Text numberOfLines={2} style={[styles.exerciseName, { color: colors.foreground }, exercise.completed ? styles.completedText : null]}>{label(exercise.name)}</Text>
                  <Text numberOfLines={1} style={[styles.exerciseSub, { color: colors.mutedForeground }]}>{`${String(index + 1).padStart(2, '0')} · ${t(muscleLabels[exercise.muscleGroup ?? selectedMuscle])}`}</Text>
                </View>
                <ExerciseCompletionButton
                  completed={Boolean(exercise.completed)}
                  colors={colors}
                  label={t(exercise.completed ? 'markExerciseUndone' : 'markExerciseDone')}
                  onPress={() => completeExercise(exercise.id)}
                />
              </View>
              <View style={[styles.exerciseStats, { borderTopColor: colors.border }]}>
                <View style={styles.exerciseStat}>
                  <Text style={[styles.exerciseStatValue, { color: colors.foreground }]}>{exercise.sets}</Text>
                  <Text style={[styles.exerciseStatLabel, { color: colors.mutedForeground }]}>{t('sets')}</Text>
                </View>
                <View style={[styles.exerciseStat, styles.exerciseStatDivided, { borderLeftColor: colors.border }]}>
                  <Text style={[styles.exerciseStatValue, { color: colors.foreground }]}>{exercise.reps}</Text>
                  <Text style={[styles.exerciseStatLabel, { color: colors.mutedForeground }]}>{t('repetitions')}</Text>
                </View>
                <View accessibilityLabel={`${label(exercise.name)}: ${exerciseCalories} ${t('caloriesShort')}`} style={[styles.exerciseStat, styles.exerciseStatDivided, { borderLeftColor: colors.border }]}>
                  <Text style={[styles.exerciseStatValue, { color: colors.orange }]}>{exerciseCalories}</Text>
                  <Text style={[styles.exerciseStatLabel, { color: colors.mutedForeground }]}>{t('caloriesShort')}</Text>
                </View>
              </View>
              {hasExerciseFormGuide(exercise.name) ? <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('exerciseFormShow')}
                onPress={() => setGuideExercise(exercise.name)}
                style={[styles.formGuideButton, { borderTopColor: colors.border }]}
              >
                <View style={[styles.formGuideIcon, { backgroundColor: `${colors.accent}14` }]}><Ionicons name="eye-outline" size={16} color={colors.accent} /></View>
                <Text style={[styles.formGuideButtonText, { color: colors.foreground }]}>{t('exerciseFormShow')}</Text>
                <View style={[styles.rowChevron, { backgroundColor: colors.secondary }]}><Ionicons name="chevron-forward" size={15} color={colors.foreground} /></View>
              </Pressable> : null}
                {profile?.equipment !== 'bodyweight' ? <View style={[styles.dumbbellWeightRow, { borderTopColor: colors.border }]}>
                 <View style={[styles.formGuideIcon, { backgroundColor: `${colors.orange}18` }]}><Ionicons name="barbell-outline" size={16} color={colors.orange} /></View>
                 <View style={styles.dumbbellWeightCopy}>
                   <Text style={[styles.dumbbellWeightTitle, { color: colors.foreground }]}>{t('exerciseDumbbellWeight')}</Text>
                   <Text style={[styles.dumbbellWeightHint, { color: colors.mutedForeground }]}>{t('exerciseDumbbellWeightHint')}</Text>
                 </View>
                 <View style={[styles.dumbbellWeightInputShell, { backgroundColor: colors.secondary, borderColor: colors.border }]}>
                   <TextInput
                     accessibilityLabel={t('exerciseDumbbellWeight')}
                      value={Object.prototype.hasOwnProperty.call(weightDrafts, exercise.id)
                        ? weightDrafts[exercise.id]
                        : exercise.dumbbellWeightKg !== undefined ? String(exercise.dumbbellWeightKg) : ''}
                      onChangeText={(text) => setWeightDrafts((current) => ({ ...current, [exercise.id]: text }))}
                      onEndEditing={({ nativeEvent }) => updateDumbbellWeight(exercise.id, nativeEvent.text)}
                     keyboardType="decimal-pad"
                     placeholder="—"
                     placeholderTextColor={colors.mutedForeground}
                     style={[styles.dumbbellWeightInput, { color: colors.foreground }]}
                   />
                   <Text style={[styles.dumbbellWeightUnit, { color: colors.accent }]}>kg</Text>
                 </View>
               </View> : null}
               {profile?.equipment !== 'bodyweight' && dumbbellWeightIncrease !== null ? <Text style={[styles.dumbbellWeightIncrease, { color: dumbbellWeightIncrease >= 0 ? colors.success : colors.orange }]}>{t('exerciseDumbbellIncrease')}: {dumbbellWeightIncrease >= 0 ? '+' : ''}{dumbbellWeightIncrease} kg</Text> : null}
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
        })}
      </Animated.View> : <View style={[styles.emptyPrompt, { borderColor: colors.border }]}>
        <Image source={require('@/assets/images/props/dumbbell.png')} resizeMode="contain" style={styles.emptyDumbbell} />
        <Text style={[styles.emptyTitle, { color: colors.foreground }]}>{t('selectMuscleTitle')}</Text>
        <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>{t('selectMuscleBody')}</Text>
      </View>}
    </ScrollView>
    <ExerciseFormGuide visible={Boolean(guideExercise)} exerciseName={guideExercise ?? 'exercisePlank'} language={language} onClose={() => setGuideExercise(null)} />
    <CelebrationBurst visible={celebrating} title={t('workoutCompleteTitle')} subtitle={t('workoutCompleteSubtitle')} onDone={() => { setCelebrating(false); void offerQueuedWidget({ afterWorkout: true }); }} />
  </View>;
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: { paddingHorizontal: 18 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 18 },
  iconButton: { width: 48, height: 48, borderRadius: 24, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  headerText: { flex: 1 },
  eyebrow: { fontFamily: 'Inter_700Bold', fontSize: 10, letterSpacing: 1.1 },
  title: { fontFamily: 'Inter_800ExtraBold', fontSize: 26, letterSpacing: -1.1, marginTop: 3 },
  counter: { minWidth: 56, height: 42, borderRadius: 21, paddingHorizontal: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  counterText: { fontFamily: 'Inter_800ExtraBold', fontSize: 14 },
  anatomyCard: { padding: 18, marginBottom: 22, borderRadius: 34 },
  anatomyTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 13 },
  anatomyTopCopy: { flex: 1, minWidth: 0 },
  sectionTitle: { fontFamily: 'Inter_800ExtraBold', fontSize: 21, letterSpacing: -0.8 },
  sectionHint: { fontFamily: 'Inter_400Regular', fontSize: 11, lineHeight: 16, marginTop: 3 },
  sideSwitch: { flexDirection: 'row', flexShrink: 0, padding: 3, borderRadius: 20, borderWidth: 1 },
  sideButton: { width: 56, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 },
  sideText: { fontFamily: 'Inter_800ExtraBold', fontSize: 11 },
  anatomyStage: { height: 440, borderRadius: 28, paddingHorizontal: 28, paddingVertical: 8, overflow: 'hidden' },
  mapCta: { minHeight: 46, borderRadius: 23, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, marginTop: 10, paddingHorizontal: 12 },
  mapCtaText: { fontFamily: 'Inter_800ExtraBold', fontSize: 12 },
  tapHint: { position: 'absolute', right: 10, top: 118, maxWidth: 126, borderRadius: 16, borderWidth: 1, padding: 8, alignItems: 'center', shadowColor: '#000000', shadowOpacity: 0.18, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 5 },
  tapHintIcon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  tapHintText: { fontFamily: 'Inter_700Bold', fontSize: 10, lineHeight: 14, textAlign: 'center', marginTop: 6 },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 7, marginVertical: 12 },
  legendDot: { width: 9, height: 9, borderRadius: 5 },
  legendText: { fontFamily: 'Inter_500Medium', fontSize: 11 },
  exerciseHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, paddingHorizontal: 2 },
  exerciseCard: { padding: 16, marginBottom: 12, borderRadius: 28 },
  exerciseCardTop: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  exerciseVisual: { width: 56, height: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  exerciseInfo: { flex: 1, minWidth: 0 },
  exerciseName: { fontFamily: 'Inter_800ExtraBold', fontSize: 18, lineHeight: 22, letterSpacing: -0.6 },
  completedText: { opacity: 0.78 },
  exerciseSub: { fontFamily: 'Inter_500Medium', fontSize: 12.5, marginTop: 3 },
  exerciseStats: { flexDirection: 'row', marginTop: 16, paddingTop: 14, borderTopWidth: StyleSheet.hairlineWidth },
  exerciseStat: { flex: 1, alignItems: 'center' },
  exerciseStatDivided: { borderLeftWidth: StyleSheet.hairlineWidth },
  exerciseStatValue: { fontFamily: 'Inter_800ExtraBold', fontSize: 19, letterSpacing: -0.6, fontVariant: ['tabular-nums'] },
  exerciseStatLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 11.5, marginTop: 2 },
  rowChevron: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  formGuideButton: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth },
  formGuideIcon: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  formGuideButtonText: { flex: 1, fontFamily: 'Inter_700Bold', fontSize: 14.5 },
  dumbbellWeightRow: { flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: StyleSheet.hairlineWidth, marginTop: 12, paddingTop: 12, minWidth: 0 },
  dumbbellWeightCopy: { flex: 1, minWidth: 0 },
  dumbbellWeightTitle: { fontFamily: 'Inter_700Bold', fontSize: 14.5 },
  dumbbellWeightHint: { fontFamily: 'Inter_500Medium', fontSize: 11.5, marginTop: 2 },
  dumbbellWeightInputShell: { width: 92, minWidth: 92, height: 40, borderRadius: 13, borderWidth: 1, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, flexShrink: 0 },
  dumbbellWeightInput: { flex: 1, minWidth: 34, paddingVertical: 0, paddingHorizontal: 0, fontFamily: 'Inter_800ExtraBold', fontSize: 14, textAlign: 'right' },
  dumbbellWeightUnit: { fontFamily: 'Inter_700Bold', fontSize: 10, marginLeft: 3 },
  dumbbellWeightIncrease: { fontFamily: 'Inter_700Bold', fontSize: 11.5, marginTop: 6, marginLeft: 46 },
  weightChartToggle: { minHeight: 34, flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 6, marginTop: 10, marginLeft: 46, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, borderWidth: 1, maxWidth: '100%' },
  weightChartToggleText: { flexShrink: 1, fontFamily: 'Inter_700Bold', fontSize: 12 },
  checkButton: { width: 40, height: 40, borderRadius: 13, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  completionIcon: { position: 'absolute', alignItems: 'center', justifyContent: 'center', width: '100%', height: '100%' },
  completionIconOverlay: { top: 0, left: 0 },
  emptyPrompt: { borderWidth: 1, borderStyle: 'dashed', borderRadius: 34, alignItems: 'center', padding: 26, marginBottom: 20 },
  emptyDumbbell: { width: 96, height: 96 },
  emptyTitle: { fontFamily: 'Inter_800ExtraBold', fontSize: 19, letterSpacing: -0.6, marginTop: 6 },
  emptyText: { fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 5, maxWidth: 280 },
  missingPage: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  missingTitle: { fontFamily: 'Inter_700Bold', fontSize: 20, textAlign: 'center' },
  backLink: { fontFamily: 'Inter_700Bold', fontSize: 14, marginTop: 14 },
});