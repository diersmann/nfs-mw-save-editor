import { AppShell } from './components/AppShell';
import { ChangesView } from './components/ChangesView';
import { Spotlight } from './components/Spotlight';
import type { GameId } from './games/registry';
import { HomePage } from './pages/HomePage';
import { MostWantedPage } from './pages/MostWantedPage';
import { Underground2Page } from './pages/Underground2Page';
import { pageFor } from './site';
import { EditorProvider, useEditor } from './state/EditorContext';

const GAME_PAGES: Record<GameId, React.ComponentType> = {
  'most-wanted': MostWantedPage,
  'underground-2': Underground2Page,
};

function EditorRouter({ page }: { page: GameId | null }) {
  const { game, activeTab } = useEditor();

  if (!game) {
    const Page = page ? GAME_PAGES[page] : HomePage;
    return <Page />;
  }

  const View = game.module.tabs.find((tab) => tab.id === activeTab)?.View ?? ChangesView;
  return (
    <AppShell>
      <View />
    </AppShell>
  );
}

export function App({ path }: { path: string }) {
  const page = pageFor(path).game;
  return (
    <EditorProvider page={page}>
      <Spotlight />
      <EditorRouter page={page} />
    </EditorProvider>
  );
}

export default App;
