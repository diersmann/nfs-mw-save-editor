import { readContainerCrcs } from '../../core/eaCrc';
import type { GameModule } from '../types';
import { describeChanges } from './changes';
import { createDemoSave } from './demo';
import { Editor, OpenPanel } from './Editor';
import { NAME_MAX_LENGTH } from './layout';
import { labelRegion } from './regions';
import { parseSave, serializeSave } from './save';
import { Stages } from './Stages';
import type { U2Profile } from './types';

const hex = (n: number) => n.toString(16).padStart(8, '0');

export const underground2: GameModule<U2Profile> = {
  parse: parseSave,
  serialize: serializeSave,
  describeChanges,
  labelRegion,
  readChecksums: (buffer) =>
    (readContainerCrcs(buffer) ?? []).map(({ label, stored, computed }) => ({
      label: `${label} checksum`,
      stored: hex(stored),
      computed: hex(computed),
    })),
  createDemo: () => ({ buffer: createDemoSave(), fileName: 'BAYVIEW' }),
  player: {
    label: 'Driver name',
    maxLength: NAME_MAX_LENGTH,
    get: (p) => p.name,
    set: (p, name) => ({ ...p, name }),
    note: (name, original) => {
      if (name === original) return null;
      return name.trim()
        ? 'Rename the save folder and file to match the new driver name.'
        : 'The driver name can’t be empty. The export keeps the old one.';
    },
  },
  Wall: Stages,
  Editor,
  OpenPanel,
};
