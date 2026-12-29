import type { Change } from '../types';
import { LEVEL_LABELS, PART_CATEGORIES, levelOfParts } from './parts';
import type { U2Profile } from './types';

export const stageLabel = (stage: number) =>
  stage === 0 ? 'Prologue' : stage === 6 ? 'Career finished' : stage <= 5 ? `Stage ${stage}` : `Unknown (${stage})`;

export const uniqueLabel = (name: string) => `Unique ${name.startsWith('ECU') ? name : name.toLowerCase()}`;

export function partsLabel(category: number, installed: number[]): string {
  const level = levelOfParts(PART_CATEGORIES[category], installed);
  return level === null ? `Mixed, ${installed.length} parts` : LEVEL_LABELS[level];
}

export function describeChanges(original: U2Profile, current: U2Profile): Change[] {
  const changes: Change[] = [];
  const add = (label: string, before: string, after: string) => {
    if (before !== after) changes.push({ label, before, after });
  };
  const money = (n: number) => `$${n.toLocaleString('en-US')}`;

  if (current.name.trim()) add('Driver name', original.name, current.name);
  add('Cash', money(original.cash), money(current.cash));
  add('Career stage', stageLabel(original.stage), stageLabel(current.stage));
  for (const car of current.cars) {
    const old = original.cars[car.slot];
    const prefix = `${car.name} (slot ${car.slot + 1}) · `;
    for (const { index, name } of PART_CATEGORIES) {
      add(prefix + name, partsLabel(index, old.parts[index]), partsLabel(index, car.parts[index]));
      add(prefix + uniqueLabel(name), old.uniques[index] ? 'Yes' : 'No', car.uniques[index] ? 'Yes' : 'No');
    }
  }
  return changes;
}
