'use no memo';
import React from 'react';
import { SnowCap } from '@/components/Snow';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle as SvgCircle, G } from 'react-native-svg';
import { Ionicons } from '@/components/AppIcon';
import { PressableScale as Pressable, EASE_OUT } from '@/components/Motion';
import { triggerHaptic } from '@/components/FitUI';
import { useColors } from '@/hooks/useColors';
import { translate, type Language, type TranslationKey } from '@/lib/i18n';
import type { Workout } from '@/context/FitContext';

const copy: Record<Language, { today: string; done: string; start: string; resume: string; finished: string; viewPlan: string; last: string; saved: string; save: string; update: string; noLog: string }> = {
  tr: { today: 'Bugün', done: 'tamamlandı', start: 'Antrenmana başla', resume: 'Kaldığın yerden devam et', finished: 'Bugünkü antrenman bitti', viewPlan: 'Haftalık planı gör', last: 'Son kayıt', saved: 'Bugün kaydedildi', save: 'Kaydet', update: 'Güncelle', noLog: 'İlk kaydını gir' },
  en: { today: 'Today', done: 'done', start: 'Start workout', resume: 'Pick up where you left off', finished: 'Today’s workout is done', viewPlan: 'See the week', last: 'Last entry', saved: 'Logged today', save: 'Save', update: 'Update', noLog: 'Log your first entry' },
  de: { today: 'Heute', done: 'erledigt', start: 'Training starten', resume: 'Weitermachen', finished: 'Heutiges Training erledigt', viewPlan: 'Woche ansehen', last: 'Letzter Eintrag', saved: 'Heute eingetragen', save: 'Speichern', update: 'Aktualisieren', noLog: 'Ersten Eintrag machen' },
  fr: { today: 'Aujourd’hui', done: 'faits', start: 'Commencer la séance', resume: 'Reprendre la séance', finished: 'Séance du jour terminée', viewPlan: 'Voir la semaine', last: 'Dernière pesée', saved: 'Enregistré aujourd’hui', save: 'Enregistrer', update: 'Mettre à jour', noLog: 'Ajoute ta première pesée' },
  es: { today: 'Hoy', done: 'hechos', start: 'Empezar entrenamiento', resume: 'Continuar donde lo dejaste', finished: 'Entrenamiento de hoy hecho', viewPlan: 'Ver la semana', last: 'Último registro', saved: 'Registrado hoy', save: 'Guardar', update: 'Actualizar', noLog: 'Registra tu primer peso' },
};

const AnimatedCircle = Animated.createAnimatedComponent(SvgCircle);

/** The day's calories as a real progress arc that sweeps round when the page opens, with the percentage in the middle. */
export function CalorieArc({ progress, size = 104, color, track, textColor }: { progress: number; size?: number; color: string; track: string; textColor: string }) {
  const reduced = useReducedMotion();
  const stroke = 10;
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(progress, 1));
  const sweep = useSharedValue(reduced ? clamped : 0);
  React.useEffect(() => {
    sweep.set(reduced ? clamped : withTiming(clamped, { duration: 950, easing: EASE_OUT }));
  }, [clamped, reduced, sweep]);
  const arc = useAnimatedProps(() => ({ strokeDashoffset: circumference * (1 - sweep.get()) }));
  return <View accessibilityLabel={`${Math.round(clamped * 100)}%`} style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <Svg width={size} height={size}>
      <G rotation={-90} origin={`${size / 2}, ${size / 2}`}>
        <SvgCircle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        <AnimatedCircle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${circumference} ${circumference}`} animatedProps={arc} fill="none" />
      </G>
    </Svg>
    <Text style={[styles.arcPercent, { color: textColor }]}>{Math.round(clamped * 100)}<Text style={styles.arcPercentSign}>%</Text></Text>
  </View>;
}

/** One macro as a small card: its name, today's grams, a bar toward the goal and the goal itself. */
export function MacroCard({ label, value, goal, color }: { label: string; value: number; goal: number | null; color: string }) {
  const colors = useColors();
  const reduced = useReducedMotion();
  const ratio = goal ? Math.min(value / goal, 1) : 0;
  const fill = useSharedValue(reduced ? ratio : 0);
  React.useEffect(() => {
    fill.set(reduced ? ratio : withTiming(ratio, { duration: 800, easing: EASE_OUT }));
  }, [fill, ratio, reduced]);
  const fillStyle = useAnimatedStyle(() => ({ width: `${fill.get() * 100}%` }));
  return <View style={[styles.macro, { backgroundColor: colors.card, borderColor: colors.border }]}>
    <View style={styles.macroHead}>
      <View style={[styles.macroDot, { backgroundColor: color }]} />
      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[styles.macroLabel, { color: colors.mutedForeground }]}>{label}</Text>
    </View>
    <Text style={[styles.macroValue, { color: colors.foreground }]}>{Math.round(value)}<Text style={[styles.macroUnit, { color: colors.mutedForeground }]}> g</Text></Text>
    <View style={[styles.macroTrack, { backgroundColor: `${color}22` }]}><Animated.View style={[styles.macroFill, { backgroundColor: color }, fillStyle]} /></View>
    <Text style={[styles.macroGoal, { color: colors.mutedForeground }]}>{goal ? `/ ${goal} g` : '/ —'}</Text>
  </View>;
}

const MINUTE_UNIT: Record<Language, string> = { tr: 'dk', en: 'min', de: 'Min.', fr: 'min', es: 'min' };

const SESSION: Record<Language, { exercises: string; start: string; resume: string; done: string }> = {
  tr: { exercises: 'hareket', start: 'Başla', resume: 'Devam et', done: 'Bitti' },
  en: { exercises: 'exercises', start: 'Start', resume: 'Resume', done: 'Done' },
  de: { exercises: 'Übungen', start: 'Starten', resume: 'Weiter', done: 'Fertig' },
  fr: { exercises: 'exercices', start: 'Commencer', resume: 'Reprendre', done: 'Fini' },
  es: { exercises: 'ejercicios', start: 'Empezar', resume: 'Seguir', done: 'Hecho' },
};

/**
 * Today's session as a plain card: a small date stamp, the session name with its length and size,
 * one short segment per exercise that fills as each is done, and a single word saying what a tap does.
 */
export function TodaySessionCard({ workout, language, onOpen }: { workout: Workout | undefined; language: Language; onOpen: () => void }) {
  const colors = useColors();
  const c = copy[language] ?? copy.en;
  const s = SESSION[language] ?? SESSION.en;
  const t = (key: TranslationKey) => translate(language, key);
  const now = new Date();
  const weekdayShort = new Intl.DateTimeFormat(language, { weekday: 'short' }).format(now).replace('.', '');
  const done = workout ? workout.exercises.filter((exercise) => exercise.completed).length : 0;
  const total = workout?.exercises.length ?? 0;
  const finished = total > 0 && done === total;
  const label = !workout ? c.viewPlan : finished ? c.finished : done > 0 ? c.resume : c.start;
  const action = finished ? s.done : done > 0 ? s.resume : s.start;
  const title = workout ? (translate(language, workout.name as TranslationKey) || workout.name) : t('restDayTitle');
  const caption = workout ? `${workout.duration} ${MINUTE_UNIT[language] ?? 'min'} · ${total} ${s.exercises}` : c.viewPlan;

  return <Pressable
    testID="open-today-workout"
    accessibilityRole="button"
    accessibilityLabel={`${title}. ${caption}. ${label}`}
    onPress={() => { triggerHaptic(); onOpen(); }}
    scaleTo={0.985}
    style={[styles.session, { backgroundColor: colors.card, borderColor: colors.border }]}
  >
    {workout ? <SnowCap radius={22} seed={11} depth={7} delay={900} /> : null}
    <View style={styles.sessionRow}>
      <View style={[styles.calendar, { backgroundColor: colors.background, borderColor: colors.border }]}>
        <View style={styles.calendarStrip}>
          <Text style={styles.calendarDay}>{weekdayShort.toLocaleUpperCase(language)}</Text>
        </View>
        <Text style={[styles.calendarNum, { color: colors.foreground }]}>{now.getDate()}</Text>
      </View>
      <View style={styles.stripCopy}>
        <Text numberOfLines={1} style={[styles.sessionTitle, { color: colors.foreground }]}>{title}</Text>
        <Text numberOfLines={1} style={[styles.sessionCaption, { color: colors.mutedForeground }]}>{caption}</Text>
      </View>
      {workout
        ? <Text style={[styles.sessionAction, { color: finished ? colors.mutedForeground : colors.accent }]}>{action}</Text>
        : <Ionicons name="chevron-forward" size={18} color={colors.mutedForeground} />}
    </View>
    {workout && total > 0 ? <View style={styles.segments}>
      {workout.exercises.map((exercise, index) => (
        <View key={index} style={[styles.segment, { backgroundColor: exercise.completed ? colors.accent : colors.muted }]} />
      ))}
    </View> : null}
  </Pressable>;
}

const styles = StyleSheet.create({
  session: { borderRadius: 22, borderWidth: 1, paddingVertical: 14, paddingHorizontal: 16, marginBottom: 14 },
  sessionRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  calendar: { width: 46, height: 50, borderRadius: 11, borderWidth: 1, overflow: 'hidden', alignItems: 'center' },
  calendarStrip: { alignSelf: 'stretch', height: 16, backgroundColor: '#EF4444', alignItems: 'center', justifyContent: 'center' },
  calendarDay: { fontFamily: 'Inter_800ExtraBold', fontSize: 9, letterSpacing: 0.8, color: '#FFFFFF' },
  calendarNum: { flex: 1, textAlignVertical: 'center', fontFamily: 'Inter_800ExtraBold', fontSize: 20, lineHeight: 32, letterSpacing: -0.6, fontVariant: ['tabular-nums'] },
  sessionTitle: { fontFamily: 'Inter_800ExtraBold', fontSize: 16.5, letterSpacing: -0.4 },
  sessionCaption: { fontFamily: 'Inter_500Medium', fontSize: 12.5, marginTop: 2 },
  sessionAction: { fontFamily: 'Inter_700Bold', fontSize: 14 },
  segments: { flexDirection: 'row', gap: 4, marginTop: 14 },
  segment: { flex: 1, height: 4, borderRadius: 2 },
  stripCopy: { flex: 1, minWidth: 0 },
  arcPercent: { position: 'absolute', fontFamily: 'Inter_800ExtraBold', fontSize: 26, letterSpacing: -1 },
  arcPercentSign: { fontFamily: 'Inter_700Bold', fontSize: 13 },
  macro: { flex: 1, borderRadius: 24, borderWidth: 1, padding: 12 },
  macroHead: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 20 },
  macroDot: { width: 8, height: 8, borderRadius: 4 },
  macroLabel: { flex: 1, fontFamily: 'Inter_600SemiBold', fontSize: 11 },
  macroValue: { fontFamily: 'Inter_800ExtraBold', fontSize: 24, letterSpacing: -1, marginTop: 10 },
  macroUnit: { fontFamily: 'Inter_700Bold', fontSize: 12, letterSpacing: 0 },
  macroTrack: { height: 6, borderRadius: 3, overflow: 'hidden', marginTop: 8 },
  macroFill: { height: '100%', borderRadius: 3 },
  macroGoal: { fontFamily: 'Inter_500Medium', fontSize: 10.5, marginTop: 6 },
});
