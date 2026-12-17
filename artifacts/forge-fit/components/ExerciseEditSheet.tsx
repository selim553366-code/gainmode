'use no memo';
import React from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable as RNPressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { useFit } from '@/context/FitContext';
import { translate, type TranslationKey } from '@/lib/i18n';
import { MAX_EXERCISE_REPS, MAX_EXERCISE_SETS, clampExerciseReps, clampExerciseSets, parseExerciseWeight, type MuscleGroup } from '@/lib/workoutPlan';
import { Ionicons } from '@/components/AppIcon';
import { PressableScale as Pressable } from '@/components/Motion';

export type ExerciseDraft = { name: string; muscle: MuscleGroup; sets: number; reps: number; weight: string };

const MUSCLES: MuscleGroup[] = ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'core', 'quadriceps', 'hamstrings', 'glutes', 'calves', 'other'];
const MUSCLE_KEYS: Record<MuscleGroup, TranslationKey> = {
  chest: 'muscleChest', back: 'muscleBack', shoulders: 'muscleShoulders', biceps: 'muscleBiceps', triceps: 'muscleTriceps', core: 'muscleCore',
  quadriceps: 'muscleQuadriceps', hamstrings: 'muscleHamstrings', glutes: 'muscleGlutes', calves: 'muscleCalves', other: 'muscleOther',
};

function Stepper({ label, value, min, max, onChange, ink, line }: { label: string; value: number; min: number; max: number; onChange: (next: number) => void; ink: string; line: string }) {
  const colors = useColors();
  const button = (name: 'add' | 'remove', next: number, disabled: boolean) => (
    <Pressable accessibilityRole="button" accessibilityLabel={`${label} ${name === 'add' ? '+' : '−'}`} disabled={disabled} onPress={() => onChange(next)} scaleTo={0.9} hitSlop={6}
      style={[styles.stepButton, { backgroundColor: colors.accent, opacity: disabled ? 0.35 : 1 }]}>
      <Ionicons name={name} size={20} color={colors.accentForeground} />
    </Pressable>
  );
  return (
    <View style={[styles.stepper, { borderColor: line, backgroundColor: colors.card }]}>
      <Text style={[styles.stepLabel, { color: colors.mutedForeground }]}>{label}</Text>
      <View style={styles.stepRow}>
        {button('remove', value - 1, value <= min)}
        <Text style={[styles.stepValue, { color: ink }]}>{value}</Text>
        {button('add', value + 1, value >= max)}
      </View>
    </View>
  );
}

/**
 * One sheet for adding an exercise of your own and for editing an exercise in the plan: its name (your own exercises
 * only), muscle group (when adding), sets, reps and the weight you lift. Saving a weight also adds it to your statistics.
 */
export function ExerciseEditSheet({ visible, mode, initial, canRename, showWeight, onSave, onRemove, onClose }: {
  visible: boolean;
  mode: 'add' | 'edit';
  initial: ExerciseDraft;
  /** The generated exercises keep their translated names; your own can be renamed. */
  canRename: boolean;
  showWeight: boolean;
  onSave: (draft: ExerciseDraft) => void;
  onRemove?: () => void;
  onClose: () => void;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { language } = useFit();
  const t = (key: TranslationKey) => translate(language, key);
  const [draft, setDraft] = React.useState<ExerciseDraft>(initial);
  const [confirmRemove, setConfirmRemove] = React.useState(false);
  React.useEffect(() => { if (visible) { setDraft(initial); setConfirmRemove(false); } }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps
  const name = draft.name.trim();
  const canSave = name.length > 0;
  const line = colors.border;
  const set = <K extends keyof ExerciseDraft>(key: K, value: ExerciseDraft[K]) => setDraft((current) => ({ ...current, [key]: value }));
  const shownName = canRename ? draft.name : (translate(language, draft.name as TranslationKey) || draft.name);
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <RNPressable accessibilityLabel={t('close')} onPress={onClose} style={styles.backdrop} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.kav} pointerEvents="box-none">
        <View style={[styles.sheet, { backgroundColor: colors.background, paddingBottom: insets.bottom + 16 }]}>
          <View style={[styles.grab, { backgroundColor: colors.border }]} />
          <Text style={[styles.title, { color: colors.foreground }]}>{t(mode === 'add' ? 'customExerciseAddTitle' : 'customExerciseEditTitle')}</Text>
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} style={{ maxHeight: 480 }}>
            <Text style={[styles.label, { color: colors.mutedForeground }]}>{t('customExerciseName')}</Text>
            {canRename ? (
              <TextInput testID="exercise-name-input" value={draft.name} onChangeText={(text) => set('name', text.slice(0, 60))} placeholder={t('customExerciseNamePlaceholder')}
                placeholderTextColor={colors.mutedForeground} autoFocus={mode === 'add'} maxLength={60} returnKeyType="done"
                style={[styles.input, { color: colors.foreground, backgroundColor: colors.card, borderColor: line }]} />
            ) : (
              <View style={[styles.input, styles.fixedName, { backgroundColor: colors.card, borderColor: line }]}><Text numberOfLines={2} style={[styles.fixedNameText, { color: colors.foreground }]}>{shownName}</Text></View>
            )}

            {mode === 'add' ? <>
              <Text style={[styles.label, { color: colors.mutedForeground }]}>{t('customExerciseMuscle')}</Text>
              <View style={styles.chips}>
                {MUSCLES.map((muscle) => {
                  const active = draft.muscle === muscle;
                  return <Pressable key={muscle} accessibilityRole="radio" accessibilityState={{ selected: active }} onPress={() => set('muscle', muscle)} scaleTo={0.95}
                    style={[styles.chip, { backgroundColor: active ? colors.accent : colors.card, borderColor: active ? colors.accent : line }]}>
                    <Text style={[styles.chipText, { color: active ? colors.accentForeground : colors.foreground }]}>{t(MUSCLE_KEYS[muscle])}</Text>
                  </Pressable>;
                })}
              </View>
            </> : null}

            <View style={styles.steppers}>
              <Stepper label={t('sets')} value={draft.sets} min={1} max={MAX_EXERCISE_SETS} onChange={(next) => set('sets', clampExerciseSets(next))} ink={colors.foreground} line={line} />
              <Stepper label={t('repetitions')} value={draft.reps} min={1} max={MAX_EXERCISE_REPS} onChange={(next) => set('reps', clampExerciseReps(next))} ink={colors.foreground} line={line} />
            </View>

            {showWeight ? <>
              <Text style={[styles.label, { color: colors.mutedForeground }]}>{t('customExerciseWeight')}</Text>
              <TextInput testID="exercise-weight-input" value={draft.weight} onChangeText={(text) => set('weight', text.replace(/[^0-9.,]/g, '').slice(0, 6))} placeholder="—"
                placeholderTextColor={colors.mutedForeground} keyboardType="decimal-pad"
                style={[styles.input, { color: colors.foreground, backgroundColor: colors.card, borderColor: line }]} />
            </> : null}
          </ScrollView>

          <Pressable testID="exercise-save" accessibilityRole="button" disabled={!canSave} onPress={() => onSave({ ...draft, name })} scaleTo={0.98}
            style={[styles.save, { backgroundColor: colors.foreground, opacity: canSave ? 1 : 0.4 }]}>
            <Text style={[styles.saveText, { color: colors.background }]}>{t('save')}</Text>
          </Pressable>
          {mode === 'edit' && onRemove ? (
            <Pressable testID="exercise-remove" accessibilityRole="button" onPress={() => { if (confirmRemove) onRemove(); else setConfirmRemove(true); }} scaleTo={0.98} style={styles.remove}>
              <Ionicons name="trash-outline" size={17} color={colors.destructive} />
              <Text style={[styles.removeText, { color: colors.destructive }]}>{t(confirmRemove ? 'customExerciseRemoveConfirm' : 'customExerciseRemove')}</Text>
            </Pressable>
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** The draft's weight as a number of kilograms, or undefined when it is empty or not a valid weight. */
export function draftWeight(draft: ExerciseDraft) {
  return parseExerciseWeight(draft.weight);
}

const styles = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(5,12,40,0.55)' },
  kav: { flex: 1, justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 18, paddingTop: 10 },
  grab: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, marginBottom: 12 },
  title: { fontFamily: 'Inter_800ExtraBold', fontSize: 21, letterSpacing: -0.5, marginBottom: 6 },
  label: { fontFamily: 'Inter_700Bold', fontSize: 12, letterSpacing: 0.4, textTransform: 'uppercase', marginTop: 16, marginBottom: 8 },
  input: { minHeight: 50, borderRadius: 16, borderWidth: 1, paddingHorizontal: 14, fontFamily: 'Inter_600SemiBold', fontSize: 16 },
  fixedName: { justifyContent: 'center', paddingVertical: 10 },
  fixedNameText: { fontFamily: 'Inter_700Bold', fontSize: 16 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 13, height: 36, borderRadius: 18, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  chipText: { fontFamily: 'Inter_700Bold', fontSize: 13 },
  steppers: { flexDirection: 'row', gap: 10, marginTop: 16 },
  stepper: { flex: 1, borderRadius: 18, borderWidth: 1, padding: 12, gap: 8 },
  stepLabel: { fontFamily: 'Inter_700Bold', fontSize: 12, letterSpacing: 0.4, textTransform: 'uppercase' },
  stepRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  stepButton: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  stepValue: { fontFamily: 'Inter_800ExtraBold', fontSize: 24, fontVariant: ['tabular-nums'], minWidth: 36, textAlign: 'center' },
  save: { height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', marginTop: 16 },
  saveText: { fontFamily: 'Inter_700Bold', fontSize: 17 },
  remove: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 46, marginTop: 6 },
  removeText: { fontFamily: 'Inter_700Bold', fontSize: 14 },
});
