import test from 'node:test';
import assert from 'node:assert/strict';
import { buildWrappedSlides, weekLabel, wrappedWindowKey, upcomingWrappedDates, wrappedNotificationBody, WRAPPED_COPY } from '../lib/weeklyWrapped.ts';

const summary = (over = {}) => ({ weightChangeKg: null, currentWeightKg: null, weightOutcome: 'missing', completedWorkouts: 0, workoutMinutes: 0, totalSets: 0, totalExercises: 0, workoutCalories: 0, dumbbellWeightKg: null, dumbbellWeightIncreaseKg: null, dumbbellProgress: [], trackedCalorieDays: 0, onTargetCalorieDays: 0, calorieConsistency: null, weekStart: '2026-12-10', weekEnd: '2026-12-16', ...over });

test('an empty week still gets an intro and a closing title', () => {
  const slides = buildWrappedSlides({ summary: summary(), workouts: [], meals: [], proteinGoal: null, streak: 0 });
  assert.deepEqual(slides.map((s) => s.id), ['intro', 'final']);
  assert.equal(slides.at(-1).title, 'fresh');
});

test('a full week adds workout, food and streak slides and the iron title', () => {
  const workouts = [{ id: 'a', completed: true, duration: 40, exercises: [{ id: 'x', name: 'Squat', sets: 3, reps: 10, muscleGroup: 'quadriceps' }] }, { id: 'b', completed: true, duration: 30, exercises: [{ id: 'y', name: 'Squat', sets: 3, reps: 10, muscleGroup: 'quadriceps' }] }];
  const meals = [{ id: 'm', calories: 2000, protein: 120, date: '2026-12-15' }];
  const slides = buildWrappedSlides({ summary: summary({ completedWorkouts: 2, workoutMinutes: 70, totalSets: 6, trackedCalorieDays: 1, onTargetCalorieDays: 1, calorieConsistency: 1 }), workouts, meals, proteinGoal: 140, streak: 5 });
  const ids = slides.map((s) => s.id);
  for (const id of ['workouts', 'muscle', 'food', 'protein', 'streak', 'final']) assert.ok(ids.includes(id), id);
  assert.equal(slides.find((s) => s.id === 'muscle').group, 'quadriceps');
  assert.equal(slides.at(-1).title, 'iron');
});

test('week labels read naturally in every language', () => {
  const d = new Date(2026, 11, 20);
  assert.equal(weekLabel(d, 'tr'), 'Aralık’ın 3. haftası');
  assert.equal(weekLabel(d, 'en'), 'Week 3 of December');
  assert.match(wrappedNotificationBody(d, 'tr'), /Aralık’ın 3\. haftası hazır/);
  for (const lang of ['tr', 'en', 'de', 'fr', 'es']) assert.ok(WRAPPED_COPY[lang].titles.iron.length > 2);
});

test('the story window opens Sunday evening and closes after Monday', () => {
  assert.equal(wrappedWindowKey(new Date(2026, 11, 20, 18)), '2026-12-20');
  assert.equal(wrappedWindowKey(new Date(2026, 11, 20, 10)), null);
  assert.equal(wrappedWindowKey(new Date(2026, 11, 21, 9)), '2026-12-20');
  assert.equal(wrappedWindowKey(new Date(2026, 11, 22, 9)), null);
});

test('notifications are planned for the next Sundays at 19:00', () => {
  const dates = upcomingWrappedDates(new Date(2026, 11, 16, 12), 3);
  assert.equal(dates.length, 3);
  assert.ok(dates.every((d) => d.getDay() === 0 && d.getHours() === 19));
  assert.equal(dates[0].getDate(), 20);
});

import { analyzeCoachQuestions } from '../lib/coachTopics.ts';

test('coach questions are grouped by topic across languages', () => {
  const result = analyzeCoachQuestions(['Günde ne kadar protein almalıyım?', 'protein tozu işe yarar mı', 'Squat nasıl yapılır', 'How many calories should I eat?', 'Mein Rücken hat Schmerzen']);
  assert.equal(result.sent, 5);
  assert.equal(result.top[0].id, 'protein');
  assert.equal(result.top[0].count, 2);
  assert.ok(result.top.length <= 3);
  assert.ok(result.avgWords >= 3);
  assert.equal(analyzeCoachQuestions([]).sent, 0);
});

test('calorie balance, meal photos and coach slides appear only with data', () => {
  const mk = (day, calories, imageUri) => ({ id: day, name: 'x', type: 'lunch', calories, protein: 10, carbs: 1, fat: 1, date: `2026-12-${day}T12:00:00`, imageUri });
  const meals = [mk('10', 1500, 'file://a'), mk('11', 1600), mk('12', 1700, 'file://b')];
  const summary = { weightChangeKg: null, currentWeightKg: null, weightOutcome: 'missing', completedWorkouts: 0, workoutMinutes: 0, totalSets: 0, totalExercises: 0, workoutCalories: 0, dumbbellWeightKg: null, dumbbellWeightIncreaseKg: null, dumbbellProgress: [], trackedCalorieDays: 3, onTargetCalorieDays: 0, calorieConsistency: 0.2, weekStart: '2026-12-10', weekEnd: '2026-12-16' };
  const slides = buildWrappedSlides({ summary, workouts: [], meals, proteinGoal: null, streak: 0, calorieGoal: 2000, coachTexts: ['protein?'], fitnessGoal: 'fatLoss' });
  const balance = slides.find((s) => s.id === 'balance');
  assert.equal(balance.kcal, -1200);
  assert.equal(balance.goal, 'cut');
  assert.equal(slides.find((s) => s.id === 'photos').count, 2);
  assert.equal(slides.find((s) => s.id === 'coach').top[0].id, 'protein');
  const bare = buildWrappedSlides({ summary: { ...summary, trackedCalorieDays: 0 }, workouts: [], meals: [], proteinGoal: null, streak: 0 });
  assert.deepEqual(bare.map((s) => s.id), ['intro', 'final']);
});

import { weeklyMood, moodScore } from '../lib/dailyMood.ts';

test('weekly mood averages the check-ins and finds the strongest and weakest areas', () => {
  const log = [
    { date: '2026-12-10', stress: 1, energy: 3, feeling: 3, day: 3 },
    { date: '2026-12-12', stress: 3, energy: 3, feeling: 2, day: 2 },
    { date: '2026-12-01', stress: 3, energy: 1, feeling: 1, day: 1 },
  ];
  assert.equal(moodScore(log[0]), 3);
  const mood = weeklyMood(log, '2026-12-10', '2026-12-16');
  assert.equal(mood.days, 2);
  assert.equal(mood.best, 'energy');
  assert.equal(mood.weakest, 'stress');
  assert.ok(Math.abs(mood.avg - 2.5) < 1e-9);
  assert.equal(weeklyMood([], '2026-12-10', '2026-12-16'), null);
  const slides = buildWrappedSlides({ summary: { weightChangeKg: null, currentWeightKg: null, weightOutcome: 'missing', completedWorkouts: 0, workoutMinutes: 0, totalSets: 0, totalExercises: 0, workoutCalories: 0, dumbbellWeightKg: null, dumbbellWeightIncreaseKg: null, dumbbellProgress: [], trackedCalorieDays: 0, onTargetCalorieDays: 0, calorieConsistency: null, weekStart: '2026-12-10', weekEnd: '2026-12-16' }, workouts: [], meals: [], proteinGoal: null, streak: 0, moodLog: log });
  const slide = slides.find((s) => s.id === 'mood');
  assert.equal(slide.week.length, 7);
  assert.equal(slide.week[2] !== null, true);
});
