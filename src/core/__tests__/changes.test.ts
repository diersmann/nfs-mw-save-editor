import { expect, it } from 'vitest';
import { describeChanges } from '../changes';
import { createDemoSaveBuffer } from '../demoSave';
import { parseSaveFile } from '../parser';

function fixture() {
  const result = parseSaveFile(createDemoSaveBuffer(), 'ROCKPORT');
  if (!result.ok) throw new Error(result.error);
  return result.profile;
}

it('counts one cash edit regardless of the checksum and number of bytes affected', () => {
  const original = fixture();
  expect(describeChanges(original, structuredClone(original))).toEqual([]);
  expect(describeChanges(original, { ...original, cash: 1000000 })).toEqual([
    { label: 'Cash', before: '$245,500', after: '$1,000,000' },
  ]);
});

it('matches cars and markers by identity even when lists are reordered', () => {
  const original = fixture();
  const next = structuredClone(original);
  next.cars.reverse();
  next.markers.reverse();
  expect(describeChanges(original, next)).toEqual([]);
  next.markers[0].quantity++;
  next.cars.find(c => c.pursuit)!.pursuit!.bounty++;
  expect(describeChanges(original, next)).toHaveLength(2);
});
