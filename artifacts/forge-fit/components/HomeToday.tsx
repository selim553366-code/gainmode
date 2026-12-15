import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';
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

/**
 * Today's session as one slim strip: an icon, the session name with weekday, duration and how many
 * exercises are done, a hairline along the bottom that fills with that progress, and a small
 * arrow with a ring pulsing out of it. On rest days it reads as a calm reminder instead.
 */
const MINUTE_UNIT: Record<Language, string> = { tr: 'dk', en: 'min', de: 'Min.', fr: 'min', es: 'min' };

/**
 * Today's workout as a ticket: the session on the main part, the length on a perforated stub.
 * Tapping tears the stub off a little before the session opens.
 */
export function TodaySessionCard({ workout, language, onOpen }: { workout: Workout | undefined; language: Language; onOpen: () => void }) {
  const colors = useColors();
  const c = copy[language] ?? copy.en;
  const t = (key: TranslationKey) => translate(language, key);
  const reduced = useReducedMotion();
  const weekday = new Intl.DateTimeFormat(language, { weekday: 'long' }).format(new Date());
  const done = workout ? workout.exercises.filter((exercise) => exercise.completed).length : 0;
  const total = workout?.exercises.length ?? 0;
  const finished = total > 0 && done === total;
  const label = !workout ? c.viewPlan : finished ? c.finished : done > 0 ? c.resume : c.start;
  const ratio = total ? done / total : 0;
  const fill = useSharedValue(reduced ? ratio : 0);
  const tear = useSharedValue(0);
  const opening = React.useRef(false);
  React.useEffect(() => {
    fill.set(reduced ? ratio : withTiming(ratio, { duration: 700, easing: EASE_OUT }));
  }, [fill, ratio, reduced]);
  const fillStyle = useAnimatedStyle(() => ({ width: `${fill.get() * 100}%` }));
  const stubStyle = useAnimatedStyle(() => ({ transform: [{ translateX: tear.get() * 6 }, { translateY: tear.get() * 3 }, { rotate: `${tear.get() * 7}deg` }] }));
  const title = workout ? (translate(language, workout.name as TranslationKey) || workout.name) : t('restDayTitle');
  const caption = workout ? `${weekday} · ${done}/${total} ${c.done}` : weekday;
  const open = () => {
    if (opening.current) return;
    triggerHaptic();
    if (reduced) { onOpen(); return; }
    opening.current = true;
    tear.set(withSequence(withTiming(1, { duration: 170, easing: EASE_OUT }), withDelay(320, withTiming(0, { duration: 0 }))));
    setTimeout(() => { opening.current = false; onOpen(); }, 210);
  };
  const deep = '#123A8F';

  return <Pressable testID="open-today-workout" accessibilityRole="button" accessibilityLabel={`${title}. ${label}`} onPress={open} scaleTo={0.985}>
    <View style={styles.ticket}>
      <View style={styles.ticketMain}>
        <LinearGradient colors={[colors.accent, deep]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
        <View style={styles.ticketIcon}>
          <Ionicons name={!workout ? 'moon-outline' : finished ? 'checkmark' : 'barbell-outline'} size={19} color="#FFFFFF" />
        </View>
        <View style={styles.stripCopy}>
          <Text numberOfLines={1} style={styles.ticketKicker}>{label.toLocaleUpperCase(language)}</Text>
          <Text numberOfLines={1} style={styles.stripTitle}>{title}</Text>
          <Text numberOfLines={1} style={styles.stripCaption}>{caption}</Text>
        </View>
        {workout && total > 0 ? <View style={styles.stripTrack}>
          <Animated.View style={[styles.stripFill, fillStyle]} />
        </View> : null}
      </View>
      <Animated.View style={[styles.ticketStub, { backgroundColor: colors.card, borderColor: `${colors.accent}55` }, stubStyle]}>
        {workout
          ? <>
            <Text style={[styles.stubValue, { color: deep }]}>{workout.duration}</Text>
            <Text style={[styles.stubUnit, { color: colors.accent }]}>{MINUTE_UNIT[language] ?? 'min'}</Text>
          </>
          : <Ionicons name="calendar-outline" size={22} color={colors.accent} />}
      </Animated.View>
    </View>
  </Pressable>;
}

const styles = StyleSheet.create({
  ticket: { height: 84, flexDirection: 'row', marginBottom: 14 },
  ticketMain: { flex: 1, borderTopLeftRadius: 26, borderBottomLeftRadius: 26, borderTopRightRadius: 8, borderBottomRightRadius: 8, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 14, paddingRight: 12 },
  ticketIcon: { width: 44, height: 44, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.18)' },
  ticketKicker: { fontFamily: 'Inter_800ExtraBold', fontSize: 9.5, letterSpacing: 1.1, color: 'rgba(255,255,255,0.72)' },
  ticketStub: { width: 76, marginLeft: 3, borderTopRightRadius: 26, borderBottomRightRadius: 26, borderTopLeftRadius: 8, borderBottomLeftRadius: 8, borderLeftWidth: 2, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', transformOrigin: 'left bottom' },
  stubValue: { fontFamily: 'Inter_800ExtraBold', fontSize: 26, lineHeight: 28, letterSpacing: -1, fontVariant: ['tabular-nums'] },
  stubUnit: { fontFamily: 'Inter_700Bold', fontSize: 11, letterSpacing: 0.4 },
  stripCopy: { flex: 1, minWidth: 0 },
  stripTitle: { fontFamily: 'Inter_800ExtraBold', fontSize: 17, letterSpacing: -0.4, color: '#FFFFFF' },
  stripCaption: { fontFamily: 'Inter_500Medium', fontSize: 11.5, marginTop: 1, color: 'rgba(255,255,255,0.68)' },
  stripTrack: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 3, backgroundColor: 'rgba(255,255,255,0.22)' },
  stripFill: { height: '100%', backgroundColor: '#FFFFFF' },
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
