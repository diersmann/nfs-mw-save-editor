import { addCar, nextCarSlot } from '../edits';
import type { SaveProfile } from '../types';
import { useEditor } from '../../../state/EditorContext';
import { PanelHead } from '../../../components/SidePanel';
import { ModelPicker } from './ModelPicker';

export function AddCarPanel() {
  const { profile, updateProfile, setPanel } = useEditor<SaveProfile>();
  if (!profile) return null;
  const slot = nextCarSlot(profile);
  return (
    <>
      <PanelHead title="Add a car">
        <span>Starts stock, with no bounty, heat or strikes.</span>
      </PanelHead>
      <section>
        {slot === null
          ? <p>The garage is full.</p>
          : <ModelPicker onPick={(id) => { updateProfile((p) => addCar(p, id)); setPanel({ kind: 'car', slot }); }} />}
      </section>
    </>
  );
}
