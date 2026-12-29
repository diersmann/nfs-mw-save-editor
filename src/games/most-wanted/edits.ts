import {
  BLACKLIST_ROSTER,
  CAR_BY_ID,
  CAR_FLAG_CAREER,
  CAR_IDENTITY_MAX_SLOTS,
  CUSTOMIZATION_MAX_SLOTS,
  MARKER_CATALOG,
  PURSUIT_MAX_SLOTS,
  REWARD_MARKER_MAX_SLOTS,
} from './constants';
import { getTotalBounty, getUsedMarkerSlots } from './parser';
import type { CarPerformance, GarageCar, MarkerCategory, PursuitStats, RivalProgress, SaveProfile } from './types';

/* Every edit the page offers, as a function from one profile to the next. */

export const MONEY_MAX = 999_999_999;
export const ALL_JUNKMAN = 0x7f;
const FIRST_CAREER_PARTS_SLOT = 0x1f;

const clamp = (n: number, max: number) => Math.max(0, Math.min(max, Math.floor(Number.isFinite(n) ? n : 0)));

export const setCash = (p: SaveProfile, cash: number): SaveProfile => ({ ...p, cash: clamp(cash, MONEY_MAX) });

export const setAlias = (p: SaveProfile, alias: string, max: number): SaveProfile =>
  ({ ...p, alias: alias.replace(/[^\x20-\x7e]/g, '').slice(0, max) });

// Cars

export const editCar = (p: SaveProfile, slot: number, edit: (car: GarageCar) => GarageCar): SaveProfile =>
  ({ ...p, cars: p.cars.map((car) => (car.slotIndex === slot ? edit(car) : car)) });

export const withPursuit = (car: GarageCar, patch: Partial<PursuitStats>): GarageCar =>
  car.pursuit ? { ...car, pursuit: { ...car.pursuit, ...patch } } : car;

export const withParts = (car: GarageCar, patch: Partial<CarPerformance>): GarageCar =>
  car.performance ? { ...car, performance: { ...car.performance, ...patch } } : car;

export const ultimate = (car: GarageCar) => withParts(car, { levels: [3, 3, 3, 3, 3, 3, 3] });
export const maxParts = (car: GarageCar) => withParts(ultimate(car), { junkmanMask: ALL_JUNKMAN });
export const clearRecord = (car: GarageCar) => withPursuit(car, { heat: 1, impoundStrikes: 0 });
export const addBounty = (car: GarageCar, amount: number) =>
  withPursuit(car, { bounty: clamp((car.pursuit?.bounty ?? 0) + amount, MONEY_MAX) });

export const isMaxed = (car: GarageCar) =>
  !car.performance || (car.performance.junkmanMask === ALL_JUNKMAN && car.performance.levels.every((l) => l >= 3));
export const isClear = (car: GarageCar) =>
  !car.pursuit || (car.pursuit.heat <= 1 && car.pursuit.impoundStrikes === 0);

export const setLevel = (car: GarageCar, part: number, level: number): GarageCar =>
  withParts(car, { levels: car.performance?.levels.map((l, i) => (i === part ? level : l)) as CarPerformance['levels'] });

export const swapModel = (car: GarageCar, catalogId: string): GarageCar => {
  const item = CAR_BY_ID.get(catalogId);
  return item
    ? { ...car, vltHash: item.vltHash, secondaryHash: item.vltHash, catalogId: item.id, displayName: item.name }
    : car;
};

export const moveJunkman = (p: SaveProfile, from: number, to: number, bit: number): SaveProfile => ({
  ...p,
  cars: p.cars.map((car) => {
    const mask = car.performance?.junkmanMask ?? 0;
    if (car.slotIndex === from) return withParts(car, { junkmanMask: mask & ~bit });
    return car.slotIndex === to ? withParts(car, { junkmanMask: mask | bit }) : car;
  }),
});

const firstFree = (from: number, to: number, used: number[]) => {
  for (let n = from; n < to; n++) if (!used.includes(n)) return n;
  return null;
};

/** The slot a new car would take, or null when the garage is full. */
export const nextCarSlot = (p: SaveProfile) => firstFree(0, CAR_IDENTITY_MAX_SLOTS, p.cars.map((c) => c.slotIndex));

/** Adds a stock career car with a clean record in the next free slot. */
export function addCar(p: SaveProfile, catalogId: string): SaveProfile {
  const item = CAR_BY_ID.get(catalogId);
  const slotIndex = nextCarSlot(p);
  if (!item || slotIndex === null) return p;

  const pursuitSlot = firstFree(0, PURSUIT_MAX_SLOTS, p.cars.map((c) => c.careerSlot));
  const usedParts = p.cars.map((c) => c.partsSlot);
  const usual = FIRST_CAREER_PARTS_SLOT + slotIndex;
  const partsSlot = usual < CUSTOMIZATION_MAX_SLOTS && !usedParts.includes(usual)
    ? usual
    : firstFree(FIRST_CAREER_PARTS_SLOT, CUSTOMIZATION_MAX_SLOTS, usedParts);

  const car: GarageCar = {
    slotIndex,
    handle: p.cars.reduce((max, c) => (c.handle !== 0xffffffff ? Math.max(max, c.handle) : max), 0x50) + 1,
    vltHash: item.vltHash,
    secondaryHash: item.vltHash,
    locationFlags: CAR_FLAG_CAREER,
    partsSlot: partsSlot ?? 0xff,
    careerSlot: pursuitSlot ?? 0xff,
    catalogId: item.id,
    displayName: item.name,
    pursuit: pursuitSlot === null ? null : {
      pursuitSlot, careerSlotByte: pursuitSlot, maxImpoundStrikes: 3, impoundStrikes: 0, heat: 1, bounty: 0, escapes: 0, busts: 0,
    },
    performance: partsSlot === null ? null : { levels: [0, 0, 0, 0, 0, 0, 0], junkmanMask: 0 },
  };
  return { ...p, cars: [...p.cars, car].sort((a, b) => a.slotIndex - b.slotIndex) };
}

// Backroom

export const markerIds = (category: MarkerCategory) =>
  MARKER_CATALOG.filter((m) => m.category === category).map((m) => m.typeId);

export const markerCount = (p: SaveProfile, typeId: number) => p.markers.find((m) => m.typeId === typeId)?.quantity ?? 0;

export const freeMarkerSlots = (p: SaveProfile) => Math.max(0, REWARD_MARKER_MAX_SLOTS - getUsedMarkerSlots(p.markers));

export function setMarker(p: SaveProfile, typeId: number, quantity: number): SaveProfile {
  const next = clamp(quantity, markerCount(p, typeId) + freeMarkerSlots(p));
  return {
    ...p,
    markers: [...p.markers.filter((m) => m.typeId !== typeId), ...(next ? [{ typeId, quantity: next }] : [])]
      .sort((a, b) => a.typeId - b.typeId),
  };
}

/** Adds one of each id, or nothing at all when they don't all fit. */
export const addMarkers = (p: SaveProfile, ids: number[]): SaveProfile =>
  ids.length > freeMarkerSlots(p) ? p : ids.reduce((next, id) => setMarker(next, id, markerCount(next, id) + 1), p);

// Blacklist

export const setProgress = (p: SaveProfile, rank: number, patch: Partial<Pick<RivalProgress, 'wins' | 'milestones'>>): SaveProfile => ({
  ...p,
  progress: p.progress?.map((r, i) => {
    if (i !== rank - 1) return r;
    const next = { ...r, ...patch };
    return { ...next, wins: clamp(next.wins, r.winsTotal), milestones: clamp(next.milestones, r.milestonesTotal) };
  }) ?? null,
});

/** What the career still needs before it can face this rival. */
export function missingFor(p: SaveProfile, rank: number) {
  const rival = BLACKLIST_ROSTER[rank - 1];
  const progress = p.progress?.[rank - 1];
  return {
    bounty: Math.max(0, rival.bountyTarget - getTotalBounty(p)),
    wins: progress ? Math.max(0, rival.racesRequired - progress.wins) : 0,
    milestones: progress ? Math.max(0, rival.milestonesRequired - progress.milestones) : 0,
  };
}

/** The car that takes added bounty: the one being driven, or the first with a pursuit record. */
export const bountyCar = (p: SaveProfile): GarageCar | undefined =>
  p.cars.find((c) => c.handle === p.activeCarHandle && c.pursuit) ?? p.cars.find((c) => c.pursuit);

/** Raises race wins and milestones to what this rival needs. Never lowers them. */
export function completeRival(p: SaveProfile, rank: number): SaveProfile {
  const { wins, milestones } = missingFor(p, rank);
  const now = p.progress?.[rank - 1];
  return now ? setProgress(p, rank, { wins: now.wins + wins, milestones: now.milestones + milestones }) : p;
}

export function addMissingBounty(p: SaveProfile, rank: number): SaveProfile {
  const car = bountyCar(p);
  const { bounty } = missingFor(p, rank);
  return car && bounty ? editCar(p, car.slotIndex, (c) => addBounty(c, bounty)) : p;
}
