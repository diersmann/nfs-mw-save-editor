import { MARKER_CATALOG, REWARD_MARKER_MAX_SLOTS } from '../constants';
import { addMarkers, freeMarkerSlots, markerCount, markerIds, setMarker } from '../edits';
import type { MarkerCategory, SaveProfile } from '../types';
import { useEditor } from '../../../state/EditorContext';
import { PanelHead } from '../../../components/SidePanel';
import { Button, Stepper, Was } from '../../../components/ui';

const GROUPS: Array<{ category: MarkerCategory; title: string; add: string; ids: number[] }> = [
  { category: 'performance', title: 'Junkman parts', add: 'Add a full set', ids: markerIds('performance') },
  { category: 'police', title: 'Police and bonus', add: 'Add 3 Get Out of Jail Free', ids: [17, 17, 17] },
  { category: 'visual', title: 'Visual parts', add: 'Add a full set', ids: markerIds('visual') },
];

export function BackroomPanel() {
  const { profile, initialProfile, updateProfile } = useEditor<SaveProfile>();
  if (!profile) return null;
  const free = freeMarkerSlots(profile);
  return (
    <>
      <PanelHead title="Backroom">
        <span>{REWARD_MARKER_MAX_SLOTS - free} of {REWARD_MARKER_MAX_SLOTS} used, {free ? `${free} free` : 'full'}</span>
        <Button variant="link" disabled={free === REWARD_MARKER_MAX_SLOTS} onClick={() => updateProfile((p) => ({ ...p, markers: [] }))}>Clear all</Button>
      </PanelHead>
      {GROUPS.map(({ category, title, add, ids }) => (
        <section key={category}>
          <div className="section-head">
            <h3>{title}</h3>
            <Button disabled={ids.length > free} title={ids.length > free ? `Needs ${ids.length} free slots` : undefined}
              onClick={() => updateProfile((p) => addMarkers(p, ids))}>{add}</Button>
          </div>
          <ul className="markers">
            {MARKER_CATALOG.filter((m) => m.category === category).map(({ typeId, name, description }) => {
              const count = markerCount(profile, typeId);
              return (
                <li key={typeId} data-held={count > 0}>
                  <span>
                    {name.replace(/^(Junkman|Unique) /, '')}
                    {category === 'police' && <small>{description}</small>}
                  </span>
                  <Was from={initialProfile ? markerCount(initialProfile, typeId) : undefined} to={count} />
                  <Stepper label={name} value={count} max={count + free} onChange={(n) => updateProfile((p) => setMarker(p, typeId, n), `marker:${typeId}`)} />
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </>
  );
}
