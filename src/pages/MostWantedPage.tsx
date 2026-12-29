import { Landing } from '../components/Landing';
import { Showroom } from '../components/Showroom';
import { useEditor } from '../state/EditorContext';
import { MostWantedGuide } from './MostWantedGuide';

export function MostWantedPage() {
  const { loadDemo } = useEditor();
  return (
    <Landing
      title="NFS Most Wanted (2005) save editor"
      intro="Change your cash, cars, bounty and Blacklist progress, then export a new copy. Free, for the PC version, v1.3 or Black Edition."
      visual={<Showroom />}
      whereToFind={<>Documents\<wbr />NFS Most Wanted\<wbr />your alias. The save has the same name as that folder and no file extension.</>}
      onDemo={() => void loadDemo('most-wanted')}
    >
      <MostWantedGuide />
    </Landing>
  );
}
