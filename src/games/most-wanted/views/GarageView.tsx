import { useMemo, useState } from 'react';
import { ArrowRightLeft, Plus, Search, Star } from 'lucide-react';
import {
  CAR_BY_ID,
  CAR_CATALOG,
  CAR_FLAG_CAREER,
  CAR_FLAG_MY_CARS,
  CAR_FLAG_PINK_SLIP,
  CAR_IDENTITY_MAX_SLOTS,
  PERF_CATEGORIES,
  PERF_TIER_LABELS,
  PURSUIT_MAX_SLOTS,
} from '../constants';
import type { CarPerformance, GarageCar, SaveProfile } from '../types';
import { useEditor } from '../../../state/EditorContext';
import {
  Button,
  Delta,
  FieldRow,
  NumberInput,
  PageHead,
  Preset,
  SectionHead,
  Segmented,
  focusRing,
  fmt,
  inputBase,
  selectBase,
} from '../../../components/ui';

function countJunkmanBits(mask: number): number {
  let count = 0;
  for (let i = 0; i < 7; i++) if ((mask & (1 << i)) !== 0) count++;
  return count;
}

const HEAT_TIERS = ['Patrol', 'Undercover', 'State', 'Federal', 'Cross'];
const heatTier = (heat: number) => HEAT_TIERS[Math.min(4, Math.max(0, Math.floor(heat) - 1))];

type GarageFilter = 'all' | 'career' | 'pink_slip';

const FLAG_OPTIONS = [
  { label: 'Career garage', bit: CAR_FLAG_CAREER },
  { label: 'My Cars', bit: CAR_FLAG_MY_CARS },
  { label: 'Pink slip', bit: CAR_FLAG_PINK_SLIP },
];

export function GarageView() {
  const { profile, initialProfile, updateProfile } = useEditor<SaveProfile>();
  const [filter, setFilter] = useState<GarageFilter>('all');
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [modelQuery, setModelQuery] = useState('');
  const [showAddPanel, setShowAddPanel] = useState(false);
  const [addCarId, setAddCarId] = useState('bmwm3gtre46');

  const filteredCars = useMemo(() => {
    if (!profile) return [];
    return profile.cars.filter((car) => {
      if (filter === 'career') return (car.locationFlags & CAR_FLAG_CAREER) !== 0;
      if (filter === 'pink_slip') return (car.locationFlags & CAR_FLAG_PINK_SLIP) !== 0;
      return true;
    });
  }, [profile, filter]);

  const selectedCar: GarageCar | null = useMemo(() => {
    if (!profile || profile.cars.length === 0) return null;
    if (selectedSlot !== null) {
      const found = filteredCars.find((c) => c.slotIndex === selectedSlot);
      if (found) return found;
    }
    return filteredCars.find(car => car.handle === profile.activeCarHandle) ?? filteredCars[0] ?? null;
  }, [profile, selectedSlot, filteredCars]);

  const filteredCatalog = useMemo(() => {
    const q = modelQuery.trim().toLowerCase();
    if (!q) return CAR_CATALOG;
    return CAR_CATALOG.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.manufacturer.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q),
    );
  }, [modelQuery]);

  if (!profile) return null;

  const originalCar = (slotIndex: number) => initialProfile?.cars.find((c) => c.slotIndex === slotIndex);
  const isCarEdited = (car: GarageCar) => {
    const o = originalCar(car.slotIndex);
    return !o || JSON.stringify(o) !== JSON.stringify(car);
  };

  const freeSlots = CAR_IDENTITY_MAX_SLOTS - profile.cars.length;

  const updateCar = (slotIndex: number, updater: (car: GarageCar) => GarageCar) => {
    updateProfile((prev) => ({
      ...prev,
      cars: prev.cars.map((c) => (c.slotIndex === slotIndex ? updater(c) : c)),
    }));
  };

  const updatePursuit = (slotIndex: number, patch: Partial<NonNullable<GarageCar['pursuit']>>) =>
    updateCar(slotIndex, (car) => ({ ...car, pursuit: car.pursuit ? { ...car.pursuit, ...patch } : null }));

  const updatePerformance = (slotIndex: number, patch: Partial<NonNullable<GarageCar['performance']>>) =>
    updateCar(slotIndex, (car) =>
      car.performance ? { ...car, performance: { ...car.performance, ...patch } } : car,
    );

  const swapCarModel = (slotIndex: number, catalogId: string) => {
    const item = CAR_BY_ID.get(catalogId);
    if (!item) return;
    updateCar(slotIndex, (car) => ({
      ...car,
      vltHash: item.vltHash,
      secondaryHash: item.vltHash,
      catalogId: item.id,
      displayName: item.name,
    }));
  };

  const toggleFlag = (slotIndex: number, flag: number) =>
    updateCar(slotIndex, (car) => ({ ...car, locationFlags: car.locationFlags ^ flag }));

  const addNewCar = () => {
    const item = CAR_BY_ID.get(addCarId);
    if (!item) return;

    const usedSlots = new Set(profile.cars.map((c) => c.slotIndex));
    let nextSlot = -1;
    for (let s = 0; s < CAR_IDENTITY_MAX_SLOTS; s++) {
      if (!usedSlots.has(s)) {
        nextSlot = s;
        break;
      }
    }
    if (nextSlot === -1) return;

    const usedPursuit = new Set(
      profile.cars.map((c) => c.careerSlot).filter((x) => x !== 0xff && x < PURSUIT_MAX_SLOTS),
    );
    let nextPursuit = 0xff;
    for (let p = 0; p < PURSUIT_MAX_SLOTS; p++) {
      if (!usedPursuit.has(p)) {
        nextPursuit = p;
        break;
      }
    }

    const maxHandle = profile.cars.reduce(
      (max, c) => (c.handle !== 0xffffffff && c.handle > max ? c.handle : max),
      0x50,
    );

    const newCar: GarageCar = {
      slotIndex: nextSlot,
      handle: maxHandle + 1,
      vltHash: item.vltHash,
      secondaryHash: item.vltHash,
      locationFlags: CAR_FLAG_CAREER,
      partsSlot: 0x1f + nextSlot,
      careerSlot: nextPursuit,
      catalogId: item.id,
      displayName: item.name,
      pursuit:
        nextPursuit !== 0xff
          ? {
              pursuitSlot: nextPursuit,
              careerSlotByte: nextPursuit,
              maxImpoundStrikes: 3,
              impoundStrikes: 0,
              heat: 1.0,
              bounty: 0,
              escapes: 0,
              busts: 0,
            }
          : null,
      performance: { levels: [0, 0, 0, 0, 0, 0, 0], junkmanMask: 0 },
    };

    updateProfile((prev) => ({
      ...prev,
      cars: [...prev.cars, newCar].sort((a, b) => a.slotIndex - b.slotIndex),
    }));
    setSelectedSlot(nextSlot);
    setShowAddPanel(false);
  };

  const setPerfLevel = (slotIndex: number, catIndex: number, tier: number) =>
    updateCar(slotIndex, (car) => {
      if (!car.performance) return car;
      const nextLevels = [...car.performance.levels] as CarPerformance['levels'];
      nextLevels[catIndex] = tier;
      return { ...car, performance: { ...car.performance, levels: nextLevels } };
    });

  const toggleJunkmanBit = (slotIndex: number, bit: number) =>
    updateCar(slotIndex, (car) =>
      car.performance
        ? { ...car, performance: { ...car.performance, junkmanMask: car.performance.junkmanMask ^ bit } }
        : car,
    );

  const moveJunkmanBit = (fromSlotIndex: number, toSlotIndex: number, bit: number) => {
    if (fromSlotIndex === toSlotIndex) return;
    updateProfile((prev) => ({
      ...prev,
      cars: prev.cars.map((car) => {
        if (!car.performance) return car;
        if (car.slotIndex === fromSlotIndex) {
          return { ...car, performance: { ...car.performance, junkmanMask: car.performance.junkmanMask & ~bit } };
        }
        if (car.slotIndex === toSlotIndex) {
          return { ...car, performance: { ...car.performance, junkmanMask: car.performance.junkmanMask | bit } };
        }
        return car;
      }),
    }));
  };

  const orig = selectedCar ? originalCar(selectedCar.slotIndex) : undefined;

  return (
    <div>
      <PageHead
        title="Garage"
        actions={
          <Button
            variant={showAddPanel ? 'quiet' : 'secondary'}
            onClick={() => setShowAddPanel((v) => !v)}
            disabled={freeSlots <= 0}
            aria-expanded={showAddPanel}
          >
            <Plus className="w-4 h-4" aria-hidden />
            Add car
          </Button>
        }
      />

      {showAddPanel && (
        <div className="mb-6 rounded-xl bg-band px-4 py-4 flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[240px] max-w-md">
            <label htmlFor="add-car-select" className="block text-[13px] font-semibold mb-1.5">
              Car to add in the next free slot
            </label>
            <select
              id="add-car-select"
              value={addCarId}
              onChange={(e) => setAddCarId(e.target.value)}
              className={`${selectBase} w-full`}
            >
              <optgroup label="Bonus cars">
                {CAR_CATALOG.filter((c) => c.category === 'bonus').map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Career and Blacklist cars">
                {CAR_CATALOG.filter((c) => c.category === 'career').map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Rockport PD (experimental)">
                {CAR_CATALOG.filter((c) => c.category === 'police').map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </optgroup>
            </select>
          </div>
          <Button variant="primary" onClick={addNewCar}>
            Add to garage
          </Button>
          <Button variant="quiet" onClick={() => setShowAddPanel(false)}>
            Cancel
          </Button>
          <span className="basis-full text-[13px] text-mute">
            Starts stock, with a clean pursuit record.
          </span>
        </div>
      )}

      <section aria-labelledby="cars-h">
        <SectionHead
          id="cars-h"
          title="Cars"
          meta={`${filteredCars.length} of ${profile.cars.length}`}
          actions={
            <Segmented<GarageFilter>
              label="Filter cars"
              size="sm"
              value={filter}
              onChange={setFilter}
              options={[
                { value: 'all', label: 'All' },
                { value: 'career', label: 'Career' },
                { value: 'pink_slip', label: 'Pink slip' },
              ]}
            />
          }
        />
        <div className="relative overflow-x-auto">
          <table className="w-full text-sm md:min-w-[860px]">
            <thead>
              <tr className="text-[13px] text-mute border-b border-rule-2">
                <th className="py-2 pl-3 pr-3 text-left font-semibold w-14">Slot</th>
                <th className="py-2 pr-3 text-left font-semibold">Car</th>
                <th className="py-2 pr-3 text-right font-semibold">Bounty</th>
                <th className="hidden sm:table-cell py-2 pr-3 text-left font-semibold w-28">
                  <span className="sr-only">Bounty change</span>
                </th>
                <th className="hidden md:table-cell py-2 pr-3 text-right font-semibold">Heat</th>
                <th className="hidden md:table-cell py-2 pr-3 text-right font-semibold">Escapes</th>
                <th className="hidden md:table-cell py-2 pr-3 text-right font-semibold">Busts</th>
                <th className="hidden md:table-cell py-2 pr-3 text-right font-semibold">Impound</th>
                <th className="hidden md:table-cell py-2 pr-3 text-right font-semibold">Junkman</th>
              </tr>
            </thead>
            <tbody>
              {filteredCars.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-mute">
                    No cars match this filter.{' '}
                    <button
                      type="button"
                      onClick={() => setFilter('all')}
                      className={`font-semibold text-ink underline ${focusRing}`}
                    >
                      Show all
                    </button>
                  </td>
                </tr>
              ) : (
                filteredCars.map((car) => {
                  const isSelected = selectedCar?.slotIndex === car.slotIndex;
                  const isActiveCar = car.handle !== 0xffffffff && car.handle === profile.activeCarHandle;
                  const o = originalCar(car.slotIndex);
                  const edited = isCarEdited(car);
                  const flags = [
                    isActiveCar && 'Active',
                    (car.locationFlags & CAR_FLAG_PINK_SLIP) !== 0 && 'Pink slip',
                    (car.locationFlags & CAR_FLAG_CAREER) === 0 && 'My Cars only',
                  ].filter(Boolean);
                  return (
                    <tr
                      key={car.slotIndex}
                      onClick={() => setSelectedSlot(car.slotIndex)}
                      className={`border-b border-rule cursor-pointer transition-colors duration-150 ${
                        isSelected ? 'bg-band' : 'hover:bg-band/60'
                      }`}
                    >
                      <td className="py-3 pl-3 pr-3 tnum text-mute">{car.slotIndex + 1}</td>
                      <td className="py-3 pr-3">
                        <button
                          type="button"
                          aria-pressed={isSelected}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedSlot(car.slotIndex);
                          }}
                          className={`text-left font-semibold ${isSelected ? 'underline decoration-2 underline-offset-4' : ''} ${focusRing}`}
                        >
                          {car.displayName}
                        </button>
                        {(flags.length > 0 || edited) && (
                          <span className="block sm:inline sm:ml-3 text-[13px] text-mute">
                            {flags.join(' · ')}
                            {edited && (
                              <span className="text-delta font-medium">
                                {flags.length > 0 ? ' · ' : ''}
                                {o ? 'edited' : 'new'}
                              </span>
                            )}
                          </span>
                        )}
                      </td>
                      <td className="py-3 pr-3 text-right tnum align-top sm:align-middle">
                        {car.pursuit ? fmt(car.pursuit.bounty) : '—'}
                        <span className="sm:hidden block">
                          <Delta from={o?.pursuit?.bounty} to={car.pursuit?.bounty} />
                        </span>
                      </td>
                      <td className="hidden sm:table-cell py-3 pr-3">
                        <Delta from={o?.pursuit?.bounty} to={car.pursuit?.bounty} />
                      </td>
                      <td className="hidden md:table-cell py-3 pr-3 text-right tnum">{car.pursuit ? car.pursuit.heat.toFixed(2) : '—'}</td>
                      <td className="hidden md:table-cell py-3 pr-3 text-right tnum">{car.pursuit ? car.pursuit.escapes : '—'}</td>
                      <td className="hidden md:table-cell py-3 pr-3 text-right tnum">{car.pursuit ? car.pursuit.busts : '—'}</td>
                      <td className="hidden md:table-cell py-3 pr-3 text-right tnum">
                        {car.pursuit ? `${car.pursuit.impoundStrikes}/${car.pursuit.maxImpoundStrikes}` : '—'}
                      </td>
                      <td className="hidden md:table-cell py-3 pr-3 text-right tnum">
                        {car.performance ? `${countJunkmanBits(car.performance.junkmanMask)}/7` : '—'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {!selectedCar ? (
        <p className="mt-10 text-mute">This save has no cars yet. Use Add car to put one in the garage.</p>
      ) : (
        <div className="mt-12">
          <div className="flex flex-wrap items-end justify-between gap-4 pb-4">
            <div className="min-w-0">
              <h2 className="text-[24px] leading-tight font-bold tracking-[-0.01em]">{selectedCar.displayName}</h2>
              <p className="mt-1 text-[13px] text-mute">
                Slot {selectedCar.slotIndex + 1}
                {selectedCar.handle !== 0xffffffff && selectedCar.handle === profile.activeCarHandle && (
                  <span className="ml-3 inline-flex items-center gap-1 font-sans text-[13px] font-semibold text-ink align-[-2px]">
                    <Star className="w-3.5 h-3.5 fill-ink" aria-hidden />
                    Active career car
                  </span>
                )}
              </p>
            </div>
            {selectedCar.handle !== 0xffffffff && selectedCar.handle !== profile.activeCarHandle && (
                <Button
                  size="sm"
                  onClick={() => updateProfile((p) => ({ ...p, activeCarHandle: selectedCar.handle }))}
                >
                  <Star className="w-3.5 h-3.5" aria-hidden />
                  Make active car
                </Button>
              )}
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-x-12 gap-y-12">
            {/* Pursuit record */}
            <section aria-labelledby="pursuit-h">
              <SectionHead
                id="pursuit-h"
                title="Pursuit record"
              />
              {selectedCar.pursuit ? (
                <>
                  <FieldRow
                    label="Bounty"
                    htmlFor="car-bounty"
                    meta="Adds to total bounty"
                    delta={<Delta mode="both" from={orig?.pursuit?.bounty} to={selectedCar.pursuit.bounty} />}
                    note={
                    <div className="flex gap-1.5">
                      <Preset
                        onClick={() =>
                          updatePursuit(selectedCar.slotIndex, { bounty: selectedCar.pursuit!.bounty + 500_000 })
                        }
                      >
                        +500,000
                      </Preset>
                      <Preset
                        onClick={() =>
                          updatePursuit(selectedCar.slotIndex, { bounty: selectedCar.pursuit!.bounty + 2_000_000 })
                        }
                      >
                        +2,000,000
                      </Preset>
                      <Preset onClick={() => updatePursuit(selectedCar.slotIndex, { bounty: 10_000_000 })}>
                        10,000,000
                      </Preset>
                    </div>
                    }
                  >
                    <NumberInput
                      id="car-bounty"
                      value={selectedCar.pursuit.bounty}
                      max={999_999_999}
                      onChange={(n) => updatePursuit(selectedCar.slotIndex, { bounty: Math.max(0, Math.floor(n || 0)) })}
                    />
                  </FieldRow>

                  <FieldRow
                    label="Heat"
                    htmlFor="car-heat"
                    delta={
                      <Delta
                        from={orig?.pursuit?.heat}
                        to={selectedCar.pursuit.heat}
                        format={(n) => n.toFixed(2)}
                        mode="both"
                      />
                    }
                  >
                    <div className="w-full max-w-sm">
                      <div className="flex items-baseline justify-between">
                        <span className="tnum text-[15px]">{selectedCar.pursuit.heat.toFixed(2)}</span>
                        <span className="text-[13px] text-mute">
                          Heat {Math.min(5, Math.max(1, Math.floor(selectedCar.pursuit.heat)))} ·{' '}
                          <span className="text-ink font-medium">{heatTier(selectedCar.pursuit.heat)} pursuit</span>
                        </span>
                      </div>
                      <input
                        id="car-heat"
                        type="range"
                        min={1}
                        max={5}
                        step={0.05}
                        value={Math.min(5, Math.max(1, selectedCar.pursuit.heat))}
                        onChange={(e) => updatePursuit(selectedCar.slotIndex, { heat: Number(e.target.value) })}
                        className="heat w-full"
                      />
                      <div className="flex justify-between px-[5px] text-[11px] text-mute" aria-hidden>
                        {HEAT_TIERS.map((t, i) => (
                          <span key={t} className="w-1 flex justify-center">
                            {i + 1}
                          </span>
                        ))}
                      </div>
                    </div>
                  </FieldRow>

                  <FieldRow
                    label="Impound strikes"
                    htmlFor="car-strikes"
                    meta={`Impounded at ${selectedCar.pursuit.maxImpoundStrikes}`}
                    delta={<Delta mode="both" from={orig?.pursuit?.impoundStrikes} to={selectedCar.pursuit.impoundStrikes} />}
                  >
                    <NumberInput
                      id="car-strikes"
                      value={selectedCar.pursuit.impoundStrikes}
                      max={selectedCar.pursuit.maxImpoundStrikes}
                      className="w-20"
                      onChange={(n) =>
                        updatePursuit(selectedCar.slotIndex, {
                          impoundStrikes: Math.max(
                            0,
                            Math.min(selectedCar.pursuit!.maxImpoundStrikes, Math.floor(n || 0)),
                          ),
                        })
                      }
                    />
                    <div className="flex gap-1" aria-hidden>
                      {Array.from({ length: selectedCar.pursuit.maxImpoundStrikes }, (_, i) => (
                        <span
                          key={i}
                          className={`w-5 h-2 rounded-full ${i < selectedCar.pursuit!.impoundStrikes ? 'bg-ink' : 'border border-rule-2'}`}
                        />
                      ))}
                    </div>
                  </FieldRow>

                  <FieldRow
                    label="Escapes / busts"
                    htmlFor="car-escapes"
                    delta={
                      <>
                        <Delta mode="both" from={orig?.pursuit?.escapes} to={selectedCar.pursuit.escapes} />
                        <Delta mode="both" from={orig?.pursuit?.busts} to={selectedCar.pursuit.busts} />
                      </>
                    }
                  >
                    <NumberInput
                      id="car-escapes"
                      aria-label="Escapes"
                      value={selectedCar.pursuit.escapes}
                      max={65535}
                      className="w-24"
                      onChange={(n) =>
                        updatePursuit(selectedCar.slotIndex, { escapes: Math.max(0, Math.min(65535, Math.floor(n || 0))) })
                      }
                    />
                    <span className="text-mute" aria-hidden>
                      /
                    </span>
                    <NumberInput
                      id="car-busts"
                      aria-label="Busts"
                      value={selectedCar.pursuit.busts}
                      max={65535}
                      className="w-24"
                      onChange={(n) =>
                        updatePursuit(selectedCar.slotIndex, { busts: Math.max(0, Math.min(65535, Math.floor(n || 0))) })
                      }
                    />
                  </FieldRow>
                </>
              ) : (
                <p className="py-4 text-sm text-mute">
                  This car has no pursuit record, which is normal for cars that only live in My Cars.
                </p>
              )}
            </section>

            {/* Performance parts */}
            {selectedCar.performance && (
              <section aria-labelledby="parts-h">
                <SectionHead
                  id="parts-h"
                  title="Performance parts"
                  meta={`${countJunkmanBits(selectedCar.performance.junkmanMask)}/7 Junkman`}
                />
                <div className="flex flex-wrap gap-2.5 py-4 border-b border-rule">
                      <Button
                        size="sm"
                        variant="quiet"
                        onClick={() => updatePerformance(selectedCar.slotIndex, { levels: [3, 3, 3, 3, 3, 3, 3] })}
                      >
                        All Ultimate
                      </Button>
                      <Button
                        size="sm"
                        variant="quiet"
                        onClick={() => updatePerformance(selectedCar.slotIndex, { junkmanMask: 0x7f })}
                        disabled={selectedCar.performance.junkmanMask === 0x7f}
                      >
                        All Junkman
                      </Button>
                      <Button
                        size="sm"
                        variant="quiet"
                        onClick={() => updatePerformance(selectedCar.slotIndex, { junkmanMask: 0 })}
                        disabled={selectedCar.performance.junkmanMask === 0}
                      >
                        Remove Junkman
                      </Button>
                    </div>
                <ul>
                    {PERF_CATEGORIES.map((cat) => {
                      const perf = selectedCar.performance!;
                      const tier = perf.levels[cat.index];
                      const hasJunkman = (perf.junkmanMask & cat.bit) !== 0;
                      const origTier = orig?.performance?.levels[cat.index];
                      const origJm = orig?.performance ? (orig.performance.junkmanMask & cat.bit) !== 0 : undefined;
                      const moveTargets = profile.cars.filter(
                        (c) =>
                          c.slotIndex !== selectedCar.slotIndex &&
                          c.performance &&
                          (c.performance.junkmanMask & cat.bit) === 0,
                      );
                      return (
                        <li key={cat.name} className="py-4 border-b border-rule flex flex-wrap items-center gap-x-4 gap-y-3">
                          <div className="w-28 shrink-0 font-semibold">
                            {cat.name}
                            <span className="block text-xs font-normal text-mute">
                              {PERF_TIER_LABELS[tier] ?? `Tier ${tier}`}
                              {origTier !== undefined && origTier !== tier && (
                                <span className="text-delta"> · was {PERF_TIER_LABELS[origTier]}</span>
                              )}
                            </span>
                          </div>
                          <Segmented<number>
                              label={`${cat.name} tier`}
                              size="sm"
                              value={tier}
                              onChange={(lvl) => setPerfLevel(selectedCar.slotIndex, cat.index, lvl)}
                              options={[0, 1, 2, 3].map((lvl) => ({
                                value: lvl,
                                label: lvl === 0 ? 'Stock' : `L${lvl}`,
                                title: PERF_TIER_LABELS[lvl],
                              }))}
                            />
                          <div className="ml-auto inline-flex items-center gap-3">
                              {hasJunkman && moveTargets.length > 0 && (
                                <label className="relative inline-flex items-center" title="Move this Junkman part to another car">
                                  <span className="sr-only">Move Junkman {cat.name} to another car</span>
                                  <ArrowRightLeft className="w-3.5 h-3.5 absolute left-2 pointer-events-none text-mute" aria-hidden />
                                  <select
                                    defaultValue=""
                                    onChange={(e) => {
                                      if (!e.target.value) return;
                                      moveJunkmanBit(selectedCar.slotIndex, Number(e.target.value), cat.bit);
                                      e.target.value = '';
                                    }}
                                    className={`${selectBase} h-7 text-xs pl-7 w-[8.5rem]`}
                                  >
                                    <option value="">Move to…</option>
                                    {moveTargets.map((t) => (
                                      <option key={t.slotIndex} value={t.slotIndex}>
                                        {t.displayName} (slot {t.slotIndex + 1})
                                      </option>
                                    ))}
                                  </select>
                                </label>
                              )}
                              <label className="inline-flex items-center gap-2 cursor-pointer select-none text-[13px] font-medium">
                                <input
                                  type="checkbox"
                                  checked={hasJunkman}
                                  onChange={() => toggleJunkmanBit(selectedCar.slotIndex, cat.bit)}
                                  className="w-4 h-4 accent-ink cursor-pointer"
                                />
                                <span className={origJm !== undefined && origJm !== hasJunkman ? 'text-delta' : ''}>
                                  Junkman
                                </span>
                              </label>
                          </div>
                        </li>
                      );
                    })}
                </ul>
              </section>
            )}

            {/* Identity: flags and model */}
            <section aria-labelledby="identity-h" className="xl:col-span-2">
              <SectionHead id="identity-h" title="Garage & model" />
              <div className="grid grid-cols-1 lg:grid-cols-[220px_1fr] gap-x-6 gap-y-3 py-4 border-b border-rule">
                <div className="text-[15px] font-semibold">Garages</div>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                  {FLAG_OPTIONS.map((f) => {
                    const on = (selectedCar.locationFlags & f.bit) !== 0;
                    const was = orig ? (orig.locationFlags & f.bit) !== 0 : on;
                    return (
                      <label key={f.label} className="inline-flex items-center gap-2 cursor-pointer text-sm">
                        <input
                          type="checkbox"
                          checked={on}
                          onChange={() => toggleFlag(selectedCar.slotIndex, f.bit)}
                          className="w-4 h-4 accent-ink cursor-pointer"
                        />
                        <span className={was !== on ? 'text-delta font-medium' : ''}>{f.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-[220px_1fr] gap-x-6 gap-y-3 py-4 border-b border-rule">
                <div>
                  <label htmlFor="model-search" className="text-[15px] font-semibold">
                    Model
                  </label>
                  {orig && orig.vltHash !== selectedCar.vltHash && (
                    <div className="mt-1.5 tnum text-[13px] text-delta">was {orig.displayName}</div>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="relative max-w-md">
                    <Search className="w-4 h-4 text-mute absolute left-2.5 top-1/2 -translate-y-1/2" aria-hidden />
                    <input
                      id="model-search"
                      type="search"
                      value={modelQuery}
                      onChange={(e) => setModelQuery(e.target.value)}
                      placeholder={`Search ${CAR_CATALOG.length} cars: M3 GTR, Carrera GT, police…`}
                      className={`${inputBase} w-full pl-8`}
                    />
                  </div>
                  <div
                    role="listbox"
                    aria-label="Car models"
                    className="mt-2 max-h-56 overflow-y-auto border border-rule grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
                  >
                    {filteredCatalog.length === 0 && (
                      <p className="px-3 py-3 text-sm text-mute col-span-full">No car matches “{modelQuery}”.</p>
                    )}
                    {filteredCatalog.map((item) => {
                      const isCurrent = selectedCar.vltHash === item.vltHash;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          role="option"
                          aria-selected={isCurrent}
                          onClick={() => swapCarModel(selectedCar.slotIndex, item.id)}
                          className={`px-3 py-2 flex items-center justify-between gap-2 text-left text-sm border-b border-r border-rule transition-colors duration-100 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ink ${
                            isCurrent ? 'bg-ink text-paper font-semibold' : 'hover:bg-band'
                          }`}
                        >
                          <span className="truncate">{item.name}</span>
                          {item.category !== 'career' && (
                            <span className={`text-[11px] uppercase tracking-[0.06em] ${isCurrent ? 'text-bar-mute' : 'text-mute'}`}>
                              {item.category}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
