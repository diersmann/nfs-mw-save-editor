import { useEffect } from 'react';
import { Cash } from '../../components/Cash';
import { SidePanel } from '../../components/SidePanel';
import { Button, Was } from '../../components/ui';
import { useEditor } from '../../state/EditorContext';
import { CarPanel } from './CarPanel';
import { splitName } from './cars';
import { commonLevel, editOwned, isMaxed, maxCar, ownedCars, setAllUniques, uniqueCount } from './edits';
import { LEVEL_LABELS, PART_CATEGORIES } from './parts';
import type { U2Car, U2Profile } from './types';

const totalUniques = (p: U2Profile) => ownedCars(p).reduce((n, car) => n + uniqueCount(car), 0);

export function Editor() {
  const { profile, initialProfile, updateProfile } = useEditor<U2Profile>();
  if (!profile) return null;
  return (
    <>
      <div className="pair">
        <Cash value={profile.cash} original={initialProfile?.cash} onChange={(change, key) => updateProfile((p) => ({ ...p, cash: change(p.cash) }), key)} />
        <UniqueParts />
      </div>
      <Cars />
    </>
  );
}

function UniqueParts() {
  const { profile, initialProfile, updateProfile } = useEditor<U2Profile>();
  if (!profile) return null;
  const max = ownedCars(profile).length * PART_CATEGORIES.length;
  const fitted = totalUniques(profile);
  return (
    <section>
      <h2>Unique parts</h2>
      <p className="figure">{fitted} <small>of {max} fitted</small></p>
      <div className="actions">
        <Button disabled={fitted === max} onClick={() => updateProfile((p) => editOwned(p, (c) => setAllUniques(c, true)))}>Fit them all</Button>
        <Button disabled={!fitted} onClick={() => updateProfile((p) => editOwned(p, (c) => setAllUniques(c, false)))}>Remove all</Button>
        <Was from={initialProfile ? totalUniques(initialProfile) : undefined} to={fitted} />
      </div>
    </section>
  );
}

function Cars() {
  const { profile, updateProfile } = useEditor<U2Profile>();
  if (!profile) return null;
  const owned = ownedCars(profile);
  return (
    <section className="cars">
      <div className="section-head">
        <h2>Cars</h2>
        {owned.length > 0 && <Button disabled={owned.every(isMaxed)} onClick={() => updateProfile((p) => editOwned(p, maxCar))}>Max every car</Button>}
      </div>
      <ul className="lot lot-stages">
        {profile.cars.map((car) => car.state === 'owned'
          ? <CarRow key={car.slot} car={car} />
          : <li key={car.slot} className="vacant">Slot {car.slot + 1}, {car.state === 'locked' ? 'locked' : 'empty'}</li>)}
      </ul>
    </section>
  );
}

function CarRow({ car }: { car: U2Car }) {
  const { initialProfile, panel, setPanel } = useEditor<U2Profile>();
  const { make, model } = splitName(car.typeHash);
  const before = initialProfile?.cars[car.slot];
  const level = commonLevel(car);
  return (
    <li>
      <button type="button" aria-haspopup="dialog" aria-expanded={panel?.kind === 'car' && panel.slot === car.slot}
        onClick={() => setPanel({ kind: 'car', slot: car.slot })}>
        <span className="car">
          <b><small>{make}</small> {model}</b>
          {JSON.stringify(before) !== JSON.stringify(car) && <span className="was">edited</span>}
        </span>
        <span className="stat"><small>Upgrades</small>{level === null ? 'Mixed' : LEVEL_LABELS[level]}</span>
        <span className="stat wide-only"><small>Unique parts</small>{uniqueCount(car)} of {PART_CATEGORIES.length}</span>
      </button>
    </li>
  );
}

export function OpenPanel() {
  const { profile, panel, setPanel } = useEditor<U2Profile>();
  const car = panel?.kind === 'car' ? profile?.cars.find((c) => c.slot === panel.slot && c.state === 'owned') : undefined;
  const gone = !!panel && !car;
  useEffect(() => { if (gone) setPanel(null); }, [gone, setPanel]);
  if (!car) return null;
  return (
    <SidePanel id={`car-${car.slot}`} label={`Edit ${car.name}`}>
      <CarPanel car={car} />
    </SidePanel>
  );
}
