import type { Day, Macros } from './types';
import { keyOf, addDays } from './dates';

export const emptyDay = (): Day => ({ food: [], waterMl: 0, workoutDone: false });
export const totals = (d?: Day): Macros => (d?.food ?? []).reduce(
  (a, f) => ({ calories: a.calories + f.calories, protein: a.protein + f.protein, carbs: a.carbs + f.carbs, fat: a.fat + f.fat }),
  { calories: 0, protein: 0, carbs: 0, fat: 0 });

export const activities = (d: Day | undefined, proteinTarget: number, waterTarget: number) => [
  { label: 'Log a meal', done: !!d?.food.length },
  { label: 'Reach protein target', done: totals(d).protein >= proteinTarget && proteinTarget > 0 },
  { label: 'Finish a workout', done: !!d?.workoutDone },
  { label: 'Meet water goal', done: (d?.waterMl ?? 0) >= waterTarget },
];

export function streaks(days: Record<string, Day>, today: Date, protein: number, water: number) {
  const active = new Set(Object.keys(days).filter(k => activities(days[k], protein, water).some(a => a.done)));
  /* An unfinished today does not break the streak */
  let cursor = active.has(keyOf(today)) ? today : addDays(today, -1);
  let current = 0;
  while (active.has(keyOf(cursor))) { current++; cursor = addDays(cursor, -1); }
  let longest = 0, run = 0, prev = '';
  for (const k of [...active].sort()) {
    const [y, m, d] = k.split('-').map(Number);
    run = prev === keyOf(addDays(new Date(y, m - 1, d, 12), -1)) ? run + 1 : 1;
    longest = Math.max(longest, run); prev = k;
  }
  return { current, longest, active };
}
