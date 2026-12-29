import { useRef, useState, type ReactNode } from 'react';
import { useEditor } from '../state/EditorContext';
import { Button, Notice } from './ui';

/** The opening screen every page shares: title and visual on the blue band, the file picker on a card. */
export function Landing({ title, intro, visual, whereToFind, onDemo, children }: {
  title: string;
  intro: string;
  /** Sits under the title. */
  visual: ReactNode;
  whereToFind?: ReactNode;
  onDemo?: () => void;
  /** The guide below the opening screen. */
  children: ReactNode;
}) {
  const { loadFile, loadError } = useEditor();
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (file) void loadFile(file);
  };

  return (
    <div
      className="landing"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setIsDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        handleFiles(e.dataTransfer.files);
      }}
    >
      <main className="launch">
        <div className="launch-grid">
          <div className="launch-title">
            <h1>{title}</h1>
            <p>{intro}</p>
          </div>
          {visual}
          <div className="open-card" data-dragging={isDragging}>
            {loadError && (
              <Notice tone="error">
                <p><strong>{loadError.message}</strong></p>
                {loadError.details && <p>{loadError.details}</p>}
              </Notice>
            )}
            <input
              ref={inputRef}
              type="file"
              hidden
              onChange={(e) => {
                handleFiles(e.target.files);
                e.target.value = '';
              }}
              aria-label="Choose your save file"
            />
            <h2>{isDragging ? 'Drop to open' : 'Drop your save file here'}</h2>
            <div className="actions">
              <Button variant="primary" onClick={() => inputRef.current?.click()}>Choose save file</Button>
              {onDemo && <Button onClick={onDemo}>Try a demo</Button>}
            </div>
            <h3>Where to find it</h3>
            <p>{whereToFind ?? 'Pick your game to see where it keeps its saves, or to try a demo.'}</p>
            <p>Files stay on your device. Export downloads a copy.</p>
            <h3>Back up your save first</h3>
            <p>You use this editor at your own risk. The author takes no responsibility for corrupted or broken saves.</p>
          </div>
        </div>
      </main>
      {children}
    </div>
  );
}
