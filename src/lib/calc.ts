import type { Profile, Goal, Activity, Gender, Macros } from './types';

export const ACTIVITY: Record<Activity, number> = { sedentary: 1.2, light: 1.375, moderate: 1.55, very: 1.725 };
const SEX_OFFSET: Record<Gender, number> = { male: 5, female: -161, unspecified: -78 };
export const FLOOR: Record<Gender, number> = { male: 1500, female: 1200, unspecified: 1350 };
/* pct = change from maintenance, cap = largest change in kcal, protein = g per kg */
const GOAL: Record<Goal, { pct: number; cap: number; protein: number; fatPct: number }> = {
  bulk:      { pct: 0.10,  cap: 400, protein: 1.8, fatPct: 0.25 },
  fatloss:   { pct: -0.20, cap: 600, protein: 2.0, fatPct: 0.27 },
  maintain:  { pct: 0,     cap: 0,   protein: 1.6, fatPct: 0.30 },
  recomp:    { pct: -0.10, cap: 300, protein: 2.0, fatPct: 0.27 },
  strength:  { pct: 0.05,  cap: 200, protein: 1.8, fatPct: 0.28 },
  endurance: { pct: 0,     cap: 0,   protein: 1.6, fatPct: 0.25 },
  general:   { pct: 0,     cap: 0,   protein: 1.6, fatPct: 0.30 },
};

export const bmi = (kg: number, cm: number) => kg / (cm / 100) ** 2;
const round = (n: number, step: number) => Math.round(n / step) * step;

export interface Plan extends Macros {
  bmr: number; maintenance: number; adjustment: number; waterMl: number;
  recommendedDays: number; split: string; notes: string[];
}

export function calculatePlan(p: Profile): Plan {
  const notes: string[] = [];
  const bmr = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + SEX_OFFSET[p.gender];
  const maintenance = round(bmr * ACTIVITY[p.activity], 10);
  const g = GOAL[p.goal];
  let delta = Math.sign(g.pct) * Math.min(Math.abs(maintenance * g.pct), g.cap);
  const minor = p.age < 18;
  if (minor && delta !== 0) {
    delta = 0;
    notes.push('Under 18: no calorie surplus or deficit is set. This estimate uses an adult formula, so check your needs with a doctor or dietitian.');
  }
  if (delta < 0 && bmi(p.weightKg, p.heightCm) < 18.5) {
    delta = 0;
    notes.push('Your weight is below the healthy range for your height, so no deficit is set. Please talk to a doctor before trying to lose weight.');
  }
  let calories = round(maintenance + delta, 10);
  if (calories < FLOOR[p.gender]) {
    calories = FLOOR[p.gender];
    notes.push(`Your target was raised to the app minimum of ${FLOOR[p.gender]} kcal.`);
  }
  /* For higher body weights, base protein on the weight at BMI 27 */
  const refKg = Math.min(p.weightKg, 27 * (p.heightCm / 100) ** 2);
  const protein = Math.round(Math.min(refKg * g.protein, (calories * 0.35) / 4));
  const fat = Math.round(Math.max((calories * g.fatPct) / 9, refKg * 0.6));
  const carbs = Math.max(0, Math.round((calories - protein * 4 - fat * 9) / 4));
  const waterMl = Math.min(4000, Math.max(1500, round(p.weightKg * 35, 250)));

  let recommendedDays = { beginner: 3, intermediate: 4, advanced: 5 }[p.experience];
  if (p.goal === 'endurance') recommendedDays = Math.max(recommendedDays, 4);
  const split = p.daysPerWeek <= 3 ? 'Full body' : p.daysPerWeek === 4 ? 'Upper / Lower' : 'Push / Pull / Legs';

  const auto = { calories, protein, carbs, fat };
  const o = p.overrides;
  const own = o && !validateTargets(o, p.gender) && !minor && !(bmi(p.weightKg, p.heightCm) < 18.5 && o.calories < maintenance) ? o : null;
  if (o && !own) notes.push('Your own targets are outside the safety limits now, so automatic targets are being used.');
  const final = own ?? auto;
  if (own) notes.push('You are using your own targets. Switch back in Profile to recalculate them automatically.');
  return { ...final, bmr: Math.round(bmr), maintenance, adjustment: final.calories - maintenance, waterMl, recommendedDays, split, notes };
}

export function validateProfile(p: Profile): Record<string, string> {
  const e: Record<string, string> = {};
  const range = (k: 'age' | 'heightCm' | 'weightKg' | 'targetKg' | 'daysPerWeek', lo: number, hi: number, label: string) => {
    if (!Number.isFinite(p[k]) || p[k] < lo || p[k] > hi) e[k] = `${label} must be between ${lo} and ${hi}.`;
  };
  if (!p.name.trim()) e.name = 'Enter your name or nickname.';
  range('age', 13, 90, 'Age');
  if (!e.age && !Number.isInteger(p.age)) e.age = 'Age must be a whole number.';
  range('heightCm', 120, 230, 'Height (cm)');
  range('weightKg', 30, 300, 'Weight (kg)');
  range('targetKg', 30, 300, 'Target weight (kg)');
  range('daysPerWeek', 1, 6, 'Workout days');
  if (!e.targetKg && !e.heightCm && p.age >= 18 && bmi(p.targetKg, p.heightCm) < 18.5)
    e.targetKg = `For your height, choose a target of at least ${Math.ceil(18.5 * (p.heightCm / 100) ** 2)} kg.`;
  if (!e.targetKg && !e.weightKg) {
    if (p.goal === 'fatloss' && p.targetKg > p.weightKg) e.targetKg = 'Your goal is fat loss, so the target should not be above your current weight.';
    if (p.goal === 'bulk' && p.targetKg < p.weightKg) e.targetKg = 'Your goal is to bulk, so the target should not be below your current weight.';
  }
  return e;
}

export function validateTargets(m: Macros, gender: Gender): string {
  if ([m.calories, m.protein, m.carbs, m.fat].some(n => !Number.isFinite(n) || n < 0)) return 'Enter a number of 0 or more in every box.';
  if (m.calories < FLOOR[gender]) return `Calories must be at least ${FLOOR[gender]}.`;
  if (m.calories > 6000) return 'Calories must be 6000 or less.';
  const fromMacros = m.protein * 4 + m.carbs * 4 + m.fat * 9;
  if (Math.abs(fromMacros - m.calories) > m.calories * 0.1)
    return `Your macros add up to ${Math.round(fromMacros)} kcal. Bring them within 10% of your calorie target.`;
  return '';
}
