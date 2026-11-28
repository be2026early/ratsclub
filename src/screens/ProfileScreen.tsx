import React, { useState } from 'react';
import type { AppData, Macros } from '../lib/types';
import { validateProfile, validateTargets, calculatePlan, type Plan } from '../lib/calc';
import { keyOf } from '../lib/dates';
import { emptyDay } from '../lib/progress';
import { readHealthExport } from '../lib/health';
import { Field, Sheet } from '../ui';
import { STEPS, StepFields, toDraft, toProfile } from './ProfileForm';
import { PlanCard } from './PlanCard';
import { Backup } from './Backup';

export function ProfileScreen({ data, plan, today, update, replace }:
  { data: AppData; plan: Plan; today: Date; update: (fn: (d: AppData) => AppData) => void; replace: (d: AppData) => void }) {
  const p = data.profile!;
  const [sheet, setSheet] = useState<'' | 'edit' | 'targets' | 'backup' | 'erase'>('');
  const [d, setD] = useState(() => toDraft(p));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState('');
  const [health, setHealth] = useState('');
  const [t, setT] = useState<Record<keyof Macros, string>>({ calories: '', protein: '', carbs: '', fat: '' });
  const [tError, setTError] = useState('');

  const saveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const next = toProfile(d), errs = validateProfile(next);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    /* Own targets are cleared when body or goal details change, so safety limits are re-applied */
    const changed = (['age', 'gender', 'heightCm', 'weightKg', 'goal', 'activity'] as const).some(k => next[k] !== p[k]);
    if (changed) next.overrides = null;
    update(a => ({ ...a, profile: next, weights: next.weightKg !== p.weightKg ? { ...a.weights, [keyOf(today)]: next.weightKg } : a.weights }));
    setSheet(''); setMsg(changed && p.overrides ? 'Saved. Your targets were recalculated.' : 'Profile saved.');
  };

  const saveTargets = (e: React.FormEvent) => {
    e.preventDefault();
    const n = (s: string) => s.trim() === '' ? NaN : Number(s);
    const m = { calories: n(t.calories), protein: n(t.protein), carbs: n(t.carbs), fat: n(t.fat) };
    const auto = calculatePlan({ ...p, overrides: null });
    let err = validateTargets(m, p.gender);
    if (!err && p.age < 18) err = 'Custom targets are available from age 18.';
    if (!err && m.calories < auto.maintenance && p.weightKg / (p.heightCm / 100) ** 2 < 18.5) err = 'A target below maintenance is not available at your current weight.';
    if (err) return setTError(err);
    update(a => ({ ...a, profile: { ...a.profile!, overrides: m } })); setSheet(''); setMsg('Your targets are saved.');
  };

  const importHealth = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return;
    try {
      const h = await readHealthExport(file, pct => setHealth(`Reading… ${pct}%`));
      const todayKey = keyOf(today);
      update(a => {
        /* Weights typed into the app win over imported ones for the same day */
        const weights = { ...h.weights, ...a.weights }, days = { ...a.days };
        for (const [k, steps] of Object.entries(h.steps)) days[k] = { ...(days[k] ?? emptyDay()), steps };
        const latest = Object.keys(weights).filter(k => k <= todayKey).sort().pop();
        return { ...a, days, weights, profile: latest ? { ...a.profile!, weightKg: weights[latest] } : a.profile };
      });
      setHealth(`Imported ${Object.keys(h.weights).length} days of weight and ${Object.keys(h.steps).length} days of steps.`);
    } catch (err) { setHealth((err as Error).message); }
  };

  const history = Object.entries(data.weights).sort().reverse().slice(0, 7);
  return <>
    <h1>{p.name}</h1>
    <p className="fine">{p.age} years, {p.heightCm} cm, {p.weightKg} kg, aiming for {p.targetKg} kg</p>
    {msg && <p className="toast" role="status">{msg}</p>}
    <div className="btns">
      <button onClick={() => { setD(toDraft(p)); setErrors({}); setSheet('edit'); }}>Edit my details and goal</button>
      <button onClick={() => { setT({ calories: String(plan.calories), protein: String(plan.protein), carbs: String(plan.carbs), fat: String(plan.fat) }); setTError(''); setSheet('targets'); }}>Edit targets</button>
      {p.overrides && <button onClick={() => { update(a => ({ ...a, profile: { ...a.profile!, overrides: null } })); setMsg('Targets are automatic again.'); }}>Use automatic targets</button>}
    </div>
    <PlanCard plan={plan} days={p.daysPerWeek} />

    {history.length > 0 && <section className="card"><h2>Recent weigh-ins</h2>
      <dl>{history.map(([k, v]) => <div className="row" key={k}><dt>{k}</dt><dd>{v} kg</dd></div>)}</dl></section>}

    <section className="card">
      <h2>Apple Health import</h2>
      <p>This copies your weight and steps into Rats Club. It is a one-time import, not a live sync.</p>
      <ol><li>Open the Health app and tap your profile picture.</li><li>Tap Export All Health Data and save it to Files.</li><li>In Files, tap the zip to unzip it.</li><li>Choose export.xml below.</li></ol>
      <label className="filebtn">Choose export.xml<input id="health-file" type="file" accept=".xml,text/xml" onChange={importHealth} /></label>
      {health && <p role="status">{health}</p>}
    </section>

    <section className="card">
      <h2>Your data</h2>
      <p>Your data is saved in this browser on this device. Keep a backup in case browser data is cleared.</p>
      <div className="btns"><button onClick={() => setSheet('backup')}>Back up or restore</button><button className="danger" onClick={() => setSheet('erase')}>Erase all data</button></div>
    </section>

    {sheet === 'edit' && <Sheet title="Edit profile" onClose={() => setSheet('')}><form onSubmit={saveProfile} noValidate>
      {STEPS.map((s, i) => <div key={s.title}><h3>{s.title}</h3><StepFields step={i} d={d} set={x => setD(v => ({ ...v, ...x }))} errors={errors} /></div>)}
      {Object.keys(errors).length > 0 && <p className="error" role="alert">{Object.values(errors).join(' ')}</p>}
      <button className="primary" type="submit">Save profile</button>
    </form></Sheet>}

    {sheet === 'targets' && <Sheet title="Edit targets" onClose={() => setSheet('')}><form onSubmit={saveTargets} noValidate>
      {(['calories', 'protein', 'carbs', 'fat'] as const).map(k => <Field key={k} id={'t-' + k} label={k === 'calories' ? 'Calories (kcal)' : k[0].toUpperCase() + k.slice(1) + ', g'} inputMode="numeric" value={t[k]} onChange={e => setT({ ...t, [k]: e.target.value })} />)}
      {tError && <p className="error" role="alert">{tError}</p>}
      <button className="primary" type="submit">Save targets</button>
    </form></Sheet>}

    {sheet === 'backup' && <Backup data={data} onClose={() => setSheet('')} onRestore={x => { replace(x); setSheet(''); setMsg('Backup restored.'); }} />}

    {sheet === 'erase' && <Sheet title="Erase all data?" onClose={() => setSheet('')}>
      <p>This deletes your profile and every log on this device. It cannot be undone.</p>
      <div className="btns"><button onClick={() => setSheet('')}>Keep my data</button><button className="danger" onClick={() => replace({ version: 1, profile: null, days: {}, weights: {} })}>Erase everything</button></div>
    </Sheet>}
  </>;
}
