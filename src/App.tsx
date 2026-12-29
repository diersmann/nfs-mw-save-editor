import { EditorShell } from './components/EditorShell';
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
  const { game } = useEditor();

  if (game) return <EditorShell />;
  const Page = page ? GAME_PAGES[page] : HomePage;
  return <Page />;
}

export function App({ path }: { path: string }) {
  const page = pageFor(path).game;
  return (
    <EditorProvider page={page}>
      <EditorRouter page={page} />
    </EditorProvider>
  );
}

export default App;
