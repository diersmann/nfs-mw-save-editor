import React, { useRef } from 'react';
import { FolderOpen, X } from 'lucide-react';
import { CHANGES_TAB, useEditor } from '../state/EditorContext';
import { Delta, fmt } from './ui';

const barButton =
  'inline-flex items-center h-8 px-3 text-[13px] font-semibold border transition-colors duration-150 ease-out disabled:opacity-35 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    game,
    profile,
    initialProfile,
    activeTab,
    setActiveTab,
    changes,
    exported,
    loadError,
    isDemo,
    resetAll,
    exportSave,
    loadFile,
    closeSave,
  } = useEditor();

  const fileInputRef = useRef<HTMLInputElement>(null);

  React.useEffect(() => { window.scrollTo(0, 0); }, [activeTab, loadError]);

  if (!game || !profile) return null;

  const hasChanges = changes.length > 0;
  const { figures, playerName, playerNameLabel, tabs: gameTabs } = game.module;
  const name = playerName(profile).trim();
  const tabs = [...gameTabs, { id: CHANGES_TAB, label: 'Changes' }];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void loadFile(file);
    e.target.value = '';
  };

  const tabButton = (tab: (typeof tabs)[number]) => {
    const active = activeTab === tab.id;
    const count = tab.id === CHANGES_TAB && hasChanges ? changes.length : null;
    return (
      <button
        key={tab.id}
        type="button"
        aria-current={active ? 'page' : undefined}
        onClick={() => setActiveTab(tab.id)}
        className={`relative h-full px-1.5 sm:px-3.5 inline-flex items-center gap-1 text-xs sm:text-sm font-medium whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-[-6px] focus-visible:outline-white ${
          active ? 'text-white' : 'text-bar-mute hover:text-white'
        }`}
      >
        {tab.label}
        {count !== null && (
          <span className="hidden min-[380px]:inline tnum text-[11px] leading-none px-1.5 py-1 bg-delta text-paper">{count}</span>
        )}
      </button>
    );
  };

  return (
    <div className="editor min-h-screen flex flex-col bg-paper">
      <header className="sticky top-0 z-30 bg-bar text-white">
        <div className="h-14 px-4 sm:px-8 flex items-center gap-3 sm:gap-6">
          <div className="flex items-baseline gap-3 min-w-0 shrink-0">
            <span className="font-bold tracking-[0.02em] text-[15px] whitespace-nowrap">{game.entry.name}</span>
            <span className="hidden sm:inline tnum text-[13px] text-bar-mute truncate max-w-[16ch]">
              {name || '(unnamed)'}
            </span>
            {isDemo && (
              <span className="text-[13px] text-bar-mute">
                Demo save
              </span>
            )}
          </div>

          <nav aria-label="Editor sections" className="hidden xl:flex h-full">
            {tabs.map(tabButton)}
          </nav>

          <div className="ml-auto flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={resetAll}
              disabled={!hasChanges}
              title="Undo every change"
              className={`${barButton} px-2 sm:px-3 border-bar-2 text-white hover:border-bar-mute`}
            >
              Revert<span className="hidden sm:inline whitespace-pre"> all</span>
            </button>
            <button
              type="button"
              onClick={() => exportSave(false)}
              className={`${barButton} bg-ink border-ink text-paper hover:bg-ink-2 hover:border-ink-2`}
            >
              Export<span className="hidden sm:inline whitespace-pre"> save</span>
            </button>
          </div>
        </div>

        <nav
          aria-label="Editor sections"
          className="xl:hidden h-11 flex justify-between sm:justify-start border-t border-bar-2 px-1"
        >
          {tabs.map(tabButton)}
        </nav>
      </header>

      {loadError && (
        <div role="alert" className="banner py-3 bg-delta-wash text-sm">
          <strong>{loadError.message}</strong> {loadError.details} Your current save is still open.
        </div>
      )}
      {exported && (
        <p role="status" className="banner py-3 bg-band text-sm">
          Download started for <strong>{name || profile.fileName}</strong>. Back up the original before replacing it. The file and folder names should match your {playerNameLabel}.
        </p>
      )}

      {/* Summary strip: the career at a glance, every figure with its delta */}
      <div className="career">
        <dl className="grid grid-cols-3 gap-x-3 gap-y-3 sm:grid-cols-3 xl:flex xl:flex-wrap xl:gap-x-10">
          {figures.map(({ label, value, render, delta }) => {
            const now = value(profile);
            return (
              <Figure key={label} label={label}>
                <span>{render ? render(profile) : typeof now === 'number' ? fmt(now) : now}</span>
                <Delta mode={delta} from={initialProfile ? value(initialProfile) : undefined} to={now} />
              </Figure>
            );
          })}
        </dl>
      </div>

      <main className="flex-1 min-w-0">
        <div key={activeTab} className="workspace pb-8">{children}</div>
      </main>

      <footer className="border-t border-rule px-4 sm:px-8 py-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-mute">
        <input
          ref={fileInputRef}
          type="file"
          onChange={handleFileChange}
          className="hidden"
          aria-label="Open another save file"
        />
        <div className="ml-auto flex items-center gap-4">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 font-medium text-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            <FolderOpen className="w-3.5 h-3.5" aria-hidden />
            Open another save
          </button>
          <button
            type="button"
            onClick={closeSave}
            className="inline-flex items-center gap-1.5 font-medium text-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            <X className="w-3.5 h-3.5" aria-hidden />
            Close
          </button>
        </div>
      </footer>
    </div>
  );
}

function Figure({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0 shrink-0">
      <dt className="text-[13px] text-mute whitespace-nowrap">{label}</dt>
      <dd className="mt-0.5 flex flex-wrap items-baseline gap-x-2.5 tnum text-base sm:text-lg font-semibold whitespace-nowrap">
        {children}
      </dd>
    </div>
  );
}
