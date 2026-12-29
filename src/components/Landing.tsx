import { useRef, useState, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';
import { useEditor } from '../state/EditorContext';
import { Button, Notice } from './ui';

/** The opening screen every page shares: a visual or intro on one side, the file picker on the other. */
export function Landing({
  title,
  intro,
  aside,
  onDemo,
  help,
  children,
}: {
  title: string;
  intro: string;
  /** Fills the wide column. */
  aside: ReactNode;
  onDemo?: () => void;
  /** Sits under the file picker. */
  help: ReactNode;
  /** The guide below the opening screen. */
  children?: ReactNode;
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
      className="landing min-h-screen flex flex-col bg-paper"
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
        {aside}
        <div>
          <h1>{title}</h1>
          <p className="mt-3 mb-7 text-ink-2 leading-relaxed">{intro}</p>
          {loadError && (
            <div className="mb-4">
              <Notice tone="error" icon={<AlertTriangle className="w-4 h-4 text-delta" aria-hidden />}>
                <p className="font-semibold">{loadError.message}</p>
                {loadError.details && <p className="text-ink-2">{loadError.details}</p>}
              </Notice>
            </div>
          )}

          <div
            className={`drop-area border border-dashed rounded-2xl px-4 py-8 text-center transition-colors duration-150 ${
              isDragging ? 'border-delta bg-delta-wash' : 'border-rule-2'
            }`}
          >
            <input
              ref={inputRef}
              type="file"
              onChange={(e) => {
                handleFiles(e.target.files);
                e.target.value = '';
              }}
              className="hidden"
              aria-label="Choose your save file"
            />
            <p className="font-semibold">{isDragging ? 'Drop to open' : 'Drop your save file here'}</p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <Button variant="primary" onClick={() => inputRef.current?.click()}>
                Choose save file
              </Button>
              {onDemo && (
                <Button variant="secondary" onClick={onDemo}>
                  Try a demo
                </Button>
              )}
            </div>
          </div>
          {help}
        </div>
      </main>
      {children}
    </div>
  );
}

export function WhereToFind({ children }: { children: ReactNode }) {
  return (
    <>
      <h2 className="mt-7 text-sm font-semibold">Where to find it</h2>
      <p className="mt-1 text-sm leading-relaxed text-mute">{children}</p>
      <p className="mt-4 text-sm leading-relaxed text-mute">Files stay on your device. Export downloads a copy.</p>
    </>
  );
}
