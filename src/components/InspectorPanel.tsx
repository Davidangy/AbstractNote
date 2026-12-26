import React, { useMemo, useState } from 'react';
import {
  ListTree,
  ArrowDownLeft,
  ArrowUpRight,
  BarChart3,
  X,
  CheckSquare,
  Link2,
  History,
  RotateCcw,
  BookmarkCheck,
  Trash2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { ACCENT_META, Note, NoteSnapshot } from '../types/note';
import {
  computeNoteStats,
  formatFullDate,
  formatRelativeDate,
  stripMarkdownPreview,
} from '../utils/markdown';

export type InspectorTab = 'details' | 'history';

interface InspectorPanelProps {
  note: Note | null;
  allNotes: Note[];
  snapshots: NoteSnapshot[];
  activeTab: InspectorTab;
  onChangeTab: (tab: InspectorTab) => void;
  onSelectNote: (id: string) => void;
  onWikiLinkClick: (targetTitle: string) => void;
  onCreateSnapshot: (label: string) => void;
  onRestoreSnapshot: (snapshot: NoteSnapshot) => void;
  onDeleteSnapshot: (snapshotId: string) => void;
  onClose: () => void;
}

export const InspectorPanel: React.FC<InspectorPanelProps> = ({
  note,
  allNotes,
  snapshots,
  activeTab,
  onChangeTab,
  onSelectNote,
  onWikiLinkClick,
  onCreateSnapshot,
  onRestoreSnapshot,
  onDeleteSnapshot,
  onClose,
}) => {
  const [snapLabel, setSnapLabel] = useState('');
  const [expandedSnapId, setExpandedSnapId] = useState<string | null>(null);

  const stats = useMemo(() => (note ? computeNoteStats(note.content) : null), [note]);

  const noteSnapshots = useMemo(
    () =>
      note
        ? snapshots
            .filter((s) => s.noteId === note.id)
            .sort((a, b) => b.createdAt - a.createdAt)
        : [],
    [note, snapshots]
  );

  const backlinks = useMemo(() => {
    if (!note || !note.title.trim()) return [];
    const targetLower = note.title.trim().toLowerCase();
    return allNotes.filter((other) => {
      if (other.id === note.id || other.trashed) return false;
      const otherStats = computeNoteStats(other.content);
      return otherStats.wikiLinks.some((w) => w.toLowerCase() === targetLower);
    });
  }, [note, allNotes]);

  const scrollToHeading = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSaveSnapshot = (e: React.FormEvent) => {
    e.preventDefault();
    onCreateSnapshot(snapLabel.trim() || 'Versión guardada');
    setSnapLabel('');
  };

  if (!note || !stats) return null;

  return (
    <aside className="w-[288px] shrink-0 h-full flex flex-col bg-[var(--bg-list)] border-l border-[var(--border-subtle)] select-none no-print animate-fade-slide max-xl:fixed max-xl:right-0 max-xl:top-11 max-xl:bottom-0 max-xl:z-40 max-xl:shadow-[var(--shadow-float)]">
      {/* Header with Tabs */}
      <div className="h-12 px-3 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2">
        <div className="flex items-center p-0.5 rounded-lg bg-[var(--bg-hover)] border border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={() => onChangeTab('details')}
            className={`px-2.5 py-1 rounded-md text-[11.5px] font-semibold transition-all cursor-pointer ${
              activeTab === 'details'
                ? 'bg-[var(--bg-surface)] text-[var(--accent)] shadow-xs'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            Detalles
          </button>
          <button
            type="button"
            onClick={() => onChangeTab('history')}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[11.5px] font-semibold transition-all cursor-pointer ${
              activeTab === 'history'
                ? 'bg-[var(--bg-surface)] text-[var(--accent)] shadow-xs'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <History className="w-3 h-3" />
            <span>Historial</span>
            {noteSnapshots.length > 0 && (
              <span className="font-mono-code text-[10px] opacity-80">
                ({noteSnapshots.length})
              </span>
            )}
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {activeTab === 'details' ? (
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {/* Outline / Table of Contents */}
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2.5">
              <ListTree className="w-3.5 h-3.5" />
              <span>Índice del documento</span>
            </div>
            {stats.headings.length === 0 ? (
              <p className="text-[12px] text-[var(--text-muted)] italic">
                Añade encabezados (<code className="font-mono-code">##</code>) para generar un índice navegable.
              </p>
            ) : (
              <nav className="space-y-1">
                {stats.headings.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => scrollToHeading(h.id)}
                    className="w-full text-left text-[12.5px] text-[var(--text-secondary)] hover:text-[var(--accent)] py-0.5 truncate transition-colors cursor-pointer"
                    style={{ paddingLeft: `${(h.level - 1) * 12}px` }}
                  >
                    {h.text}
                  </button>
                ))}
              </nav>
            )}
          </div>

          {/* Incoming Backlinks */}
          <div className="pt-4 border-t border-[var(--border-subtle)]">
            <div className="flex items-center justify-between mb-2.5">
              <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                <ArrowDownLeft className="w-3.5 h-3.5" />
                <span>Menciones entrantes</span>
              </span>
              <span className="font-mono-code text-[11px] text-[var(--text-muted)]">
                {backlinks.length}
              </span>
            </div>
            {backlinks.length === 0 ? (
              <p className="text-[12px] text-[var(--text-muted)] italic">
                Ninguna otra nota enlaza aún a «{note.title || 'esta nota'}».
              </p>
            ) : (
              <div className="space-y-1.5">
                {backlinks.map((bl) => (
                  <button
                    key={bl.id}
                    type="button"
                    onClick={() => onSelectNote(bl.id)}
                    className="w-full flex items-center gap-2 p-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--accent)]/50 text-left transition-all cursor-pointer"
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: ACCENT_META[bl.accent].cssVar }}
                    />
                    <span className="text-[12.5px] font-medium text-[var(--text-primary)] truncate">
                      {bl.title}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Outgoing Wiki Links */}
          <div className="pt-4 border-t border-[var(--border-subtle)]">
            <div className="flex items-center justify-between mb-2.5">
              <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                <ArrowUpRight className="w-3.5 h-3.5" />
                <span>Enlaces salientes</span>
              </span>
              <span className="font-mono-code text-[11px] text-[var(--text-muted)]">
                {stats.wikiLinks.length}
              </span>
            </div>
            {stats.wikiLinks.length === 0 ? (
              <p className="text-[12px] text-[var(--text-muted)] italic">
                Usa <code className="font-mono-code">[[Título]]</code> para conectar notas.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {stats.wikiLinks.map((target) => (
                  <button
                    key={target}
                    type="button"
                    onClick={() => onWikiLinkClick(target)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[var(--accent-soft)] text-[var(--accent)] text-[11.5px] font-medium hover:brightness-95 transition-all cursor-pointer"
                  >
                    <Link2 className="w-3 h-3" />
                    <span className="truncate max-w-[190px]">{target}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Metrics & Metadata */}
          <div className="pt-4 border-t border-[var(--border-subtle)] space-y-3">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Telemetría</span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="p-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                <div className="font-mono-code text-[16px] font-medium text-[var(--text-primary)]">
                  {stats.words}
                </div>
                <div className="text-[10.5px] text-[var(--text-muted)]">Palabras</div>
              </div>
              <div className="p-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                <div className="font-mono-code text-[16px] font-medium text-[var(--text-primary)]">
                  {stats.readingMinutes} min
                </div>
                <div className="text-[10.5px] text-[var(--text-muted)]">Lectura</div>
              </div>
            </div>

            {stats.tasksTotal > 0 && (
              <div className="p-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-1.5">
                <div className="flex items-center justify-between text-[11.5px]">
                  <span className="flex items-center gap-1 text-[var(--text-secondary)]">
                    <CheckSquare className="w-3.5 h-3.5 text-[var(--accent)]" />
                    Progreso de tareas
                  </span>
                  <span className="font-mono-code font-medium text-[var(--text-primary)]">
                    {stats.tasksDone}/{stats.tasksTotal}
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-[var(--bg-hover)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--accent)] transition-all"
                    style={{ width: `${Math.round((stats.tasksDone / stats.tasksTotal) * 100)}%` }}
                  />
                </div>
              </div>
            )}

            <div className="space-y-1 text-[11px] text-[var(--text-muted)] pt-1">
              <div>
                <span className="font-medium text-[var(--text-secondary)]">Creada:</span>{' '}
                {formatFullDate(note.createdAt)}
              </div>
              <div>
                <span className="font-medium text-[var(--text-secondary)]">Editada:</span>{' '}
                {formatFullDate(note.updatedAt)}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* History / Snapshots Tab */
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <form onSubmit={handleSaveSnapshot} className="space-y-2">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Crear punto de control
            </label>
            <input
              type="text"
              value={snapLabel}
              onChange={(e) => setSnapLabel(e.target.value)}
              placeholder="Ej: Antes de reescribir intro…"
              className="w-full h-8 px-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[12.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
            />
            <button
              type="submit"
              className="w-full h-8 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] text-[12px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <BookmarkCheck className="w-3.5 h-3.5" />
              <span>Guardar versión actual</span>
            </button>
          </form>

          <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2.5">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              <span>Snapshots guardados</span>
              <span className="font-mono-code">{noteSnapshots.length}</span>
            </div>

            {noteSnapshots.length === 0 ? (
              <div className="p-4 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-center space-y-1">
                <History className="w-5 h-5 mx-auto text-[var(--text-muted)]" />
                <p className="text-[12px] text-[var(--text-secondary)] font-medium">
                  Aún no hay versiones
                </p>
                <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
                  Guarda una versión manual o edita con calma: también creamos respaldos automáticos.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {noteSnapshots.map((snap) => {
                  const isExpanded = expandedSnapId === snap.id;
                  const delta = snap.words - stats.words;
                  return (
                    <div
                      key={snap.id}
                      className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-3 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[12.5px] font-semibold text-[var(--text-primary)] truncate">
                              {snap.label}
                            </span>
                            {snap.auto && (
                              <span className="text-[9.5px] font-mono-code px-1.5 py-0.2 rounded bg-[var(--bg-hover)] text-[var(--text-muted)]">
                                Auto
                              </span>
                            )}
                          </div>
                          <div className="text-[10.5px] font-mono-code text-[var(--text-muted)]">
                            {formatRelativeDate(snap.createdAt)} · {snap.words} pal.
                            {delta !== 0 && (
                              <span className="ml-1 opacity-80">
                                ({delta > 0 ? `+${delta}` : delta})
                              </span>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedSnapId(isExpanded ? null : snap.id)
                          }
                          className="p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                        >
                          {isExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>

                      {isExpanded && (
                        <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2 animate-fade-slide">
                          <div className="text-[12px] font-serif-editorial font-medium text-[var(--text-primary)]">
                            {snap.title || 'Sin título'}
                          </div>
                          <p className="text-[11.5px] text-[var(--text-secondary)] leading-relaxed bg-[var(--bg-app)]/60 p-2 rounded-lg">
                            {stripMarkdownPreview(snap.content, 180) || 'Vacío'}
                          </p>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onRestoreSnapshot(snap)}
                              className="flex-1 h-7 rounded-lg bg-[var(--accent-soft)] hover:bg-[var(--accent)] hover:text-[var(--accent-ink)] text-[var(--accent)] text-[11.5px] font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" />
                              Restaurar
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteSnapshot(snap.id)}
                              title="Eliminar snapshot"
                              className="h-7 w-7 rounded-lg bg-[var(--bg-hover)] hover:bg-red-500/15 hover:text-red-500 text-[var(--text-muted)] flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </aside>
  );
};
