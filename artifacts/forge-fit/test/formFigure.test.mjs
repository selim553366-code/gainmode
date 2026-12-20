import test from 'node:test';
import assert from 'node:assert/strict';
import { buildFigure, renderFigure, phaseAt } from '../lib/formFigure.ts';
import { FORM_SPECS, FORM_KEYS } from '../lib/formSpecs.ts';
import { formCuesFor, FORM_PATTERNS } from '../lib/formCopy.ts';
import { matchExercise } from '../lib/formMatch.ts';

test('every exercise has a drawn form', () => {
  assert.equal(FORM_KEYS.length, 95);
});

test('every spec builds finite frames at both poses and mid-way', () => {
  for (const [key, spec] of Object.entries(FORM_SPECS)) {
    const b = buildFigure(spec);
    for (const u of [0, 0.5, 1]) {
      for (const p of renderFigure(b, u, 2)) {
        const nums = p.t === 'line' ? [p.x1, p.y1, p.x2, p.y2] : p.t === 'circle' ? [p.cx, p.cy, p.r] : [p.cx, p.cy, p.rot];
        assert.ok(nums.every(Number.isFinite), `${key} @${u}`);
      }
    }
    assert.ok(b.view.w > 50 && b.view.h > 50, key);
  }
});

test('every pattern has text in all five languages', () => {
  const used = new Set(Object.values(FORM_SPECS).map((s) => s.pattern));
  for (const pattern of used) {
    for (const lang of ['tr', 'en', 'de', 'fr', 'es']) {
      const cues = formCuesFor(pattern, lang);
      assert.equal(cues.length, 3);
      assert.ok(cues.every((c) => c.length > 8), `${pattern}/${lang}`);
    }
    assert.ok(FORM_PATTERNS.includes(pattern) || ['front', 'lateral'].includes(pattern), `no copy for ${pattern}`);
  }
});

test('animation clock cycles through the three steps', () => {
  const steps = new Set();
  for (let t = 0; t < 4; t += 0.05) steps.add(phaseAt(t).step);
  assert.deepEqual([...steps].sort(), [1, 2, 3]);
});

test('chat names are matched, the longest name wins', () => {
  const names = [['exerciseSquat', ['Squat', 'Sentadilla']], ['exerciseGobletSquat', ['Goblet squat']], ['exerciseDumbbellCurl', ['Dumbbell curl']]];
  assert.equal(matchExercise('goblet squat nasıl yapılır?', names), 'exerciseGobletSquat');
  assert.equal(matchExercise('Squat formu nedir', names), 'exerciseSquat');
  assert.equal(matchExercise('bugün ne yesem', names), null);
});
