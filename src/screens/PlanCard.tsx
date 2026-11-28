import React from 'react';
import type { Plan } from '../lib/calc';

export function PlanCard({ plan, days }: { plan: Plan; days: number }) {
  const a = plan.adjustment;
  const rows: [string, string][] = [
    ['Daily calories', `${plan.calories} kcal`], ['Protein', `${plan.protein} g`], ['Carbs', `${plan.carbs} g`], ['Fat', `${plan.fat} g`],
    ['Estimated maintenance', `${plan.maintenance} kcal`],
    [a < 0 ? 'Calorie deficit' : a > 0 ? 'Calorie surplus' : 'Surplus or deficit', a === 0 ? 'None' : `${Math.abs(a)} kcal`],
    ['Water goal', `${plan.waterMl / 1000} L`], ['Recommended training', `${plan.recommendedDays} days a week`],
    ['Split for your ' + days + (days === 1 ? ' day' : ' days'), plan.split],
  ];
  return (
    <section className="card">
      <dl>{rows.map(([k, v]) => <div className="row" key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      {plan.notes.map(t => <p className="note" key={t}>{t}</p>)}
      <p className="fine">These are estimates, not medical advice. If you are pregnant or have a health condition or a history of disordered eating, check with a professional first.</p>
    </section>
  );
}
