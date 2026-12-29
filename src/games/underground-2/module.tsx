import { readContainerCrcs } from '../../core/eaCrc';
import type { GameModule } from '../types';
import { describeChanges, stageLabel } from './changes';
import { createDemoSave } from './demo';
import { labelRegion } from './regions';
import { parseSave, serializeSave } from './save';
import type { U2Profile } from './types';
import { GarageView } from './views/GarageView';
import { ProfileView } from './views/ProfileView';

const hex = (n: number) => n.toString(16).padStart(8, '0');

export const underground2: GameModule<U2Profile> = {
  parse: parseSave,
  serialize: serializeSave,
  describeChanges,
  labelRegion,
  readChecksums: (buffer) =>
    (readContainerCrcs(buffer) ?? []).map(({ label, stored, computed }) => ({
      label,
      stored: hex(stored),
      computed: hex(computed),
    })),
  createDemo: () => ({ buffer: createDemoSave(), fileName: 'BAYVIEW' }),
  playerName: (p) => p.name,
  playerNameLabel: 'driver name',
  figures: [
    { label: 'Cash', value: (p) => p.cash, render: (p) => `$${p.cash.toLocaleString('en-US')}` },
    { label: 'Career', value: (p) => stageLabel(p.stage), delta: 'was' },
    { label: 'Cars', value: (p) => p.cars.filter((c) => c.state === 'owned').length },
    { label: 'Unique parts', value: (p) => p.cars.reduce((n, c) => n + c.uniques.filter(Boolean).length, 0) },
  ],
  tabs: [
    { id: 'profile', label: 'Profile', View: ProfileView },
    { id: 'garage', label: 'Garage', View: GarageView },
  ],
};
