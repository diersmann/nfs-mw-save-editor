import { AlertTriangle } from 'lucide-react';
import { ALIAS_CLASSIC_MAX, ALIAS_MAX_LENGTH } from '../constants';
import type { SaveProfile } from '../types';
import { useEditor } from '../../../state/EditorContext';
import { CashField, RepairNotice, SaveWarnings } from '../../../components/profileFields';
import { Delta, FieldRow, PageHead, inputBase } from '../../../components/ui';

export function ProfileView() {
  const { profile, initialProfile, updateProfile, setActiveTab } = useEditor<SaveProfile>();
  if (!profile) return null;

  const activeCar = profile.cars.find(car => car.handle === profile.activeCarHandle);
  const aliasExceedsClassic = profile.alias.length > ALIAS_CLASSIC_MAX;

  const setAlias = (value: string) => {
    const clean = value.replace(/[^\x20-\x7e]/g, '').slice(0, ALIAS_MAX_LENGTH);
    updateProfile((p) => ({ ...p, alias: clean }));
  };

  return (
    <div>
      <PageHead
        title="Profile"
      />

      <SaveWarnings />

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

        <CashField
          value={profile.cash}
          original={initialProfile?.cash}
          onChange={(cash) => updateProfile((p) => ({ ...p, cash }))}
        />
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

      <RepairNotice />
    </div>
  );
}
