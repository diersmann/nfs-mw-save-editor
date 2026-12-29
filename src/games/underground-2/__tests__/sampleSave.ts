import { CONTAINER_HEADER_SIZE, repairContainerCrcs } from '../../../core/eaCrc';
import { nameHash } from '../cars';
import {
  CAR_BOUGHT_REL,
  CAR_HANDLE_REL,
  CAR_LOCKED_REL,
  CAR_SLOTS,
  CAR_TYPE_REL,
  CASH_OFFSET,
  NAME_OFFSET,
  PARTS_REL,
  PART_TOTALS_REL,
  SAVE_FILE_SIZE,
  STAGE_OFFSET,
  UNIQUE_PARTS_REL,
  carOffset,
} from '../layout';
import { PART_CATEGORIES, partsForLevel, type PartLevel } from '../parts';

const CARS: Array<{ id: string; levels: PartLevel[]; uniques: number[] }> = [
  { id: '350Z', levels: [2, 2, 3, 2, 2, 2, 1, 2, 3], uniques: [3] },
  { id: 'SKYLINE', levels: [3, 3, 3, 3, 3, 3, 3, 3, 3], uniques: [0, 3, 4, 8] },
  { id: 'COROLLA', levels: [1, 1, 0, 1, 0, 1, 1, 1, 1], uniques: [] },
];

/** A made-up career for exploring the editor. It has no events, so it isn't meant for the game. */
export function createSampleSave(): Uint8Array {
  const buf = new Uint8Array(SAVE_FILE_SIZE);
  const view = new DataView(buf.buffer);
  const text = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) buf[offset + i] = s.charCodeAt(i);
  };

  const blockA = 8;
  const blockB = SAVE_FILE_SIZE - CONTAINER_HEADER_SIZE - blockA;
  text(0, '20CM');
  view.setUint32(0x04, SAVE_FILE_SIZE, true);
  view.setUint32(0x08, blockA, true);
  view.setUint32(0x0c, blockB, true);
  view.setUint32(0x1c, 0x10d, true);
  view.setUint32(0x20, blockB, true);

  text(NAME_OFFSET, 'BAYVIEW');
  view.setInt32(CASH_OFFSET, 18450, true);
  view.setUint32(STAGE_OFFSET, 3, true);

  for (let slot = 0; slot < CAR_SLOTS; slot++) {
    const base = carOffset(slot);
    view.setUint32(base + CAR_HANDLE_REL, nameHash(`CAREER_SLOT_${slot}`), true);
    const car = CARS[slot];
    if (!car) {
      buf[base + CAR_LOCKED_REL] = 1;
      continue;
    }
    view.setUint32(base + CAR_TYPE_REL, nameHash(car.id), true);
    buf[base + CAR_BOUGHT_REL] = 1;
    for (const category of PART_CATEGORIES) {
      const level = car.levels[category.index];
      for (const id of partsForLevel(category, level)) buf[base + PARTS_REL + id] = 1;
      view.setFloat32(base + PART_TOTALS_REL + category.index * 4, category.totals[level], true);
    }
    for (const i of car.uniques) view.setUint32(base + UNIQUE_PARTS_REL + i * 4, 1, true);
  }

  repairContainerCrcs(buf);
  return buf;
}
