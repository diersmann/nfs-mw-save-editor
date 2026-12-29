import { PART_CATEGORIES, levelOfParts, partsForLevel, type PartLevel } from './parts';
import type { U2Car, U2Profile } from './types';

/* Every edit the page offers, as a function from one profile to the next. */

const EXTREME = 3;

export const editCar = (p: U2Profile, slot: number, edit: (car: U2Car) => U2Car): U2Profile =>
  ({ ...p, cars: p.cars.map((car) => (car.slot === slot && car.state === 'owned' ? edit(car) : car)) });

/** Leaves locked and empty slots alone. */
export const editOwned = (p: U2Profile, edit: (car: U2Car) => U2Car): U2Profile =>
  ({ ...p, cars: p.cars.map((car) => (car.state === 'owned' ? edit(car) : car)) });

export const ownedCars = (p: U2Profile) => p.cars.filter((car) => car.state === 'owned');

export const setLevel = (car: U2Car, category: number, level: PartLevel): U2Car =>
  ({ ...car, parts: car.parts.map((ids, i) => (i === category ? partsForLevel(PART_CATEGORIES[i], level) : ids)) });

export const setAllLevels = (car: U2Car, level: PartLevel): U2Car =>
  ({ ...car, parts: PART_CATEGORIES.map((category) => partsForLevel(category, level)) });

export const toggleUnique = (car: U2Car, category: number): U2Car =>
  ({ ...car, uniques: car.uniques.map((on, i) => (i === category ? !on : on)) });

export const setAllUniques = (car: U2Car, on: boolean): U2Car => ({ ...car, uniques: car.uniques.map(() => on) });
export const maxCar = (car: U2Car): U2Car => setAllUniques(setAllLevels(car, EXTREME), true);

/** The level every category shares, or null when they differ. */
export function commonLevel(car: U2Car): PartLevel | null {
  const levels = PART_CATEGORIES.map((category) => levelOfParts(category, car.parts[category.index]));
  return levels.every((level) => level === levels[0]) ? levels[0] : null;
}

export const uniqueCount = (car: U2Car) => car.uniques.filter(Boolean).length;
export const isMaxed = (car: U2Car) => commonLevel(car) === EXTREME && car.uniques.every(Boolean);
