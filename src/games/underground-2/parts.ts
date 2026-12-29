/**
 * Performance parts and how the game combines them. IDs, levels and conflicts follow the
 * item table documented in the project named in THIRD-PARTY.txt.
 */
export type PartLevel = 0 | 1 | 2 | 3;
export const LEVEL_LABELS = ['Stock', 'Street', 'Pro', 'Extreme'];

export interface PartCategory {
  /** Position in the unique-part flags and in the stored totals. */
  index: number;
  name: string;
  /** Part IDs that each level's package adds. */
  packages: [number[], number[], number[]];
  /** Parts a later package replaces: once `by` is installed, `id` is taken out. */
  replaced: Array<{ id: number; by: number[] }>;
  /**
   * The total the game stores for Stock, Street, Pro and Extreme. Pro and Extreme, and Street for
   * weight reduction and turbo, were read from saves the game wrote. The other Street values are
   * half of Pro; the installed parts, not this figure, decide how the car drives.
   */
  totals: [number, number, number, number];
}

export const PART_CATEGORIES: PartCategory[] = [
  {
    index: 0,
    name: 'Weight reduction',
    packages: [[0, 1], [2, 3], [4, 5]],
    replaced: [],
    totals: [0, 0.9, 1.95, 3],
  },
  {
    index: 1,
    name: 'Transmission',
    packages: [[6, 7, 8], [9, 10], [11]],
    replaced: [{ id: 8, by: [9, 11] }, { id: 9, by: [11] }],
    totals: [0, 0.99, 1.98, 2.98],
  },
  {
    index: 2,
    name: 'Nitrous',
    packages: [[12], [13], [14]],
    replaced: [{ id: 12, by: [13, 14] }, { id: 13, by: [14] }],
    totals: [0, 1, 2, 3],
  },
  {
    index: 3,
    name: 'Engine',
    packages: [[15, 16, 17, 18], [19, 20, 21], [22, 23, 24, 25]],
    replaced: [{ id: 15, by: [19] }, { id: 17, by: [25] }, { id: 18, by: [22] }],
    totals: [0, 0.9, 1.8, 3],
  },
  {
    index: 4,
    name: 'Turbo',
    packages: [[26], [27], [28]],
    replaced: [{ id: 26, by: [27, 28] }, { id: 27, by: [28] }],
    totals: [0, 0.99, 1.98, 3],
  },
  {
    index: 5,
    name: 'Suspension',
    packages: [[29, 30], [31, 32, 36], [35, 37]],
    replaced: [{ id: 29, by: [31, 35] }, { id: 31, by: [35] }, { id: 32, by: [37] }],
    totals: [0, 0.92, 1.83, 3],
  },
  {
    index: 6,
    name: 'Brakes',
    packages: [[38, 39, 40], [41, 42], [43, 44]],
    replaced: [{ id: 38, by: [42] }, { id: 40, by: [41, 43] }, { id: 41, by: [43] }],
    totals: [0, 0.99, 1.98, 3],
  },
  {
    index: 7,
    name: 'ECU and fuel',
    packages: [[45, 48, 49, 50], [46, 47], [51, 52]],
    replaced: [{ id: 46, by: [51] }],
    totals: [0, 0.95, 1.89, 3],
  },
  {
    index: 8,
    name: 'Tires',
    packages: [[53], [54], [55]],
    replaced: [{ id: 53, by: [54, 55] }, { id: 54, by: [55] }],
    totals: [0, 0.99, 1.98, 3],
  },
];

/** Every part of a category, in ID order. */
export const categoryParts = (category: PartCategory) => category.packages.flat().sort((a, b) => a - b);

/** The parts a car has once every package up to `level` is bought. */
export function partsForLevel(category: PartCategory, level: PartLevel): number[] {
  const bought = new Set(category.packages.slice(0, level).flat());
  for (const { id, by } of category.replaced) if (by.some((part) => bought.has(part))) bought.delete(id);
  return [...bought].sort((a, b) => a - b);
}

/** The level whose parts are exactly these, or null for a mix. */
export function levelOfParts(category: PartCategory, installed: number[]): PartLevel | null {
  for (const level of [0, 1, 2, 3] as const) {
    const expected = partsForLevel(category, level);
    if (expected.length === installed.length && expected.every((id) => installed.includes(id))) return level;
  }
  return null;
}
