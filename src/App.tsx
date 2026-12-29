import { EditorShell } from './components/EditorShell';
import { Landing } from './components/Landing';
import { EditorProvider, useEditor } from './state/EditorContext';

/** One landing page for every game. The save that gets opened decides which editor appears. */
function EditorRouter() {
  const { game } = useEditor();
  return game ? <EditorShell /> : <Landing />;
}

export function App() {
  return (
    <EditorProvider>
      <EditorRouter />
    </EditorProvider>
  );
}

export default App;
