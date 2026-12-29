import { AlertTriangle } from 'lucide-react';
import { CashField, RepairNotice, SaveWarnings } from '../../../components/profileFields';
import { Delta, FieldRow, PageHead, inputBase, selectBase } from '../../../components/ui';
import { useEditor } from '../../../state/EditorContext';
import { stageLabel } from '../changes';
import { NAME_MAX_LENGTH, STAGE_MAX } from '../layout';
import type { U2Profile } from '../types';

export function ProfileView() {
  const { profile, initialProfile, updateProfile } = useEditor<U2Profile>();
  if (!profile) return null;

  const renamed = profile.name !== initialProfile?.name;
  // A longer name from another tool stays editable.
  const maxLength = Math.max(NAME_MAX_LENGTH, initialProfile?.name.length ?? 0);
  const stages = Array.from({ length: STAGE_MAX + 1 }, (_, i) => i);
  if (!stages.includes(profile.stage)) stages.push(profile.stage);

  return (
    <div>
      <PageHead title="Profile" />
      <SaveWarnings />
      <section aria-label="Driver, cash and career" className="max-w-3xl">
        <FieldRow
          label="Driver name"
          htmlFor="name-input"
          delta={<Delta mode="was" from={initialProfile?.name} to={profile.name} />}
          note={
            renamed && (
              <span className="inline-flex items-start gap-1.5 text-ink">
                <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" aria-hidden />
                {profile.name.trim()
                  ? 'Rename the save folder and file to match.'
                  : 'The name can’t be empty. Export keeps the old one.'}
              </span>
            )
          }
        >
          <input
            id="name-input"
            type="text"
            value={profile.name}
            maxLength={maxLength}
            onChange={(e) => {
              const name = e.target.value.replace(/[^\x20-\x7e]/g, '').slice(0, maxLength);
              updateProfile((p) => ({ ...p, name }));
            }}
            spellCheck={false}
            autoComplete="off"
            className={`${inputBase} w-64 tnum`}
          />
          <span className="tnum text-xs text-mute">
            {profile.name.length}/{maxLength}
          </span>
        </FieldRow>

        <CashField
          value={profile.cash}
          original={initialProfile?.cash}
          onChange={(cash) => updateProfile((p) => ({ ...p, cash }))}
        />

        <FieldRow
          label="Career stage"
          htmlFor="stage-input"
          delta={
            <Delta
              mode="was"
              from={initialProfile && stageLabel(initialProfile.stage)}
              to={stageLabel(profile.stage)}
            />
          }
          note={<span className="text-mute">Races from earlier stages aren’t marked as won.</span>}
        >
          <select
            id="stage-input"
            value={profile.stage}
            onChange={(e) => {
              const stage = Number(e.target.value);
              updateProfile((p) => ({ ...p, stage }));
            }}
            className={`${selectBase} w-48`}
          >
            {stages.map((stage) => (
              <option key={stage} value={stage}>
                {stageLabel(stage)}
              </option>
            ))}
          </select>
        </FieldRow>
      </section>
      <RepairNotice />
    </div>
  );
}
