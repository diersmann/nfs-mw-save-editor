import { Check } from 'lucide-react';
import { BLACKLIST_ROSTER } from '../constants';
import { getTotalBounty } from '../parser';
import type { SaveProfile } from '../types';
import { useEditor } from '../../../state/EditorContext';
import { Delta, PageHead, SectionHead, fmt, selectBase } from '../../../components/ui';

export function BlacklistView() {
  const { profile, initialProfile, updateProfile } = useEditor<SaveProfile>();
  if (!profile) return null;
  const totalBounty = getTotalBounty(profile);

  const current = profile.currentBlacklistRank;
  const setCurrentRank = (rank: number) => {
    const clamped = Math.max(1, Math.min(15, rank));
    updateProfile((prev) => ({ ...prev, currentBlacklistRank: clamped }));
  };

  return (
    <div>
      <PageHead
        title="Blacklist"
        actions={
          <>
            <label htmlFor="target-rival" className="sr-only">
              Current Blacklist target
            </label>
            <select
              id="target-rival"
              value={current}
              onChange={(e) => setCurrentRank(Number(e.target.value))}
              className={`${selectBase} w-72`}
            >
              {BLACKLIST_ROSTER.map((r) => (
                <option key={r.rank} value={r.rank}>
                  #{r.rank} {r.alias} · {r.carName}
                </option>
              ))}
            </select>
          </>
        }
      />

      <section aria-labelledby="roster-h">
        <SectionHead
          id="roster-h"
          title="Rivals"
          meta={
            <>
              {15 - current} beaten · your bounty{' '}
              <span className="tnum text-ink">{fmt(totalBounty)}</span>
            </>
          }
        />
        <div className="relative overflow-x-auto">
          <table className="w-full text-sm lg:min-w-[820px]">
            <thead>
              <tr className="text-[13px] text-mute border-b border-rule-2">
                <th className="py-2 pl-3 pr-3 text-left font-semibold w-16">Rank</th>
                <th className="py-2 pr-3 text-left font-semibold">Rival</th>
                <th className="hidden lg:table-cell py-2 pr-3 text-left font-semibold">Car</th>
                <th className="py-2 pr-3 text-right font-semibold">Bounty</th>
                <th className="hidden lg:table-cell py-2 pr-3 text-right font-semibold">Races</th>
                <th className="hidden lg:table-cell py-2 pr-3 text-right font-semibold">Milestones</th>
                <th className="py-2 pr-3 text-left font-semibold sm:pl-6">Status</th>
                <th className="hidden sm:table-cell py-2 text-right font-semibold">
                  <span className="sr-only">Action</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {BLACKLIST_ROSTER.map((rival) => {
                const isTarget = current === rival.rank;
                const isDefeated = rival.rank > current;
                const meetsBounty = totalBounty >= rival.bountyTarget;
                const wasTarget = initialProfile?.currentBlacklistRank === rival.rank && !isTarget;

                return (
                  <tr
                    key={rival.rank}
                    className={`group border-b transition-colors duration-150 ${
                      isTarget ? 'bg-band border-rule' : 'border-rule hover:bg-band'
                    }`}
                  >
                    <td className={`py-3 pl-3 pr-3 tnum ${isTarget ? '' : isDefeated ? 'text-mute' : ''}`}>
                      {rival.rank}
                    </td>
                    <td className="py-3 pr-3">
                      <span className={`font-semibold ${isDefeated ? 'text-ink-2' : ''}`}>{rival.alias}</span>
                      <span className={`hidden md:inline ml-2 text-[13px] ${isTarget ? 'text-bar-mute' : 'text-mute'}`}>
                        {rival.fullName}
                      </span>
                      <span className={`lg:hidden block text-[13px] ${isTarget ? 'text-bar-mute' : 'text-mute'}`}>
                        {rival.carName}
                      </span>
                    </td>
                    <td className={`hidden lg:table-cell py-3 pr-3 ${isTarget ? '' : 'text-ink-2'}`}>{rival.carName}</td>
                    <td className="py-3 pr-3 text-right tnum whitespace-nowrap">
                      {meetsBounty && (
                        <Check
                          className={`inline w-3.5 h-3.5 mr-1.5 -mt-0.5 ${isTarget ? 'text-ink' : 'text-ink-2'}`}
                          aria-label="Your bounty is high enough"
                        />
                      )}
                      {fmt(rival.bountyTarget)}
                    </td>
                    <td className="hidden lg:table-cell py-3 pr-3 text-right tnum">{rival.racesRequired}</td>
                    <td className="hidden lg:table-cell py-3 pr-3 text-right tnum">{rival.milestonesRequired}</td>
                    <td className="py-3 pr-3 sm:pl-6 sm:whitespace-nowrap">
                      {isTarget ? (
                        <span className="inline-flex flex-wrap items-center gap-x-1.5 font-semibold">
                          Current target
                          {initialProfile && initialProfile.currentBlacklistRank !== current && (
                            <span className="block sm:inline sm:ml-2 tnum text-[13px] font-normal text-delta">
                              was #{initialProfile.currentBlacklistRank}
                            </span>
                          )}
                        </span>
                      ) : isDefeated ? (
                        <span className="text-mute">Beaten</span>
                      ) : (
                        <span className="text-ink-2">Ahead</span>
                      )}
                      {wasTarget && <Delta mode="was" from="target" to="" className="block sm:inline sm:ml-2" />}
                    </td>
                    <td className="hidden sm:table-cell py-2 pr-3 text-right">
                      {!isTarget && (
                        <button
                          type="button"
                          onClick={() => setCurrentRank(rival.rank)}
                          className="h-7 px-2.5 text-[13px] font-semibold text-mute group-hover:text-ink hover:bg-rule focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink transition-colors duration-150"
                        >
                          Set as target
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
