import { useRef } from 'react';
import { useEditor } from '../state/EditorContext';
import { ChangesPanel } from './ChangesPanel';
import { SidePanel } from './SidePanel';
import { Button, Notice, Was, plural } from './ui';

/** What every game's editor shares. The game fills in its wall, its sections and its side panels. */
export function EditorShell() {
  const { game, panel } = useEditor();
  if (!game) return null;
  const { Wall, Editor, OpenPanel } = game.module;
  return (
    <div className="editor">
      <main>
        <TopBar />
        <Messages />
        <Editor />
        <Footer />
      </main>
      <Wall />
      {panel?.kind === 'changes' ? <SidePanel id="changes" label="Changes"><ChangesPanel /></SidePanel> : <OpenPanel />}
    </div>
  );
}

function TopBar() {
  const { game, profile, initialProfile, updateProfile, changes, canUndo, undo, resetAll, exportSave, setPanel, isDemo } = useEditor();
  if (!game || !profile || !initialProfile) return null;
  const { player } = game.module;
  const name = player.get(profile);
  const original = player.get(initialProfile);
  // A longer name from another tool stays editable.
  const max = Math.max(player.maxLength, original.length);
  return (
    <header className="topbar">
      <h1>{game.entry.name} save editor{isDemo && <span className="dim"> Demo save</span>}</h1>
      <label className="alias">
        <span className="dim">{player.label}</span>
        <input value={name} maxLength={max} spellCheck={false} autoComplete="off" placeholder="empty"
          style={{ width: `${Math.max(6, name.length + 2)}ch` }}
          onChange={(e) => {
            const next = e.target.value.replace(/[^\x20-\x7e]/g, '').slice(0, max);
            updateProfile((p) => player.set(p, next), 'name');
          }} />
        <Was from={original} to={name} />
      </label>
      <div className="topbar-end">
        {changes.length > 0 && <Button variant="link" className="count" onClick={() => setPanel({ kind: 'changes' })}>{plural(changes.length, 'change')}</Button>}
        {canUndo && <Button variant="link" onClick={undo}>Undo</Button>}
        {changes.length > 1 && <Button variant="link" className="wide-only" onClick={resetAll}>Undo all</Button>}
        <Button variant="export" onClick={() => exportSave(false)}>Export save</Button>
      </div>
    </header>
  );
}

function Messages() {
  const { game, profile, initialProfile, loadError, exported, exportSave } = useEditor();
  if (!game || !profile || !initialProfile) return null;
  const { player } = game.module;
  const note = player.note(player.get(profile), player.get(initialProfile));
  return (
    <>
      {loadError && <Notice tone="error"><strong>{loadError.message}</strong> {loadError.details} Your current save is still open.</Notice>}
      {!profile.checksum.isValid && !exported && (
        <Notice tone="error">
          <p><strong>This save’s checksum is wrong, so the game will reject it.</strong> Exporting writes a correct one.</p>
          <Button onClick={() => exportSave(true)}>Repair and export</Button>
        </Notice>
      )}
      {note && <Notice tone="info">{note}</Notice>}
      {exported && (
        <Notice tone="info">
          Download started for <strong>{player.get(profile).trim() || profile.fileName}</strong>. Back up the original before you replace it. The file and its folder must both be named after your {player.label.toLowerCase()}.
        </Notice>
      )}
    </>
  );
}

function Footer() {
  const { loadFile, closeSave } = useEditor();
  const input = useRef<HTMLInputElement>(null);
  return (
    <footer className="actions">
      <input ref={input} type="file" hidden aria-label="Open another save file"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void loadFile(file);
          e.target.value = '';
        }} />
      <Button variant="link" onClick={() => input.current?.click()}>Open another save</Button>
      <Button variant="link" onClick={closeSave}>Close this save</Button>
      <p className="dim">Back up your save before you replace it. The author takes no responsibility for corrupted or broken saves.</p>
    </footer>
  );
}
