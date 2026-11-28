import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { AppData } from './lib/types';
import { calculatePlan } from './lib/calc';
import { keyOf } from './lib/dates';
import { load, save, blank } from './lib/store';
import { Onboarding } from './screens/Onboarding';
import { Home } from './screens/Home';
import { ProfileScreen } from './screens/ProfileScreen';
import { Backup } from './screens/Backup';

function App() {
  const [data, setData] = useState<AppData | null>(null);
  const [problem, setProblem] = useState('');
  const [tab, setTab] = useState<'home' | 'profile'>('home');
  const [today, setToday] = useState(() => new Date());
  const [restoring, setRestoring] = useState(false);
  const canSave = useRef(true), dirty = useRef(false), queue = useRef(Promise.resolve());

  useEffect(() => {
    load().then(setData).catch(() => {
      canSave.current = false; setData(blank());
      setProblem('This browser is blocking storage. Anything you enter will be lost when you close the page.');
    });
    /* Roll over to the new day if the app stays open past midnight */
    const tick = () => setToday(old => keyOf(new Date()) === keyOf(old) ? old : new Date());
    const id = setInterval(tick, 30000);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', tick); };
  }, []);

  useEffect(() => {
    if (!data || !dirty.current || !canSave.current) return;
    queue.current = queue.current.then(() => save(data)).then(() => setProblem(''),
      () => setProblem('Your last change could not be saved. Free some space, then try again.'));
  }, [data]);

  const update = (fn: (d: AppData) => AppData) => { dirty.current = true; setData(d => fn(d!)); };
  const replace = (d: AppData) => { update(() => d); if (!d.profile) setTab('home'); };

  if (!data) return <main><p>Loading your club…</p></main>;
  const banner = problem && <p className="error banner" role="alert">{problem}</p>;
  if (!data.profile) return <>{banner}
    <Onboarding onRestore={() => setRestoring(true)} onDone={p => update(a => ({ ...a, profile: p, weights: { ...a.weights, [keyOf(new Date())]: p.weightKg } }))} />
    {restoring && <Backup onClose={() => setRestoring(false)} onRestore={d => { replace(d); setRestoring(false); }} />}
  </>;
  const plan = calculatePlan(data.profile);
  return <>
    {banner}
    <main className="app" key={tab}>
      {tab === 'home' ? <Home data={data} plan={plan} today={today} update={update} />
        : <ProfileScreen data={data} plan={plan} today={today} update={update} replace={replace} />}
    </main>
    <nav aria-label="Main">
      {([['home', 'Home', 'M3 11l9-8 9 8v10h-6v-6H9v6H3z'], ['profile', 'Profile', 'M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm-9 10c0-5 4-8 9-8s9 3 9 8z']] as const).map(([id, label, path]) =>
        <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => { setTab(id); window.scrollTo(0, 0); }}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d={path} /></svg>{label}</button>)}
    </nav>
  </>;
}
createRoot(document.getElementById('root')!).render(<App />);
