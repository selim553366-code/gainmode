'use no memo';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { router } from 'expo-router';
import { PressableScale as Pressable } from '@/components/Motion';
import { Ionicons } from '@/components/AppIcon';
import { triggerHaptic } from '@/components/FitUI';
import { useColors } from '@/hooks/useColors';
import { translate, type Language, type TranslationKey } from '@/lib/i18n';
import { bodyWeightSeries, calorieAdherence, dailyActivity, lastDays, weightTrendPoints, type ActivityEntry } from '@/lib/progressCharts';
import type { WeeklySummary } from '@/lib/weeklyAnalysis';

type WeightLog = { value: number; date: string };

const round1 = (value: number) => Math.round(value * 10) / 10;

function formatChange(value: number | null) {
  if (value === null) return '—';
  if (Math.abs(value) < 0.05) return '0.0';
  return `${value > 0 ? '+' : '−'}${Math.abs(value).toFixed(1)}`;
}

/** Smooth path through the points, scaled into width × height with some padding. */
function linePath(values: number[], width: number, height: number, pad = 6) {
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(max - min, 0.4);
  const points = values.map((value, index) => ({
    x: pad + (index * (width - pad * 2)) / (values.length - 1),
    y: pad + (1 - (value - min) / span) * (height - pad * 2),
  }));
  let d = `M${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1];
    const b = points[i];
    const mid = (a.x + b.x) / 2;
    d += ` C${mid.toFixed(1)} ${a.y.toFixed(1)} ${mid.toFixed(1)} ${b.y.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
  }
  return { d, last: points[points.length - 1] };
}

const COPY: Record<Language, { week: string; weight: string; workouts: string; active: string; target: string; noLog: string; days: string; ai: string; ready: string; locked: string; minutes: string }> = {
  tr: { week: 'Bu hafta', weight: 'Kilo', workouts: 'Antrenman', active: 'Aktif gün', target: 'Kalori hedefi', noLog: 'Tartı yok', days: 'gün', ai: 'Yazılı AI analizi', ready: 'Haftan, senin için yorumlandı', locked: '{days} gün sonra açılır', minutes: 'dk' },
  en: { week: 'This week', weight: 'Weight', workouts: 'Workouts', active: 'Active days', target: 'Calorie goal', noLog: 'No weigh-in', days: 'days', ai: 'Written AI analysis', ready: 'A read on your week, written for you', locked: 'Unlocks in {days} days', minutes: 'min' },
  de: { week: 'Diese Woche', weight: 'Gewicht', workouts: 'Trainings', active: 'Aktive Tage', target: 'Kalorienziel', noLog: 'Nicht gewogen', days: 'Tage', ai: 'Schriftliche KI-Analyse', ready: 'Deine Woche, für dich ausgewertet', locked: 'Verfügbar in {days} Tagen', minutes: 'Min.' },
  fr: { week: 'Cette semaine', weight: 'Poids', workouts: 'Séances', active: 'Jours actifs', target: 'Objectif kcal', noLog: 'Pas de pesée', days: 'jours', ai: 'Analyse IA écrite', ready: 'Ta semaine, analysée pour toi', locked: 'Disponible dans {days} jours', minutes: 'min' },
  es: { week: 'Esta semana', weight: 'Peso', workouts: 'Entrenos', active: 'Días activos', target: 'Meta calórica', noLog: 'Sin pesaje', days: 'días', ai: 'Análisis IA escrito', ready: 'Tu semana, analizada para ti', locked: 'Disponible en {days} días', minutes: 'min' },
};

/** One figure in the summary row: a quiet label, the number, and a short line under it. */
function Stat({ label, value, unit, note, noteColor, first }: { label: string; value: string; unit?: string; note: string; noteColor?: string; first?: boolean }) {
  const colors = useColors();
  return <View style={[styles.stat, first ? null : { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: colors.border, paddingLeft: 14 }]}>
    <Text numberOfLines={1} style={[styles.statLabel, { color: colors.mutedForeground }]}>{label}</Text>
    <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={[styles.statValue, { color: colors.foreground }]}>{value}{unit ? <Text style={[styles.statUnit, { color: colors.mutedForeground }]}>{unit}</Text> : null}</Text>
    <Text numberOfLines={1} style={[styles.statNote, { color: noteColor ?? colors.mutedForeground }]}>{note}</Text>
  </View>;
}

/** Seven slim columns, one per day, as tall as the minutes trained; today is marked in the accent colour. */
function WeekBars({ days, today, language }: { days: { date: string; minutes: number }[]; today: string; language: Language }) {
  const colors = useColors();
  const max = Math.max(...days.map((day) => day.minutes), 30);
  const weekday = (date: string) => new Intl.DateTimeFormat(language, { weekday: 'narrow' }).format(new Date(`${date}T12:00:00`));
  return <View style={styles.bars}>
    {days.map((day) => {
      const isToday = day.date === today;
      const height = Math.max(10, (day.minutes / max) * 46);
      return <View key={day.date} style={styles.barCol}>
        <View style={[styles.barSlot, { backgroundColor: colors.muted }]}>
          {day.minutes > 0 ? <View style={[styles.bar, { height, backgroundColor: isToday ? colors.accent : colors.foreground }]} /> : null}
        </View>
        <Text style={[styles.barLabel, { color: isToday ? colors.foreground : colors.mutedForeground, fontFamily: isToday ? 'Inter_800ExtraBold' : 'Inter_600SemiBold' }]}>{weekday(day.date)}</Text>
      </View>;
    })}
  </View>;
}

/**
 * The week on one card: the date range, three figures side by side (weight, active days, calorie goal days),
 * a bar per day of training minutes, and a single row leading to the written analysis.
 */
export function WeekReport({ language, summary, weightLogs, startWeight, registeredAt, activityLog, meals, calorieGoal, tracksWeight, unlocked, daysLeft, launching, onRequest }: {
  language: Language;
  summary: WeeklySummary;
  weightLogs: WeightLog[];
  startWeight: number | null;
  registeredAt: string | null;
  activityLog: ActivityEntry[];
  meals: { calories: number; date?: string }[];
  calorieGoal: number | null;
  tracksWeight: boolean;
  unlocked: boolean;
  daysLeft: number;
  launching: boolean;
  onRequest: () => void;
}) {
  const colors = useColors();
  const c = COPY[language] ?? COPY.en;
  const t = (key: TranslationKey) => translate(language, key);
  const week = lastDays(7);
  const today = week[week.length - 1];
  const activity = dailyActivity(activityLog, 7);
  const activeDays = activity.filter((day) => day.minutes > 0).length;
  const adherence = calorieAdherence(meals, calorieGoal, 7);
  const current = summary.currentWeightKg ?? bodyWeightSeries({ startWeight, registeredAt, weightLogs }).current ?? null;
  const fmt = (date: string) => new Intl.DateTimeFormat(language, { day: 'numeric', month: 'short' }).format(new Date(`${date}T12:00:00`));
  const change = summary.weightChangeKg;
  const changeColor = change === null || Math.abs(change) < 0.05 ? colors.mutedForeground : summary.weightOutcome === 'lost' ? colors.success : colors.orange;
  const totalMinutes = activity.reduce((sum, day) => sum + day.minutes, 0);

  return <View style={[styles.report, { backgroundColor: colors.card, borderColor: colors.border }]}>
    <View style={styles.reportTop}>
      <Text style={[styles.reportTitle, { color: colors.foreground }]}>{c.week}</Text>
      <Text style={[styles.range, { color: colors.mutedForeground }]}>{`${fmt(week[0])} – ${fmt(today)}`}</Text>
    </View>

    <View style={styles.stats}>
      {tracksWeight
        ? <Stat first label={c.weight} value={current ? round1(current).toFixed(1) : '—'} unit=" kg" note={change === null ? c.noLog : `${formatChange(change)} kg`} noteColor={changeColor} />
        : <Stat first label={c.workouts} value={String(summary.completedWorkouts)} note={`${summary.workoutMinutes} ${c.minutes}`} />}
      <Stat label={c.active} value={String(activeDays)} unit="/7" note={`${totalMinutes} ${c.minutes}`} />
      <Stat label={c.target} value={String(adherence.onTarget)} unit="/7" note={c.days} />
    </View>

    <WeekBars days={activity} today={today} language={language} />

    <View style={[styles.rule, { backgroundColor: colors.border }]} />

    <Pressable
      testID="get-weekly-ai-analysis"
      accessibilityRole="button"
      accessibilityState={{ disabled: !unlocked || launching }}
      accessibilityLabel={unlocked ? t('weeklyAnalysisCta') : `${c.ai}. ${c.locked.replace('{days}', String(daysLeft))}`}
      disabled={!unlocked || launching}
      onPress={() => { triggerHaptic(); onRequest(); }}
      scaleTo={0.98}
      style={styles.aiRow}
    >
      <View style={[styles.aiIcon, { backgroundColor: `${colors.accent}14` }]}>
        <Ionicons name={unlocked ? 'document-text-outline' : 'badge-lock'} size={18} color={colors.accent} />
      </View>
      <View style={styles.aiCopy}>
        <Text numberOfLines={1} style={[styles.aiTitle, { color: colors.foreground }]}>{c.ai}</Text>
        <Text numberOfLines={1} style={[styles.aiNote, { color: colors.mutedForeground }]}>{launching ? t('weeklyAnalysisSending') : unlocked ? c.ready : c.locked.replace('{days}', String(daysLeft))}</Text>
      </View>
      {unlocked
        ? <Ionicons name="chevron-forward" size={18} color={colors.mutedForeground} />
        : <View style={styles.unlockTrack}>
          {Array.from({ length: 7 }, (_, index) => <View key={index} style={[styles.unlockTick, { backgroundColor: index < 7 - daysLeft ? colors.accent : colors.border }]} />)}
        </View>}
    </Pressable>
  </View>;
}

const ROW_PLOT = { width: 92, height: 34 };

/** One chart as a list row: the name and latest figure on the left, a small chart on the right. */
function ChartRow({ label, value, unit, first, children }: { label: string; value: string; unit: string; first?: boolean; children: React.ReactNode }) {
  const colors = useColors();
  return <Pressable accessibilityRole="button" accessibilityLabel={`${label} ${value} ${unit}`} onPress={() => { triggerHaptic(); router.push('/progress-charts'); }} scaleTo={0.985} style={[styles.row, first ? null : { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }]}>
    <View style={styles.rowCopy}>
      <Text numberOfLines={1} style={[styles.rowLabel, { color: colors.mutedForeground }]}>{label}</Text>
      <Text numberOfLines={1} style={[styles.rowValue, { color: colors.foreground }]}>{value}<Text style={[styles.rowUnit, { color: colors.mutedForeground }]}> {unit}</Text></Text>
    </View>
    <View style={styles.rowPlot}>{children}</View>
    <Ionicons name="chevron-forward" size={16} color={colors.mutedForeground} />
  </Pressable>;
}

/** The charts page in brief: weight trend, training minutes and calorie goal days for the last week, as a grouped list. */
export function ChartStrip({ language, weightLogs, startWeight, registeredAt, activityLog, meals, calorieGoal }: {
  language: Language;
  weightLogs: WeightLog[];
  startWeight: number | null;
  registeredAt: string | null;
  activityLog: ActivityEntry[];
  meals: { calories: number; date?: string }[];
  calorieGoal: number | null;
}) {
  const colors = useColors();
  const c = COPY[language] ?? COPY.en;
  const t = (key: TranslationKey) => translate(language, key);
  const week = lastDays(7);
  const weight = bodyWeightSeries({ startWeight, registeredAt, weightLogs });
  const line = linePath(weightTrendPoints(weight.points, { from: week[0] }).map((point) => point.value), ROW_PLOT.width, ROW_PLOT.height, 4);
  const minutes = dailyActivity(activityLog, 7).map((day) => day.minutes);
  const maxMinutes = Math.max(...minutes, 1);
  const adherence = calorieAdherence(meals, calorieGoal, 7);
  const tone = (status: string) => status === 'on' ? colors.success : status === 'over' ? colors.orange : status === 'under' ? colors.accent : colors.border;
  const barWidth = 6;
  const step = ROW_PLOT.width / 7;

  return <View style={styles.strip}>
    <View style={styles.stripHead}>
      <Text style={[styles.stripTitle, { color: colors.foreground }]}>{t('chartsTitle')}</Text>
      <Pressable testID="open-progress-charts" accessibilityRole="button" onPress={() => { triggerHaptic(); router.push('/progress-charts'); }} hitSlop={10} scaleTo={0.94}>
        <Text style={[styles.stripLinkText, { color: colors.accent }]}>{t('viewAll')}</Text>
      </Pressable>
    </View>
    <View style={[styles.list, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <ChartRow first label={t('chartsTabWeight')} value={weight.current ? weight.current.toFixed(1) : '—'} unit="kg">
        <Svg width={ROW_PLOT.width} height={ROW_PLOT.height}>
          {line
            ? <><Path d={line.d} stroke={colors.accent} strokeWidth={2} fill="none" strokeLinecap="round" /><Circle cx={line.last.x} cy={line.last.y} r={3} fill={colors.accent} /></>
            : <Line x1={4} x2={ROW_PLOT.width - 4} y1={ROW_PLOT.height / 2} y2={ROW_PLOT.height / 2} stroke={colors.border} strokeWidth={1.5} strokeDasharray="2 4" strokeLinecap="round" />}
        </Svg>
      </ChartRow>
      <ChartRow label={t('chartsTabTime')} value={String(minutes.reduce((sum, value) => sum + value, 0))} unit={c.minutes}>
        <Svg width={ROW_PLOT.width} height={ROW_PLOT.height}>
          {minutes.map((value, index) => {
            const h = value > 0 ? Math.max(6, (value / maxMinutes) * ROW_PLOT.height) : 3;
            return <Rect key={index} x={index * step + (step - barWidth) / 2} y={ROW_PLOT.height - h} width={barWidth} height={h} rx={barWidth / 2} fill={value > 0 ? colors.orange : colors.border} />;
          })}
        </Svg>
      </ChartRow>
      <ChartRow label={t('chartsTabAdherence')} value={`${adherence.onTarget}`} unit="/ 7">
        <Svg width={ROW_PLOT.width} height={ROW_PLOT.height}>
          {adherence.series.map((day, index) => <Circle key={day.date} cx={index * step + step / 2} cy={ROW_PLOT.height / 2} r={4} fill={tone(day.status)} />)}
        </Svg>
      </ChartRow>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  report: { borderRadius: 28, borderWidth: 1, padding: 20, marginBottom: 26 },
  reportTop: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  reportTitle: { fontFamily: 'Inter_800ExtraBold', fontSize: 22, letterSpacing: -0.8 },
  range: { fontFamily: 'Inter_600SemiBold', fontSize: 12, fontVariant: ['tabular-nums'] },
  stats: { flexDirection: 'row', marginTop: 20 },
  stat: { flex: 1, minWidth: 0, paddingRight: 8 },
  statLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 11.5 },
  statValue: { fontFamily: 'Inter_800ExtraBold', fontSize: 26, letterSpacing: -1, marginTop: 4, fontVariant: ['tabular-nums'] },
  statUnit: { fontFamily: 'Inter_700Bold', fontSize: 12, letterSpacing: 0 },
  statNote: { fontFamily: 'Inter_600SemiBold', fontSize: 11.5, marginTop: 2, fontVariant: ['tabular-nums'] },
  bars: { flexDirection: 'row', marginTop: 22 },
  barCol: { flex: 1, alignItems: 'center', gap: 8 },
  barSlot: { width: 8, height: 46, borderRadius: 4, overflow: 'hidden', justifyContent: 'flex-end' },
  bar: { width: 8, borderRadius: 4 },
  barLabel: { fontSize: 11 },
  rule: { height: StyleSheet.hairlineWidth, marginTop: 20, marginBottom: 6 },
  aiRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  aiIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  aiCopy: { flex: 1, minWidth: 0 },
  aiTitle: { fontFamily: 'Inter_700Bold', fontSize: 14.5, letterSpacing: -0.2 },
  aiNote: { fontFamily: 'Inter_500Medium', fontSize: 12, marginTop: 2 },
  unlockTrack: { flexDirection: 'row', gap: 3 },
  unlockTick: { width: 6, height: 14, borderRadius: 3 },
  strip: { marginBottom: 24 },
  stripHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 10, paddingHorizontal: 2 },
  stripTitle: { fontFamily: 'Inter_800ExtraBold', fontSize: 18, letterSpacing: -0.6 },
  stripLinkText: { fontFamily: 'Inter_700Bold', fontSize: 13 },
  list: { borderRadius: 22, borderWidth: 1, paddingHorizontal: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13 },
  rowCopy: { flex: 1, minWidth: 0 },
  rowLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 12 },
  rowValue: { fontFamily: 'Inter_800ExtraBold', fontSize: 19, letterSpacing: -0.6, marginTop: 2, fontVariant: ['tabular-nums'] },
  rowUnit: { fontFamily: 'Inter_700Bold', fontSize: 11.5, letterSpacing: 0 },
  rowPlot: { width: ROW_PLOT.width, height: ROW_PLOT.height },
});
