import {
  ACTIVE_CAR_HANDLE_OFFSET,
  ALIAS_MAX_LENGTH,
  ALIAS_OFFSET,
  BLACKLIST_RANK_OFFSET,
  CAR_IDENTITY_MAX_SLOTS,
  CAR_IDENTITY_OFFSET,
  CAR_IDENTITY_STRIDE,
  CASH_OFFSET,
  CUSTOMIZATION_BLOCK_OFFSET,
  CUSTOMIZATION_MAX_SLOTS,
  CUSTOMIZATION_RECORD_STRIDE,
  JUNKMAN_MASK_REL_OFFSET,
  MD5_HASH_LENGTH,
  MD5_HASH_OFFSET,
  PERF_LEVELS_REL_OFFSET,
  PURSUIT_BLOCK_OFFSET,
  PURSUIT_MAX_SLOTS,
  PURSUIT_RECORD_STRIDE,
  REWARD_MARKER_MAX_SLOTS,
  REWARD_MARKER_STRIDE,
  REWARD_MARKERS_OFFSET,
} from './constants';
import { GAME_SECTION_END, GAME_SECTION_OFFSET, RACE_STRIDE, RACE_TABLE_OFFSET, RACE_TABLE_SLOTS } from './progress';
import type { ByteDiffEntry } from './types';

export function labelOffsetRegion(offset: number): string {
  if (offset >= ACTIVE_CAR_HANDLE_OFFSET && offset < ACTIVE_CAR_HANDLE_OFFSET + 4) {
    return 'Active Car Handle';
  }
  if (offset === BLACKLIST_RANK_OFFSET) {
    return 'Current Blacklist Rank';
  }
  if (offset >= CASH_OFFSET && offset < CASH_OFFSET + 4) {
    return 'Profile Cash';
  }
  if (offset >= GAME_SECTION_OFFSET && offset < GAME_SECTION_OFFSET + 16) return 'Career Data Checksum';
  if (offset >= GAME_SECTION_OFFSET && offset < GAME_SECTION_END) return 'Milestones and Rival Totals';
  if (offset >= RACE_TABLE_OFFSET && offset < RACE_TABLE_OFFSET + RACE_TABLE_SLOTS * RACE_STRIDE) {
    return `Race Record #${Math.floor((offset - RACE_TABLE_OFFSET) / RACE_STRIDE) + 1}`;
  }
  if (
    offset >= REWARD_MARKERS_OFFSET &&
    offset < REWARD_MARKERS_OFFSET + REWARD_MARKER_MAX_SLOTS * REWARD_MARKER_STRIDE
  ) {
    const slot = Math.floor((offset - REWARD_MARKERS_OFFSET) / REWARD_MARKER_STRIDE);
    return `Junkman / Marker Slot #${slot + 1}`;
  }
  if (offset >= ALIAS_OFFSET && offset < ALIAS_OFFSET + ALIAS_MAX_LENGTH) {
    return 'Profile Alias';
  }
  if (
    offset >= CAR_IDENTITY_OFFSET &&
    offset < CAR_IDENTITY_OFFSET + CAR_IDENTITY_MAX_SLOTS * CAR_IDENTITY_STRIDE
  ) {
    const slot = Math.floor((offset - CAR_IDENTITY_OFFSET) / CAR_IDENTITY_STRIDE);
    const rel = (offset - CAR_IDENTITY_OFFSET) % CAR_IDENTITY_STRIDE;
    if (rel >= 4 && rel < 12) return `Garage Slot #${slot + 1} (Vehicle Model Hash)`;
    if (rel >= 12 && rel < 14) return `Garage Slot #${slot + 1} (Location Flags)`;
    return `Garage Slot #${slot + 1} (Car Identity)`;
  }
  if (
    offset >= CUSTOMIZATION_BLOCK_OFFSET &&
    offset < CUSTOMIZATION_BLOCK_OFFSET + CUSTOMIZATION_MAX_SLOTS * CUSTOMIZATION_RECORD_STRIDE
  ) {
    const slot = Math.floor((offset - CUSTOMIZATION_BLOCK_OFFSET) / CUSTOMIZATION_RECORD_STRIDE);
    const rel = (offset - CUSTOMIZATION_BLOCK_OFFSET) % CUSTOMIZATION_RECORD_STRIDE;
    if (rel >= PERF_LEVELS_REL_OFFSET && rel < PERF_LEVELS_REL_OFFSET + 28) {
      return `Parts Slot 0x${slot.toString(16).toUpperCase()} (Performance Tier)`;
    }
    if (rel >= JUNKMAN_MASK_REL_OFFSET && rel < JUNKMAN_MASK_REL_OFFSET + 4) {
      return `Parts Slot 0x${slot.toString(16).toUpperCase()} (Installed Junkman Mask)`;
    }
    return `Parts Slot 0x${slot.toString(16).toUpperCase()}`;
  }
  if (
    offset >= PURSUIT_BLOCK_OFFSET &&
    offset < PURSUIT_BLOCK_OFFSET + PURSUIT_MAX_SLOTS * PURSUIT_RECORD_STRIDE
  ) {
    const slot = Math.floor((offset - PURSUIT_BLOCK_OFFSET) / PURSUIT_RECORD_STRIDE);
    const rel = (offset - PURSUIT_BLOCK_OFFSET) % PURSUIT_RECORD_STRIDE;
    if (rel === 0x02 || rel === 0x03) return `Pursuit Slot #${slot + 1} (Impound Strikes)`;
    if (rel >= 0x0c && rel < 0x10) return `Pursuit Slot #${slot + 1} (Heat Level)`;
    if (rel >= 0x10 && rel < 0x14) return `Pursuit Slot #${slot + 1} (Bounty)`;
    if (rel >= 0x14 && rel < 0x16) return `Pursuit Slot #${slot + 1} (Escapes)`;
    if (rel >= 0x16 && rel < 0x18) return `Pursuit Slot #${slot + 1} (Busts)`;
    return `Pursuit Slot #${slot + 1}`;
  }
  if (offset >= MD5_HASH_OFFSET && offset < MD5_HASH_OFFSET + MD5_HASH_LENGTH) {
    return 'MD5 Integrity Checksum';
  }
  return 'Save Data';
}

export function computeByteDiff(original: Uint8Array, patched: Uint8Array): ByteDiffEntry[] {
  const diffs: ByteDiffEntry[] = [];
  const len = Math.min(original.length, patched.length);
  for (let i = 0; i < len; i++) {
    if (original[i] !== patched[i]) {
      diffs.push({
        offset: i,
        originalByte: original[i],
        patchedByte: patched[i],
        region: labelOffsetRegion(i),
      });
    }
  }
  return diffs;
}
