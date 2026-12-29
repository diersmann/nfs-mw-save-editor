import { BLACKLIST_ROSTER } from '../constants';
import { completeRival, missingFor, setProgress } from '../edits';
import type { SaveProfile } from '../types';
import { useEditor } from '../../../state/EditorContext';
import { PanelHead } from '../../../components/SidePanel';
import { Button, Stepper, Was } from '../../../components/ui';

/** Race wins and milestones for all fifteen rivals. */
export function RivalsPanel() {
  const { profile, initialProfile, updateProfile } = useEditor<SaveProfile>();
  if (!profile?.progress) return null;

  const isShort = (rank: number) => {
    const { wins, milestones } = missingFor(profile, rank);
    return wins + milestones > 0;
  };
  const ranks = BLACKLIST_ROSTER.map((r) => r.rank);
  const beaten = ranks.filter((r) => r > profile.currentBlacklistRank);
  const complete = (list: number[]) => updateProfile((p: SaveProfile) => list.reduce(completeRival, p));

  return (
    <>
      <PanelHead title="Race wins and milestones">
        <span>Speed traps count as milestones, as they do in the game.</span>
      </PanelHead>
      <section>
        <div className="actions">
          <Button disabled={!beaten.some(isShort)} onClick={() => complete(beaten)}>Complete beaten rivals</Button>
          <Button disabled={!ranks.some(isShort)} onClick={() => complete(ranks)}>Complete all 15</Button>
        </div>
        <ul className="rivals">
          {BLACKLIST_ROSTER.map((rival) => {
            const { rank, alias } = rival;
            const now = profile.progress![rank - 1];
            const was = initialProfile?.progress?.[rank - 1];
            return (
              <li key={rank} aria-current={rank === profile.currentBlacklistRank || undefined}>
                <span className="rival-name"><b>{rank}</b> {alias}</span>
                {([['wins', 'race wins', rival.racesRequired, now.winsTotal], ['milestones', 'milestones', rival.milestonesRequired, now.milestonesTotal]] as const)
                  .map(([key, label, need, max]) => (
                    <div key={key}>
                      <Stepper label={`${alias} ${label}`} value={now[key]} max={max} onChange={(n) => updateProfile((p) => setProgress(p, rank, { [key]: n }), `${rank}:${key}`)} />
                      <small className={now[key] < need ? 'short' : ''}>needs {need} {key}</small>
                      <Was from={was?.[key]} to={now[key]} />
                    </div>
                  ))}
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
