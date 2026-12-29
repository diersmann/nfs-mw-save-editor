import type { GameModule } from '../types';
import { Blacklist } from './Blacklist';
import { describeChanges } from './changes';
import { verifySaveChecksum } from './checksum';
import { ALIAS_CLASSIC_MAX, ALIAS_MAX_LENGTH } from './constants';
import { createDemoSaveBuffer } from './demoSave';
import { Editor, OpenPanel } from './Editor';
import { parseSaveFile } from './parser';
import { labelRegion } from './regions';
import { serializeSaveFile } from './serializer';
import type { SaveProfile } from './types';

export const mostWanted: GameModule<SaveProfile> = {
  parse: parseSaveFile,
  serialize: serializeSaveFile,
  describeChanges,
  labelRegion,
  readChecksums: (buffer) => {
    const { storedMd5Hex, computedMd5Hex } = verifySaveChecksum(buffer);
    return [{ label: 'Checksum', stored: storedMd5Hex, computed: computedMd5Hex }];
  },
  createDemo: () => ({ buffer: createDemoSaveBuffer(), fileName: 'ROCKPORT' }),
  player: {
    label: 'Alias',
    maxLength: ALIAS_MAX_LENGTH,
    get: (p) => p.alias,
    set: (p, alias) => ({ ...p, alias }),
    note: (alias, original) => alias.length > ALIAS_CLASSIC_MAX && alias !== original
      ? `The game only lets you type ${ALIAS_CLASSIC_MAX} letters for an alias. Rename the save folder and file to match this one.`
      : null,
  },
  Wall: Blacklist,
  Editor,
  OpenPanel,
  demoPanels: {
    garage: { kind: 'car', slot: 0 },
    markers: { kind: 'backroom' },
    blacklist: { kind: 'rivals' },
  },
};
