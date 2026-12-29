import { BLACKLIST_ROSTER, CAR_FLAG_CAREER, CAR_FLAG_MY_CARS, CAR_FLAG_PINK_SLIP, MARKER_BY_ID, PERF_CATEGORIES, PERF_TIER_LABELS } from './constants';
import type { SaveProfile } from './types';

export function describeChanges(original: SaveProfile, current: SaveProfile) {
  const changes: { label: string; before: string; after: string }[] = [];
  const format = (v: string | number) => typeof v === 'number' ? v.toLocaleString('en-US') : v || '(empty)';
  function add(label: string, before: string | number, after: string | number) {
    if (before !== after) changes.push({ label, before: format(before), after: format(after) });
  }

  add('Alias', original.alias, current.alias);
  add('Cash', '$' + format(original.cash), '$' + format(current.cash));
  add('Blacklist target', '#' + original.currentBlacklistRank, '#' + current.currentBlacklistRank);
  current.progress?.forEach((now, i) => {
    const was = original.progress?.[i];
    if (!was) return;
    const { alias } = BLACKLIST_ROSTER[i];
    add(alias + ' · Race wins', was.wins, now.wins);
    add(alias + ' · Milestones', was.milestones, now.milestones);
  });
  const active = (p: SaveProfile) => p.cars.find(c => c.handle === p.activeCarHandle);
  const name = (p: SaveProfile) => {
    const car = active(p);
    return car ? car.displayName + ' · slot ' + (car.slotIndex + 1) : 'Unknown';
  };
  if (original.activeCarHandle !== current.activeCarHandle) add('Active car', name(original), name(current));

  const counts = (p: SaveProfile) => new Map(p.markers.map(m => [m.typeId, m.quantity]));
  const from = counts(original), to = counts(current);
  for (const id of new Set([...from.keys(), ...to.keys()])) {
    add(MARKER_BY_ID.get(id)?.name ?? 'Marker ' + id, from.get(id) ?? 0, to.get(id) ?? 0);
  }

  for (const car of current.cars) {
    const prev = original.cars.find(c => c.slotIndex === car.slotIndex);
    const slot = 'Garage slot ' + (car.slotIndex + 1);
    add(slot, prev?.displayName ?? 'Empty', car.displayName);
    if (!prev) continue;
    const prefix = car.displayName + ' (slot ' + (car.slotIndex + 1) + ') · ';
    const toggle = (label: string, a: number, b: number, bit: number) =>
      add(prefix + label, a & bit ? 'Yes' : 'No', b & bit ? 'Yes' : 'No');
    toggle('Career', prev.locationFlags, car.locationFlags, CAR_FLAG_CAREER);
    toggle('My Cars', prev.locationFlags, car.locationFlags, CAR_FLAG_MY_CARS);
    toggle('Pink slip', prev.locationFlags, car.locationFlags, CAR_FLAG_PINK_SLIP);
    if (prev.pursuit && car.pursuit) {
      const fields = { heat: 'Heat', bounty: 'Bounty', impoundStrikes: 'Impound strikes',
        maxImpoundStrikes: 'Strike limit', escapes: 'Escapes', busts: 'Busts' };
      for (const key of Object.keys(fields) as (keyof typeof fields)[]) {
        add(prefix + fields[key], prev.pursuit[key], car.pursuit[key]);
      }
    }
    if (prev.performance && car.performance) {
      for (const { index, bit, name } of PERF_CATEGORIES) {
        const a = prev.performance.levels[index], b = car.performance.levels[index];
        add(prefix + name, PERF_TIER_LABELS[a] ?? a, PERF_TIER_LABELS[b] ?? b);
        toggle('Junkman ' + name, prev.performance.junkmanMask, car.performance.junkmanMask, bit);
      }
    }
  }
  return changes;
}
