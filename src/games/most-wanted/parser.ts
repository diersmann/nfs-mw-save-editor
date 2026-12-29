import { verifySaveChecksum } from './checksum';
import {
  ACTIVE_CAR_HANDLE_OFFSET,
  ALIAS_MAX_LENGTH,
  ALIAS_OFFSET,
  BLACKLIST_RANK_OFFSET,
  CAR_BY_HASH,
  CAR_IDENTITY_MAX_SLOTS,
  CAR_IDENTITY_OFFSET,
  CAR_IDENTITY_STRIDE,
  CASH_OFFSET,
  CUSTOMIZATION_BLOCK_OFFSET,
  CUSTOMIZATION_MAX_SLOTS,
  CUSTOMIZATION_RECORD_STRIDE,
  JUNKMAN_MASK_REL_OFFSET,
  PERF_LEVELS_REL_OFFSET,
  PURSUIT_BLOCK_OFFSET,
  PURSUIT_MAX_SLOTS,
  PURSUIT_RECORD_STRIDE,
  REWARD_MARKER_MAX_SLOTS,
  REWARD_MARKER_STRIDE,
  REWARD_MARKERS_OFFSET,
  SAVE_FILE_SIZE,
  SAVE_MAGIC_EXPECTED,
} from './constants';
import { readProgress } from './progress';
import type {
  CarPerformance,
  GarageCar,
  ParseResult,
  PursuitStats,
  RewardMarkerEntry,
  SaveProfile,
} from './types';

function readAsciiString(buffer: Uint8Array, offset: number, maxLen: number): string {
  let out = '';
  for (let i = 0; i < maxLen; i++) {
    const b = buffer[offset + i];
    if (b === 0) break;
    if (b >= 0x20 && b <= 0x7e) {
      out += String.fromCharCode(b);
    }
  }
  return out;
}

function parsePursuitSlot(view: DataView, pursuitSlot: number): PursuitStats | null {
  if (pursuitSlot < 0 || pursuitSlot >= PURSUIT_MAX_SLOTS) return null;
  const base = PURSUIT_BLOCK_OFFSET + pursuitSlot * PURSUIT_RECORD_STRIDE;
  const careerSlotByte = view.getUint8(base + 0x00);
  const sig1 = view.getUint8(base + 0x01);
  const sig2 = view.getUint8(base + 0x02);
  const sig3 = view.getUint8(base + 0x03);

  // Uninitialized pursuit slots are filled with 0xCD
  const bountyRaw = view.getUint32(base + 0x10, true);
  if (sig1 === 0xcd && sig2 === 0xcd && sig3 === 0xcd && bountyRaw === 0xcdcdcdcd) {
    return null;
  }

  const maxImpoundStrikes = view.getUint8(base + 0x02);
  const impoundStrikes = view.getUint8(base + 0x03);
  const heatRaw = view.getFloat32(base + 0x0c, true);
  const heat = Number.isFinite(heatRaw) && heatRaw >= 0 && heatRaw <= 10 ? heatRaw : 1.0;
  const bounty = bountyRaw;
  const escapes = view.getUint16(base + 0x14, true);
  const busts = view.getUint16(base + 0x16, true);

  return {
    pursuitSlot,
    careerSlotByte,
    maxImpoundStrikes: maxImpoundStrikes === 0 ? 3 : maxImpoundStrikes,
    impoundStrikes,
    heat,
    bounty,
    escapes,
    busts,
  };
}

function parseCarPerformance(view: DataView, partsSlot: number): CarPerformance | null {
  if (partsSlot < 0 || partsSlot >= CUSTOMIZATION_MAX_SLOTS) return null;
  const base = CUSTOMIZATION_BLOCK_OFFSET + partsSlot * CUSTOMIZATION_RECORD_STRIDE;
  if (base + CUSTOMIZATION_RECORD_STRIDE > view.byteLength) return null;

  const levels: [number, number, number, number, number, number, number] = [
    view.getUint32(base + PERF_LEVELS_REL_OFFSET + 0x00, true),
    view.getUint32(base + PERF_LEVELS_REL_OFFSET + 0x04, true),
    view.getUint32(base + PERF_LEVELS_REL_OFFSET + 0x08, true),
    view.getUint32(base + PERF_LEVELS_REL_OFFSET + 0x0c, true),
    view.getUint32(base + PERF_LEVELS_REL_OFFSET + 0x10, true),
    view.getUint32(base + PERF_LEVELS_REL_OFFSET + 0x14, true),
    view.getUint32(base + PERF_LEVELS_REL_OFFSET + 0x18, true),
  ];

  // Guard against uninitialized 0xCDCDCDCD slots
  if (levels.some((v) => v > 10)) return null;

  const junkmanMask = view.getUint32(base + JUNKMAN_MASK_REL_OFFSET, true) & 0x7f;
  return { levels, junkmanMask };
}

export function parseSaveFile(buffer: Uint8Array, fileName: string): ParseResult {
  if (buffer.length !== SAVE_FILE_SIZE) {
    return {
      ok: false,
      error: `Invalid save file size: expected ${SAVE_FILE_SIZE.toLocaleString()} bytes (PC v1.3), got ${buffer.length.toLocaleString()} bytes.`,
      details:
        'Select your PC career save file located in Documents\\NFS Most Wanted\\<Alias>\\<Alias> (no file extension).',
    };
  }

  const magic = readAsciiString(buffer, 0, 4);
  const warnings: string[] = [];
  if (magic !== SAVE_MAGIC_EXPECTED) {
    return {
      ok: false,
      error: `Unrecognized container header "${magic || '????'}" (expected "20CM" / MC02).`,
      details: 'This file does not appear to be a valid Need for Speed: Most Wanted (2005) PC save.',
    };
  }

  const view = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength);
  const checksum = verifySaveChecksum(buffer);
  if (!checksum.isValid) {
    warnings.push(
      'Stored MD5 checksum does not match file contents. Exporting from this editor will automatically repair it.',
    );
  }

  const activeCarHandle = view.getUint32(ACTIVE_CAR_HANDLE_OFFSET, true);
  const currentBlacklistRank = Math.max(1, Math.min(15, view.getUint8(BLACKLIST_RANK_OFFSET) || 15));
  const cash = view.getUint32(CASH_OFFSET, true);
  const alias = readAsciiString(buffer, ALIAS_OFFSET, ALIAS_MAX_LENGTH);

  // Parse 59 reward / Junkman marker slots at 0x5769
  const markerCounts = new Map<number, number>();
  for (let s = 0; s < REWARD_MARKER_MAX_SLOTS; s++) {
    const base = REWARD_MARKERS_OFFSET + s * REWARD_MARKER_STRIDE;
    const typeId = view.getUint8(base);
    const qty = view.getUint8(base + 8);
    if (typeId !== 0 && qty > 0) {
      markerCounts.set(typeId, (markerCounts.get(typeId) ?? 0) + qty);
    }
  }
  const markers: RewardMarkerEntry[] = Array.from(markerCounts.entries())
    .map(([typeId, quantity]) => ({ typeId, quantity }))
    .sort((a, b) => a.typeId - b.typeId);

  // Parse Car Identity slots at 0x6219
  const cars: GarageCar[] = [];
  for (let s = 0; s < CAR_IDENTITY_MAX_SLOTS; s++) {
    const base = CAR_IDENTITY_OFFSET + s * CAR_IDENTITY_STRIDE;
    const handle = view.getUint32(base + 0x00, true);
    const vltHash = view.getUint32(base + 0x04, true);
    const secondaryHash = view.getUint32(base + 0x08, true);
    const locationFlags = view.getUint16(base + 0x0c, true);
    const partsSlot = view.getUint8(base + 0x10);
    const careerSlot = view.getUint8(base + 0x11);

    if (vltHash === 0 && secondaryHash === 0) {
      continue;
    }

    const catalog = CAR_BY_HASH.get(vltHash) ?? CAR_BY_HASH.get(secondaryHash) ?? null;
    const pursuit = careerSlot !== 0xff ? parsePursuitSlot(view, careerSlot) : null;
    const performance = partsSlot !== 0xff ? parseCarPerformance(view, partsSlot) : null;

    cars.push({
      slotIndex: s,
      handle,
      vltHash,
      secondaryHash,
      locationFlags,
      partsSlot,
      careerSlot,
      catalogId: catalog?.id ?? null,
      displayName: catalog?.name ?? `Unknown Vehicle (0x${vltHash.toString(16).toUpperCase().padStart(8, '0')})`,
      pursuit,
      performance,
    });
  }

  const profile: SaveProfile = {
    fileName,
    fileSize: buffer.length,
    magic,
    checksum,
    alias,
    cash,
    activeCarHandle,
    currentBlacklistRank,
    cars,
    markers,
    progress: readProgress(buffer),
  };

  return { ok: true, profile, warnings };
}

export function getTotalBounty(profile: SaveProfile): number {
  return profile.cars.reduce((sum, car) => sum + (car.pursuit?.bounty ?? 0), 0);
}

export function getUsedMarkerSlots(markers: RewardMarkerEntry[]): number {
  return markers.reduce((sum, m) => sum + Math.max(0, m.quantity), 0);
}
