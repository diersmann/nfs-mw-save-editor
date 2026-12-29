import React, { useState } from 'react';
import { Minus, Plus } from 'lucide-react';

export const fmt = (n: number) => n.toLocaleString('en-US');
export const money = (n: number) => '$' + fmt(n);
export const plural = (n: number, one: string) => `${fmt(n)} ${one}${n === 1 ? '' : 's'}`;
export const hex = (n: number, pad = 4) => `0x${n.toString(16).toUpperCase().padStart(pad, '0')}`;

/** primary: the one thing to do here. export: leaves the page with a file. link: reads as text. */
export function Button({
  variant = 'plain',
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'plain' | 'primary' | 'export' | 'link' }) {
  return <button type="button" {...props} className={`${variant === 'link' ? 'link' : `btn btn-${variant}`} ${className}`} />;
}

/** The change marker: what a value was in the file that was opened. */
export function Was<T extends number | string>({ from, to, format }: { from: T | undefined; to: T; format?: (v: T) => string }) {
  if (from === undefined || from === to) return null;
  return <span className="was">was {format ? format(from) : typeof from === 'number' ? fmt(from) : from || 'empty'}</span>;
}

/**
 * A figure field: shows grouped digits (10,000,000) at rest, keeps what you type
 * while you edit (commas allowed), and hands back an integer.
 */
export function NumberInput({
  value,
  onChange,
  max,
  className = 'field',
  ...rest
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value' | 'type' | 'max'> & {
  value: number;
  max: number;
  onChange: (n: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const clamp = (n: number) => Math.max(0, Math.min(max, n));
  const strip = (text: string) => text.replace(/[,\s$]/g, '');
  // A button or Undo can change the value under a draft; the value wins.
  const shown = draft !== null && Number(strip(draft)) === value ? draft : fmt(value);
  return (
    <input
      type="text"
      inputMode="numeric"
      autoComplete="off"
      value={shown}
      onBlur={() => setDraft(null)}
      onChange={(e) => {
        const digits = strip(e.target.value);
        if (!/^\d*$/.test(digits)) return;
        const n = Number(digits);
        setDraft(digits && n !== clamp(n) ? fmt(clamp(n)) : e.target.value);
        onChange(clamp(n));
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur();
        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
          e.preventDefault();
          const n = clamp(value + (e.key === 'ArrowUp' ? 1 : -1));
          setDraft(fmt(n));
          onChange(n);
        }
      }}
      {...rest}
      className={className}
    />
  );
}

export function Stepper({ label, value, max, onChange }: {
  label: string;
  value: number;
  max: number;
  onChange: (n: number) => void;
}) {
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button type="button" aria-label={`${label}: one less`} disabled={value <= 0} onClick={() => onChange(value - 1)}>
        <Minus size={16} aria-hidden />
      </button>
      <NumberInput aria-label={label} value={value} max={max} onChange={onChange} className="" />
      <button type="button" aria-label={`${label}: one more`} disabled={value >= max} onClick={() => onChange(value + 1)}>
        <Plus size={16} aria-hidden />
      </button>
    </div>
  );
}

/** One choice from a short row. `fill` also tints everything before it, for levels that build up. */
export function Segments<T extends string | number>({ label, options, value, onChange, fill = false }: {
  label: string;
  options: Array<{ value: T; label: string; title?: string }>;
  value: T;
  onChange: (v: T) => void;
  fill?: boolean;
}) {
  const at = options.findIndex((o) => o.value === value);
  return (
    <div role="radiogroup" aria-label={label} className="segments">
      {options.map((o, i) => (
        <button
          key={String(o.value)}
          type="button"
          role="radio"
          aria-checked={i === at}
          tabIndex={i === Math.max(at, 0) ? 0 : -1}
          title={o.title}
          aria-label={o.title ? `${o.label}, ${o.title}` : undefined}
          className={fill && i > 0 && i < at ? 'filled' : ''}
          onClick={() => onChange(o.value)}
          onKeyDown={(event) => {
            const next = ['ArrowRight', 'ArrowDown'].includes(event.key);
            if (!next && !['ArrowLeft', 'ArrowUp'].includes(event.key)) return;
            event.preventDefault();
            const index = (i + (next ? 1 : -1) + options.length) % options.length;
            event.currentTarget.parentElement?.querySelectorAll('button')[index].focus();
            onChange(options[index].value);
          }}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Notice({ tone, children }: { tone: 'info' | 'error'; children: React.ReactNode }) {
  return <div role={tone === 'error' ? 'alert' : 'status'} className={`notice notice-${tone}`}>{children}</div>;
}
