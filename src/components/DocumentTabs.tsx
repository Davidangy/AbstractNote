import React from 'react';
import { Plus, X, Lock } from 'lucide-react';
import { ACCENT_META, Note } from '../types/note';

interface DocumentTabsProps {
  openTabIds: string[];
  notes: Note[];
  activeNoteId: string | null;
  onSelectTab: (id: string) => void;
  onCloseTab: (id: string) => void;
  onNewTab: () => void;
}

export const DocumentTabs: React.FC<DocumentTabsProps> = ({
  openTabIds,
  notes,
  activeNoteId,
  onSelectTab,
  onCloseTab,
  onNewTab,
}) => {
  const noteMap = new Map(notes.map((n) => [n.id, n]));
  const visibleTabs = openTabIds
    .map((id) => noteMap.get(id))
    .filter((n): n is Note => Boolean(n && !n.trashed));

  if (visibleTabs.length === 0) return null;

  return (
    <div className="h-9 px-2 border-b border-[var(--border-subtle)] bg-[var(--bg-list)]/85 flex items-center gap-1 overflow-x-auto no-scrollbar shrink-0 select-none no-print">
      {visibleTabs.map((tab) => {
        const isActive = tab.id === activeNoteId;
        return (
          <div
            key={tab.id}
            onClick={() => onSelectTab(tab.id)}
            onMouseDown={(e) => {
              if (e.button === 1) {
                e.preventDefault();
                onCloseTab(tab.id);
              }
            }}
            role="tab"
            aria-selected={isActive}
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectTab(tab.id);
              }
            }}
            className={`group relative h-7 max-w-[195px] min-w-[110px] px-2.5 rounded-lg flex items-center gap-2 text-[12px] transition-all cursor-pointer shrink-0 border ${
              isActive
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] font-semibold border-[var(--border-subtle)] shadow-xs'
                : 'bg-transparent text-[var(--text-muted)] hover:text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] border-transparent'
            }`}
          >
            {tab.icon ? (
              <span className="text-[12.5px] leading-none shrink-0">{tab.icon}</span>
            ) : (
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: ACCENT_META[tab.accent].cssVar }}
              />
            )}
            <span className="truncate flex-1">{tab.title || 'Sin título'}</span>
            {tab.locked && (
              <Lock className="w-2.5 h-2.5 text-[var(--text-muted)] shrink-0" />
            )}
            {visibleTabs.length > 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onCloseTab(tab.id);
                }}
                title="Cerrar pestaña"
                className={`p-0.5 rounded hover:bg-[var(--border-subtle)] transition-opacity cursor-pointer shrink-0 ${
                  isActive
                    ? 'opacity-65 hover:opacity-100'
                    : 'opacity-0 group-hover:opacity-75 hover:!opacity-100'
                }`}
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        );
      })}

      <button
        type="button"
        onClick={onNewTab}
        title="Nueva nota en pestaña (Alt+N)"
        className="h-7 w-7 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors shrink-0 cursor-pointer"
      >
        <Plus className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
