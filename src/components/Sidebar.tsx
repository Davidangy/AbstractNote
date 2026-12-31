import React, { useState } from 'react';
import {
  FileText,
  Pin,
  Star,
  CheckSquare,
  Trash2,
  Plus,
  Search,
  CalendarDays,
  BookOpen,
  Hash,
  Download,
  Upload,
  X,
  LayoutTemplate,
  HardDrive,
  MonitorDown,
} from 'lucide-react';
import {
  ACCENT_META,
  AccentInk,
  Notebook,
  SmartFilter,
  ThemeId,
} from '../types/note';

interface SidebarProps {
  notebooks: Notebook[];
  counts: {
    all: number;
    pinned: number;
    favorites: number;
    tasks: number;
    trash: number;
    byNotebook: Record<string, number>;
    byTag: Record<string, number>;
  };
  activeSmartFilter: SmartFilter | null;
  activeNotebookId: string | null;
  activeTag: string | null;
  theme: ThemeId;
  vaultActive: boolean;
  canInstallPwa?: boolean;
  onInstallPwa?: () => void;
  onSelectSmartFilter: (filter: SmartFilter) => void;
  onSelectNotebook: (notebookId: string) => void;
  onSelectTag: (tag: string) => void;
  onCreateNote: () => void;
  onOpenDailyNote: () => void;
  onOpenTemplates: () => void;
  onCreateNotebook: (name: string, accent: AccentInk) => void;
  onDeleteNotebook: (id: string) => void;
  onChangeTheme: (theme: ThemeId) => void;
  onOpenCommandPalette: () => void;
  onExportWorkspace: () => void;
  onImportWorkspace: (file: File) => void;
}

const ACCENT_KEYS: AccentInk[] = ['terracotta', 'sage', 'cobalt', 'ochre', 'plum', 'slate'];

export const Sidebar: React.FC<SidebarProps> = ({
  notebooks,
  counts,
  activeSmartFilter,
  activeNotebookId,
  activeTag,
  theme,
  vaultActive,
  canInstallPwa,
  onInstallPwa,
  onSelectSmartFilter,
  onSelectNotebook,
  onSelectTag,
  onCreateNote,
  onOpenDailyNote,
  onOpenTemplates,
  onCreateNotebook,
  onDeleteNotebook,
  onChangeTheme,
  onOpenCommandPalette,
  onExportWorkspace,
  onImportWorkspace,
}) => {
  const [creatingNotebook, setCreatingNotebook] = useState(false);
  const [newNbName, setNewNbName] = useState('');
  const [newNbAccent, setNewNbAccent] = useState<AccentInk>('terracotta');

  const sortedTags = Object.entries(counts.byTag).sort((a, b) => b[1] - a[1]);

  const handleCreateNbSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newNbName.trim();
    if (!trimmed) return;
    onCreateNotebook(trimmed, newNbAccent);
    setNewNbName('');
    setCreatingNotebook(false);
  };

  const smartItems: { id: SmartFilter; label: string; icon: React.ReactNode; count: number }[] = [
    { id: 'all', label: 'Todas las notas', icon: <FileText className="w-4 h-4" />, count: counts.all },
    { id: 'pinned', label: 'Fijadas', icon: <Pin className="w-4 h-4" />, count: counts.pinned },
    { id: 'favorites', label: 'Favoritas', icon: <Star className="w-4 h-4" />, count: counts.favorites },
    { id: 'tasks', label: 'Con tareas', icon: <CheckSquare className="w-4 h-4" />, count: counts.tasks },
    { id: 'trash', label: 'Papelera', icon: <Trash2 className="w-4 h-4" />, count: counts.trash },
  ];

  return (
    <aside className="w-[248px] shrink-0 h-full flex flex-col bg-[var(--bg-sidebar)] border-r border-[var(--border-subtle)] select-none no-print max-lg:fixed max-lg:left-0 max-lg:top-11 max-lg:bottom-0 max-lg:z-40 max-lg:shadow-[var(--shadow-float)]">
      {/* Brand Header */}
      <div className="px-4 pt-4 pb-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          {/* Custom Geometric Bauhaus Emblem */}
          <div className="w-8 h-8 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-xs flex items-center justify-center overflow-hidden">
            <svg viewBox="0 0 32 32" className="w-6 h-6" aria-hidden="true">
              <circle cx="12" cy="13" r="7" fill="var(--accent)" fillOpacity="0.9" />
              <rect x="14" y="13" width="11" height="11" rx="2" fill="var(--ink-cobalt)" fillOpacity="0.72" />
              <circle cx="20" cy="10" r="3" fill="var(--ink-ochre)" />
            </svg>
          </div>
          <div className="leading-tight">
            <div className="font-serif-editorial text-[17px] font-semibold tracking-tight text-[var(--text-primary)]">
              AbstractNote
            </div>
            <div className="text-[10.5px] font-medium uppercase tracking-[0.12em] text-[var(--text-muted)]">
              Estudio Editorial
            </div>
          </div>
        </div>
      </div>

      {/* Primary Actions */}
      <div className="px-3.5 pb-3 space-y-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onCreateNote}
            className="flex-1 flex items-center justify-center gap-1.5 h-9 px-3 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] text-[13px] font-semibold shadow-xs transition-all active:scale-[0.98] cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.25]" />
            <span>Nueva nota</span>
          </button>
          <button
            type="button"
            onClick={onOpenDailyNote}
            title="Abrir o crear la Nota de Hoy"
            className="h-9 w-9 shrink-0 flex items-center justify-center rounded-lg bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors cursor-pointer"
          >
            <CalendarDays className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onOpenTemplates}
            title="Plantillas reutilizables"
            className="h-9 w-9 shrink-0 flex items-center justify-center rounded-lg bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors cursor-pointer"
          >
            <LayoutTemplate className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenCommandPalette}
          className="w-full h-8 px-2.5 rounded-lg bg-[var(--bg-surface)]/75 hover:bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-between text-[12.5px] text-[var(--text-muted)] hover:text-[var(--text-secondary)] transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <Search className="w-3.5 h-3.5" />
            <span>Buscar o comandos…</span>
          </span>
          <kbd className="font-mono-code text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-hover)] text-[var(--text-muted)] border border-[var(--border-subtle)]">
            Ctrl K
          </kbd>
        </button>
      </div>

      {/* Scrollable Navigation */}
      <div className="flex-1 overflow-y-auto px-2.5 pb-4 space-y-5">
        {/* Smart Collections */}
        <div>
          <div className="px-2 pb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[var(--text-muted)]">
            Colecciones
          </div>
          <nav className="space-y-0.5">
            {smartItems.map((item) => {
              const isActive =
                activeSmartFilter === item.id && !activeNotebookId && !activeTag;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectSmartFilter(item.id)}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[13px] transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[var(--bg-active)] text-[var(--accent)] font-semibold'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] font-medium'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <span className={isActive ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'}>
                      {item.icon}
                    </span>
                    <span>{item.label}</span>
                  </span>
                  {item.count > 0 && (
                    <span
                      className={`font-mono-code text-[11px] px-1.5 py-0.2 rounded-full ${
                        isActive
                          ? 'bg-[var(--accent)]/15 text-[var(--accent)]'
                          : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Notebooks */}
        <div>
          <div className="px-2 pb-1.5 flex items-center justify-between">
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[var(--text-muted)]">
              Cuadernos
            </span>
            <button
              type="button"
              onClick={() => setCreatingNotebook((v) => !v)}
              title="Nuevo cuaderno"
              className="p-0.5 rounded hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          {creatingNotebook && (
            <form
              onSubmit={handleCreateNbSubmit}
              className="mb-2 p-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-2 animate-pop-in"
            >
              <input
                type="text"
                autoFocus
                value={newNbName}
                onChange={(e) => setNewNbName(e.target.value)}
                placeholder="Nombre del cuaderno…"
                className="w-full text-[12.5px] bg-transparent border-b border-[var(--border-subtle)] pb-1 text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
              />
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  {ACCENT_KEYS.map((ink) => (
                    <button
                      key={ink}
                      type="button"
                      onClick={() => setNewNbAccent(ink)}
                      title={ACCENT_META[ink].label}
                      className={`w-4 h-4 rounded-full transition-transform cursor-pointer ${
                        newNbAccent === ink ? 'scale-125 ring-2 ring-offset-1 ring-[var(--text-primary)]' : 'opacity-70 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: ACCENT_META[ink].cssVar }}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setCreatingNotebook(false)}
                    className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="submit"
                    className="px-2 py-0.5 rounded bg-[var(--accent)] text-[var(--accent-ink)] text-[11px] font-semibold cursor-pointer"
                  >
                    Crear
                  </button>
                </div>
              </div>
            </form>
          )}

          <div className="space-y-0.5">
            {notebooks.map((nb) => {
              const isActive = activeNotebookId === nb.id;
              const nbCount = counts.byNotebook[nb.id] || 0;
              return (
                <div
                  key={nb.id}
                  className={`group flex items-center justify-between rounded-lg transition-colors ${
                    isActive
                      ? 'bg-[var(--bg-active)] text-[var(--accent)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectNotebook(nb.id)}
                    className="flex-1 flex items-center gap-2.5 px-2.5 py-1.5 text-[13px] text-left truncate cursor-pointer"
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: ACCENT_META[nb.accent].cssVar }}
                    />
                    <span className={`truncate ${isActive ? 'font-semibold' : 'font-medium'}`}>
                      {nb.name}
                    </span>
                  </button>
                  <div className="flex items-center gap-1 pr-2">
                    {notebooks.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onDeleteNotebook(nb.id)}
                        title="Eliminar cuaderno"
                        className="opacity-0 group-hover:opacity-100 p-0.5 rounded text-[var(--text-muted)] hover:text-[var(--accent)] transition-opacity cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                    <span className="font-mono-code text-[11px] text-[var(--text-muted)]">
                      {nbCount}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Tags */}
        {sortedTags.length > 0 && (
          <div>
            <div className="px-2 pb-2 flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[var(--text-muted)]">
              <Hash className="w-3 h-3" />
              <span>Etiquetas</span>
            </div>
            <div className="px-1.5 flex flex-wrap gap-1.5">
              {sortedTags.map(([tag, count]) => {
                const isActive = activeTag === tag;
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => onSelectTag(tag)}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11.5px] font-medium transition-all cursor-pointer ${
                      isActive
                        ? 'bg-[var(--accent)] text-[var(--accent-ink)] shadow-xs'
                        : 'bg-[var(--bg-surface)]/80 text-[var(--text-secondary)] border border-[var(--border-subtle)] hover:border-[var(--accent)]/50 hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span>#{tag}</span>
                    <span className={`font-mono-code text-[10px] ${isActive ? 'opacity-80' : 'text-[var(--text-muted)]'}`}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Studio Theme & Backup Footer */}
      <div className="p-3 border-t border-[var(--border-subtle)] space-y-2.5 bg-[var(--bg-sidebar)]">
        {canInstallPwa && onInstallPwa && (
          <button
            type="button"
            onClick={onInstallPwa}
            className="w-full h-8 px-2.5 rounded-lg bg-[var(--accent-soft)] hover:bg-[var(--accent)] text-[var(--accent)] hover:text-[var(--accent-ink)] border border-[var(--accent)]/30 text-[12px] font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
          >
            <MonitorDown className="w-3.5 h-3.5" />
            <span>Instalar app de escritorio</span>
          </button>
        )}
        <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[var(--bg-app)]/70 border border-[var(--border-subtle)]">
          {(
            [
              { id: 'atelier', label: 'Atelier', dot: '#F7F4EE', ring: '#C84B31' },
              { id: 'obsidian', label: 'Obsidiana', dot: '#1D1B18', ring: '#E27254' },
              { id: 'blueprint', label: 'Blueprint', dot: '#121D35', ring: '#60A5FA' },
            ] as { id: ThemeId; label: string; dot: string; ring: string }[]
          ).map((t) => {
            const active = theme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onChangeTheme(t.id)}
                className={`flex flex-col items-center gap-1 py-1.5 px-1 rounded-md text-[10.5px] font-medium transition-all cursor-pointer ${
                  active
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                }`}
              >
                <span
                  className="w-3.5 h-3.5 rounded-full border"
                  style={{
                    backgroundColor: t.dot,
                    borderColor: active ? t.ring : 'var(--border-strong)',
                    boxShadow: active ? `0 0 0 1.5px ${t.ring}` : undefined,
                  }}
                />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-2 px-1 text-[11px] text-[var(--text-muted)]">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onExportWorkspace}
              className="flex items-center gap-1 hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              title="Exportar respaldo JSON de todas tus notas"
            >
              <Download className="w-3 h-3" />
              <span>Respaldar</span>
            </button>
            <label
              className="flex items-center gap-1 hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              title="Importar respaldo JSON"
            >
              <Upload className="w-3 h-3" />
              <span>Importar</span>
              <input
                type="file"
                accept="application/json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onImportWorkspace(file);
                  e.target.value = '';
                }}
              />
            </label>
          </div>
          <span
            className="flex items-center gap-1 shrink-0"
            title={
              vaultActive
                ? 'Sincronizado en archivos .md reales dentro de /vault'
                : 'Guardado automático en el navegador'
            }
          >
            {vaultActive ? (
              <>
                <HardDrive className="w-3 h-3 text-[var(--ink-sage)]" />
                <span className="font-mono-code text-[10px] text-[var(--ink-sage)]">.md</span>
              </>
            ) : (
              <>
                <BookOpen className="w-3 h-3 opacity-80" />
                <span className="font-mono-code text-[10px]">Local</span>
              </>
            )}
          </span>
        </div>
      </div>
    </aside>
  );
};
