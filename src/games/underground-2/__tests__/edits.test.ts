import { describe, expect, it } from 'vitest';
import { splitName, CAR_NAMES, nameHash } from '../cars';
import { describeChanges } from '../changes';
import { createSampleSave } from './sampleSave';
import * as edits from '../edits';
import { parseSave, serializeSave } from '../save';
import type { U2Profile } from '../types';

const buffer = createSampleSave();
function load(bytes = buffer): U2Profile {
  const result = parseSave(bytes, 'BAYVIEW');
  if (!result.ok) throw new Error(result.error);
  return result.profile;
}
const reload = (p: U2Profile) => load(serializeSave(buffer, p));

describe('shortcuts', () => {
  it('maxes every owned car and leaves the other slots alone', () => {
    const start = load();
    const p = edits.editOwned(start, edits.maxCar);
    expect(edits.ownedCars(p).every(edits.isMaxed)).toBe(true);
    expect(p.cars.filter((c) => c.state !== 'owned')).toEqual(start.cars.filter((c) => c.state !== 'owned'));
    expect(reload(p).cars).toEqual(p.cars);
  });

  it('edits one category of one car', () => {
    const start = load();
    const p = edits.editCar(start, 0, (c) => edits.toggleUnique(edits.setLevel(c, 0, 0), 0));
    expect(describeChanges(start, p)).toHaveLength(2);
    expect(p.cars.slice(1)).toEqual(start.cars.slice(1));
    expect(reload(p).cars).toEqual(p.cars);
  });

  it('knows when all categories share a level', () => {
    const [car] = load().cars;
    expect(edits.commonLevel(car)).toBeNull();
    expect(edits.commonLevel(edits.setAllLevels(car, 2))).toBe(2);
    expect(edits.uniqueCount(edits.setAllUniques(car, false))).toBe(0);
  });

  it('refuses to edit a slot without a car', () => {
    const start = load();
    const vacant = start.cars.find((c) => c.state !== 'owned')!;
    expect(edits.editCar(start, vacant.slot, edits.maxCar).cars).toEqual(start.cars);
  });
});

it('splits every car name into make and model', () => {
  for (const [id, name] of Object.entries(CAR_NAMES)) {
    const { make, model } = splitName(nameHash(id));
    expect(`${make} ${model}`).toBe(name);
  }
  expect(splitName(1).make).toBe('');
});
