import { ArrowRight, Minus, Plus } from 'lucide-react';
import { MARKER_CATALOG, REWARD_MARKER_MAX_SLOTS } from '../constants';
import { getUsedMarkerSlots } from '../parser';
import type { MarkerCategory, RewardMarkerEntry, SaveProfile } from '../types';
import { useEditor } from '../../../state/EditorContext';
import { Button, Delta, PageHead, SectionHead, focusRing } from '../../../components/ui';

const PERFORMANCE_IDS = [1, 2, 3, 4, 5, 6, 7];

const CATEGORY_SECTIONS: Array<{ id: MarkerCategory; title: string }> = [
  { id: 'performance', title: 'Junkman parts' },
  { id: 'visual', title: 'Visual parts' },
  { id: 'police', title: 'Police & bonus' },
];

const stepButton = `w-8 h-8 inline-flex items-center justify-center border border-rule-2 bg-sheet text-ink hover:border-ink disabled:opacity-30 disabled:pointer-events-none transition-colors duration-150 ${focusRing}`;

export function MarkersView() {
  const { profile, initialProfile, updateProfile, setActiveTab } = useEditor<SaveProfile>();
  if (!profile) return null;

  const qtyByType = new Map<number, number>(profile.markers.map((m) => [m.typeId, m.quantity]));
  const origQty = new Map<number, number>((initialProfile?.markers ?? []).map((m) => [m.typeId, m.quantity]));
  const usedSlots = getUsedMarkerSlots(profile.markers);
  const remainingSlots = Math.max(0, REWARD_MARKER_MAX_SLOTS - usedSlots);
  const full = remainingSlots === 0;

  const setMarkersMap = (nextMap: Map<number, number>) => {
    const nextList: RewardMarkerEntry[] = Array.from(nextMap.entries())
      .filter(([, q]) => q > 0)
      .map(([typeId, quantity]) => ({ typeId, quantity }))
      .sort((a, b) => a.typeId - b.typeId);
    updateProfile((prev) => ({ ...prev, markers: nextList }));
  };

  const adjustMarker = (typeId: number, delta: number) => {
    const current = qtyByType.get(typeId) ?? 0;
    if (delta > 0 && remainingSlots <= 0) return;
    const clampedDelta = delta > 0 ? Math.min(delta, remainingSlots) : Math.max(delta, -current);
    const nextQty = current + clampedDelta;
    const nextMap = new Map(qtyByType);
    if (nextQty <= 0) nextMap.delete(typeId);
    else nextMap.set(typeId, nextQty);
    setMarkersMap(nextMap);
  };

  const setMarkerQty = (typeId: number, desired: number) => {
    const current = qtyByType.get(typeId) ?? 0;
    const maxAllowed = current + remainingSlots;
    const clamped = Math.max(0, Math.min(maxAllowed, Math.floor(desired) || 0));
    const nextMap = new Map(qtyByType);
    if (clamped <= 0) nextMap.delete(typeId);
    else nextMap.set(typeId, clamped);
    setMarkersMap(nextMap);
  };

  const addFullPerformanceSet = () => {
    if (remainingSlots < PERFORMANCE_IDS.length) return;
    const nextMap = new Map(qtyByType);
    for (const id of PERFORMANCE_IDS) nextMap.set(id, (nextMap.get(id) ?? 0) + 1);
    setMarkersMap(nextMap);
  };

  const origUsed = initialProfile ? getUsedMarkerSlots(initialProfile.markers) : usedSlots;

  return (
    <div>
      <PageHead
        title="Markers"
        description={
          <>
            Parts fitted to a car are in{' '}
            <button
              type="button"
              onClick={() => setActiveTab('garage')}
              className={`inline-flex items-center gap-1 font-semibold text-ink underline ${focusRing}`}
            >
              Garage
              <ArrowRight className="w-3.5 h-3.5" aria-hidden />
            </button>
            .
          </>
        }
      />

      <section aria-labelledby="capacity-h">
        <SectionHead
          id="capacity-h"
          title="Backroom slots"
          actions={
            <>
              <Button size="sm" onClick={addFullPerformanceSet} disabled={remainingSlots < 7}>
                <Plus className="w-3.5 h-3.5" aria-hidden />
                Full Junkman set (7)
              </Button>
              <Button size="sm" onClick={() => adjustMarker(17, 3)} disabled={remainingSlots < 3}>
                <Plus className="w-3.5 h-3.5" aria-hidden />3 Get Out of Jail Free
              </Button>
              <Button size="sm" variant="quiet" onClick={() => setMarkersMap(new Map())} disabled={usedSlots === 0}>
                Clear all
              </Button>
            </>
          }
        />
        <div className="py-4 border-b border-rule flex flex-wrap items-center gap-x-6 gap-y-3">
          <div className="flex items-baseline gap-2.5 tnum">
            <span className="text-[22px] font-medium">{usedSlots}</span>
            <span className="text-mute">/ {REWARD_MARKER_MAX_SLOTS} used</span>
            <Delta from={origUsed} to={usedSlots} />
          </div>
          <div
            className="flex-1 min-w-[260px] grid gap-[2px]"
            style={{ gridTemplateColumns: `repeat(${REWARD_MARKER_MAX_SLOTS}, minmax(0, 1fr))` }}
            role="img"
            aria-label={`${usedSlots} of ${REWARD_MARKER_MAX_SLOTS} backroom slots used`}
          >
            {Array.from({ length: REWARD_MARKER_MAX_SLOTS }, (_, i) => {
              const filled = i < usedSlots;
              const added = filled && i >= origUsed;
              return (
                <span
                  key={i}
                  className={`h-4 rounded-[2px] transition-colors duration-150 ${added ? 'bg-delta' : filled ? 'bg-ink' : 'bg-rule'}`}
                />
              );
            })}
          </div>
          <span className={`text-sm ${full ? 'font-semibold text-delta' : 'text-mute'}`}>
            {full ? 'Backroom full' : `${remainingSlots} free`}
          </span>
        </div>
      </section>

      <div className="mt-12 grid grid-cols-1 xl:grid-cols-2 gap-x-12 gap-y-12">
        {CATEGORY_SECTIONS.map((section) => {
          const items = MARKER_CATALOG.filter((m) => m.category === section.id);
          const count = items.reduce((n, m) => n + (qtyByType.get(m.typeId) ?? 0), 0);
          return (
            <section
              key={section.id}
              aria-labelledby={`${section.id}-h`}
              className={section.id === 'visual' ? 'xl:row-span-2' : ''}
            >
              <SectionHead id={`${section.id}-h`} title={section.title} meta={count > 0 ? `${count} held` : undefined} />
              <table className="w-full text-sm">
                <thead className="sr-only">
                  <tr>
                    <th>Marker</th>
                    <th>Quantity</th>
                    <th>Change</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => {
                    const qty = qtyByType.get(item.typeId) ?? 0;
                    const was = origQty.get(item.typeId) ?? 0;
                    return (
                      <tr key={item.typeId} className="border-b border-rule">
                        <td className="py-2.5 pr-3">
                          <div className={`font-semibold ${qty === 0 ? 'text-ink-2' : ''}`}>{item.name.replace(/^(Junkman|Unique) /, '')}</div>
                          {section.id === 'police' && <div className="text-[13px] text-mute">{item.description}</div>}
                        </td>
                        <td className="py-2.5 pr-3 w-[1%] whitespace-nowrap">
                          <div className="stepper inline-flex items-center">
                            <button
                              type="button"
                              aria-label={`Remove one ${item.name}`}
                              disabled={qty <= 0}
                              onClick={() => adjustMarker(item.typeId, -1)}
                              className={stepButton}
                            >
                              <Minus className="w-3.5 h-3.5" aria-hidden />
                            </button>
                            <input
                              type="number"
                              inputMode="numeric"
                              aria-label={`${item.name} quantity`}
                              min={0}
                              max={qty + remainingSlots}
                              value={qty}
                              onChange={(e) => setMarkerQty(item.typeId, Number(e.target.value))}
                              className={`w-11 h-8 -mx-px border border-rule-2 bg-sheet text-center tnum text-sm focus:outline-none focus:border-ink focus:relative focus:z-10 ${
                                qty > 0 ? 'text-ink font-semibold' : 'text-mute'
                              }`}
                            />
                            <button
                              type="button"
                              aria-label={`Add one ${item.name}`}
                              disabled={full}
                              onClick={() => adjustMarker(item.typeId, 1)}
                              className={stepButton}
                            >
                              <Plus className="w-3.5 h-3.5" aria-hidden />
                            </button>
                          </div>
                        </td>
                        <td className="py-2.5 w-14 text-right">
                          <Delta from={was} to={qty} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </section>
          );
        })}
      </div>
    </div>
  );
}
