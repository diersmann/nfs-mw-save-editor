import React, { useState } from 'react';

export const fmt = (n: number) => n.toLocaleString('en-US');
export const hex = (n: number, pad = 4) => `0x${n.toString(16).toUpperCase().padStart(pad, '0')}`;

export const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink';

type ButtonVariant = 'primary' | 'secondary' | 'quiet' | 'danger';
type ButtonSize = 'sm' | 'md';

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'bg-ink text-paper border-ink hover:bg-ink-2 hover:border-ink-2',
  secondary:
    'bg-sheet text-ink border-rule-2 hover:bg-band active:bg-rule',
  quiet:
    'bg-transparent text-ink border-transparent hover:bg-band active:bg-rule',
  danger:
    'bg-sheet text-delta border-rule-2 hover:border-delta hover:bg-delta-wash',
};

const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: 'h-8 px-2.5 text-[13px] gap-1.5',
  md: 'h-9 px-3.5 text-sm gap-2',
};

export function Button({
  variant = 'secondary',
  size = 'md',
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex items-center justify-center whitespace-nowrap border font-semibold transition-colors duration-150 ease-out disabled:opacity-40 disabled:pointer-events-none ${focusRing} ${BUTTON_VARIANTS[variant]} ${BUTTON_SIZES[size]} ${className}`}
    />
  );
}

/**
 * The signature move: a changed figure carries its difference in amber, in the
 * same column rhythm as the figure itself. Numbers show a signed delta;
 * anything else shows what it was.
 */
export function Delta({
  from,
  to,
  format = fmt,
  mode = 'signed',
  className = '',
}: {
  from: number | string | null | undefined;
  to: number | string | null | undefined;
  format?: (n: number) => string;
  mode?: 'signed' | 'was' | 'both';
  className?: string;
}) {
  if (from === undefined || from === null || from === to) return null;
  let text: string;
  if (mode !== 'was' && typeof from === 'number' && typeof to === 'number') {
    const d = to - from;
    text = `${d > 0 ? '+' : '−'}${format(Math.abs(d))}`;
    if (mode === 'both') {
      return (
        <span key={String(to)} className={`delta-in inline-flex items-baseline gap-2.5 tnum text-[13px] whitespace-nowrap ${className}`}>
          <span className="text-delta">{text}</span>
          <span className="text-mute">
            was <span className="line-through decoration-1">{format(from)}</span>
          </span>
        </span>
      );
    }
  } else {
    text = `was ${typeof from === 'number' ? format(from) : from || '(empty)'}`;
  }
  return (
    <span
      key={String(to)}
      className={`delta-in tnum text-[13px] text-delta whitespace-nowrap ${className}`}
    >
      {text}
    </span>
  );
}

export function PageHead({
  title,
  description,
  actions,
}: {
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 pt-8 pb-7">
      <div className="min-w-0">
        <h1 className="text-[28px] leading-[1.1] font-bold tracking-[-0.015em] text-balance">{title}</h1>
        {description && (
          <p className="mt-2 text-[15px] leading-relaxed text-mute max-w-[68ch]">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/** A ruled section heading. */
export function SectionHead({
  title,
  meta,
  actions,
  id,
}: {
  title: string;
  meta?: React.ReactNode;
  actions?: React.ReactNode;
  id?: string;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2 border-b border-rule-2 pb-2.5">
      <div className="flex items-baseline gap-3 min-w-0">
        <h2 id={id} className="text-base font-semibold text-ink">
          {title}
        </h2>
        {meta && <span className="text-[13px] text-mute">{meta}</span>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-1.5">{actions}</div>}
    </div>
  );
}

/** One ruled row of a form sheet: label and byte location, the control, then its delta. */
export function FieldRow({
  label,
  htmlFor,
  meta,
  children,
  delta,
  note,
}: {
  label: string;
  htmlFor?: string;
  meta?: React.ReactNode;
  children: React.ReactNode;
  delta?: React.ReactNode;
  note?: React.ReactNode;
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-[220px_1fr] gap-x-6 gap-y-2 py-4 border-b border-rule">
      <div>
        <label htmlFor={htmlFor} className="block text-[15px] font-semibold">
          {label}
        </label>
        {meta && <div className="mt-0.5 text-xs text-mute">{meta}</div>}
      </div>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {children}
          {delta}
        </div>
        {note && <div className="mt-2 text-[13px] leading-snug">{note}</div>}
      </div>
    </div>
  );
}

export const inputBase = `h-9 bg-sheet border border-rule-2 px-2.5 text-[15px] text-ink placeholder:text-mute hover:border-mute focus:outline-none focus:border-ink focus:ring-1 focus:ring-ink transition-colors duration-150`;

export const selectBase = `${inputBase} pr-8 appearance-none`;

/**
 * A figure field: shows grouped digits (10,000,000) at rest, keeps what you type
 * while you edit (commas allowed), and hands back an integer.
 */
export function NumberInput({
  value,
  onChange,
  min = 0,
  max,
  className = 'w-40',
  ...rest
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value' | 'type'> & {
  value: number;
  onChange: (n: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const clamp = (n: number) => Math.max(min as number, max !== undefined ? Math.min(Number(max), n) : n);
  return (
    <input
      type="text"
      inputMode="numeric"
      autoComplete="off"
      value={draft ?? fmt(value)}
      onBlur={() => setDraft(null)}
      onChange={(e) => {
        const digits = e.target.value.replace(/[,\s$]/g, '');
        if (!/^\d*$/.test(digits)) return;
        setDraft(digits && Number(digits) !== clamp(Number(digits)) ? fmt(clamp(Number(digits))) : e.target.value);
        onChange(clamp(digits === '' ? 0 : Number(digits)));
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
      className={`${inputBase} tnum text-right ${className}`}
    />
  );
}

/** Small chip-style preset ("+$1M") that sits beside a figure. */
export function Preset(props: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...props}
      className={`h-7 px-2 border border-rule-2 bg-sheet tnum text-xs text-ink hover:border-ink transition-colors duration-150 disabled:opacity-40 disabled:pointer-events-none ${focusRing}`}
    />
  );
}

export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  label,
  size = 'md',
}: {
  options: Array<{ value: T; label: string; title?: string }>;
  value: T;
  onChange: (v: T) => void;
  label: string;
  size?: 'sm' | 'md';
}) {
  const selected = options.findIndex((o) => o.value === value);
  return (
    <div role="radiogroup" aria-label={label} className="segments" style={{ gridTemplateColumns: `repeat(${options.length}, 1fr)` }}>
      {selected >= 0 && (
        <span aria-hidden className="segment-indicator" style={{
          width: `calc((100% - 6px) / ${options.length})`,
          transform: `translateX(${selected * 100}%)`,
        }} />
      )}
      {options.map((o, i) => {
        const on = o.value === value;
        return (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on || (selected < 0 && i === 0) ? 0 : -1}
            title={o.title}
            onClick={() => onChange(o.value)}
            onKeyDown={event => {
              const next = ['ArrowRight', 'ArrowDown'].includes(event.key);
              if (!next && !['ArrowLeft', 'ArrowUp'].includes(event.key)) return;
              event.preventDefault();
              const index = (i + (next ? 1 : -1) + options.length) % options.length;
              event.currentTarget.parentElement?.querySelectorAll('button')[index].focus();
              onChange(options[index].value);
            }}
            className={size === 'sm' ? 'text-xs' : 'text-sm'}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function Notice({
  tone,
  children,
  icon,
}: {
  tone: 'warn' | 'error' | 'ok';
  children: React.ReactNode;
  icon?: React.ReactNode;
}) {
  const tones = {
    warn: 'bg-band border-ink text-ink',
    error: 'bg-delta-wash border-delta text-ink',
    ok: 'bg-ok-wash border-ok text-ink',
  };
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm leading-snug ${tones[tone]}`}
    >
      {icon && <span className="mt-0.5 shrink-0">{icon}</span>}
      <div className="min-w-0 space-y-1">{children}</div>
    </div>
  );
}
