import React from 'react';
import type { Profile } from '../lib/types';
import { Field, Chips } from '../ui';

export type Draft = Omit<Profile, 'age' | 'heightCm' | 'weightKg' | 'targetKg'> & { age: string; heightCm: string; weightKg: string; targetKg: string };
export const newDraft = (): Draft => ({
  name: '', age: '', gender: 'unspecified', heightCm: '', weightKg: '', targetKg: '', activity: 'light', experience: 'beginner',
  goal: 'general', workoutPrefs: [], diet: [], allergies: '', equipment: [], daysPerWeek: 3, overrides: null,
});
export const toDraft = (p: Profile): Draft => ({ ...p, age: String(p.age), heightCm: String(p.heightCm), weightKg: String(p.weightKg), targetKg: String(p.targetKg) });
const n = (s: string) => s.trim() === '' ? NaN : Number(s.replace(',', '.'));
export const toProfile = (d: Draft): Profile => ({ ...d, name: d.name.trim(), age: n(d.age), heightCm: n(d.heightCm), weightKg: n(d.weightKg), targetKg: n(d.targetKg) });

export const GOALS: [string, string][] = [['bulk', 'Build muscle / Bulk'], ['fatloss', 'Lose fat'], ['maintain', 'Maintain weight'],
  ['recomp', 'Body recomposition'], ['strength', 'Improve strength'], ['endurance', 'Improve endurance'], ['general', 'General fitness']];

export const STEPS = [
  { title: 'About you', fields: ['name', 'age'] },
  { title: 'Your goal and body', fields: ['heightCm', 'weightKg', 'targetKg'] },
  { title: 'Your training', fields: ['daysPerWeek'] },
  { title: 'Your food', fields: [] as string[] },
];

export function StepFields({ step, d, set, errors }: { step: number; d: Draft; set: (p: Partial<Draft>) => void; errors: Record<string, string> }) {
  const text = (k: 'name' | 'age' | 'heightCm' | 'weightKg' | 'targetKg', label: string, mode: 'text' | 'numeric' | 'decimal' = 'decimal') =>
    <Field id={k} label={label} inputMode={mode} value={d[k]} error={errors[k]} maxLength={30} onChange={e => set({ [k]: e.target.value })} />;
  const one = (k: 'gender' | 'activity' | 'experience' | 'goal', label: string, options: [string, string][]) =>
    <Chips label={label} options={options} value={[d[k]]} onChange={v => set({ [k]: v[0] } as Partial<Draft>)} />;
  const many = (k: 'workoutPrefs' | 'diet' | 'equipment', label: string, items: string[]) =>
    <Chips multi label={label} options={items.map(i => [i, i])} value={d[k]} onChange={v => set({ [k]: v })} />;

  if (step === 0) return <>
    {text('name', 'Name or nickname', 'text')}{text('age', 'Age', 'numeric')}
    {one('gender', 'Gender (used in the calorie formula)', [['male', 'Male'], ['female', 'Female'], ['unspecified', 'Prefer not to say']])}
  </>;
  if (step === 1) return <>
    {one('goal', 'Primary goal', GOALS)}
    <div className="grid3">{text('heightCm', 'Height, cm')}{text('weightKg', 'Weight, kg')}{text('targetKg', 'Target, kg')}</div>
  </>;
  if (step === 2) return <>
    {one('activity', 'Overall activity level, including training', [['sedentary', 'Mostly sitting'], ['light', 'Lightly active'], ['moderate', 'Active'], ['very', 'Very active']])}
    {one('experience', 'Fitness experience', [['beginner', 'Beginner'], ['intermediate', 'Intermediate'], ['advanced', 'Advanced']])}
    {many('workoutPrefs', 'Workouts you enjoy', ['Weights', 'Bodyweight', 'Cardio', 'HIIT', 'Sports', 'Mobility'])}
    {many('equipment', 'Equipment you can use', ['Full gym', 'Barbell', 'Dumbbells', 'Machines', 'Pull-up bar', 'Bands', 'No equipment'])}
    <Chips label="Workout days per week" options={[1, 2, 3, 4, 5, 6].map(i => [String(i), String(i)])} value={[String(d.daysPerWeek)]} onChange={v => set({ daysPerWeek: Number(v[0]) })} />
  </>;
  return <>
    {many('diet', 'Dietary preferences and restrictions', ['Halal', 'Vegetarian', 'Vegan', 'Pescatarian', 'Dairy-free', 'Gluten-free', 'Nut-free', 'Low carb'])}
    <label className="field" htmlFor="allergies"><span>Allergies or foods you avoid (optional)</span>
      <input id="allergies" maxLength={200} value={d.allergies} onChange={e => set({ allergies: e.target.value })} /></label>
  </>;
}
