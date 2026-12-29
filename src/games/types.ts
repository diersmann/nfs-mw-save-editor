import type { ComponentType } from 'react';

/** What every game's parsed save has in common. */
export interface BaseProfile {
  fileName: string;
  checksum: { isValid: boolean };
}

export type GameParseResult<P extends BaseProfile> =
  | { ok: true; profile: P; warnings: string[] }
  | { ok: false; error: string; details?: string };

export interface Change {
  label: string;
  before: string;
  after: string;
}

export interface ChecksumRow {
  label: string;
  stored: string;
  computed: string;
}

/** What the side panel shows. `changes` belongs to the shell; each game names its others. */
export interface Panel {
  kind: string;
  slot?: number;
}

/** Everything the shared shell needs to edit one game's saves. Loaded on demand. */
export interface GameModule<P extends BaseProfile = BaseProfile> {
  parse: (buffer: Uint8Array, fileName: string) => GameParseResult<P>;
  /** Writes the edits onto a copy. An untouched valid save must come back byte for byte. */
  serialize: (original: Uint8Array, profile: P, options?: { forceRepairChecksum?: boolean }) => Uint8Array;
  describeChanges: (original: P, current: P) => Change[];
  labelRegion: (offset: number) => string;
  readChecksums: (buffer: Uint8Array) => ChecksumRow[];
  createDemo: () => { buffer: Uint8Array; fileName: string };
  /** The in-game name, which is also the name of the save file and its folder. */
  player: {
    /** What the game calls it. */
    label: string;
    maxLength: number;
    get: (profile: P) => string;
    set: (profile: P, name: string) => P;
    /** Something to know about the name as it is now. */
    note: (name: string, original: string) => string | null;
  };
  /** The blue column: where the career is. */
  Wall: ComponentType;
  /** The sections between the top bar and the footer. */
  Editor: ComponentType;
  /** The side panel the game has open, if any. */
  OpenPanel: ComponentType;
  /** Panels that `?demo=1&tab=...` can open. */
  demoPanels?: Record<string, Panel>;
}
