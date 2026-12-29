import {
  CAR_OFFSET,
  CAR_SLOTS,
  CAR_STRIDE,
  CASH_OFFSET,
  NAME_FIELD_SIZE,
  NAME_OFFSET,
  PARTS_REL,
  PARTS_SIZE,
  PART_TOTALS_REL,
  STAGE_OFFSET,
  UNIQUE_PARTS_REL,
} from './layout';

export function labelRegion(offset: number): string {
  const within = (start: number, size: number, at = offset) => at >= start && at < start + size;
  if (within(0x10, 12)) return 'Checksums';
  if (within(CASH_OFFSET, 4)) return 'Cash';
  if (within(STAGE_OFFSET, 4)) return 'Career stage';
  if (within(NAME_OFFSET, NAME_FIELD_SIZE)) return 'Driver name';
  if (within(CAR_OFFSET, CAR_SLOTS * CAR_STRIDE)) {
    const car = `Car ${Math.floor((offset - CAR_OFFSET) / CAR_STRIDE) + 1}`;
    const rel = (offset - CAR_OFFSET) % CAR_STRIDE;
    if (within(PART_TOTALS_REL, 36, rel)) return `${car} (Part totals)`;
    if (within(UNIQUE_PARTS_REL, 36, rel)) return `${car} (Unique parts)`;
    if (within(PARTS_REL, PARTS_SIZE, rel)) return `${car} (Installed parts)`;
    return car;
  }
  return 'Save data';
}
