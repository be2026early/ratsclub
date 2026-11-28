import test from 'node:test';
import assert from 'node:assert/strict';
import { calculatePlan, validateProfile, validateTargets } from '../src/lib/calc';
import { streaks } from '../src/lib/progress';
import { createHealthParser } from '../src/lib/health';
import { parseBackup } from '../src/lib/store';
import type { Profile, Goal, Day } from '../src/lib/types';

const base: Profile = { name: 'A', age: 25, gender: 'male', heightCm: 180, weightKg: 80, targetKg: 80, activity: 'moderate', experience: 'beginner', goal: 'maintain', workoutPrefs: [], diet: [], allergies: '', equipment: [], daysPerWeek: 3, overrides: null };

test('Mifflin-St Jeor reference case', () => {
  const p = calculatePlan(base);
  assert.equal(p.bmr, 1805); assert.equal(p.maintenance, 2800); assert.equal(p.calories, 2800); assert.equal(p.protein, 128);
});
test('goals change calories in the right direction', () => {
  assert.equal(calculatePlan({ ...base, goal: 'fatloss', targetKg: 75 }).calories, 2240);
  assert.equal(calculatePlan({ ...base, goal: 'bulk', targetKg: 85 }).calories, 3080);
});
test('macros add up to calories for many profiles', () => {
  for (const goal of ['bulk','fatloss','maintain','recomp','strength','endurance','general'] as Goal[])
    for (const weightKg of [45, 80, 160]) for (const gender of ['male','female','unspecified'] as const) {
      const p = calculatePlan({ ...base, goal, weightKg, gender });
      assert.ok(Math.abs(p.protein * 4 + p.carbs * 4 + p.fat * 9 - p.calories) <= 8, `${goal} ${weightKg} ${gender}`);
    }
});
test('safety limits', () => {
  assert.equal(calculatePlan({ ...base, age: 16, goal: 'fatloss' }).adjustment, 0);
  assert.equal(calculatePlan({ ...base, weightKg: 55, goal: 'fatloss' }).adjustment, 0);
  assert.ok(calculatePlan({ ...base, gender: 'female', heightCm: 150, weightKg: 50, age: 60, activity: 'sedentary', goal: 'fatloss' }).calories >= 1200);
  const low = { calories: 1600, protein: 120, carbs: 160, fat: 53 };
  assert.equal(calculatePlan({ ...base, weightKg: 55, overrides: low }).calories >= 2000, true);
  assert.ok(validateProfile({ ...base, targetKg: 50 }).targetKg);
  assert.ok(validateTargets({ calories: 900, protein: 80, carbs: 80, fat: 29 }, 'male'));
});
test('invalid input is rejected', () => {
  const e = validateProfile({ ...base, name: ' ', age: NaN, heightCm: 20 });
  assert.ok(e.name && e.age && e.heightCm);
});
test('streak: today pending keeps it, a gap resets it, longest crosses months', () => {
  const d: Day = { food: [], waterMl: 0, workoutDone: true };
  const days = { '2026-10-30': d, '2026-10-31': d, '2026-11-01': d, '2026-11-02': d, '2026-11-26': d, '2026-11-27': d };
  const a = streaks(days, new Date(2026, 10, 28, 12), 100, 2000);
  assert.deepEqual([a.current, a.longest], [2, 4]);
  assert.equal(streaks(days, new Date(2026, 10, 29, 12), 100, 2000).current, 0);
});
test('health parser handles split chunks, lb units and two step sources', () => {
  const r = (t: string, src: string, unit: string, v: number) => `<Record type="HKQuantityTypeIdentifier${t}" sourceName="${src}" unit="${unit}" startDate="2026-11-20 08:00:00 +0300" value="${v}"/>\n`;
  const xml = '<HealthData>' + r('BodyMass','Scale','lb',176.37) + r('StepCount','Phone','count',4000) + r('StepCount','Watch','count',3000) + r('StepCount','Watch','count',2000) + r('HeartRate','Watch','bpm',70);
  for (const size of [1, 7, 64, 5000]) {
    const p = createHealthParser();
    for (let i = 0; i < xml.length; i += size) p.push(xml.slice(i, i + size));
    assert.deepEqual(p.result(), { weights: { '2026-11-20': 80 }, steps: { '2026-11-20': 5000 } });
  }
});
test('backup restores even after passing the target; junk is rejected', () => {
  const ok = { version: 1, profile: { ...base, goal: 'bulk', weightKg: 86, targetKg: 85 }, days: {}, weights: {} };
  assert.equal(parseBackup(JSON.stringify(ok)).profile!.weightKg, 86);
  assert.throws(() => parseBackup('{"version":1}')); assert.throws(() => parseBackup('nope'));
});
