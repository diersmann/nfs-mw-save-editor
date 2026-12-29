import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { computeByteDiff, type ByteDiffEntry } from '../core/diff';
import { detectGame, gameById, type GameEntry, type GameId } from '../games/registry';
import type { BaseProfile, Change, ChecksumRow, GameModule } from '../games/types';

/** The shared last tab, after the ones each game brings. */
export const CHANGES_TAB = 'inspector';

interface OpenGame {
  entry: GameEntry;
  module: GameModule;
}

interface EditorContextValue<P extends BaseProfile = BaseProfile> {
  game: OpenGame | null;
  originalBuffer: Uint8Array | null;
  /** The profile exactly as parsed from the loaded file; the baseline every delta is measured against. */
  initialProfile: P | null;
  profile: P | null;
  warnings: string[];
  loadError: { message: string; details?: string } | null;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  patchedBuffer: Uint8Array | null;
  /** Checksums as stored in the opened file, and as they will be exported. */
  checksums: { original: ChecksumRow[]; patched: ChecksumRow[] };
  byteDiffs: ByteDiffEntry[];
  changes: Change[];
  exported: boolean;
  isDemo: boolean;
  loadFile: (file: File) => Promise<void>;
  loadDemo: (id: GameId) => Promise<unknown>;
  closeSave: () => void;
  updateProfile: (updater: (prev: P) => P) => void;
  resetAll: () => void;
  exportSave: (forceRepair?: boolean) => void;
}

const OFFLINE = {
  message: 'Could not load the editor for this game.',
  details: 'Check your connection, reload the page and try again.',
};

const EditorContext = createContext<EditorContextValue | null>(null);

/** `page` is the game whose page this is, or null on the home page. */
export function EditorProvider({ page, children }: { page: GameId | null; children: React.ReactNode }) {
  const [game, setGame] = useState<OpenGame | null>(null);
  const [originalBuffer, setOriginalBuffer] = useState<Uint8Array | null>(null);
  const [initialProfile, setInitialProfile] = useState<BaseProfile | null>(null);
  const [profile, setProfile] = useState<BaseProfile | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [loadError, setLoadError] = useState<{ message: string; details?: string } | null>(null);
  const [activeTab, setActiveTab] = useState('');
  const [isDemo, setIsDemo] = useState(false);

  const [lastExport, setLastExport] = useState<BaseProfile | null>(null);
  const changes = useMemo(() => game && initialProfile && profile ? game.module.describeChanges(initialProfile, profile) : [], [game, initialProfile, profile]);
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

  const openBuffer = useCallback((game: OpenGame, buffer: Uint8Array, fileName: string, demoFlag: boolean) => {
    const result = game.module.parse(buffer, fileName);
    if (!result.ok) {
      setLoadError({ message: result.error, details: result.details });
      return false;
    }
    setLoadError(null);
    if (dirty && !window.confirm('Open this save and discard your unexported changes?')) return false;
    setLastExport(null);
    setGame(game);
    setOriginalBuffer(buffer);
    setInitialProfile(structuredClone(result.profile));
    setProfile(result.profile);
    setWarnings(result.warnings);
    setIsDemo(demoFlag);
    setActiveTab(game.module.tabs[0].id);
    window.scrollTo(0, 0);
    return true;
  }, [dirty]);

  const loadFile = useCallback(
    async (file: File) => {
      let buffer: Uint8Array;
      try {
        buffer = new Uint8Array(await file.arrayBuffer());
      } catch {
        setLoadError({
          message: 'Could not read the selected file.',
          details: 'Verify the file is not locked by the game and try again.',
        });
        return;
      }
      const entry = detectGame(buffer);
      if (!entry) {
        setLoadError({
          message: 'This isn’t a save the editor can open.',
          details: 'It opens PC saves from Most Wanted (2005) and Underground 2. Pick the file named after your profile. Console saves use a different format.',
        });
        return;
      }
      try {
        openBuffer({ entry, module: await entry.load() }, buffer, file.name, false);
      } catch {
        setLoadError(OFFLINE);
      }
    },
    [openBuffer],
  );

  const loadDemo = useCallback(async (id: GameId) => {
    const entry = gameById(id);
    try {
      const module = await entry.load();
      const demo = module.createDemo();
      return openBuffer({ entry, module }, demo.buffer, demo.fileName, true) ? module : null;
    } catch {
      setLoadError(OFFLINE);
      return null;
    }
  }, [openBuffer]);

  const initialized = useRef(false);
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    const params = new URLSearchParams(window.location.search);
    if (params.get('demo') !== '1') return;
    void loadDemo(page ?? 'most-wanted').then((module) => {
      const tab = params.get('tab');
      if (tab && module && (tab === CHANGES_TAB || module.tabs.some((t) => t.id === tab))) setActiveTab(tab);
    });
  }, [loadDemo, page]);

  const closeSave = useCallback(() => {
    if (dirty && !window.confirm('Close this save and discard your unexported changes?')) return;
    setLastExport(null);
    setGame(null);
    setOriginalBuffer(null);
    setInitialProfile(null);
    setProfile(null);
    setWarnings([]);
    setLoadError(null);
    setIsDemo(false);
  }, [dirty]);

  const updateProfile = useCallback((updater: (prev: BaseProfile) => BaseProfile) => {
    setProfile((prev) => (prev ? updater(prev) : prev));
  }, []);

  const resetAll = useCallback(() => {
    if (initialProfile && window.confirm('Revert all edits to the values in the original file?')) {
      setProfile(structuredClone(initialProfile));
    }
  }, [initialProfile]);

  const patchedBuffer = useMemo(() => {
    if (!game || !originalBuffer || !profile) return null;
    return game.module.serialize(originalBuffer, profile);
  }, [game, originalBuffer, profile]);

  const checksums = useMemo(() => ({
    original: game && originalBuffer ? game.module.readChecksums(originalBuffer) : [],
    patched: game && patchedBuffer ? game.module.readChecksums(patchedBuffer) : [],
  }), [game, originalBuffer, patchedBuffer]);

  const byteDiffs = useMemo<ByteDiffEntry[]>(() => {
    if (!game || !originalBuffer || !patchedBuffer) return [];
    return computeByteDiff(originalBuffer, patchedBuffer, game.module.labelRegion);
  }, [game, originalBuffer, patchedBuffer]);

  const exportSave = useCallback(
    (forceRepair = false) => {
      if (!game || !originalBuffer || !profile) return;
      const bytes = game.module.serialize(originalBuffer, profile, { forceRepairChecksum: forceRepair });
      const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/octet-stream' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = game.module.playerName(profile).trim() || profile.fileName || 'SAVE';
      document.body.appendChild(a);
      a.click();
      setLastExport(profile);
      document.body.removeChild(a);
      // A busy browser may not have started reading the file yet.
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    },
    [game, originalBuffer, profile],
  );

  const value = useMemo<EditorContextValue>(
    () => ({
      game,
      originalBuffer,
      initialProfile,
      profile,
      warnings,
      loadError,
      activeTab,
      setActiveTab,
      patchedBuffer,
      checksums,
      changes,
      exported,
      byteDiffs,
      isDemo,
      loadFile,
      loadDemo,
      closeSave,
      updateProfile,
      resetAll,
      exportSave,
    }),
    [
      game,
      originalBuffer,
      initialProfile,
      profile,
      warnings,
      loadError,
      activeTab,
      patchedBuffer,
      checksums,
      changes,
      exported,
      byteDiffs,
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

/** Views pass their own game's profile type; the shell uses the shared one. */
export function useEditor<P extends BaseProfile = BaseProfile>(): EditorContextValue<P> {
  const ctx = useContext(EditorContext);
  if (!ctx) throw new Error('useEditor must be used inside EditorProvider');
  return ctx as unknown as EditorContextValue<P>;
}
