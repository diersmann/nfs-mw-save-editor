import { repairSaveChecksum } from '../checksum';
import {
  ACTIVE_CAR_HANDLE_OFFSET,
  ALIAS_OFFSET,
  BLACKLIST_ROSTER,
  BLACKLIST_RANK_OFFSET,
  CAR_FLAG_CAREER,
  CAR_FLAG_PINK_SLIP,
  CAR_IDENTITY_MAX_SLOTS,
  CAR_IDENTITY_OFFSET,
  CAR_IDENTITY_STRIDE,
  CASH_OFFSET,
  CUSTOMIZATION_BLOCK_OFFSET,
  CUSTOMIZATION_RECORD_STRIDE,
  JUNKMAN_MASK_REL_OFFSET,
  PERF_LEVELS_REL_OFFSET,
  PURSUIT_BLOCK_OFFSET,
  PURSUIT_MAX_SLOTS,
  PURSUIT_RECORD_STRIDE,
  REWARD_MARKER_STRIDE,
  REWARD_MARKERS_OFFSET,
  SAVE_FILE_SIZE,
} from '../constants';
import { GAME_SECTION_OFFSET, RACE_STRIDE, RACE_TABLE_OFFSET, signGameSection } from '../progress';
import { RIVAL_RACES } from '../rivalRaces';
import { vltHash32 } from '../vltHash';

/**
 * Generates a structurally valid 63,596-byte PC v1.3 MC02 save buffer
 * with valid MD5 checksum for instant exploration and testing.
 */
export function createSampleSave(): Uint8Array {
  const buf = new Uint8Array(SAVE_FILE_SIZE);
  const view = new DataView(buf.buffer);

  // MC02 header
  buf[0] = 0x32; // '2'
  buf[1] = 0x30; // '0'
  buf[2] = 0x43; // 'C'
  buf[3] = 0x4d; // 'M'
  view.setUint32(0x04, SAVE_FILE_SIZE, true);
  view.setUint32(0x08, 8, true);
  view.setUint32(0x0c, SAVE_FILE_SIZE - 0x24, true);
  view.setUint32(0x20, SAVE_FILE_SIZE - 0x24, true);

  // Profile basics
  view.setUint32(ACTIVE_CAR_HANDLE_OFFSET, 0x51, true);
  view.setUint8(BLACKLIST_RANK_OFFSET, 6); // Targeting Ming (#6)
  view.setUint32(CASH_OFFSET, 245500, true);

  // Alias: ROCKPORT
  const alias = 'ROCKPORT';
  for (let i = 0; i < alias.length; i++) {
    buf[ALIAS_OFFSET + i] = alias.charCodeAt(i);
  }

  // Reward / Junkman markers
  const sampleMarkers = [
    2, // Junkman Engine
    4, // Junkman Supercharger
    6, // Junkman Tires
    17, // Get Out of Jail Free
    17, // Get Out of Jail Free
    20, // Extra Impound Strike
  ];
  sampleMarkers.forEach((typeId, idx) => {
    const base = REWARD_MARKERS_OFFSET + idx * REWARD_MARKER_STRIDE;
    buf[base] = typeId;
    buf[base + 8] = 1;
  });

  // Initialize empty car slots with 0xFFFFFFFF handle and 0xFFFF / 0xCDCD tail
  for (let s = 0; s < CAR_IDENTITY_MAX_SLOTS; s++) {
    const base = CAR_IDENTITY_OFFSET + s * CAR_IDENTITY_STRIDE;
    view.setUint32(base, 0xffffffff, true);
    buf[base + 0x10] = 0xff;
    buf[base + 0x11] = 0xff;
    buf[base + 0x12] = 0xcd;
    buf[base + 0x13] = 0xcd;
  }

  // Initialize pursuit slots with 0xCD
  buf.fill(0xcd, PURSUIT_BLOCK_OFFSET, PURSUIT_BLOCK_OFFSET + PURSUIT_MAX_SLOTS * PURSUIT_RECORD_STRIDE);

  // Populate 3 realistic career cars
  const sampleCars = [
    {
      slot: 0,
      handle: 0x51,
      id: 'gallardo',
      flags: CAR_FLAG_CAREER | CAR_FLAG_PINK_SLIP,
      heat: 3.45,
      bounty: 1485000,
      escapes: 9,
      busts: 1,
      strikes: 1,
      maxStrikes: 3,
      levels: [2, 3, 2, 3, 3, 2, 3],
      junkmanMask: 0x2d,
    },
    {
      slot: 1,
      handle: 0x52,
      id: 'caymans',
      flags: CAR_FLAG_CAREER | CAR_FLAG_PINK_SLIP,
      heat: 2.1,
      bounty: 640250,
      escapes: 6,
      busts: 0,
      strikes: 0,
      maxStrikes: 3,
      levels: [2, 2, 2, 2, 2, 1, 2],
      junkmanMask: 0x10,
    },
    {
      slot: 2,
      handle: 0x53,
      id: 'cobaltss',
      flags: CAR_FLAG_CAREER,
      heat: 1.0,
      bounty: 195400,
      escapes: 4,
      busts: 0,
      strikes: 0,
      maxStrikes: 3,
      levels: [1, 1, 1, 1, 1, 1, 1],
      junkmanMask: 0x00,
    },
  ];

  for (const c of sampleCars) {
    const hash = vltHash32(c.id);
    const base = CAR_IDENTITY_OFFSET + c.slot * CAR_IDENTITY_STRIDE;
    view.setUint32(base + 0x00, c.handle, true);
    view.setUint32(base + 0x04, hash, true);
    view.setUint32(base + 0x08, hash, true);
    view.setUint16(base + 0x0c, c.flags, true);
    view.setUint16(base + 0x0e, 0x000f, true);
    view.setUint8(base + 0x10, 0x1f + c.slot);
    view.setUint8(base + 0x11, c.slot);

    const pBase = PURSUIT_BLOCK_OFFSET + c.slot * PURSUIT_RECORD_STRIDE;
    buf.fill(0, pBase, pBase + PURSUIT_RECORD_STRIDE);
    buf[pBase + 0x00] = c.slot;
    buf[pBase + 0x01] = 0xcd;
    buf[pBase + 0x02] = c.maxStrikes;
    buf[pBase + 0x03] = c.strikes;
    buf[pBase + 0x06] = 0x01;
    buf[pBase + 0x0a] = 0xcd;
    buf[pBase + 0x0b] = 0xcd;
    view.setFloat32(pBase + 0x0c, c.heat, true);
    view.setUint32(pBase + 0x10, c.bounty, true);
    view.setUint16(pBase + 0x14, c.escapes, true);
    view.setUint16(pBase + 0x16, c.busts, true);

    const partsSlot = 0x1f + c.slot;
    const cBase = CUSTOMIZATION_BLOCK_OFFSET + partsSlot * CUSTOMIZATION_RECORD_STRIDE;
    for (let idx = 0; idx < 7; idx++) {
      view.setUint32(cBase + PERF_LEVELS_REL_OFFSET + idx * 4, c.levels[idx], true);
    }
    view.setUint32(cBase + JUNKMAN_MASK_REL_OFFSET, c.junkmanMask, true);
  }

  writeSampleProgress(buf, view);
  repairSaveChecksum(buf);
  return buf;
}

/** Everyone below Ming (#6) beaten, and a start made on Ming's races and milestones. */
function writeSampleProgress(buf: Uint8Array, view: DataView) {
  const wins = (rank: number) => rank > 6 ? BLACKLIST_ROSTER[rank - 1].racesRequired : rank === 6 ? 3 : 0;
  const done = (rank: number) => rank > 6 ? BLACKLIST_ROSTER[rank - 1].milestonesRequired : rank === 6 ? 2 : 0;
  const milestones = BLACKLIST_ROSTER.flatMap(({ rank }) =>
    Array.from({ length: rank > 10 ? 3 : 4 }, (_, i) => ({ rank, done: i < done(rank) })));
  const traps = BLACKLIST_ROSTER.flatMap(({ rank }) =>
    Array.from({ length: rank > 10 ? 2 : 3 }, (_, i) => ({ rank, done: i < done(rank) - 4 })));

  const base = GAME_SECTION_OFFSET;
  buf.set([0x47, 0x61, 0x6d, 0x65], base + 0x10); // "Game"
  view.setUint32(base + 0x24, milestones.length, true);
  view.setUint32(base + 0x28, traps.length, true);
  view.setUint32(base + 0x34, 4 + BLACKLIST_ROSTER.length * 8, true);

  let at = base + 0x80;
  const align = () => { at = base + ((at - base + 15) & ~15); };
  for (const m of milestones) {
    buf[at + 8] = m.done ? 4 : m.rank === 6 ? 2 : 1;
    view.setUint16(at + 10, m.rank, true);
    view.setFloat32(at + 12, 100, true);
    view.setFloat32(at + 16, m.done ? 100 : 0, true);
    at += 0x14;
  }
  align();
  for (const t of traps) {
    view.setUint16(at, t.done ? 5 : t.rank >= 6 ? 3 : 0, true);
    view.setUint16(at + 2, t.rank, true);
    view.setFloat32(at + 12, 60, true);
    view.setFloat32(at + 16, t.done ? 60 : 0, true);
    at += 0x14;
  }
  align();
  view.setUint32(at, BLACKLIST_ROSTER.length, true);
  at += 4;
  for (const { rank } of BLACKLIST_ROSTER) {
    [rank, 4, done(rank), wins(rank)].forEach((n, i) => view.setUint16(at + i * 2, n, true));
    at += 8;
  }
  signGameSection(buf);

  let race = RACE_TABLE_OFFSET;
  RIVAL_RACES.forEach((hashes, i) => hashes.forEach((hash, n) => {
    view.setUint32(race, hash, true);
    view.setUint32(race + 4, n < wins(i + 1) ? 0xe : i + 1 >= 6 ? 0xc : 0, true);
    race += RACE_STRIDE;
  }));
}
