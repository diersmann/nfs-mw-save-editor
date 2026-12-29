import { useEffect, useState } from 'react';
import { BLACKLIST_ROSTER, CAR_FLAG_CAREER, CAR_FLAG_PINK_SLIP, REWARD_MARKER_MAX_SLOTS } from './constants';
import {
  ALL_JUNKMAN, addMarkers, addMissingBounty, bountyCar, clearRecord, completeRival, freeMarkerSlots, isClear, isMaxed,
  markerIds, maxParts, missingFor, nextCarSlot, setCash, setProgress,
} from './edits';
import { getTotalBounty } from './parser';
import type { GarageCar, SaveProfile } from './types';
import { useEditor } from '../../state/EditorContext';
import { carName } from './carName';
import { Cash } from '../../components/Cash';
import { SidePanel } from '../../components/SidePanel';
import { Button, Segments, Stepper, Was, fmt, plural } from '../../components/ui';
import { AddCarPanel } from './panels/AddCarPanel';
import { BackroomPanel } from './panels/BackroomPanel';
import { CarPanel } from './panels/CarPanel';
import { RivalsPanel } from './panels/RivalsPanel';

const JUNKMAN_SET = markerIds('performance');

export function Editor() {
  const { profile, initialProfile, updateProfile } = useEditor<SaveProfile>();
  if (!profile) return null;
  return (
    <>
      <Requirements />
      <div className="pair">
        <Cash value={profile.cash} original={initialProfile?.cash} onChange={(change, key) => updateProfile((p) => setCash(p, change(p.cash)), key)} />
        <Backroom />
      </div>
      <Cars />
    </>
  );
}

function Requirements() {
  const { profile, initialProfile, updateProfile, setPanel } = useEditor<SaveProfile>();
  if (!profile) return null;
  const rank = profile.currentBlacklistRank;
  const rival = BLACKLIST_ROSTER[rank - 1];
  const total = getTotalBounty(profile);
  const missing = missingFor(profile, rank);
  const progress = profile.progress?.[rank - 1];
  const was = initialProfile?.progress?.[rank - 1];
  const car = bountyCar(profile);

  const headline = missing.bounty ? `You need ${fmt(missing.bounty)} more bounty for ${rival.alias}`
    : missing.wins ? `You need ${plural(missing.wins, 'more race win')} for ${rival.alias}`
    : missing.milestones ? `You need ${plural(missing.milestones, 'more milestone')} for ${rival.alias}`
    : progress ? `You have everything you need for ${rival.alias}`
    : `You have the bounty for ${rival.alias}`;
  const parts = [missing.bounty > 0 && car, missing.wins, missing.milestones].filter(Boolean).length;

  return (
    <section className="requirements">
      <h2 aria-live="polite">{headline}</h2>
      <dl>
        <div>
          <dt>Bounty</dt>
          <dd className="meter"><i style={{ width: `${Math.min(100, (total / rival.bountyTarget) * 100)}%` }} /></dd>
          <dd className="have">
            <b>{fmt(total)}</b> of {fmt(rival.bountyTarget)} <Was from={initialProfile ? getTotalBounty(initialProfile) : undefined} to={total} />
          </dd>
          <dd className="act">
            {missing.bounty > 0 && car && (
              <Button onClick={() => updateProfile((p) => addMissingBounty(p, rank))}>Add it to the {carName(car).model}</Button>
            )}
          </dd>
        </div>
        {progress ? ([['wins', 'Race wins', rival.racesRequired, progress.winsTotal], ['milestones', 'Milestones', rival.milestonesRequired, progress.milestonesTotal]] as const).map(([key, label, need, max]) => (
          <div key={key}>
            <dt>{label}</dt>
            <dd className="meter ticks">{Array.from({ length: need }, (_, i) => <i key={i} data-on={i < progress[key]} />)}</dd>
            <dd className="have"><b>{progress[key]}</b> of {need} <Was from={was?.[key]} to={progress[key]} /></dd>
            <dd className="act">
              <Stepper label={`${label} for ${rival.alias}`} value={progress[key]} max={max} onChange={(n) => updateProfile((p) => setProgress(p, rank, { [key]: n }), `${rank}:${key}`)} />
            </dd>
          </div>
        )) : (
          <div className="unread">
            <dt>Also needs</dt>
            <dd>{rival.racesRequired} race wins and {rival.milestonesRequired} milestones. This save’s race progress can’t be read safely, so it is left as it is.</dd>
          </div>
        )}
      </dl>
      {progress && (
        <div className="actions">
          <Button variant="primary" disabled={!parts} onClick={() => updateProfile((p) => addMissingBounty(completeRival(p, rank), rank))}>
            Complete everything for {rival.alias}
          </Button>
          <Button variant="link" onClick={() => setPanel({ kind: 'rivals' })}>Edit other rivals</Button>
        </div>
      )}
    </section>
  );
}

function Backroom() {
  const { profile, initialProfile, updateProfile, setPanel } = useEditor<SaveProfile>();
  if (!profile) return null;
  const free = freeMarkerSlots(profile);
  const used = REWARD_MARKER_MAX_SLOTS - free;
  return (
    <section>
      <h2>Backroom</h2>
      <p className="figure">{used} <small>of {REWARD_MARKER_MAX_SLOTS} markers</small></p>
      <div className="actions">
        <Button disabled={free < JUNKMAN_SET.length} title={free < JUNKMAN_SET.length ? 'Needs 7 free slots' : undefined}
          onClick={() => updateProfile((p) => addMarkers(p, JUNKMAN_SET))}>Add a Junkman set</Button>
        <Button onClick={() => setPanel({ kind: 'backroom' })}>Edit all</Button>
        <Was from={initialProfile ? REWARD_MARKER_MAX_SLOTS - freeMarkerSlots(initialProfile) : undefined} to={used} />
      </div>
    </section>
  );
}

type Filter = 'all' | 'career' | 'pink';
const SHOW: Record<Filter, (car: GarageCar) => boolean> = {
  all: () => true,
  career: (c) => (c.locationFlags & CAR_FLAG_CAREER) !== 0,
  pink: (c) => (c.locationFlags & CAR_FLAG_PINK_SLIP) !== 0,
};

function Cars() {
  const { profile, updateProfile, setPanel } = useEditor<SaveProfile>();
  const [filter, setFilter] = useState<Filter>('all');
  if (!profile) return null;
  const { cars } = profile;
  const shown = cars.filter(SHOW[filter]);
  const every = (change: (car: GarageCar) => GarageCar) => updateProfile((p) => ({ ...p, cars: p.cars.map(change) }));
  return (
    <section className="cars">
      <div className="section-head">
        <h2>Cars</h2>
        <div className="actions">
          {cars.length > 0 && (
            <>
              <Button disabled={cars.every(isMaxed)} onClick={() => every(maxParts)}>Max every car</Button>
              <Button disabled={cars.every(isClear)} onClick={() => every(clearRecord)}>Clear all heat and strikes</Button>
            </>
          )}
          <Button disabled={nextCarSlot(profile) === null} onClick={() => setPanel({ kind: 'addCar' })}>Add a car</Button>
        </div>
      </div>
      {cars.length > 6 && (
        <Segments<Filter> label="Show" value={filter} onChange={setFilter}
          options={[{ value: 'all', label: 'All' }, { value: 'career', label: 'Career' }, { value: 'pink', label: 'Pink slip' }]} />
      )}
      {shown.length > 0
        ? <ul className="lot">{shown.map((car) => <CarRow key={car.slotIndex} car={car} />)}</ul>
        : <p className="empty">{cars.length ? 'No cars like that in this save.' : 'This save has no cars yet. Add one to get started.'}</p>}
    </section>
  );
}

function CarRow({ car }: { car: GarageCar }) {
  const { profile, initialProfile, panel, setPanel } = useEditor<SaveProfile>();
  const { make, model } = carName(car);
  const { pursuit, performance } = car;
  const before = initialProfile?.cars.find((c) => c.slotIndex === car.slotIndex);
  const junkman = performance ? [...(performance.junkmanMask & ALL_JUNKMAN).toString(2)].filter((b) => b === '1').length : null;
  return (
    <li>
      <button type="button" aria-haspopup="dialog" aria-expanded={panel?.kind === 'car' && panel.slot === car.slotIndex}
        onClick={() => setPanel({ kind: 'car', slot: car.slotIndex })}>
        <span className="car">
          <b><small>{make}</small> {model}</b>
          {car.handle !== 0xffffffff && car.handle === profile?.activeCarHandle && <span className="tag">Driving now</span>}
          {(!before || JSON.stringify(before) !== JSON.stringify(car)) && <span className="was">{before ? 'edited' : 'new'}</span>}
        </span>
        <span className="stat"><small>Bounty</small>{pursuit ? fmt(pursuit.bounty) : 'None'}</span>
        <span className="stat wide-only"><small>Heat</small>{pursuit ? Math.floor(pursuit.heat) : 'None'}</span>
        <span className="stat wide-only"><small>Strikes</small>{pursuit ? `${pursuit.impoundStrikes} of ${pursuit.maxImpoundStrikes}` : 'None'}</span>
        <span className="stat wide-only"><small>Junkman parts</small>{junkman === null ? 'None' : `${junkman} of 7`}</span>
      </button>
    </li>
  );
}

export function OpenPanel() {
  const { profile, panel, setPanel } = useEditor<SaveProfile>();
  const car = panel?.kind === 'car' ? profile?.cars.find((c) => c.slotIndex === panel.slot) : undefined;
  const gone = panel?.kind === 'car' && !car;
  useEffect(() => { if (gone) setPanel(null); }, [gone, setPanel]);
  if (!panel || gone || (panel.kind === 'rivals' && !profile?.progress)) return null;

  const id = panel.kind === 'car' ? `car-${panel.slot}` : panel.kind;
  const label = { car: `Edit ${car?.displayName}`, addCar: 'Add a car', backroom: 'Backroom', rivals: 'Race wins and milestones' }[panel.kind] ?? '';
  return (
    <SidePanel id={id} label={label}>
      {car && <CarPanel key={id} car={car} />}
      {panel.kind === 'addCar' && <AddCarPanel />}
      {panel.kind === 'backroom' && <BackroomPanel />}
      {panel.kind === 'rivals' && <RivalsPanel />}
    </SidePanel>
  );
}
