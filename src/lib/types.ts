export type Gender = 'male' | 'female' | 'unspecified';
export type Activity = 'sedentary' | 'light' | 'moderate' | 'very';
export type Experience = 'beginner' | 'intermediate' | 'advanced';
export type Goal = 'bulk' | 'fatloss' | 'maintain' | 'recomp' | 'strength' | 'endurance' | 'general';
export type MealType = 'Breakfast' | 'Lunch' | 'Dinner' | 'Snacks';
export interface Macros { calories: number; protein: number; carbs: number; fat: number }
export interface Profile {
  name: string; age: number; gender: Gender; heightCm: number; weightKg: number; targetKg: number;
  activity: Activity; experience: Experience; goal: Goal;
  workoutPrefs: string[]; diet: string[]; allergies: string; equipment: string[];
  daysPerWeek: number; overrides: Macros | null;
}
export interface FoodEntry extends Macros { id: string; name: string; meal: MealType }
export interface Day { food: FoodEntry[]; waterMl: number; workoutDone: boolean; steps?: number }
export interface AppData {
  version: 1; profile: Profile | null;
  days: Record<string, Day>; weights: Record<string, number>;
}
