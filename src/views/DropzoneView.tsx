import { LandingGuide } from '../components/LandingGuide';
import { Showroom } from '../components/Showroom';
import { useRef, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { useEditor } from '../state/EditorContext';
import { Button, Notice } from '../components/ui';

export function DropzoneView() {
  const { loadFile, loadDemo, loadError } = useEditor();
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
        <Showroom />
        <div>
          <h1>NFS Most Wanted (2005) save editor</h1>
          <p className="mt-3 mb-7 text-ink-2 leading-relaxed">
            Change your cash, cars, bounty and Blacklist progress, then export a new copy. Free, for the PC version, v1.3 or Black Edition.
          </p>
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
              aria-label="Choose your NFS Most Wanted save file"
            />
            <p className="font-semibold">{isDragging ? 'Drop to open' : 'Drop your save file here'}</p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <Button variant="primary" onClick={() => inputRef.current?.click()}>
                Choose save file
              </Button>
              <Button variant="secondary" onClick={loadDemo}>
                Try a demo
              </Button>
            </div>
          </div>

          <h2 className="mt-7 text-sm font-semibold">Where to find it</h2>
          <p className="mt-1 text-sm leading-relaxed text-mute">
            Documents\<wbr />NFS Most Wanted\<wbr />your alias. The save has the same name as that folder and no file extension.
          </p>
          <p className="mt-4 text-sm leading-relaxed text-mute">
            Files stay on your device. Export downloads a copy.
          </p>
        </div>
      </main>
      <LandingGuide />
    </div>
  );
}
