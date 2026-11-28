import React, { useEffect, useRef } from 'react';

export function Ring({ value, max, size = 180, stroke = 14, color = 'var(--red)', label, children }:
  { value: number; max: number; size?: number; stroke?: number; color?: string; label: string; children?: React.ReactNode }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r, f = max > 0 ? Math.min(1, value / max) : 0;
  return (
    <div className="ring" style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--track)" strokeWidth={stroke} />
        <circle className="arc" cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - f)} opacity={f ? 1 : 0} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </svg>
      <div className="ring-in">{children}</div>
    </div>
  );
}

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose); close.current = onClose;
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>('input,textarea')?.focus();
    const k = (e: KeyboardEvent) => e.key === 'Escape' && close.current();
    window.addEventListener('keydown', k);
    return () => { window.removeEventListener('keydown', k); before?.focus(); };
  }, []);
  return (
    <div className="scrim" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} ref={ref}>
        <div className="row"><h2>{title}</h2><button className="ghost" onClick={onClose}>Close</button></div>
        {children}
      </div>
    </div>
  );
}

export function Field({ id, label, error, ...p }: { id: string; label: string; error?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="field" htmlFor={id}><span>{label}</span>
      <input id={id} aria-invalid={!!error} {...p} />
      {error && <em role="alert">{error}</em>}
    </label>
  );
}

export function Chips({ label, options, value, onChange, multi }:
  { label: string; options: [string, string][]; value: string[]; onChange: (v: string[]) => void; multi?: boolean }) {
  return (
    <fieldset><legend>{label}</legend><div className="chips">
      {options.map(([id, text]) => {
        const on = value.includes(id);
        return <button type="button" key={id} className="chip" aria-pressed={on}
          onClick={() => onChange(multi ? (on ? value.filter(v => v !== id) : [...value, id]) : [id])}>{text}</button>;
      })}
    </div></fieldset>
  );
}
