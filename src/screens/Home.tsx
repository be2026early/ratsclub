import React, { useState } from 'react';
import type { AppData, Day, MealType, FoodEntry } from '../lib/types';
import type { Plan } from '../lib/calc';
import { keyOf, weekOf, DOW } from '../lib/dates';
import { emptyDay, totals, activities, streaks } from '../lib/progress';
import { Ring, Sheet, Field, Chips } from '../ui';
import mark from '../../assets/mark.webp';

type Update = (fn: (d: AppData) => AppData) => void;
const MEALS: MealType[] = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];
/* Default training days by weekly frequency (0 = Sunday) */
const SCHEDULE: Record<number, number[]> = { 1: [0], 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4], 6: [0, 1, 2, 3, 4, 6] };
const ROTATION: Record<string, string[]> = { 'Full body': ['Full body'], 'Upper / Lower': ['Upper body', 'Lower body'], 'Push / Pull / Legs': ['Push', 'Pull', 'Legs'] };

export function Home({ data, plan, today, update }: { data: AppData; plan: Plan; today: Date; update: Update }) {
  const p = data.profile!, key = keyOf(today), day = data.days[key] ?? emptyDay(), t = totals(day);
  const [sheet, setSheet] = useState<'' | 'food' | 'weight'>('');
  const patch = (fn: (d: Day) => Day) => update(a => ({ ...a, days: { ...a.days, [key]: fn(a.days[key] ?? emptyDay()) } }));
  const s = streaks(data.days, today, plan.protein, plan.waterMl);
  const acts = activities(day, plan.protein, plan.waterMl);
  const todayDone = acts.some(a => a.done);
  const week = weekOf(today);
  const sched = SCHEDULE[p.daysPerWeek], slot = sched.indexOf(today.getDay()), rot = ROTATION[plan.split];
  const session = slot >= 0 ? rot[slot % rot.length] : null;
  const doneThisWeek = week.filter(d => data.days[keyOf(d)]?.workoutDone).length;
  const peak = 1.12 * Math.max(plan.calories, ...week.map(d => totals(data.days[keyOf(d)]).calories));
  const left = plan.calories - Math.round(t.calories);

  return <>
    <header className="row hello">
      <div><p className="fine">{today.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p><h1>Hi, {p.name}</h1></div>
      <img src={mark} alt="" />
    </header>

    <section className="card streak" aria-label="Streak">
      <div className="row">
        <div className="flame-wrap">
          <svg key={String(todayDone)} className={'flame' + (todayDone ? ' lit' : '')} viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2c1 4-2 5-2 8 0 1 1 2 2 1.500 1-.6 1-2 .8-3 3 2 5.200 4.800 5.200 8a7 7 0 0 1-14 0c0-3 1.500-5 3-6.500 0 2 1 3 2 3C9 8 9.500 4 13 2z" /></svg>
          <div><b className="big">{s.current}</b> day streak<p className="fine">Longest: {s.longest}</p></div>
        </div>
      </div>
      <p>{todayDone ? 'Today counts. Your streak is safe.'
        : s.current ? 'Do any one activity today to extend your streak.'
        : s.longest ? 'A fresh start is ready when you are. One activity begins a new streak.'
        : 'Do any one activity below to start your streak.'}</p>
      <ul className="acts">{acts.map(a => <li key={a.label} className={a.done ? 'done' : ''}>{a.done ? '✓' : '○'} {a.label}</li>)}</ul>
    </section>

    <section className="card">
      <h2>Today's fuel</h2>
      <div className="fuel">
        <Ring value={t.calories} max={plan.calories} label={`${Math.round(t.calories)} of ${plan.calories} calories`}>
          <b className="big">{Math.abs(left)}</b><span>kcal {left >= 0 ? 'left' : 'over'}</span><span className="fine">{Math.round(t.calories)} of {plan.calories}</span>
        </Ring>
        <div className="macros">
          {([['Protein', t.protein, plan.protein, 'var(--p)'], ['Carbs', t.carbs, plan.carbs, 'var(--c)'], ['Fat', t.fat, plan.fat, 'var(--f)']] as const).map(([name, v, max, col]) =>
            <Ring key={name} value={v} max={max} size={82} stroke={7} color={col} label={`${name} ${Math.round(v)} of ${max} grams`}>
              <b>{Math.round(v)}g</b><span className="fine">{name}<br />of {max}</span>
            </Ring>)}
        </div>
      </div>
      <button className="primary" onClick={() => setSheet('food')}>Log food</button>
      {day.food.length === 0 ? <p className="fine">Nothing logged yet today.</p> :
        <ul className="list">{day.food.map(f => <li key={f.id} className="row">
          <div><b>{f.name}</b><p className="fine">{f.meal}: {f.calories} kcal, P {f.protein} / C {f.carbs} / F {f.fat}</p></div>
          <button className="ghost" aria-label={`Remove ${f.name}`} onClick={() => patch(d => ({ ...d, food: d.food.filter(x => x.id !== f.id) }))}>Remove</button>
        </li>)}</ul>}
    </section>

    <section className="card">
      <div className="row"><h2>Water</h2><span>{(day.waterMl / 1000).toFixed(2)} of {plan.waterMl / 1000} L</span></div>
      <div className="bar" role="progressbar" aria-label="Water" aria-valuenow={day.waterMl} aria-valuemax={plan.waterMl}><i style={{ width: Math.min(100, day.waterMl / plan.waterMl * 100) + '%' }} /></div>
      <div className="btns">
        <button onClick={() => patch(d => ({ ...d, waterMl: Math.min(10000, d.waterMl + 250) }))}>+250 ml</button>
        <button onClick={() => patch(d => ({ ...d, waterMl: Math.min(10000, d.waterMl + 500) }))}>+500 ml</button>
        <button disabled={!day.waterMl} onClick={() => patch(d => ({ ...d, waterMl: Math.max(0, d.waterMl - 250) }))}>−250 ml</button>
      </div>
    </section>

    <section className="card">
      <h2>Today's workout</h2>
      <p><b>{session ?? 'Rest day'}</b></p>
      <p className="fine">{session ? `From your ${plan.split} split.` : 'Recovery is part of the plan. You can still record a session if you train.'}</p>
      <button className={day.workoutDone ? '' : 'primary'} aria-pressed={day.workoutDone} onClick={() => patch(d => ({ ...d, workoutDone: !d.workoutDone }))}>
        {day.workoutDone ? 'Workout done ✓ (tap to undo)' : 'Mark workout done'}</button>
    </section>

    <section className="card">
      <div className="row"><h2>Weight</h2><button onClick={() => setSheet('weight')}>Log weight</button></div>
      <div className="grid3 stats">
        <div><b>{p.weightKg}</b><span>Current kg</span></div><div><b>{p.targetKg}</b><span>Target kg</span></div>
        <div><b>{Math.abs(Math.round((p.targetKg - p.weightKg) * 10) / 10)}</b><span>kg to go</span></div>
      </div>
    </section>

    <section className="card">
      <div className="row"><h2>This week</h2><span>{doneThisWeek} of {p.daysPerWeek} workouts</span></div>
      <div className="week">{week.map((d, i) => {
        const k = keyOf(d), kcal = Math.round(totals(data.days[k]).calories);
        return <div key={k} className={k === key ? 'now' : ''} aria-label={`${DOW[i]}: ${kcal} kcal${s.active.has(k) ? ', active day' : ''}`}>
          <span className="col"><i style={{ height: kcal / peak * 100 + '%' }} /><u style={{ bottom: plan.calories / peak * 100 + '%' }} /></span>
          <small>{DOW[i]}</small><small>{s.active.has(k) ? '🔥' : '·'}</small></div>;
      })}</div>
      <p className="fine">Bars show calories eaten. The line is your target. A flame marks an active day.</p>
      {day.steps != null && <p>Steps today from Apple Health: <b>{day.steps.toLocaleString()}</b></p>}
    </section>

    {sheet === 'food' && <FoodSheet onClose={() => setSheet('')} onAdd={f => { patch(d => ({ ...d, food: [...d.food, f] })); setSheet(''); }} />}
    {sheet === 'weight' && <WeightSheet start={p.weightKg} onClose={() => setSheet('')} onAdd={kg => {
      update(a => ({ ...a, profile: { ...a.profile!, weightKg: kg }, weights: { ...a.weights, [key]: kg } })); setSheet(''); }} />}
  </>;
}

function FoodSheet({ onClose, onAdd }: { onClose: () => void; onAdd: (f: FoodEntry) => void }) {
  const [v, setV] = useState({ name: '', calories: '', protein: '', carbs: '', fat: '' });
  const [meal, setMeal] = useState<MealType>('Breakfast');
  const [error, setError] = useState('');
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = (s: string) => s.trim() === '' ? 0 : Number(s.replace(',', '.'));
    const m = { calories: num(v.calories), protein: num(v.protein), carbs: num(v.carbs), fat: num(v.fat) };
    if (!v.name.trim()) return setError('Enter a food name.');
    if (v.calories.trim() === '') return setError('Enter the calories.');
    if (!(m.calories >= 0 && m.calories <= 5000)) return setError('Calories must be between 0 and 5000.');
    if (![m.protein, m.carbs, m.fat].every(x => x >= 0 && x <= 500)) return setError('Each macro must be between 0 and 500 g.');
    onAdd({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: v.name.trim(), meal, ...m });
  };
  const f = (k: keyof typeof v, label: string) => <Field id={'food-' + k} label={label} inputMode={k === 'name' ? 'text' : 'decimal'} maxLength={60} value={v[k]} onChange={e => setV({ ...v, [k]: e.target.value })} />;
  return <Sheet title="Log food" onClose={onClose}><form onSubmit={submit} noValidate>
    <Chips label="Meal" options={MEALS.map(m => [m, m])} value={[meal]} onChange={x => setMeal(x[0] as MealType)} />
    {f('name', 'Food name')}{f('calories', 'Calories (kcal)')}
    <div className="grid3">{f('protein', 'Protein, g')}{f('carbs', 'Carbs, g')}{f('fat', 'Fat, g')}</div>
    <p className="fine">Enter the totals for the amount you ate. Empty macro boxes count as 0.</p>
    {error && <p className="error" role="alert">{error}</p>}
    <button className="primary" type="submit">Add to today</button>
  </form></Sheet>;
}

function WeightSheet({ start, onClose, onAdd }: { start: number; onClose: () => void; onAdd: (kg: number) => void }) {
  const [v, setV] = useState(String(start));
  const [error, setError] = useState('');
  return <Sheet title="Log today's weight" onClose={onClose}><form noValidate onSubmit={e => {
    e.preventDefault(); const kg = Number(v.replace(',', '.'));
    kg >= 30 && kg <= 300 ? onAdd(Math.round(kg * 10) / 10) : setError('Weight must be between 30 and 300 kg.');
  }}>
    <Field id="w" label="Weight, kg" inputMode="decimal" value={v} error={error} onChange={e => setV(e.target.value)} />
    <button className="primary" type="submit">Save weight</button>
  </form></Sheet>;
}
