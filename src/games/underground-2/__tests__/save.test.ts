import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { computeByteDiff } from '../../../core/diff';
import { readContainerCrcs } from '../../../core/eaCrc';
import { detectGame } from '../../registry';
import { nameHash } from '../cars';
import { describeChanges } from '../changes';
import { createSampleSave } from './sampleSave';
import { CASH_OFFSET, PART_TOTALS_REL, carOffset } from '../layout';
import { PART_CATEGORIES, levelOfParts, partsForLevel } from '../parts';
import { labelRegion } from '../regions';
import { parseSave, serializeSave } from '../save';

const fixture = (name: string) => new Uint8Array(readFileSync(new URL(`./fixtures/${name}.sav`, import.meta.url)));
function parse(buffer: Uint8Array) {
  const result = parseSave(buffer, 'TEST');
  if (!result.ok) throw new Error(result.error);
  return result.profile;
}
const crcsValid = (b: Uint8Array) => readContainerCrcs(b)!.every((c) => c.stored === c.computed);
const regions = (a: Uint8Array, b: Uint8Array) => new Set(computeByteDiff(a, b, labelRegion).map((d) => d.region));

describe.each(['jane', 'treav0r', 'demo'])('%s', (name) => {
  const buffer = name === 'demo' ? createSampleSave() : fixture(name);

  it('is detected, has valid checksums and round-trips byte for byte', () => {
    expect(detectGame(buffer)?.id).toBe('underground-2');
    const profile = parse(buffer);
    expect(profile.checksum.isValid).toBe(true);
    expect(serializeSave(buffer, profile)).toEqual(buffer);
    expect(serializeSave(buffer, profile, { forceRepairChecksum: true })).toEqual(buffer);
  });

  it('writes each edit to its own bytes and the checksums only', () => {
    const profile = parse(buffer);
    const edited = structuredClone(profile);
    edited.name = 'RACHEL';
    edited.cash = 1234567;
    edited.stage = 1;
    edited.cars[0].parts[3] = partsForLevel(PART_CATEGORIES[3], 1);
    edited.cars[0].uniques[1] = true;
    const out = serializeSave(buffer, edited);
    expect(crcsValid(out)).toBe(true);
    expect(regions(buffer, out)).toEqual(
      new Set(['Checksums', 'Driver name', 'Cash', 'Career stage', 'Car 1 (Part totals)', 'Car 1 (Unique parts)', 'Car 1 (Installed parts)']),
    );
    const again = parse(out);
    expect({ ...again, checksum: null }).toEqual({ ...edited, checksum: null });
    expect(describeChanges(profile, again)).toHaveLength(5);
    expect(describeChanges(profile, profile)).toEqual([]);
  });
});

it('reads values the game wrote', () => {
  const jane = parse(fixture('jane'));
  expect(jane).toMatchObject({ name: 'Jane', cash: 99747225, stage: 6 });
  expect(jane.cars.map((c) => c.name)).toEqual(['Nissan 240SX', 'Audi A3', 'Audi TT', 'Nissan 350Z', 'Infiniti G35']);
  const treavor = parse(fixture('treav0r'));
  expect(treavor).toMatchObject({ name: 'treav0r', stage: 4 });
  expect(treavor.cars.map((c) => c.state)).toEqual(['owned', 'owned', 'owned', 'owned', 'locked']);
});

it('installs the same parts and totals as cars tuned in the game', () => {
  const buffer = fixture('jane');
  const view = new DataView(buffer.buffer, buffer.byteOffset);
  const { cars } = parse(buffer);
  // Slot 1 is fully Pro, slots 3 and 4 fully Extreme.
  for (const [slot, level] of [[0, 2], [2, 3], [3, 3]] as const) {
    for (const category of PART_CATEGORIES) {
      expect(cars[slot].parts[category.index], category.name).toEqual(partsForLevel(category, level));
      const total = view.getFloat32(carOffset(slot) + PART_TOTALS_REL + category.index * 4, true);
      expect(total, category.name).toBeCloseTo(category.totals[level], 2);
    }
  }
});

it('tells every level apart and reports mixes', () => {
  for (const category of PART_CATEGORIES) {
    for (const level of [0, 1, 2, 3] as const) {
      expect(levelOfParts(category, partsForLevel(category, level))).toBe(level);
    }
  }
  expect(levelOfParts(PART_CATEGORIES[3], [15, 19])).toBeNull();
});

it('repairs broken checksums, keeps the name when cleared, and rejects damaged files', () => {
  const broken = fixture('jane');
  broken[CASH_OFFSET] ^= 1;
  const profile = parse(broken);
  expect(profile.checksum.isValid).toBe(false);
  expect(crcsValid(serializeSave(broken, profile))).toBe(true);

  const jane = fixture('jane');
  expect(serializeSave(jane, { ...parse(jane), name: ' ' })).toEqual(jane);

  expect(parseSave(jane.slice(0, 1000), 'x').ok).toBe(false);
  jane[0x0c] ^= 1;
  expect(parseSave(jane, 'x').ok).toBe(false);
});

it('hashes names like the game', () => {
  expect(nameHash('CAREER_SLOT_0')).toBe(0x319a8ca1);
  expect(nameHash('LANCEREVO8')).toBe(0x09d2eff6);
});
