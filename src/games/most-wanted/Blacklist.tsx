import { BLACKLIST_ROSTER } from './constants';
import { useEditor } from '../../state/EditorContext';
import type { SaveProfile } from './types';
import { Was } from '../../components/ui';

/** The fifteen, top to bottom. Pressing a name makes them the next rival. */
export function Blacklist() {
  const { profile, initialProfile, updateProfile } = useEditor<SaveProfile>();
  if (!profile) return null;
  const current = profile.currentBlacklistRank;
  const { progress } = profile;

  return (
    <nav className="wall" aria-label="Blacklist: choose who you race next">
      <p className="wall-head" aria-hidden><span>Blacklist</span><span>Wins</span><span>Milestones</span></p>
      <ol>
        {BLACKLIST_ROSTER.map(({ rank, alias, carName, racesRequired, milestonesRequired }) => {
          const now = progress?.[rank - 1];
          const wins = now ? `${now.wins} of ${racesRequired} race wins` : `needs ${racesRequired} race wins`;
          const milestones = now ? `${now.milestones} of ${milestonesRequired} milestones` : `needs ${milestonesRequired} milestones`;
          if (rank === current) {
            return (
              <li key={rank} className="rung current" aria-current="true">
                <span className="rank">{rank}</span>
                <div>
                  <strong>{alias}</strong>
                  <p>{carName}</p>
                  <p>{wins}</p>
                  <p>{milestones}</p>
                  <Was from={initialProfile?.currentBlacklistRank} to={rank} format={(n) => `#${n}`} />
                </div>
              </li>
            );
          }
          const go = rank > current ? 'Go back here' : 'Skip to here';
          return (
            <li key={rank} className={rank > current ? 'beaten' : ''}>
              <button type="button" className="rung" aria-label={`${rank}, ${alias}. ${wins}, ${milestones}. ${go}`}
                onClick={() => updateProfile((p) => ({ ...p, currentBlacklistRank: rank }))}>
                <span className="rank">{rank}</span>
                <span>{alias}</span>
                <span className="tally" data-met={now && now.wins >= racesRequired}>{now ? `${now.wins}/` : ''}{racesRequired}</span>
                <span className="tally" data-met={now && now.milestones >= milestonesRequired}>{now ? `${now.milestones}/` : ''}{milestonesRequired}</span>
                <span className="go">{go}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
