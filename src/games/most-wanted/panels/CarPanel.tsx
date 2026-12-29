import { useState } from 'react';
import { CAR_FLAG_CAREER, CAR_FLAG_MY_CARS, CAR_FLAG_PINK_SLIP, PERF_CATEGORIES, PERF_TIER_LABELS } from '../constants';
import {
  ALL_JUNKMAN, MONEY_MAX, addBounty, clearRecord, editCar, isClear, isMaxed, maxParts, moveJunkman, setLevel, swapModel, ultimate,
  withParts, withPursuit,
} from '../edits';
import type { GarageCar, SaveProfile } from '../types';
import { useEditor } from '../../../state/EditorContext';
import { carName } from '../carName';
import { PanelHead } from '../../../components/SidePanel';
import { Button, NumberInput, Segments, Was, fmt } from '../../../components/ui';
import { ModelPicker } from './ModelPicker';

const FLAGS = [
  { label: 'Career garage', bit: CAR_FLAG_CAREER },
  { label: 'My Cars', bit: CAR_FLAG_MY_CARS },
  { label: 'Pink slip', bit: CAR_FLAG_PINK_SLIP },
];
const LEVELS = PERF_TIER_LABELS.map((title, value) => ({ value, title, label: value ? String(value) : 'Stock' }));
const HEATS = [1, 2, 3, 4, 5].map((value) => ({ value, label: String(value) }));

export function CarPanel({ car }: { car: GarageCar }) {
  const { profile, initialProfile, updateProfile } = useEditor<SaveProfile>();
  const [swapping, setSwapping] = useState(false);
  if (!profile) return null;

  const { slotIndex: slot, pursuit, performance: parts } = car;
  const before = initialProfile?.cars.find((c) => c.slotIndex === slot);
  const edit = (change: (car: GarageCar) => GarageCar, key?: string) =>
    updateProfile((p) => editCar(p, slot, change), key && `${slot}:${key}`);
  const { make, model } = carName(car);
  const driving = car.handle === profile.activeCarHandle;
  const canDrive = car.handle !== 0xffffffff && !driving;

  return (
    <>
      <PanelHead over={make} title={model}>
        <span>{driving ? 'Driving now' : 'In your garage'}, slot {slot + 1}</span>
        {canDrive && <Button variant="link" onClick={() => updateProfile((p) => ({ ...p, activeCarHandle: car.handle }))}>Drive this car</Button>}
        <Button variant="link" aria-expanded={swapping} onClick={() => setSwapping(!swapping)}>Swap model</Button>
      </PanelHead>

      {swapping && (
        <section>
          <h3>Swap for</h3>
          <p className="dim">Bounty, strikes and parts stay with the slot.</p>
          <ModelPicker current={car.catalogId} onPick={(id) => { edit((c) => swapModel(c, id)); setSwapping(false); }} />
        </section>
      )}

      {parts && (
        <section>
          <div className="section-head">
            <h3>Upgrades</h3>
            <Button variant="primary" disabled={isMaxed(car)} onClick={() => edit(maxParts)}>Max everything</Button>
          </div>
          <div className="parts">
            {PERF_CATEGORIES.map(({ index, bit, name }) => {
              const fitted = (parts.junkmanMask & bit) !== 0;
              const was = before?.performance;
              const changed = was && (was.levels[index] !== parts.levels[index] || (was.junkmanMask & bit) !== (parts.junkmanMask & bit));
              return (
                <div className="part" key={name}>
                  <span className="part-name">
                    {name.split(' / ')[0]}
                    {changed && <span className="was" title={`Was ${PERF_TIER_LABELS[was.levels[index]] ?? was.levels[index]}${was.junkmanMask & bit ? ' with Junkman' : ''}`}>edited</span>}
                  </span>
                  <Segments fill label={`${name} level`} options={LEVELS} value={parts.levels[index]} onChange={(level) => edit((c) => setLevel(c, index, level))} />
                  <button type="button" className="toggle" aria-pressed={fitted} aria-label={`Junkman ${name}`}
                    onClick={() => edit((c) => withParts(c, { junkmanMask: (c.performance?.junkmanMask ?? 0) ^ bit }))}>
                    Junkman
                  </button>
                </div>
              );
            })}
          </div>
          <div className="actions">
            <Button disabled={parts.levels.every((l) => l >= 3)} onClick={() => edit(ultimate)}>All level 3</Button>
            <Button disabled={parts.junkmanMask === ALL_JUNKMAN} onClick={() => edit((c) => withParts(c, { junkmanMask: ALL_JUNKMAN }))}>Fit a Junkman set</Button>
            <Button disabled={!parts.junkmanMask} onClick={() => edit((c) => withParts(c, { junkmanMask: 0 }))}>Remove Junkman</Button>
          </div>
          <MoveJunkman car={car} />
        </section>
      )}

      <section>
        <div className="section-head">
          <h3>Pursuit record</h3>
          {pursuit && <Button disabled={isClear(car)} onClick={() => edit(clearRecord)}>Clear heat and strikes</Button>}
        </div>
        {pursuit ? (
          <div className="fields">
            <label htmlFor="bounty">Bounty</label>
            <div className="actions">
              <NumberInput id="bounty" value={pursuit.bounty} max={MONEY_MAX} onChange={(bounty) => edit((c) => withPursuit(c, { bounty }), 'bounty')} />
              <Button onClick={() => edit((c) => addBounty(c, 1_000_000))}>Add 1 million</Button>
              <Was from={before?.pursuit?.bounty} to={pursuit.bounty} />
            </div>
            <span>Heat</span>
            <div className="actions">
              <Segments fill label="Heat" options={HEATS} value={Math.max(1, Math.min(5, Math.floor(pursuit.heat)))} onChange={(heat) => edit((c) => withPursuit(c, { heat }))} />
              <Was from={before?.pursuit?.heat} to={pursuit.heat} format={(n) => n.toFixed(2)} />
            </div>
            <span>Impound strikes</span>
            <div className="actions">
              <Segments label="Impound strikes" value={pursuit.impoundStrikes} onChange={(impoundStrikes) => edit((c) => withPursuit(c, { impoundStrikes }))}
                options={Array.from({ length: Math.min(5, pursuit.maxImpoundStrikes) + 1 }, (_, value) => ({ value, label: String(value) }))} />
              <Was from={before?.pursuit?.impoundStrikes} to={pursuit.impoundStrikes} />
            </div>
          </div>
        ) : (
          <p className="dim">This car has no pursuit record. That is normal for cars that are only in My Cars.</p>
        )}
      </section>

      <details>
        <summary>More for this car</summary>
        {pursuit && (
          <div className="fields">
            <label htmlFor="heat">Exact heat</label>
            <div className="actions">
              <input id="heat" type="range" min={1} max={5} step={0.05} value={Math.max(1, Math.min(5, pursuit.heat))}
                onChange={(e) => { const heat = Number(e.target.value); edit((c) => withPursuit(c, { heat }), 'heat'); }} />
              <output htmlFor="heat">{pursuit.heat.toFixed(2)}</output>
            </div>
            {(['escapes', 'busts'] as const).map((key) => (
              <div className="contents" key={key}>
                <label htmlFor={key}>{key === 'escapes' ? 'Escapes' : 'Busts'}</label>
                <div className="actions">
                  <NumberInput id={key} value={pursuit[key]} max={65535} onChange={(n) => edit((c) => withPursuit(c, { [key]: n }), key)} />
                  <Was from={before?.pursuit?.[key]} to={pursuit[key]} />
                </div>
              </div>
            ))}
          </div>
        )}
        <fieldset className="flags">
          <legend>Stored in</legend>
          {FLAGS.map(({ label, bit }) => (
            <label key={label}>
              <input type="checkbox" checked={(car.locationFlags & bit) !== 0} onChange={() => edit((c) => ({ ...c, locationFlags: c.locationFlags ^ bit }))} />
              {label}
            </label>
          ))}
        </fieldset>
      </details>
    </>
  );
}

function MoveJunkman({ car }: { car: GarageCar }) {
  const { profile, updateProfile } = useEditor<SaveProfile>();
  const [bit, setBit] = useState(0);
  const [to, setTo] = useState(-1);
  const mask = car.performance?.junkmanMask ?? 0;
  const fitted = PERF_CATEGORIES.filter((c) => mask & c.bit);
  const part = fitted.find((c) => c.bit === bit) ?? fitted[0];
  const targets = part && profile
    ? profile.cars.filter((c) => c.slotIndex !== car.slotIndex && c.performance && !(c.performance.junkmanMask & part.bit))
    : [];
  const target = targets.find((c) => c.slotIndex === to) ?? targets[0];
  if (!part || !profile || profile.cars.length < 2) return null;

  return (
    <details>
      <summary>Move a Junkman part to another car</summary>
      <div className="actions">
        <select aria-label="Junkman part" value={part.bit} onChange={(e) => setBit(Number(e.target.value))}>
          {fitted.map((c) => <option key={c.bit} value={c.bit}>{c.name}</option>)}
        </select>
        {target ? (
          <>
            <select aria-label="Move it to" value={target.slotIndex} onChange={(e) => setTo(Number(e.target.value))}>
              {targets.map((c) => <option key={c.slotIndex} value={c.slotIndex}>{c.displayName}, {fmt(c.slotIndex + 1)}</option>)}
            </select>
            <Button onClick={() => updateProfile((p) => moveJunkman(p, car.slotIndex, target.slotIndex, part.bit))}>Move</Button>
          </>
        ) : <span className="dim">Every other car already has this one.</span>}
      </div>
    </details>
  );
}
