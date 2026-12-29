import { LandingGuide } from './LandingGuide';
import { Showroom } from './Showroom';
import { useRef, useState } from 'react';
import { useEditor } from '../state/EditorContext';
import { Button, Notice } from './ui';

export function Landing() {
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
            <h1>NFS Classics save editor</h1>
            <p>
              <strong>For Most Wanted (2005) and Underground 2 on PC.</strong> Change your cash, cars, parts and career progress, then export a new copy. Free.
            </p>
          </div>
          <Showroom />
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
            </div>
            <h3>Where to find it</h3>
            <dl>
              <dt>Most Wanted</dt>
              <dd>Documents\<wbr />NFS Most Wanted\<wbr />your alias</dd>
              <dt>Underground 2</dt>
              <dd>%LOCALAPPDATA%\<wbr />NFS Underground 2\<wbr />your driver name</dd>
            </dl>
            <p>The save has the same name as its folder and no file extension.</p>
            <p>Files stay on your device. Export downloads a copy.</p>
            <h3>Back up your save first</h3>
            <p>You use this editor at your own risk. The author takes no responsibility for corrupted or broken saves.</p>
          </div>
        </div>
      </main>
      <LandingGuide />
    </div>
  );
}
