import { Was } from '../../components/ui';
import { useEditor } from '../../state/EditorContext';
import { stageLabel } from './changes';
import { STAGE_MAX } from './layout';
import type { U2Profile } from './types';

/** The career, last stage at the top. Pressing one moves you there. */
export function Stages() {
  const { profile, initialProfile, updateProfile } = useEditor<U2Profile>();
  if (!profile) return null;
  const current = profile.stage;
  const stages = Array.from({ length: STAGE_MAX + 1 }, (_, i) => STAGE_MAX - i);
  if (!stages.includes(current)) stages.unshift(current);

  return (
    <nav className="wall stages" aria-label="Career: choose your stage">
      <p className="wall-head" aria-hidden><span>Career</span></p>
      <ol>
        {stages.map((stage) => {
          if (stage === current) {
            return (
              <li key={stage} className="rung current" aria-current="true">
                {stage > 0 && stage < STAGE_MAX && <span className="rank" aria-hidden>{stage}</span>}
                <div>
                  <strong>{stageLabel(stage)}</strong>
                  <p>Your career is here</p>
                  <Was from={initialProfile?.stage} to={stage} format={stageLabel} />
                </div>
              </li>
            );
          }
          const go = stage < current ? 'Go back here' : 'Skip to here';
          return (
            <li key={stage} className={stage < current ? 'beaten' : ''}>
              <button type="button" className="rung" aria-label={`${stageLabel(stage)}. ${go}`}
                onClick={() => updateProfile((p) => ({ ...p, stage }))}>
                <span>{stageLabel(stage)}</span>
                <span className="go">{go}</span>
              </button>
            </li>
          );
        })}
      </ol>
      <p className="wall-note">Only the stage changes. Races, sponsors and magazine covers stay as they were.</p>
    </nav>
  );
}
