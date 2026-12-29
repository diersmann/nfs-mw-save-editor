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

/** One entry in the row of career figures under the header. */
export interface Figure<P> {
  label: string;
  value: (profile: P) => number | string;
  /** Shown instead of the plain value, e.g. "6/59". */
  render?: (profile: P) => React.ReactNode;
  /** `was` shows the old value; the default shows the difference. */
  delta?: 'was';
}

/** Everything the shared shell needs to edit one game's saves. Loaded on demand. */
export interface GameModule<P extends BaseProfile = BaseProfile> {
  parse: (buffer: Uint8Array, fileName: string) => GameParseResult<P>;
  /** Writes the edits onto a copy. An untouched valid save must come back byte for byte. */
  serialize: (original: Uint8Array, profile: P, options?: { forceRepairChecksum?: boolean }) => Uint8Array;
  describeChanges: (original: P, current: P) => Change[];
  labelRegion: (offset: number) => string;
  /** Folds repeated regions, such as marker slots, into one line of the Changes tab. */
  foldRegion?: (region: string) => { label: string; filter: string; slot: number } | null;
  readChecksums: (buffer: Uint8Array) => ChecksumRow[];
  createDemo: () => { buffer: Uint8Array; fileName: string };
  /** The in-game name, which is also the name of the save file and its folder. */
  playerName: (profile: P) => string;
  /** What the game calls that name, for instructions. */
  playerNameLabel: string;
  figures: Figure<P>[];
  /** Shown before the shared Changes tab. The first one opens with the save. */
  tabs: Array<{ id: string; label: string; View: ComponentType }>;
}
