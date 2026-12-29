import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { bytesToHex, md5 } from '../../../core/md5';
import { verifySaveChecksum } from '../checksum';
import { CAR_BY_ID, REWARD_MARKER_MAX_SLOTS, SAVE_FILE_SIZE } from '../constants';
import { createDemoSaveBuffer } from '../demoSave';
import { readContainerCrcs } from '../../../core/eaCrc';
import { computeByteDiff } from '../../../core/diff';
import { getTotalBounty, getUsedMarkerSlots, parseSaveFile } from '../parser';
import { labelRegion } from '../regions';
import { serializeSaveFile } from '../serializer';
import { vltHash32 } from '../vltHash';

const crcsValid = (b: Uint8Array) => readContainerCrcs(b)!.every((c) => c.stored === c.computed);

describe('MD5 checksum engine', () => {
  it('matches RFC 1321 test vectors', () => {
    const enc = new TextEncoder();
    expect(bytesToHex(md5(enc.encode('')))).toBe('d41d8cd98f00b204e9800998ecf8427e');
    expect(bytesToHex(md5(enc.encode('abc')))).toBe('900150983cd24fb0d6963f7d28e17f72');
    expect(bytesToHex(md5(enc.encode('message digest')))).toBe('f96b697d7cb7938d525a2f31aaf161d0');
  });
});

describe('EA VLT Jenkins hash32', () => {
  it('matches verified NFS MW 2005 car hashes', () => {
    expect(vltHash32('gallardo')).toBe(0x7b2cc40b);
    expect(vltHash32('caymans')).toBe(0x41555beb);
    expect(vltHash32('lancerevo8')).toBe(0xcceefbb6);
    expect(vltHash32('elise')).toBe(0x313d4936);
  });
});

describe('Save parser, serializer & diff engine', () => {
  it('round-trips demo save with zero byte diffs', () => {
    const buf = createDemoSaveBuffer();
    expect(buf.length).toBe(SAVE_FILE_SIZE);
    const parsed = parseSaveFile(buf, 'ROCKPORT');
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    expect(parsed.profile.checksum.isValid).toBe(true);
    expect(parsed.profile.alias).toBe('ROCKPORT');
    expect(parsed.profile.cash).toBe(245500);
    expect(parsed.profile.cars.length).toBe(3);

    const out = serializeSaveFile(buf, parsed.profile);
    const diffs = computeByteDiff(buf, out, labelRegion);
    expect(diffs.length).toBe(0);
  });

  it('mutates cash, alias, car model, pursuit stats, and reallocates Junkman markers cleanly', () => {
    const buf = createDemoSaveBuffer();
    const parsed = parseSaveFile(buf, 'ROCKPORT');
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    const m3 = CAR_BY_ID.get('bmwm3gtre46')!;
    const edited = structuredClone(parsed.profile);
    edited.alias = 'RAZOR99';
    edited.cash = 9999999;
    edited.cars[0].vltHash = m3.vltHash;
    edited.cars[0].secondaryHash = m3.vltHash;
    edited.cars[0].pursuit!.bounty = 12345678;
    edited.cars[0].pursuit!.heat = 5.0;
    edited.cars[0].pursuit!.impoundStrikes = 0;

    // Reallocate markers: full set of 7 performance Junkman parts x 2 + 5 Get Out of Jail Free
    edited.markers = [
      { typeId: 1, quantity: 2 },
      { typeId: 2, quantity: 2 },
      { typeId: 3, quantity: 2 },
      { typeId: 4, quantity: 2 },
      { typeId: 5, quantity: 2 },
      { typeId: 6, quantity: 2 },
      { typeId: 7, quantity: 2 },
      { typeId: 17, quantity: 5 },
    ];
    expect(getUsedMarkerSlots(edited.markers)).toBe(19);
    expect(getUsedMarkerSlots(edited.markers)).toBeLessThanOrEqual(REWARD_MARKER_MAX_SLOTS);

    const out = serializeSaveFile(buf, edited);
    expect(verifySaveChecksum(out).isValid).toBe(true);
    expect(crcsValid(buf)).toBe(true);
    expect(crcsValid(out)).toBe(true);

    const reparsed = parseSaveFile(out, 'RAZOR99');
    expect(reparsed.ok).toBe(true);
    if (!reparsed.ok) return;

    expect(reparsed.profile.alias).toBe('RAZOR99');
    expect(reparsed.profile.cash).toBe(9999999);
    expect(reparsed.profile.cars[0].catalogId).toBe('bmwm3gtre46');
    expect(reparsed.profile.cars[0].pursuit?.bounty).toBe(12345678);
    expect(reparsed.profile.cars[0].pursuit?.heat).toBeCloseTo(5.0, 2);
    expect(getUsedMarkerSlots(reparsed.profile.markers)).toBe(19);

    const diffs = computeByteDiff(buf, out, labelRegion);
    expect(diffs.some((d) => d.region === 'Profile Cash')).toBe(true);
    expect(diffs.some((d) => d.region === 'MD5 Integrity Checksum')).toBe(true);
  });

  it('rejects invalid file sizes cleanly', () => {
    const bad = new Uint8Array(1024);
    const res = parseSaveFile(bad, 'bad');
    expect(res.ok).toBe(false);
  });

  it('parses and round-trips the attached real PC v1.3 save file bit-for-bit', ({ skip }) => {
    const realSavePath =
      process.env.NFSMW_TEST_SAVE ??
      '/Users/gerrit/.t3/userdata/attachments/b3b95948-3dba-4981-a78a-67c18373b1da-106327ad-7e58-4036-a815-9f74a7c7e867-bin.bin';
    if (!existsSync(realSavePath)) skip('Real PC v1.3 fixture missing. Set NFSMW_TEST_SAVE to its path.');

    const raw = new Uint8Array(readFileSync(realSavePath));
    const parsed = parseSaveFile(raw, 'name');
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    expect(parsed.profile.checksum.isValid).toBe(true);
    expect(parsed.profile.alias).toBe('name');
    expect(parsed.profile.cash).toBe(748275);
    expect(parsed.profile.cars.length).toBe(4);
    expect(parsed.profile.cars.map((c) => c.catalogId)).toEqual([
      'gallardo',
      'caymans',
      'lancerevo8',
      'elise',
    ]);
    expect(getTotalBounty(parsed.profile)).toBe(10035405);
    expect(getUsedMarkerSlots(parsed.profile.markers)).toBe(9);
    // Verified installed Junkman bitmasks from real save
    expect(parsed.profile.cars[0].performance?.junkmanMask).toBe(0x2d); // Gallardo (4 parts)
    expect(parsed.profile.cars[1].performance?.junkmanMask).toBe(0x00); // Cayman S
    expect(parsed.profile.cars[3].performance?.junkmanMask).toBe(0x3f); // Lotus Elise (6 parts)

    // Zero byte diffs on untouched round-trip!
    const roundTrip = serializeSaveFile(raw, parsed.profile);
    expect(computeByteDiff(raw, roundTrip, labelRegion).length).toBe(0);

    // Move Junkman Engine (bit 4 = 0x10) from Lotus Elise -> Cayman S
    const moved = structuredClone(parsed.profile);
    moved.cars[3].performance!.junkmanMask &= ~(1 << 4);
    moved.cars[1].performance!.junkmanMask |= 1 << 4;
    const patched = serializeSaveFile(raw, moved);
    expect(verifySaveChecksum(patched).isValid).toBe(true);
    expect(crcsValid(raw)).toBe(true);
    expect(crcsValid(patched)).toBe(true);
    const reparsed = parseSaveFile(patched, 'name');
    expect(reparsed.ok).toBe(true);
    if (!reparsed.ok) return;
    expect(reparsed.profile.cars[3].performance?.junkmanMask).toBe(0x2f);
    expect(reparsed.profile.cars[1].performance?.junkmanMask).toBe(0x10);
  });
});
