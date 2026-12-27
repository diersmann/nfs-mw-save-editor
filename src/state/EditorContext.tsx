import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { describeChanges } from '../core/changes';
import { verifySaveChecksum } from '../core/checksum';
import { createDemoSaveBuffer } from '../core/demoSave';
import { computeByteDiff } from '../core/diff';
import { getTotalBounty, parseSaveFile } from '../core/parser';
import { serializeSaveFile } from '../core/serializer';
import type { ByteDiffEntry, ChecksumInfo, SaveProfile } from '../core/types';

export type EditorTab = 'profile' | 'garage' | 'markers' | 'blacklist' | 'inspector';

interface EditorContextValue {
  originalBuffer: Uint8Array | null;
  /** The profile exactly as parsed from the loaded file; the baseline every delta is measured against. */
  initialProfile: SaveProfile | null;
  profile: SaveProfile | null;
  warnings: string[];
  loadError: { message: string; details?: string } | null;
  activeTab: EditorTab;
  setActiveTab: (tab: EditorTab) => void;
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
  updateProfile: (updater: (prev: SaveProfile) => SaveProfile) => void;
  resetAll: () => void;
  exportSave: (forceRepair?: boolean) => void;
}

const EditorContext = createContext<EditorContextValue | null>(null);

export function EditorProvider({ children }: { children: React.ReactNode }) {
  const [originalBuffer, setOriginalBuffer] = useState<Uint8Array | null>(null);
  const [initialProfile, setInitialProfile] = useState<SaveProfile | null>(null);
  const [profile, setProfile] = useState<SaveProfile | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [loadError, setLoadError] = useState<{ message: string; details?: string } | null>(null);
  const [activeTab, setActiveTab] = useState<EditorTab>('profile');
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
    setProfile(result.profile);
    setWarnings(result.warnings);
    setIsDemo(demoFlag);
    setActiveTab('profile');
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
      const tab = params.get('tab') as EditorTab | null;
      if (tab && ['profile', 'garage', 'markers', 'blacklist', 'inspector'].includes(tab)) {
        setActiveTab(tab);
      }
    }
  }, [loadDemo]);

  const closeSave = useCallback(() => {
    if (dirty && !window.confirm('Close this save and discard your unexported changes?')) return;
    setLastExport(null);
    setOriginalBuffer(null);
    setInitialProfile(null);
    setProfile(null);
    setWarnings([]);
    setLoadError(null);
    setIsDemo(false);
  }, [dirty]);

  const updateProfile = useCallback((updater: (prev: SaveProfile) => SaveProfile) => {
    setProfile((prev) => (prev ? updater(prev) : prev));
  }, []);

  const resetAll = useCallback(() => {
    if (initialProfile && window.confirm('Revert all edits to the values in the original file?')) {
      setProfile(structuredClone(initialProfile));
    }
  }, [initialProfile]);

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
      activeTab,
      setActiveTab,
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
      resetAll,
      exportSave,
    }),
    [
      originalBuffer,
      initialProfile,
      profile,
      warnings,
      loadError,
      activeTab,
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
