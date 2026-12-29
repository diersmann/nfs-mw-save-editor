import type { GameModule } from '../types';
import { describeChanges } from './changes';
import { verifySaveChecksum } from './checksum';
import { BLACKLIST_ROSTER, REWARD_MARKER_MAX_SLOTS } from './constants';
import { createDemoSaveBuffer } from './demoSave';
import { getTotalBounty, getUsedMarkerSlots, parseSaveFile } from './parser';
import { labelRegion } from './regions';
import { serializeSaveFile } from './serializer';
import type { SaveProfile } from './types';
import { BlacklistView } from './views/BlacklistView';
import { GarageView } from './views/GarageView';
import { MarkersView } from './views/MarkersView';
import { ProfileView } from './views/ProfileView';

export const mostWanted: GameModule<SaveProfile> = {
  parse: parseSaveFile,
  serialize: serializeSaveFile,
  describeChanges,
  labelRegion,
  foldRegion: (region) => {
    const marker = /^Junkman \/ Marker Slot #(\d+)$/.exec(region);
    return marker && { label: 'Backroom markers', filter: 'Marker Slot', slot: Number(marker[1]) };
  },
  readChecksums: (buffer) => {
    const { storedMd5Hex, computedMd5Hex } = verifySaveChecksum(buffer);
    return [{ label: 'MD5', stored: storedMd5Hex, computed: computedMd5Hex }];
  },
  createDemo: () => ({ buffer: createDemoSaveBuffer(), fileName: 'ROCKPORT' }),
  playerName: (p) => p.alias,
  playerNameLabel: 'alias',
  figures: [
    { label: 'Cash', value: (p) => p.cash, render: (p) => `$${p.cash.toLocaleString('en-US')}` },
    { label: 'Total bounty', value: getTotalBounty },
    { label: 'Cars', value: (p) => p.cars.length },
    {
      label: 'Blacklist target',
      value: (p) => `#${p.currentBlacklistRank}`,
      render: (p) => (
        <>
          #{p.currentBlacklistRank}
          <span className="font-sans font-normal text-ink-2 ml-1.5">
            {BLACKLIST_ROSTER.find((r) => r.rank === p.currentBlacklistRank)?.alias}
          </span>
        </>
      ),
      delta: 'was',
    },
    {
      label: 'Marker slots',
      value: (p) => getUsedMarkerSlots(p.markers),
      render: (p) => (
        <>
          {getUsedMarkerSlots(p.markers)}
          <span className="text-mute">/{REWARD_MARKER_MAX_SLOTS}</span>
        </>
      ),
    },
  ],
  tabs: [
    { id: 'profile', label: 'Profile', View: ProfileView },
    { id: 'garage', label: 'Garage', View: GarageView },
    { id: 'markers', label: 'Markers', View: MarkersView },
    { id: 'blacklist', label: 'Blacklist', View: BlacklistView },
  ],
};
