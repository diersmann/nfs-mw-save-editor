import { EditorProvider, useEditor } from './state/EditorContext';
import { DropzoneView } from './views/DropzoneView';
import { EditorView } from './views/EditorView';

function EditorRouter() {
  const { profile } = useEditor();
  return profile ? <EditorView /> : <DropzoneView />;
}

export function App() {
  return (
    <EditorProvider>
      <EditorRouter />
    </EditorProvider>
  );
}

export default App;
