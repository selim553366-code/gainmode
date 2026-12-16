import type { Meal, Workout } from '@/context/FitContext';
import type { Language } from '@/lib/i18n';
// @ts-ignore node's test runner needs the explicit extension
import { mealDateKey, localDateKey } from './nutritionDates.ts';
import type { MuscleGroup } from '@/lib/workoutPlan';
import type { WeeklySummary } from '@/lib/weeklyAnalysis';

/** Weekly Wrapped: story slides built from the week's own logs. Pure functions, no UI. */

export type WrappedTitle = 'iron' | 'balanced' | 'steady' | 'fresh';

import type { MoodDimension, MoodEntry } from './dailyMood.ts';
// @ts-ignore node's test runner needs the explicit extension
import { weeklyMood } from './dailyMood.ts';
import type { TopicId } from '@/lib/coachTopics';
// @ts-ignore node's test runner needs the explicit extension
import { analyzeCoachQuestions } from './coachTopics.ts';

export type WrappedSlide =
  | { id: 'intro'; color: string }
  | { id: 'workouts'; color: string; count: number; planned: number; minutes: number; sets: number; week: number[] }
  | { id: 'muscle'; color: string; group: MuscleGroup; moves: number }
  | { id: 'record'; color: string; name: string; fromKg: number; toKg: number }
  | { id: 'food'; color: string; avgKcal: number; onTarget: number; tracked: number; days: number[]; goal: number | null }
  | { id: 'protein'; color: string; avg: number; goal: number | null }
  | { id: 'weight'; color: string; changeKg: number; outcome: 'lost' | 'gained' | 'steady'; fromKg: number; toKg: number }
  | { id: 'streak'; color: string; days: number }
  | { id: 'coach'; color: string; sent: number; avgWords: number; top: { id: TopicId; count: number }[] }
  | { id: 'mood'; color: string; avg: number; days: number; best: MoodDimension; weakest: MoodDimension; week: (number | null)[] }
  | { id: 'photos'; color: string; count: number }
  | { id: 'balance'; color: string; kcal: number; days: number; goal: 'cut' | 'gain' | 'other' }
  | { id: 'final'; color: string; title: WrappedTitle };

// Each slide owns one saturated colour, the same way the daily mood choices do.
const COLORS = { intro: '#3B82F6', workouts: '#6366F1', muscle: '#8B5CF6', record: '#EAB308', food: '#14B8A6', protein: '#F43F5E', weight: '#0EA5E9', streak: '#22C55E', coach: '#D946EF', mood: '#EAB308', photos: '#0891B2', balance: '#65A30D', final: '#3B82F6' };

const WEEKDAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

/** Minutes trained per weekday, Monday to Sunday. */
function weekMinutes(workouts: Workout[]): number[] {
  return WEEKDAYS.map((day) => workouts.filter((item) => item.completed && String(item.day).toUpperCase().startsWith(day)).reduce((sum, item) => sum + (item.duration || 0), 0));
}

/** The seven date keys starting at `weekStart`. */
function weekDates(weekStart: string): string[] {
  const [y, m, d] = weekStart.split('-').map(Number);
  return Array.from({ length: 7 }).map((_, i) => localDateKey(new Date(y, m - 1, d + i)));
}

/** Calories eaten on each of the seven days starting at `weekStart`. */
function weekKcal(meals: Meal[], weekStart: string): number[] {
  const [y, m, d] = weekStart.split('-').map(Number);
  return Array.from({ length: 7 }).map((_, i) => {
    const key = localDateKey(new Date(y, m - 1, d + i));
    return meals.filter((meal) => mealDateKey(meal.date) === key).reduce((sum, meal) => sum + meal.calories, 0);
  });
}

export function buildWrappedSlides({ summary, workouts, meals, proteinGoal, streak, calorieGoal = null, coachTexts = [], fitnessGoal, moodLog = [] }: {
  summary: WeeklySummary;
  workouts: Workout[];
  meals: Meal[];
  proteinGoal: number | null;
  streak: number;
  calorieGoal?: number | null;
  coachTexts?: string[];
  fitnessGoal?: string;
  moodLog?: MoodEntry[];
}): WrappedSlide[] {
  const slides: WrappedSlide[] = [{ id: 'intro', color: COLORS.intro }];
  const planned = workouts.length;
  if (summary.completedWorkouts > 0) {
    slides.push({ id: 'workouts', color: COLORS.workouts, count: summary.completedWorkouts, planned, minutes: summary.workoutMinutes, sets: summary.totalSets, week: weekMinutes(workouts) });
  }
  const counts = new Map<MuscleGroup, number>();
  workouts.filter((item) => item.completed).forEach((item) => item.exercises.forEach((exercise) => {
    const group = exercise.muscleGroup ?? 'other';
    if (group !== 'other') counts.set(group, (counts.get(group) ?? 0) + 1);
  }));
  const topGroup = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
  if (topGroup) slides.push({ id: 'muscle', color: COLORS.muscle, group: topGroup[0], moves: topGroup[1] });
  const record = [...summary.dumbbellProgress].filter((item) => item.weekIncreaseKg > 0 && item.previousWeekWeightKg !== null).sort((a, b) => b.weekIncreaseKg - a.weekIncreaseKg)[0];
  if (record) slides.push({ id: 'record', color: COLORS.record, name: record.exerciseName, fromKg: record.previousWeekWeightKg ?? 0, toKg: record.currentWeightKg });
  if (summary.trackedCalorieDays > 0) {
    const days = new Map<string, number>();
    meals.forEach((meal) => {
      const key = mealDateKey(meal.date);
      if (key >= summary.weekStart && key <= summary.weekEnd) days.set(key, (days.get(key) ?? 0) + meal.calories);
    });
    const total = [...days.values()].reduce((sum, value) => sum + value, 0);
    slides.push({ id: 'food', color: COLORS.food, avgKcal: Math.round(total / Math.max(days.size, 1)), onTarget: summary.onTargetCalorieDays, tracked: summary.trackedCalorieDays, days: weekKcal(meals, summary.weekStart), goal: calorieGoal });
    const eaten = weekKcal(meals, summary.weekStart).filter((value) => value > 0);
    if (calorieGoal && eaten.length >= 2) {
      const kcal = Math.round(eaten.reduce((sum, value) => sum + value - calorieGoal, 0));
      const goal = fitnessGoal === 'weightLoss' || fitnessGoal === 'fatLoss' ? 'cut' : fitnessGoal === 'muscle' || fitnessGoal === 'weightGain' ? 'gain' : 'other';
      if (Math.abs(kcal) >= 100) slides.push({ id: 'balance', color: COLORS.balance, kcal, days: eaten.length, goal });
    }
    const proteinByDay = new Map<string, number>();
    meals.forEach((meal) => {
      const key = mealDateKey(meal.date);
      if (key >= summary.weekStart && key <= summary.weekEnd) proteinByDay.set(key, (proteinByDay.get(key) ?? 0) + meal.protein);
    });
    const proteinTotal = [...proteinByDay.values()].reduce((sum, value) => sum + value, 0);
    if (proteinTotal > 0) slides.push({ id: 'protein', color: COLORS.protein, avg: Math.round(proteinTotal / Math.max(proteinByDay.size, 1)), goal: proteinGoal });
  }
  const mood = weeklyMood(moodLog, summary.weekStart, summary.weekEnd);
  if (mood) {
    const week = weekDates(summary.weekStart).map((key) => mood.perDay.find((item) => item.date === key)?.score ?? null);
    slides.push({ id: 'mood', color: COLORS.mood, avg: mood.avg, days: mood.days, best: mood.best, weakest: mood.weakest, week });
  }
  const photos = meals.filter((meal) => meal.imageUri && mealDateKey(meal.date) >= summary.weekStart && mealDateKey(meal.date) <= summary.weekEnd).length;
  if (photos > 0) slides.push({ id: 'photos', color: COLORS.photos, count: photos });
  const coach = analyzeCoachQuestions(coachTexts);
  if (coach.sent > 0) slides.push({ id: 'coach', color: COLORS.coach, sent: coach.sent, avgWords: coach.avgWords, top: coach.top });
  if (summary.weightOutcome !== 'missing' && summary.weightChangeKg !== null) {
    slides.push({ id: 'weight', color: COLORS.weight, changeKg: summary.weightChangeKg, outcome: summary.weightOutcome, fromKg: (summary.currentWeightKg ?? 0) - summary.weightChangeKg, toKg: summary.currentWeightKg ?? 0 });
  }
  if (streak > 1) slides.push({ id: 'streak', color: COLORS.streak, days: streak });
  const consistency = summary.calorieConsistency ?? 0;
  const title: WrappedTitle = planned > 0 && summary.completedWorkouts >= planned
    ? 'iron'
    : summary.trackedCalorieDays >= 4 && consistency >= 0.7
      ? 'balanced'
      : summary.completedWorkouts > 0
        ? 'steady'
        : 'fresh';
  slides.push({ id: 'final', color: COLORS.final, title });
  return slides;
}

/** Every slide with made-up numbers, used by the web preview so the whole story can be tested. */
export function demoWrappedSlides(): WrappedSlide[] {
  return [
    { id: 'intro', color: COLORS.intro },
    { id: 'workouts', color: COLORS.workouts, count: 4, planned: 4, minutes: 212, sets: 58, week: [62, 0, 48, 55, 0, 47, 0] },
    { id: 'muscle', color: COLORS.muscle, group: 'chest', moves: 9 },
    { id: 'record', color: COLORS.record, name: 'Bench Press', fromKg: 60, toKg: 65 },
    { id: 'food', color: COLORS.food, avgKcal: 2140, onTarget: 5, tracked: 7, days: [2080, 2210, 1950, 2120, 2380, 1800, 2140], goal: 2116 },
    { id: 'balance', color: COLORS.balance, kcal: -2310, days: 7, goal: 'cut' },
    { id: 'protein', color: COLORS.protein, avg: 148, goal: 150 },
    { id: 'mood', color: COLORS.mood, avg: 2.4, days: 6, best: 'energy', weakest: 'stress', week: [2.5, 2, 3, 2.25, null, 2.75, 2.5] },
    { id: 'photos', color: COLORS.photos, count: 11 },
    { id: 'coach', color: COLORS.coach, sent: 46, avgWords: 9, top: [{ id: 'protein', count: 17 }, { id: 'training', count: 12 }, { id: 'food', count: 9 }] },
    { id: 'weight', color: COLORS.weight, changeKg: -0.8, outcome: 'lost', fromKg: 78.4, toKg: 77.6 },
    { id: 'streak', color: COLORS.streak, days: 12 },
    { id: 'final', color: COLORS.final, title: 'iron' },
  ];
}

/** The story is offered from Sunday 17:00 until the end of Monday. Returns the Sunday's date key, or null. */
export function wrappedWindowKey(now = new Date()): string | null {
  const day = now.getDay();
  const sunday = new Date(now);
  if (day === 0 && now.getHours() >= 17) return localDateKey(sunday);
  if (day === 1) {
    sunday.setDate(sunday.getDate() - 1);
    return localDateKey(sunday);
  }
  return null;
}

const TR_MONTH_OF: Record<number, string> = { 0: 'Ocak’ın', 1: 'Şubat’ın', 2: 'Mart’ın', 3: 'Nisan’ın', 4: 'Mayıs’ın', 5: 'Haziran’ın', 6: 'Temmuz’un', 7: 'Ağustos’un', 8: 'Eylül’ün', 9: 'Ekim’in', 10: 'Kasım’ın', 11: 'Aralık’ın' };

/** "Aralık’ın 3. haftası" style label for the week a Sunday closes. */
export function weekLabel(date: Date, language: Language): string {
  const week = Math.ceil(date.getDate() / 7);
  const month = new Intl.DateTimeFormat(language, { month: 'long' }).format(date);
  if (language === 'tr') return `${TR_MONTH_OF[date.getMonth()]} ${week}. haftası`;
  if (language === 'de') return `Woche ${week} im ${month}`;
  if (language === 'fr') return `Semaine ${week} de ${month}`;
  if (language === 'es') return `Semana ${week} de ${month}`;
  return `Week ${week} of ${month}`;
}

export function wrappedNotificationBody(date: Date, language: Language): string {
  const label = weekLabel(date, language);
  if (language === 'tr') return `${label} hazır. Hikâyeni aç.`;
  if (language === 'de') return `${label} ist fertig. Öffne deine Story.`;
  if (language === 'fr') return `${label} est prête. Ouvre ton histoire.`;
  if (language === 'es') return `${label} está lista. Abre tu historia.`;
  return `${label} is ready. Open your story.`;
}

/** The next `count` Sundays at 19:00 local time that are still in the future. */
export function upcomingWrappedDates(now = new Date(), count = 4): Date[] {
  const first = new Date(now);
  first.setHours(19, 0, 0, 0);
  first.setDate(first.getDate() + ((7 - first.getDay()) % 7));
  if (first.getTime() <= now.getTime()) first.setDate(first.getDate() + 7);
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(first);
    d.setDate(d.getDate() + i * 7);
    return d;
  });
}

type Copy = {
  introEyebrow: string; introTitle: string; introSub: string;
  workoutsEyebrow: string; workoutsOf: string; workoutsUnit: string; minutes: string; sets: string;
  muscleEyebrow: string; muscleLine: string; moves: string;
  recordEyebrow: string; recordLine: string;
  foodEyebrow: string; foodLine: string; foodAvg: string; kcal: string;
  proteinEyebrow: string; proteinLine: string; proteinGoal: string; grams: string;
  weightEyebrow: string; weightLost: string; weightGained: string; weightSteady: string; kg: string;
  streakEyebrow: string; streakLine: string; days: string;
  finalEyebrow: string; titles: Record<WrappedTitle, string>; titleLine: Record<WrappedTitle, string>;
  share: string; close: string; shareText: string; bannerOpen: string; bannerReady: string;
};

export const WRAPPED_COPY: Record<Language, Copy> = {
  tr: {
    introEyebrow: 'HAFTALIK ÖZET', introTitle: 'Haftan hazır', introSub: 'Dokun ve geç.',
    workoutsEyebrow: 'ANTRENMAN', workoutsOf: 'planlanan', workoutsUnit: 'antrenman', minutes: 'dakika', sets: 'set',
    muscleEyebrow: 'EN ÇOK ÇALIŞAN', muscleLine: 'Bu hafta en çok bu bölgeyi çalıştırdın.', moves: 'hareket',
    recordEyebrow: 'REKOR', recordLine: 'Ağırlığını artırdın.',
    foodEyebrow: 'BESLENME', foodLine: 'gün hedefinde kaldın', foodAvg: 'günlük ortalama', kcal: 'kcal',
    proteinEyebrow: 'PROTEİN', proteinLine: 'günlük protein ortalaman', proteinGoal: 'hedef', grams: 'g',
    weightEyebrow: 'KİLO', weightLost: 'Bu hafta verdin', weightGained: 'Bu hafta aldın', weightSteady: 'Kilon sabit kaldı', kg: 'kg',
    streakEyebrow: 'SERİ', streakLine: 'gündür aralıksız devam ediyorsun', days: 'gün',
    finalEyebrow: 'HAFTANIN UNVANI', titles: { iron: 'Demir Düzen', balanced: 'Dengeli Tabak', steady: 'Sessiz Güç', fresh: 'Yeni Başlangıç' },
    titleLine: { iron: 'Planladığın tüm antrenmanları yaptın.', balanced: 'Beslenmen hedefine yakın seyretti.', steady: 'Küçük adımlar, düzenli ilerleme.', fresh: 'Bu hafta ısındın. Gelecek hafta senin.' },
    share: 'Paylaş', close: 'Kapat', shareText: 'GainMode ile haftamı tamamladım.', bannerOpen: 'Hikâyeyi aç', bannerReady: 'hazır',
  },
  en: {
    introEyebrow: 'WEEKLY WRAPPED', introTitle: 'Your week is ready', introSub: 'Tap to continue.',
    workoutsEyebrow: 'WORKOUTS', workoutsOf: 'planned', workoutsUnit: 'workouts', minutes: 'minutes', sets: 'sets',
    muscleEyebrow: 'MOST TRAINED', muscleLine: 'You trained this area the most this week.', moves: 'exercises',
    recordEyebrow: 'RECORD', recordLine: 'You lifted heavier.',
    foodEyebrow: 'NUTRITION', foodLine: 'days on target', foodAvg: 'daily average', kcal: 'kcal',
    proteinEyebrow: 'PROTEIN', proteinLine: 'your daily protein average', proteinGoal: 'goal', grams: 'g',
    weightEyebrow: 'WEIGHT', weightLost: 'You lost', weightGained: 'You gained', weightSteady: 'Your weight held steady', kg: 'kg',
    streakEyebrow: 'STREAK', streakLine: 'days in a row', days: 'days',
    finalEyebrow: 'TITLE OF THE WEEK', titles: { iron: 'Iron Routine', balanced: 'Balanced Plate', steady: 'Quiet Strength', fresh: 'Fresh Start' },
    titleLine: { iron: 'You finished every planned workout.', balanced: 'Your eating stayed close to target.', steady: 'Small steps, steady progress.', fresh: 'You warmed up this week. Next week is yours.' },
    share: 'Share', close: 'Close', shareText: 'I wrapped up my week with GainMode.', bannerOpen: 'Open story', bannerReady: 'is ready',
  },
  de: {
    introEyebrow: 'WOCHENRÜCKBLICK', introTitle: 'Deine Woche ist fertig', introSub: 'Tippe zum Weiter.',
    workoutsEyebrow: 'TRAINING', workoutsOf: 'geplant', workoutsUnit: 'Trainings', minutes: 'Minuten', sets: 'Sätze',
    muscleEyebrow: 'AM MEISTEN TRAINIERT', muscleLine: 'Diesen Bereich hast du diese Woche am meisten trainiert.', moves: 'Übungen',
    recordEyebrow: 'REKORD', recordLine: 'Du hast schwerer gehoben.',
    foodEyebrow: 'ERNÄHRUNG', foodLine: 'Tage im Ziel', foodAvg: 'Tagesdurchschnitt', kcal: 'kcal',
    proteinEyebrow: 'PROTEIN', proteinLine: 'dein Protein-Tagesschnitt', proteinGoal: 'Ziel', grams: 'g',
    weightEyebrow: 'GEWICHT', weightLost: 'Du hast abgenommen', weightGained: 'Du hast zugenommen', weightSteady: 'Dein Gewicht blieb stabil', kg: 'kg',
    streakEyebrow: 'SERIE', streakLine: 'Tage in Folge', days: 'Tage',
    finalEyebrow: 'TITEL DER WOCHE', titles: { iron: 'Eiserne Routine', balanced: 'Ausgewogener Teller', steady: 'Stille Kraft', fresh: 'Neuer Start' },
    titleLine: { iron: 'Du hast jedes geplante Training geschafft.', balanced: 'Deine Ernährung lag nah am Ziel.', steady: 'Kleine Schritte, stetiger Fortschritt.', fresh: 'Diese Woche war das Aufwärmen. Die nächste gehört dir.' },
    share: 'Teilen', close: 'Schließen', shareText: 'Ich habe meine Woche mit GainMode abgeschlossen.', bannerOpen: 'Story öffnen', bannerReady: 'ist fertig',
  },
  fr: {
    introEyebrow: 'BILAN DE LA SEMAINE', introTitle: 'Ta semaine est prête', introSub: 'Touche pour continuer.',
    workoutsEyebrow: 'SÉANCES', workoutsOf: 'prévues', workoutsUnit: 'séances', minutes: 'minutes', sets: 'séries',
    muscleEyebrow: 'LE PLUS TRAVAILLÉ', muscleLine: 'Tu as surtout travaillé cette zone cette semaine.', moves: 'exercices',
    recordEyebrow: 'RECORD', recordLine: 'Tu as soulevé plus lourd.',
    foodEyebrow: 'NUTRITION', foodLine: 'jours dans l’objectif', foodAvg: 'moyenne par jour', kcal: 'kcal',
    proteinEyebrow: 'PROTÉINES', proteinLine: 'ta moyenne quotidienne de protéines', proteinGoal: 'objectif', grams: 'g',
    weightEyebrow: 'POIDS', weightLost: 'Tu as perdu', weightGained: 'Tu as pris', weightSteady: 'Ton poids est resté stable', kg: 'kg',
    streakEyebrow: 'SÉRIE', streakLine: 'jours d’affilée', days: 'jours',
    finalEyebrow: 'TITRE DE LA SEMAINE', titles: { iron: 'Routine de fer', balanced: 'Assiette équilibrée', steady: 'Force tranquille', fresh: 'Nouveau départ' },
    titleLine: { iron: 'Tu as fait toutes tes séances prévues.', balanced: 'Ton alimentation est restée proche de l’objectif.', steady: 'Petits pas, progrès régulier.', fresh: 'Tu t’es échauffé cette semaine. La prochaine est à toi.' },
    share: 'Partager', close: 'Fermer', shareText: 'J’ai bouclé ma semaine avec GainMode.', bannerOpen: 'Ouvrir', bannerReady: 'est prête',
  },
  es: {
    introEyebrow: 'RESUMEN SEMANAL', introTitle: 'Tu semana está lista', introSub: 'Toca para continuar.',
    workoutsEyebrow: 'ENTRENOS', workoutsOf: 'planificados', workoutsUnit: 'entrenos', minutes: 'minutos', sets: 'series',
    muscleEyebrow: 'LO MÁS TRABAJADO', muscleLine: 'Esta zona fue la que más trabajaste esta semana.', moves: 'ejercicios',
    recordEyebrow: 'RÉCORD', recordLine: 'Levantaste más peso.',
    foodEyebrow: 'NUTRICIÓN', foodLine: 'días en el objetivo', foodAvg: 'media diaria', kcal: 'kcal',
    proteinEyebrow: 'PROTEÍNA', proteinLine: 'tu media diaria de proteína', proteinGoal: 'objetivo', grams: 'g',
    weightEyebrow: 'PESO', weightLost: 'Perdiste', weightGained: 'Ganaste', weightSteady: 'Tu peso se mantuvo estable', kg: 'kg',
    streakEyebrow: 'RACHA', streakLine: 'días seguidos', days: 'días',
    finalEyebrow: 'TÍTULO DE LA SEMANA', titles: { iron: 'Rutina de hierro', balanced: 'Plato equilibrado', steady: 'Fuerza silenciosa', fresh: 'Nuevo comienzo' },
    titleLine: { iron: 'Cumpliste todos los entrenos planificados.', balanced: 'Tu alimentación estuvo cerca del objetivo.', steady: 'Pasos pequeños, progreso constante.', fresh: 'Esta semana calentaste. La próxima es tuya.' },
    share: 'Compartir', close: 'Cerrar', shareText: 'Cerré mi semana con GainMode.', bannerOpen: 'Abrir historia', bannerReady: 'está lista',
  },
};
