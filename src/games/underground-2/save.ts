import { hasContainerMagic, readContainerCrcs, repairContainerCrcs } from '../../core/eaCrc';
import type { GameParseResult } from '../types';
import { carName } from './cars';
import {
  CAR_BOUGHT_REL,
  CAR_LOCKED_REL,
  CAR_SLOTS,
  CAR_TYPE_REL,
  CASH_OFFSET,
  NAME_FIELD_SIZE,
  NAME_OFFSET,
  PARTS_REL,
  PART_TOTALS_REL,
  SAVE_FILE_SIZE,
  STAGE_OFFSET,
  UNIQUE_PARTS_REL,
  carOffset,
} from './layout';
import { PART_CATEGORIES, categoryParts, levelOfParts } from './parts';
import type { U2Car, U2Profile } from './types';

const viewOf = (b: Uint8Array) => new DataView(b.buffer, b.byteOffset, b.byteLength);

function readName(buffer: Uint8Array): string {
  const field = buffer.subarray(NAME_OFFSET, NAME_OFFSET + NAME_FIELD_SIZE);
  const end = field.indexOf(0);
  return String.fromCharCode(...(end < 0 ? field : field.subarray(0, end)));
}

function readCar(buffer: Uint8Array, slot: number): U2Car {
  const view = viewOf(buffer);
  const base = carOffset(slot);
  const typeHash = view.getUint32(base + CAR_TYPE_REL, true);
  const owned = buffer[base + CAR_BOUGHT_REL] !== 0 && typeHash !== 0;
  return {
    slot,
    state: buffer[base + CAR_LOCKED_REL] !== 0 ? 'locked' : owned ? 'owned' : 'open',
    typeHash,
    name: carName(typeHash),
    parts: PART_CATEGORIES.map((c) => categoryParts(c).filter((id) => buffer[base + PARTS_REL + id] !== 0)),
    uniques: PART_CATEGORIES.map((c) => view.getUint32(base + UNIQUE_PARTS_REL + c.index * 4, true) !== 0),
  };
}

function readFields(buffer: Uint8Array) {
  const view = viewOf(buffer);
  return {
    name: readName(buffer),
    cash: view.getInt32(CASH_OFFSET, true),
    stage: view.getUint32(STAGE_OFFSET, true),
    cars: Array.from({ length: CAR_SLOTS }, (_, slot) => readCar(buffer, slot)),
  };
}

export function parseSave(buffer: Uint8Array, fileName: string): GameParseResult<U2Profile> {
  const crcs = buffer.length === SAVE_FILE_SIZE && hasContainerMagic(buffer) ? readContainerCrcs(buffer) : null;
  if (!crcs) {
    return {
      ok: false,
      error: 'This isn’t a complete Underground 2 PC save.',
      details: 'Pick the file named after your driver, in AppData\\Local\\NFS Underground 2.',
    };
  }
  const isValid = crcs.every((crc) => crc.stored === crc.computed);
  return { ok: true, profile: { fileName, checksum: { isValid, crcs }, ...readFields(buffer) }, warnings: [] };
}

/** Writes only the fields that differ from the original file, then the checksums. */
export function serializeSave(
  original: Uint8Array,
  profile: U2Profile,
  options?: { forceRepairChecksum?: boolean },
): Uint8Array {
  const out = new Uint8Array(original);
  const view = viewOf(out);
  const before = readFields(original);

  // An empty name would leave the file without a name, so the old one stays.
  if (profile.name !== before.name && profile.name.trim()) {
    out.fill(0, NAME_OFFSET, NAME_OFFSET + NAME_FIELD_SIZE);
    for (let i = 0; i < Math.min(profile.name.length, NAME_FIELD_SIZE - 1); i++) {
      out[NAME_OFFSET + i] = profile.name.charCodeAt(i);
    }
  }
  if (profile.cash !== before.cash) view.setInt32(CASH_OFFSET, profile.cash, true);
  if (profile.stage !== before.stage) view.setUint32(STAGE_OFFSET, profile.stage, true);

  for (const car of profile.cars) {
    const base = carOffset(car.slot);
    const old = before.cars[car.slot];
    for (const category of PART_CATEGORIES) {
      const i = category.index;
      if (car.uniques[i] !== old.uniques[i]) {
        view.setUint32(base + UNIQUE_PARTS_REL + i * 4, car.uniques[i] ? 1 : 0, true);
      }
      if (car.parts[i].join() === old.parts[i].join()) continue;
      for (const id of categoryParts(category)) out[base + PARTS_REL + id] = car.parts[i].includes(id) ? 1 : 0;
      const level = levelOfParts(category, car.parts[i]);
      if (level !== null) view.setFloat32(base + PART_TOTALS_REL + i * 4, category.totals[level], true);
    }
  }

  const edited = out.some((byte, i) => byte !== original[i]);
  if (edited || options?.forceRepairChecksum || !profile.checksum.isValid) repairContainerCrcs(out);
  return out;
}
