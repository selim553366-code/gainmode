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
