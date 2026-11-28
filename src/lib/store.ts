import type { AppData } from './types';
import { validateProfile } from './calc';

export const blank = (): AppData => ({ version: 1, profile: null, days: {}, weights: {} });

const open = () => new Promise<IDBDatabase>((res, rej) => {
  const r = indexedDB.open('rats-club', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('app');
  r.onsuccess = () => res(r.result);
  r.onerror = () => rej(r.error);
});

export async function load(): Promise<AppData> {
  const db = await open();
  return new Promise((res, rej) => {
    const r = db.transaction('app').objectStore('app').get('data');
    r.onsuccess = () => res(r.result ?? blank());
    r.onerror = () => rej(r.error);
  });
}

export async function save(data: AppData): Promise<void> {
  const db = await open();
  return new Promise((res, rej) => {
    const t = db.transaction('app', 'readwrite');
    t.objectStore('app').put(data, 'data');
    t.oncomplete = () => res();
    t.onerror = t.onabort = () => rej(t.error);
  });
}

export function parseBackup(text: string): AppData {
  const bad = new Error('This is not a complete Rats Club backup. Copy the whole backup text and try again.');
  let d: any;
  try { d = JSON.parse(text); } catch { throw bad; }
  const obj = (v: any) => !!v && typeof v === 'object' && !Array.isArray(v);
  const num = (v: any) => Number.isFinite(v) && v >= 0;
  if (!obj(d) || d.version !== 1 || !obj(d.days) || !obj(d.weights)) throw bad;
  if (!Object.values(d.weights).every(num)) throw bad;
  if (!Object.values(d.days).every((x: any) => obj(x) && num(x.waterMl) && Array.isArray(x.food) &&
    x.food.every((f: any) => obj(f) && typeof f.name === 'string' && ['calories', 'protein', 'carbs', 'fat'].every(k => num(f[k]))))) throw bad;
  if (d.profile !== null) {
    const p = d.profile;
    if (!obj(p) || typeof p.name !== 'string' || !['workoutPrefs', 'diet', 'equipment'].every(k => Array.isArray(p[k])) ||
      Object.keys(validateProfile(p)).some(k => k !== 'targetKg')) throw bad;
  }
  return d as AppData;
}
