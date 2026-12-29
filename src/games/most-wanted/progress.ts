import { bytesToHex, md5 } from '../../core/md5';
import { BLACKLIST_ROSTER } from './constants';
import { RIVAL_RACES } from './rivalRaces';
import type { RivalProgress } from './types';

/*
 * Race wins live in a fixed table of race records. Milestones and speed traps live
 * in the "Game" section near the start of the file, which has its own MD5 and whose
 * tables move with the counts in its header. The game counts both towards a rival's
 * milestones, and caches the totals per rival in the same section.
 */
export const GAME_SECTION_OFFSET = 0x34;
export const GAME_SECTION_END = 0x4034;
export const RACE_TABLE_OFFSET = 0x42c1;
export const RACE_TABLE_SLOTS = 248;
export const RACE_STRIDE = 0x10;

const GAME_DATA_START = GAME_SECTION_OFFSET + 0x10;
const HEADER_SIZE = 0x80;
const TIMER_STRIDE = 0x20;
const MILESTONE_TYPE_STRIDE = 0x10;
const ENTRY_STRIDE = 0x14; // milestones and speed traps

const RACE_DONE = 0x2;
const RACE_WON = 0x2 | 0x4 | 0x8; // done in career, unlocked in quick race and career
const RACE_UNLOCKED = 0x8;

const MILESTONE_LOCKED = 1;
const MILESTONE_AVAILABLE = 2;
const MILESTONE_AWARDED = 4;

const TRAP_UNLOCKED = 1;
const TRAP_ACTIVE = 2;
const TRAP_DONE = 4;

interface Entry {
  offset: number;
  done: boolean;
  unlocked: boolean;
  kind: 'race' | 'milestone' | 'trap';
}

interface RivalEntries {
  races: Entry[];
  milestones: Entry[];
  /** Offset of the cached totals (u16 milestones, u16 race wins), if the save has them. */
  cache: number | null;
}

const align = (n: number) => (n + 15) & ~15;

/** Finds every race, milestone and speed trap per rival, or null if anything looks off. */
function locate(buffer: Uint8Array): RivalEntries[] | null {
  const view = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength);
  const u32 = (o: number) => view.getUint32(o, true);
  const u16 = (o: number) => view.getUint16(o, true);
  if (u32(GAME_DATA_START) !== 0x656d6147) return null; // "Game"
  const stored = bytesToHex(buffer.subarray(GAME_SECTION_OFFSET, GAME_DATA_START));
  if (stored !== bytesToHex(md5(buffer.subarray(GAME_DATA_START, GAME_SECTION_END)))) return null;

  const [blocks, timers, types, milestones, traps] = [0, 4, 8, 12, 16].map((o) => u32(GAME_SECTION_OFFSET + 0x18 + o));
  const spotBits = u32(GAME_SECTION_OFFSET + 0x30);
  const cacheBytes = u32(GAME_SECTION_OFFSET + 0x34);
  if ([blocks, timers, types, milestones, traps].some((n) => n > 1024) || spotBits > 8192 || cacheBytes > 1024) return null;

  // Offsets are relative to the section, because that is what the game aligns to.
  const limit = GAME_SECTION_END - GAME_SECTION_OFFSET;
  let at = HEADER_SIZE;
  for (let i = 0; i < blocks; i++) {
    if (at + 8 > limit) return null;
    at += ((u32(GAME_SECTION_OFFSET + at + 4) + 23) & ~15) >>> 0;
  }
  const milestoneBase = align(align(align(at) + timers * TIMER_STRIDE) + types * MILESTONE_TYPE_STRIDE);
  const trapBase = align(milestoneBase + milestones * ENTRY_STRIDE);
  const cacheBase = align(align(trapBase + traps * ENTRY_STRIDE) + (spotBits >> 3));
  if (cacheBase + cacheBytes > limit) return null;

  const rivals: RivalEntries[] = BLACKLIST_ROSTER.map(() => ({ races: [], milestones: [], cache: null }));

  for (let i = 0; i < milestones; i++) {
    const offset = GAME_SECTION_OFFSET + milestoneBase + i * ENTRY_STRIDE;
    const state = buffer[offset + 8];
    const rival = rivals[u16(offset + 10) - 1];
    if (state < MILESTONE_LOCKED || state > MILESTONE_AWARDED) return null;
    rival?.milestones.push({ offset, kind: 'milestone', done: state === MILESTONE_AWARDED, unlocked: state !== MILESTONE_LOCKED });
  }
  for (let i = 0; i < traps; i++) {
    const offset = GAME_SECTION_OFFSET + trapBase + i * ENTRY_STRIDE;
    const flags = u16(offset);
    if (flags > 0xf) return null;
    rivals[u16(offset + 2) - 1]?.milestones.push({
      offset, kind: 'trap', done: (flags & TRAP_DONE) !== 0, unlocked: (flags & TRAP_UNLOCKED) !== 0,
    });
  }

  if (cacheBytes >= 4) {
    const count = u32(GAME_SECTION_OFFSET + cacheBase);
    if (count * 8 + 4 !== cacheBytes) return null;
    for (let i = 0; i < count; i++) {
      const offset = GAME_SECTION_OFFSET + cacheBase + 4 + i * 8;
      if (u16(offset + 2) !== 4) return null;
      const rival = rivals[u16(offset) - 1];
      if (rival) rival.cache = offset + 4;
    }
  }

  const rivalOf = new Map(RIVAL_RACES.flatMap((hashes, i) => hashes.map((hash) => [hash, i] as const)));
  for (let i = 0; i < RACE_TABLE_SLOTS; i++) {
    const offset = RACE_TABLE_OFFSET + i * RACE_STRIDE;
    const rival = rivalOf.get(u32(offset));
    if (rival === undefined) continue;
    const flags = u32(offset + 4);
    rivals[rival].races.push({
      offset, kind: 'race', done: (flags & RACE_DONE) !== 0, unlocked: (flags & RACE_UNLOCKED) !== 0,
    });
  }

  const complete = BLACKLIST_ROSTER.every((r) =>
    rivals[r.rank - 1].races.length >= r.racesRequired && rivals[r.rank - 1].milestones.length >= r.milestonesRequired);
  return complete ? rivals : null;
}

const countDone = (entries: Entry[]) => entries.filter((e) => e.done).length;

/** Race wins and milestones per rival (index 0 is #1), or null when the save can't be read safely. */
export function readProgress(buffer: Uint8Array): RivalProgress[] | null {
  return locate(buffer)?.map((r) => ({
    wins: countDone(r.races),
    winsTotal: r.races.length,
    milestones: countDone(r.milestones),
    milestonesTotal: r.milestones.length,
  })) ?? null;
}

/** Entries whose state has to flip to reach `target`: unlocked ones first, undone from the end. */
function toFlip(entries: Entry[], target: number): Entry[] {
  const done = entries.filter((e) => e.done);
  if (target < done.length) return done.slice(Math.max(0, target));
  const open = entries.filter((e) => !e.done);
  return [...open.filter((e) => e.unlocked), ...open.filter((e) => !e.unlocked)].slice(0, target - done.length);
}

/**
 * Writes the wanted totals into `out`, a copy of `original`. Always works from the
 * original's flags, so going back to the original totals restores its exact bytes.
 */
export function writeProgress(out: Uint8Array, original: Uint8Array, progress: RivalProgress[] | null): void {
  if (!progress) return;
  const before = readProgress(original);
  if (!before || before.every((b, i) => b.wins === progress[i].wins && b.milestones === progress[i].milestones)) return;
  const rivals = locate(original)!;
  const view = new DataView(out.buffer, out.byteOffset, out.byteLength);

  rivals.forEach((rival, i) => {
    for (const { offset, kind, done } of [
      ...toFlip(rival.races, progress[i].wins),
      ...toFlip(rival.milestones, progress[i].milestones),
    ]) {
      if (kind === 'race') {
        const flags = view.getUint32(offset + 4, true);
        view.setUint32(offset + 4, (done ? flags & ~RACE_DONE : flags | RACE_WON) >>> 0, true);
      } else if (kind === 'milestone') {
        out[offset + 8] = done ? MILESTONE_AVAILABLE : MILESTONE_AWARDED;
        view.setFloat32(offset + 16, done ? 0 : view.getFloat32(offset + 12, true), true);
      } else {
        const flags = view.getUint16(offset, true);
        view.setUint16(offset, done
          ? (flags & ~TRAP_DONE) | TRAP_UNLOCKED | TRAP_ACTIVE
          : (flags & ~TRAP_ACTIVE) | TRAP_UNLOCKED | TRAP_DONE, true);
        view.setFloat32(offset + 16, done ? 0 : view.getFloat32(offset + 12, true), true);
      }
    }
    const { wins, milestones } = progress[i];
    if (rival.cache !== null && (wins !== before[i].wins || milestones !== before[i].milestones)) {
      view.setUint16(rival.cache, milestones, true);
      view.setUint16(rival.cache + 2, wins, true);
    }
  });
  signGameSection(out);
}

export function signGameSection(buffer: Uint8Array): void {
  buffer.set(md5(buffer.subarray(GAME_DATA_START, GAME_SECTION_END)), GAME_SECTION_OFFSET);
}
