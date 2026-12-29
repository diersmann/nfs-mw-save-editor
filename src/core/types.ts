export type CarPlacement = 'career' | 'my_cars' | 'pink_slip' | 'bonus' | 'other';

export interface PursuitStats {
  /** Index in the 0xE2ED pursuit block (usually matches careerSlot) */
  pursuitSlot: number;
  careerSlotByte: number;
  maxImpoundStrikes: number;
  impoundStrikes: number;
  heat: number;
  bounty: number;
  escapes: number;
  busts: number;
}

export interface CarPerformance {
  /** 7 upgrade tiers: [tires, brakes, chassis, transmission, engine, induction, nos] */
  levels: [number, number, number, number, number, number, number];
  /** 7-bit Junkman bitmask at +0x134 (bit 0=Tires .. bit 6=NOS) */
  junkmanMask: number;
}

export interface GarageCar {
  /** Slot index in 0x6219 Car Identity table */
  slotIndex: number;
  /** Handle u32 at +0x00 (0xFFFFFFFF when unowned/inactive) */
  handle: number;
  /** Primary 32-bit EA VLT Jenkins hash at +0x04 */
  vltHash: number;
  /** Secondary 32-bit EA VLT Jenkins hash at +0x08 */
  secondaryHash: number;
  /** Location flags u16 at +0x0C */
  locationFlags: number;
  /** Parts/tuning slot index u8 at +0x10 */
  partsSlot: number;
  /** Linked career/pursuit slot u8 at +0x11 (0xFF if none) */
  careerSlot: number;
  /** Resolved model catalog ID (or null if unknown/modded car) */
  catalogId: string | null;
  /** Display name resolved from catalog or hex fallback */
  displayName: string;
  /** Linked pursuit stats if present */
  pursuit: PursuitStats | null;
  /** Linked FECustomizationRecord performance tiers & Junkman bitmask */
  performance: CarPerformance | null;
}

export type MarkerCategory = 'performance' | 'visual' | 'police' | 'other';

export interface RewardMarkerEntry {
  typeId: number;
  quantity: number;
}

export interface ChecksumInfo {
  storedMd5Hex: string;
  computedMd5Hex: string;
  isValid: boolean;
}

/** Done and total career races and milestones (speed traps included) for one Blacklist rival. */
export interface RivalProgress {
  wins: number;
  winsTotal: number;
  milestones: number;
  milestonesTotal: number;
}

export interface SaveProfile {
  fileName: string;
  fileSize: number;
  magic: string;
  checksum: ChecksumInfo;
  alias: string;
  cash: number;
  activeCarHandle: number;
  currentBlacklistRank: number;
  cars: GarageCar[];
  /** Aggregated counts per reward marker typeId (maps cleanly to 59 underlying 0x0C-byte slots) */
  markers: RewardMarkerEntry[];
  /** Per rival, index 0 is #1. Null when this save's progress can't be read safely. */
  progress: RivalProgress[] | null;
}

export interface ByteDiffEntry {
  offset: number;
  originalByte: number;
  patchedByte: number;
  region: string;
}

export type ParseResult =
  | { ok: true; profile: SaveProfile; warnings: string[] }
  | { ok: false; error: string; details?: string };
