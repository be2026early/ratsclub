import React, { useState } from 'react';
import type { Profile } from '../lib/types';
import { validateProfile, calculatePlan } from '../lib/calc';
import { STEPS, StepFields, newDraft, toProfile } from './ProfileForm';
import { PlanCard } from './PlanCard';
import logo from '../../assets/logo.webp';

export function Onboarding({ onDone, onRestore }: { onDone: (p: Profile) => void; onRestore: () => void }) {
  const [step, setStep] = useState(-1);
  const [d, setD] = useState(newDraft);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const go = (s: number) => { setStep(s); setErrors({}); window.scrollTo(0, 0); };

  if (step === -1) return (
    <main className="welcome">
      <div className="badge"><img src={logo} alt="Rats Club" /></div>
      <h1>Welcome to the club</h1>
      <p>Answer a few questions to get your daily calorie, protein and training targets.</p>
      <button className="primary" onClick={() => go(0)}>Get started</button>
      <button className="ghost" onClick={onRestore}>Restore a backup</button>
    </main>
  );
  if (step === STEPS.length) {
    const p = toProfile(d);
    return (
      <main><h1>Your starting plan</h1><PlanCard plan={calculatePlan(p)} days={p.daysPerWeek} />
        <button className="primary" onClick={() => onDone(p)}>Open my dashboard</button>
        <button className="ghost" onClick={() => go(step - 1)}>Back</button>
      </main>
    );
  }
  const next = (e: React.FormEvent) => {
    e.preventDefault();
    const all = validateProfile(toProfile(d));
    const mine = Object.fromEntries(Object.entries(all).filter(([k]) => STEPS[step].fields.includes(k)));
    Object.keys(mine).length ? setErrors(mine) : go(step + 1);
  };
  return (
    <main>
      <div className="dots" aria-label={`Step ${step + 1} of ${STEPS.length}`}>{STEPS.map((_, i) => <i key={i} className={i <= step ? 'on' : ''} />)}</div>
      <h1>{STEPS[step].title}</h1>
      <form onSubmit={next} noValidate>
        <StepFields step={step} d={d} set={p => setD(x => ({ ...x, ...p }))} errors={errors} />
        <button className="primary" type="submit">{step === STEPS.length - 1 ? 'See my plan' : 'Continue'}</button>
        <button className="ghost" type="button" onClick={() => go(step - 1)}>Back</button>
      </form>
    </main>
  );
}
