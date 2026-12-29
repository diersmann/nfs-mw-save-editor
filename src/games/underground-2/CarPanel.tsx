import { PanelHead } from '../../components/SidePanel';
import { Button, Segments } from '../../components/ui';
import { useEditor } from '../../state/EditorContext';
import { splitName } from './cars';
import { partsLabel, uniqueLabel } from './changes';
import { commonLevel, editCar, isMaxed, maxCar, setAllLevels, setAllUniques, setLevel, toggleUnique } from './edits';
import { LEVEL_LABELS, PART_CATEGORIES, levelOfParts, type PartLevel } from './parts';
import type { U2Car, U2Profile } from './types';

const LEVELS = LEVEL_LABELS.map((label, value) => ({ value, label }));

export function CarPanel({ car }: { car: U2Car }) {
  const { initialProfile, updateProfile } = useEditor<U2Profile>();
  const before = initialProfile?.cars[car.slot];
  const edit = (change: (car: U2Car) => U2Car) => updateProfile((p) => editCar(p, car.slot, change));
  const { make, model } = splitName(car.typeHash);
  const level = commonLevel(car);

  return (
    <>
      <PanelHead over={make} title={model}>
        <span>Career slot {car.slot + 1}</span>
      </PanelHead>
      <section>
        <div className="section-head">
          <h3>Upgrades</h3>
          <Button variant="primary" disabled={isMaxed(car)} onClick={() => edit(maxCar)}>Max everything</Button>
        </div>
        <div className="parts">
          {PART_CATEGORIES.map((category) => {
            const { index, name } = category;
            const now = levelOfParts(category, car.parts[index]);
            const label = partsLabel(index, car.parts[index]);
            const old = before && partsLabel(index, before.parts[index]);
            const was = [
              old !== label && old,
              before && before.uniques[index] !== car.uniques[index] && (before.uniques[index] ? 'unique' : 'not unique'),
            ].filter(Boolean).join(', ');
            return (
              <div className="part part-named" key={index}>
                <span className="part-name">
                  {name}
                  {now === null && <small className="dim">{label}</small>}
                  {before && was && <span className="was">was {was}</span>}
                </span>
                <Segments<number> fill label={`${name} level`} options={LEVELS} value={now ?? -1} onChange={(next) => edit((c) => setLevel(c, index, next as PartLevel))} />
                <button type="button" className="toggle" aria-pressed={car.uniques[index]} aria-label={uniqueLabel(name)}
                  onClick={() => edit((c) => toggleUnique(c, index))}>
                  Unique
                </button>
              </div>
            );
          })}
        </div>
        <div className="actions">
          {([1, 2, 3, 0] as const).map((to) => (
            <Button key={to} disabled={level === to} onClick={() => edit((c) => setAllLevels(c, to))}>All {LEVEL_LABELS[to].toLowerCase()}</Button>
          ))}
          <Button disabled={car.uniques.every(Boolean)} onClick={() => edit((c) => setAllUniques(c, true))}>Fit all unique parts</Button>
          <Button disabled={!car.uniques.some(Boolean)} onClick={() => edit((c) => setAllUniques(c, false))}>Remove unique parts</Button>
        </div>
      </section>
    </>
  );
}
