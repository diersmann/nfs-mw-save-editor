import { describe, expect, it } from 'vitest';
import { bytesToHex, md5 } from '../../../core/md5';
import { BLACKLIST_ROSTER, REWARD_MARKER_MAX_SLOTS } from '../constants';
import { createDemoSaveBuffer } from '../demoSave';
import { describeChanges } from '../changes';
import * as edits from '../edits';
import { getTotalBounty, getUsedMarkerSlots, parseSaveFile } from '../parser';
import { serializeSaveFile } from '../serializer';
import type { SaveProfile } from '../types';

const buffer = createDemoSaveBuffer();
function load(bytes = buffer): SaveProfile {
  const result = parseSaveFile(bytes, 'ROCKPORT');
  if (!result.ok) throw new Error(result.error);
  return result.profile;
}
const reload = (p: SaveProfile) => load(serializeSaveFile(buffer, p));

describe('race wins and milestones', () => {
  it('reads both for every rival', () => {
    const { progress } = load();
    expect(progress).toHaveLength(15);
    expect(progress![5]).toMatchObject({ wins: 3, milestones: 2 });
    expect(progress![14]).toMatchObject({ wins: 3, milestones: 3 });
  });

  it('writes any total in either direction, with both checksums valid', () => {
    const start = load();
    for (const rival of BLACKLIST_ROSTER) {
      const { winsTotal, milestonesTotal } = start.progress![rival.rank - 1];
      for (const [wins, milestones] of [[winsTotal, milestonesTotal], [0, 0], [1, milestonesTotal - 1]]) {
        const edited = edits.setProgress(start, rival.rank, { wins, milestones });
        const bytes = serializeSaveFile(buffer, edited);
        const after = load(bytes);
        expect(after.progress).toEqual(edited.progress);
        expect(after.checksum.isValid).toBe(true);
        expect(bytesToHex(bytes.subarray(0x34, 0x44))).toBe(bytesToHex(md5(bytes.subarray(0x44, 0x4034))));
      }
    }
  });

  it('restores the original bytes when the totals go back', () => {
    const start = load();
    const there = edits.setProgress(start, 6, { wins: 7, milestones: 0 });
    const back = edits.setProgress(there, 6, { wins: 3, milestones: 2 });
    expect(serializeSaveFile(buffer, back)).toEqual(buffer);
  });

  it('is left alone when the career data fails its own checksum', () => {
    const broken = buffer.slice();
    broken[0x100] ^= 1;
    const profile = load(broken);
    expect(profile.progress).toBeNull();
    expect(edits.completeRival(profile, 6)).toBe(profile);
    expect(serializeSaveFile(broken, edits.setCash(profile, 5)).subarray(0x34, 0x4034)).toEqual(broken.subarray(0x34, 0x4034));
  });

  it('completes one rival without touching the others', () => {
    const start = load();
    const done = edits.addMissingBounty(edits.completeRival(start, 5), 5);
    expect(edits.missingFor(done, 5)).toEqual({ bounty: 0, wins: 0, milestones: 0 });
    expect(getTotalBounty(done)).toBe(3050000);
    expect(describeChanges(start, done).map((c) => c.label)).toEqual([
      'Webster · Race wins', 'Webster · Milestones', 'Lamborghini Gallardo (slot 1) · Bounty',
    ]);
    expect(describeChanges(done, reload(done))).toEqual([]);
  });
});

describe('shortcuts', () => {
  it('adds a whole Junkman set or nothing', () => {
    const set = edits.markerIds('performance');
    expect(set).toHaveLength(7);
    let p = load();
    for (let i = 0; i < 20; i++) p = edits.addMarkers(p, set);
    expect(getUsedMarkerSlots(p.markers)).toBe(6 + 7 * 7);
    expect(edits.addMarkers(p, set)).toBe(p);
    p = edits.setMarker(p, 17, 999);
    expect(getUsedMarkerSlots(p.markers)).toBe(REWARD_MARKER_MAX_SLOTS);
    expect(reload(p).markers).toEqual(p.markers);
  });

  it('maxes parts and clears records on every car', () => {
    const start = load();
    const p = { ...start, cars: start.cars.map(edits.maxParts).map(edits.clearRecord) };
    expect(p.cars.every((c) => edits.isMaxed(c) && edits.isClear(c))).toBe(true);
    expect(reload(p).cars).toEqual(p.cars);
  });

  it('fills the garage without two cars sharing a parts or pursuit record', () => {
    let p = load();
    while (edits.nextCarSlot(p) !== null) p = edits.addCar(p, 'gti');
    expect(p.cars).toHaveLength(75);
    const unique = (values: number[]) => new Set(values).size === values.length;
    expect(unique(p.cars.map((c) => c.handle))).toBe(true);
    expect(unique(p.cars.filter((c) => c.performance).map((c) => c.partsSlot))).toBe(true);
    expect(unique(p.cars.filter((c) => c.pursuit).map((c) => c.careerSlot))).toBe(true);
    expect(edits.addCar(p, 'gti')).toBe(p);
    expect(reload(p).cars).toEqual(p.cars);
  });

  it('moves a Junkman part between cars', () => {
    const p = edits.moveJunkman(load(), 0, 2, 1);
    expect(p.cars.map((c) => c.performance!.junkmanMask & 1)).toEqual([0, 0, 1]);
  });
});
