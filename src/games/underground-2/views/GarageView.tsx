import { useState } from 'react';
import { Button, Delta, PageHead, SectionHead, Segmented, focusRing } from '../../../components/ui';
import { useEditor } from '../../../state/EditorContext';
import { partsLabel } from '../changes';
import { LEVEL_LABELS, PART_CATEGORIES, levelOfParts, partsForLevel, type PartLevel } from '../parts';
import type { U2Car, U2Profile } from '../types';

const LEVEL_OPTIONS = LEVEL_LABELS.map((label, value) => ({ value, label }));
const countUniques = (car: U2Car) => car.uniques.filter(Boolean).length;

export function GarageView() {
  const { profile, initialProfile, updateProfile } = useEditor<U2Profile>();
  const [selected, setSelected] = useState<number | null>(null);
  if (!profile) return null;

  const owned = profile.cars.filter((c) => c.state === 'owned');
  const car = owned.find((c) => c.slot === selected) ?? owned[0];
  const original = car && initialProfile?.cars[car.slot];

  const updateCar = (change: (car: U2Car) => U2Car) =>
    updateProfile((p) => ({ ...p, cars: p.cars.map((c) => (c.slot === car.slot ? change(c) : c)) }));
  const setLevel = (index: number, level: PartLevel) =>
    updateCar((c) => ({
      ...c,
      parts: c.parts.map((ids, i) => (i === index ? partsForLevel(PART_CATEGORIES[index], level) : ids)),
    }));
  const setAll = (level: PartLevel) =>
    updateCar((c) => ({ ...c, parts: PART_CATEGORIES.map((category) => partsForLevel(category, level)) }));

  return (
    <div>
      <PageHead title="Garage" />
      <section aria-labelledby="cars-h">
        <SectionHead id="cars-h" title="Cars" meta={`${owned.length} of ${profile.cars.length} slots`} />
        <table className="w-full text-sm">
          <thead>
            <tr className="text-[13px] text-mute border-b border-rule-2">
              <th className="py-2 px-3 text-left font-semibold w-14">Slot</th>
              <th className="py-2 pr-3 text-left font-semibold">Car</th>
              <th className="py-2 pr-3 text-right font-semibold">Unique parts</th>
            </tr>
          </thead>
          <tbody>
            {profile.cars.map((c) => {
              const old = initialProfile?.cars[c.slot];
              const isSelected = c === car;
              if (c.state !== 'owned') {
                return (
                  <tr key={c.slot} className="border-b border-rule text-mute">
                    <td className="py-3 px-3 tnum">{c.slot + 1}</td>
                    <td className="py-3 pr-3" colSpan={2}>{c.state === 'locked' ? 'Locked' : 'Empty'}</td>
                  </tr>
                );
              }
              return (
                <tr
                  key={c.slot}
                  onClick={() => setSelected(c.slot)}
                  className={`border-b border-rule cursor-pointer transition-colors duration-150 ${isSelected ? 'bg-band' : 'hover:bg-band/60'}`}
                >
                  <td className="py-3 px-3 tnum text-mute">{c.slot + 1}</td>
                  <td className="py-3 pr-3">
                    <button
                      type="button"
                      aria-pressed={isSelected}
                      className={`text-left font-semibold ${isSelected ? 'underline decoration-2 underline-offset-4' : ''} ${focusRing}`}
                    >
                      {c.name}
                    </button>
                    {old && JSON.stringify(old) !== JSON.stringify(c) && (
                      <span className="ml-3 text-[13px] font-medium text-delta">edited</span>
                    )}
                  </td>
                  <td className="py-3 pr-3 text-right tnum">{countUniques(c)}/{PART_CATEGORIES.length}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      {!car ? (
        <p className="mt-10 text-mute">This save has no cars yet. Buy one in the game first.</p>
      ) : (
        <div className="mt-12">
          <h2 className="text-[24px] leading-tight font-bold tracking-[-0.01em]">{car.name}</h2>
          <p className="mt-1 text-[13px] text-mute">Slot {car.slot + 1}</p>

          <section aria-labelledby="parts-h" className="mt-8">
            <SectionHead
              id="parts-h"
              title="Performance"
              actions={
                <>
                  <Button size="sm" onClick={() => setAll(0)}>All stock</Button>
                  <Button size="sm" onClick={() => setAll(3)}>All extreme</Button>
                </>
              }
            />
            {PART_CATEGORIES.map(({ index, name }) => {
              const level = levelOfParts(PART_CATEGORIES[index], car.parts[index]);
              const label = partsLabel(index, car.parts[index]);
              return (
                <div
                  key={index}
                  className="flex flex-wrap items-center gap-x-6 gap-y-3 py-3 border-b border-rule lg:grid lg:grid-cols-[180px_340px_130px_1fr]"
                >
                  <h3 className="basis-full text-[15px] font-semibold">{name}</h3>
                  <Segmented<number>
                    label={`${name} level`}
                    size="sm"
                    options={LEVEL_OPTIONS}
                    value={level ?? -1}
                    onChange={(next) => setLevel(index, next as PartLevel)}
                  />
                  <label className="inline-flex items-center gap-2 min-h-9 text-sm">
                    <input
                      type="checkbox"
                      className="w-4 h-4"
                      checked={car.uniques[index]}
                      aria-label={`Unique ${name.toLowerCase()}`}
                      onChange={() =>
                        updateCar((c) => ({ ...c, uniques: c.uniques.map((on, i) => (i === index ? !on : on)) }))
                      }
                    />
                    Unique part
                  </label>
                  <div className="flex flex-wrap gap-x-4 text-[13px]">
                    {level === null && <span className="text-mute">{label}</span>}
                    {original && <Delta mode="was" from={partsLabel(index, original.parts[index])} to={label} />}
                    {original && (
                      <Delta
                        mode="was"
                        from={original.uniques[index] ? 'unique' : 'not unique'}
                        to={car.uniques[index] ? 'unique' : 'not unique'}
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </section>
        </div>
      )}
    </div>
  );
}
