import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { describeChanges } from '../core/changes';
import { verifySaveChecksum } from '../core/checksum';
import { createDemoSaveBuffer } from '../core/demoSave';
import { computeByteDiff } from '../core/diff';
import { getTotalBounty, parseSaveFile } from '../core/parser';
import { serializeSaveFile } from '../core/serializer';
import type { ByteDiffEntry, ChecksumInfo, SaveProfile } from '../core/types';

/** What the side panel shows. */
export type Panel =
  | { kind: 'car'; slot: number }
  | { kind: 'addCar' | 'backroom' | 'rivals' | 'changes' };

interface History {
  profile: SaveProfile | null;
  past: SaveProfile[];
  /** Edits with the same key in quick succession, like typing a number, undo as one. */
  key?: string;
  at: number;
}

const EMPTY: History = { profile: null, past: [], at: 0 };
const UNDO_LIMIT = 200;
const MERGE_MS = 1000;

interface EditorContextValue {
  originalBuffer: Uint8Array | null;
  /** The profile exactly as parsed from the loaded file; the baseline every delta is measured against. */
  initialProfile: SaveProfile | null;
  profile: SaveProfile | null;
  warnings: string[];
  loadError: { message: string; details?: string } | null;
  panel: Panel | null;
  setPanel: (panel: Panel | null) => void;
  patchedBuffer: Uint8Array | null;
  patchedChecksum: ChecksumInfo | null;
  byteDiffs: ByteDiffEntry[];
  changes: ReturnType<typeof describeChanges>;
  exported: boolean;
  totalBounty: number;
  isDemo: boolean;
  loadFile: (file: File) => Promise<void>;
  loadDemo: () => void;
  closeSave: () => void;
  updateProfile: (updater: (prev: SaveProfile) => SaveProfile, key?: string) => void;
  canUndo: boolean;
  undo: () => void;
  resetAll: () => void;
  exportSave: (forceRepair?: boolean) => void;
}

const EditorContext = createContext<EditorContextValue | null>(null);

export function EditorProvider({ children }: { children: React.ReactNode }) {
  const [originalBuffer, setOriginalBuffer] = useState<Uint8Array | null>(null);
  const [initialProfile, setInitialProfile] = useState<SaveProfile | null>(null);
  const [{ profile, past }, setHistory] = useState<History>(EMPTY);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [loadError, setLoadError] = useState<{ message: string; details?: string } | null>(null);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [isDemo, setIsDemo] = useState(false);

  const [lastExport, setLastExport] = useState<SaveProfile | null>(null);
  const changes = useMemo(() => initialProfile && profile ? describeChanges(initialProfile, profile) : [], [initialProfile, profile]);
  const exported = !!lastExport && profile === lastExport;
  const dirty = changes.length > 0 && !exported;
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const loadBuffer = useCallback((buffer: Uint8Array, fileName: string, demoFlag: boolean) => {
    const result = parseSaveFile(buffer, fileName);
    if (!result.ok) {
      setLoadError({ message: result.error, details: result.details });
      return;
    }
    setLoadError(null);
    if (dirty && !window.confirm('Open this save and discard your unexported changes?')) return;
    setLastExport(null);
    setOriginalBuffer(buffer);
    setInitialProfile(structuredClone(result.profile));
    setHistory({ ...EMPTY, profile: result.profile });
    setWarnings(result.warnings);
    setIsDemo(demoFlag);
    setPanel(null);
    window.scrollTo(0, 0);
  }, [dirty]);

  const loadFile = useCallback(
    async (file: File) => {
      try {
        const arrayBuf = await file.arrayBuffer();
        loadBuffer(new Uint8Array(arrayBuf), file.name, false);
      } catch {
        setLoadError({
          message: 'Could not read the selected file.',
          details: 'Verify the file is not locked by the game and try again.',
        });
      }
    },
    [loadBuffer],
  );

  const loadDemo = useCallback(() => {
    const demoBuf = createDemoSaveBuffer();
    loadBuffer(demoBuf, 'ROCKPORT', true);
  }, [loadBuffer]);

  const initialized = useRef(false);
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    const params = new URLSearchParams(window.location.search);
    if (params.get('demo') === '1') {
      loadDemo();
      const panels: Record<string, Panel> = {
        garage: { kind: 'car', slot: 0 },
        markers: { kind: 'backroom' },
        blacklist: { kind: 'rivals' },
        inspector: { kind: 'changes' },
      };
      setPanel(panels[params.get('tab') ?? ''] ?? null);
    }
  }, [loadDemo]);

  const closeSave = useCallback(() => {
    if (dirty && !window.confirm('Close this save and discard your unexported changes?')) return;
    setLastExport(null);
    setOriginalBuffer(null);
    setInitialProfile(null);
    setHistory(EMPTY);
    setPanel(null);
    setWarnings([]);
    setLoadError(null);
    setIsDemo(false);
  }, [dirty]);

  const updateProfile = useCallback((updater: (prev: SaveProfile) => SaveProfile, key?: string) => {
    const at = Date.now();
    setHistory((h) => {
      if (!h.profile) return h;
      const next = updater(h.profile);
      if (next === h.profile) return h;
      const merge = key !== undefined && key === h.key && at - h.at < MERGE_MS;
      return { profile: next, past: merge ? h.past : [...h.past, h.profile].slice(-UNDO_LIMIT), key, at };
    });
  }, []);

  const undo = useCallback(() => {
    setHistory((h) => (h.past.length ? { profile: h.past[h.past.length - 1], past: h.past.slice(0, -1), at: 0 } : h));
  }, []);

  // One more edit in the history, so Undo brings everything back.
  const resetAll = useCallback(() => {
    if (initialProfile) updateProfile(() => structuredClone(initialProfile));
  }, [initialProfile, updateProfile]);

  const patchedBuffer = useMemo(() => {
    if (!originalBuffer || !profile) return null;
    return serializeSaveFile(originalBuffer, profile);
  }, [originalBuffer, profile]);

  const patchedChecksum = useMemo(() => {
    if (!patchedBuffer) return null;
    return verifySaveChecksum(patchedBuffer);
  }, [patchedBuffer]);

  const byteDiffs = useMemo<ByteDiffEntry[]>(() => {
    if (!originalBuffer || !patchedBuffer) return [];
    return computeByteDiff(originalBuffer, patchedBuffer);
  }, [originalBuffer, patchedBuffer]);

  const totalBounty = useMemo(() => (profile ? getTotalBounty(profile) : 0), [profile]);

  const exportSave = useCallback(
    (forceRepair = false) => {
      if (!originalBuffer || !profile) return;
      const bytes = serializeSaveFile(originalBuffer, profile, { forceRepairChecksum: forceRepair });
      const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/octet-stream' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = profile.alias.trim() || profile.fileName || 'NFSMW_SAVE';
      document.body.appendChild(a);
      a.click();
      setLastExport(profile);
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    },
    [originalBuffer, profile],
  );

  const value = useMemo<EditorContextValue>(
    () => ({
      originalBuffer,
      initialProfile,
      profile,
      warnings,
      loadError,
      panel,
      setPanel,
      patchedBuffer,
      patchedChecksum,
      changes,
      exported,
      byteDiffs,
      totalBounty,
      isDemo,
      loadFile,
      loadDemo,
      closeSave,
      updateProfile,
      canUndo: past.length > 0,
      undo,
      resetAll,
      exportSave,
    }),
    [
      originalBuffer,
      initialProfile,
      profile,
      warnings,
      loadError,
      panel,
      patchedBuffer,
      patchedChecksum,
      changes,
      exported,
      byteDiffs,
      totalBounty,
      isDemo,
      loadFile,
      loadDemo,
      closeSave,
      updateProfile,
      past.length,
      undo,
      resetAll,
      exportSave,
    ],
  );

  return <EditorContext.Provider value={value}>{children}</EditorContext.Provider>;
}

export function useEditor(): EditorContextValue {
  const ctx = useContext(EditorContext);
  if (!ctx) throw new Error('useEditor must be used inside EditorProvider');
  return ctx;
}
