import { Spotlight } from './components/Spotlight';
import { AppShell } from './components/AppShell';
import { EditorProvider, useEditor } from './state/EditorContext';
import { BlacklistView } from './views/BlacklistView';
import { DropzoneView } from './views/DropzoneView';
import { GarageView } from './views/GarageView';
import { InspectorView } from './views/InspectorView';
import { MarkersView } from './views/MarkersView';
import { ProfileView } from './views/ProfileView';

function EditorRouter() {
  const { profile, activeTab } = useEditor();

  if (!profile) {
    return <DropzoneView />;
  }

  return (
    <AppShell>
      {activeTab === 'profile' && <ProfileView />}
      {activeTab === 'garage' && <GarageView />}
      {activeTab === 'markers' && <MarkersView />}
      {activeTab === 'blacklist' && <BlacklistView />}
      {activeTab === 'inspector' && <InspectorView />}
    </AppShell>
  );
}

export function App() {
  return (
    <EditorProvider>
      <Spotlight />
      <EditorRouter />
    </EditorProvider>
  );
}

export default App;
