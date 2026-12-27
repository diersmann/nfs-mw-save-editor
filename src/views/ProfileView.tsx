import { AlertTriangle, Wrench } from 'lucide-react';
import { ALIAS_CLASSIC_MAX, ALIAS_MAX_LENGTH } from '../core/constants';
import { useEditor } from '../state/EditorContext';
import { Button, Delta, FieldRow, Notice, NumberInput, PageHead, Preset, inputBase } from '../components/ui';

const CASH_MAX = 999_999_999;
const CASH_PRESETS = [
  { label: '+100,000', mode: 'add' as const, amount: 100_000 },
  { label: '+1,000,000', mode: 'add' as const, amount: 1_000_000 },
  { label: '10,000,000', mode: 'set' as const, amount: 10_000_000 },
  { label: '99,999,999', mode: 'set' as const, amount: 99_999_999 },
];

export function ProfileView() {
  const { profile, initialProfile, warnings, updateProfile, exportSave, setActiveTab } = useEditor();
  if (!profile) return null;

  const activeCar = profile.cars.find(car => car.handle === profile.activeCarHandle);
  const aliasExceedsClassic = profile.alias.length > ALIAS_CLASSIC_MAX;

  const setAlias = (value: string) => {
    const clean = value.replace(/[^\x20-\x7e]/g, '').slice(0, ALIAS_MAX_LENGTH);
    updateProfile((p) => ({ ...p, alias: clean }));
  };

  const setCash = (value: number) => {
    const clamped = Math.max(0, Math.min(CASH_MAX, Number.isFinite(value) ? Math.floor(value) : 0));
    updateProfile((p) => ({ ...p, cash: clamped }));
  };

  return (
    <div>
      <PageHead
        title="Profile"
      />

      {warnings.length > 0 && (
        <div className="mb-6">
          <Notice tone="warn" icon={<AlertTriangle className="w-4 h-4 text-ink" aria-hidden />}>
            {warnings.map((w, i) => (
              <p key={i}>{w}</p>
            ))}
          </Notice>
        </div>
      )}

      <div className="grid gap-8 xl:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)] xl:gap-16">
      <section aria-labelledby="identity-h">
        <h2 id="identity-h" className="sr-only">
          Alias and cash
        </h2>
        <FieldRow
          label="Alias"
          htmlFor="alias-input"
          delta={<Delta mode="was" from={initialProfile?.alias} to={profile.alias} />}
          note={
            aliasExceedsClassic && profile.alias !== initialProfile?.alias ? (
              <span className="inline-flex items-start gap-1.5 text-ink">
                <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" aria-hidden />
                Over the in-game limit of {ALIAS_CLASSIC_MAX}. Rename the save folder and file to match.
              </span>
            ) : undefined
          }
        >
          <input
            id="alias-input"
            type="text"
            value={profile.alias}
            maxLength={ALIAS_MAX_LENGTH}
            onChange={(e) => setAlias(e.target.value)}
            placeholder="ROCKPORT"
            spellCheck={false}
            autoComplete="off"
            className={`${inputBase} w-64 tnum`}
          />
          <span className="tnum text-xs text-mute">
            {profile.alias.length}/{ALIAS_MAX_LENGTH}
          </span>
        </FieldRow>

        <FieldRow
          label="Cash"
          htmlFor="cash-input"
          delta={<Delta mode="both" from={initialProfile?.cash} to={profile.cash} />}
          note={
            <div className="flex flex-wrap gap-1.5">
            {CASH_PRESETS.map((p) => (
              <Preset
                key={p.label}
                onClick={() => setCash(p.mode === 'add' ? profile.cash + p.amount : p.amount)}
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
            <NumberInput
              id="cash-input"
              value={profile.cash}
              max={CASH_MAX}
              onChange={setCash}
              className="w-48 pl-6"
            />
          </div>
        </FieldRow>
      </section>
      {activeCar && (
        <aside className="py-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-mute">Active car</h2>
            <button type="button" className="flex items-center gap-1 text-sm font-semibold text-ink underline" onClick={() => setActiveTab('garage')}>
              Open garage
            </button>
          </div>
          <p className="mt-3 text-xl font-semibold">{activeCar.displayName}</p>
          {activeCar.pursuit && (
            <dl className="mt-5 flex flex-wrap gap-6 text-sm">
              <div><dt className="text-mute">Bounty</dt><dd className="mt-1 tnum">{activeCar.pursuit.bounty.toLocaleString('en-US')}</dd></div>
              <div><dt className="text-mute">Heat</dt><dd className="mt-1 tnum">{activeCar.pursuit.heat.toFixed(1)}</dd></div>
              <div><dt className="text-mute">Impound strikes</dt><dd className="mt-1 tnum">{activeCar.pursuit.impoundStrikes} / {activeCar.pursuit.maxImpoundStrikes}</dd></div>
            </dl>
          )}
        </aside>
      )}
      </div>

      {!profile.checksum.isValid && (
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
      )}
    </div>
  );
}
