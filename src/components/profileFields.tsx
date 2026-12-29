import { AlertTriangle, Wrench } from 'lucide-react';
import { useEditor } from '../state/EditorContext';
import { Button, Delta, FieldRow, Notice, NumberInput, Preset } from './ui';

const CASH_MAX = 999_999_999;
const CASH_PRESETS = [
  { label: '+100,000', mode: 'add' as const, amount: 100_000 },
  { label: '+1,000,000', mode: 'add' as const, amount: 1_000_000 },
  { label: '10,000,000', mode: 'set' as const, amount: 10_000_000 },
  { label: '99,999,999', mode: 'set' as const, amount: 99_999_999 },
];

export function CashField({
  value,
  original,
  onChange,
}: {
  value: number;
  original: number | undefined;
  onChange: (cash: number) => void;
}) {
  const setCash = (n: number) => onChange(Math.max(0, Math.min(CASH_MAX, Number.isFinite(n) ? Math.floor(n) : 0)));
  return (
    <FieldRow
      label="Cash"
      htmlFor="cash-input"
      delta={<Delta mode="both" from={original} to={value} />}
      note={
        <div className="flex flex-wrap gap-1.5">
          {CASH_PRESETS.map((p) => (
            <Preset
              key={p.label}
              onClick={() => setCash(p.mode === 'add' ? value + p.amount : p.amount)}
              aria-label={p.mode === 'add' ? `Add ${p.label} cash` : `Set cash to ${p.label}`}
            >
              {p.mode === 'set' ? 'Set ' : ''}{p.label}
            </Preset>
          ))}
        </div>
      }
    >
      <div className="relative">
        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 tnum text-[15px] text-mute" aria-hidden>
          $
        </span>
        <NumberInput id="cash-input" value={value} max={CASH_MAX} onChange={setCash} className="w-48 pl-6" />
      </div>
    </FieldRow>
  );
}

export function SaveWarnings() {
  const { warnings } = useEditor();
  if (warnings.length === 0) return null;
  return (
    <div className="mb-6">
      <Notice tone="warn" icon={<AlertTriangle className="w-4 h-4 text-ink" aria-hidden />}>
        {warnings.map((w, i) => (
          <p key={i}>{w}</p>
        ))}
      </Notice>
    </div>
  );
}

export function RepairNotice() {
  const { profile, exportSave } = useEditor();
  if (!profile || profile.checksum.isValid) return null;
  return (
    <div className="mt-10">
      <Notice tone="warn" icon={<AlertTriangle className="w-4 h-4 text-ink" aria-hidden />}>
        <p className="font-semibold">This file’s checksum is already broken.</p>
        <p>The game will reject it as it is. Exporting writes a correct one.</p>
        <div className="pt-2">
          <Button size="sm" onClick={() => exportSave(true)}>
            <Wrench className="w-3.5 h-3.5" aria-hidden />
            Repair and export
          </Button>
        </div>
      </Notice>
    </div>
  );
}
