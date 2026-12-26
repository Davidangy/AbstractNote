import React from 'react';
import {
  Search,
  Pin,
  Star,
  CheckSquare,
  RotateCcw,
  Trash2,
  ArrowUpDown,
  Plus,
  X,
  ChevronsLeft,
} from 'lucide-react';
import { ACCENT_META, Note, Notebook } from '../types/note';
import {
  computeNoteStats,
  formatRelativeDate,
  stripMarkdownPreview,
} from '../utils/markdown';

export type SortOrder = 'updated' | 'created' | 'title';

interface NoteListProps {
  title: string;
  notes: Note[];
  notebooks: Notebook[];
  selectedNoteId: string | null;
  searchQuery: string;
  sortOrder: SortOrder;
  isTrashView: boolean;
  onSearchChange: (q: string) => void;
  onSortChange: (sort: SortOrder) => void;
  onSelectNote: (id: string) => void;
  onCreateNote: () => void;
  onRestoreNote: (id: string) => void;
  onDeleteForever: (id: string) => void;
  onEmptyTrash: () => void;
  onCollapse: () => void;
}

export const NoteList: React.FC<NoteListProps> = ({
  title,
  notes,
  notebooks,
  selectedNoteId,
  searchQuery,
  sortOrder,
  isTrashView,
  onSearchChange,
  onSortChange,
  onSelectNote,
  onCreateNote,
  onRestoreNote,
  onDeleteForever,
  onEmptyTrash,
  onCollapse,
}) => {
  const nbMap = new Map(notebooks.map((n) => [n.id, n]));

  const cycleSort = () => {
    const order: SortOrder[] = ['updated', 'created', 'title'];
    const next = order[(order.indexOf(sortOrder) + 1) % order.length];
    onSortChange(next);
  };

  const sortLabel: Record<SortOrder, string> = {
    updated: 'Recientes',
    created: 'Creación',
    title: 'A–Z',
  };

  return (
    <section className="w-[292px] shrink-0 h-full flex flex-col bg-[var(--bg-list)] border-r border-[var(--border-subtle)] no-print max-md:hidden">
      {/* Header */}
      <div className="px-4 pt-4 pb-3 border-b border-[var(--border-subtle)] space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="font-serif-editorial text-[19px] font-medium text-[var(--text-primary)] truncate">
              {title}
            </h2>
            <p className="text-[11.5px] text-[var(--text-muted)] font-mono-code">
              {notes.length} {notes.length === 1 ? 'nota' : 'notas'}
            </p>
          </div>
          <div className="flex items-center gap-1">
            {isTrashView && notes.length > 0 ? (
              <button
                type="button"
                onClick={onEmptyTrash}
                className="px-2 py-1 rounded-md text-[11px] font-semibold text-[var(--accent)] hover:bg-[var(--accent-soft)] transition-colors cursor-pointer"
              >
                Vaciar
              </button>
            ) : (
              <button
                type="button"
                onClick={cycleSort}
                title="Cambiar orden"
                className="flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
              >
                <ArrowUpDown className="w-3 h-3" />
                <span>{sortLabel[sortOrder]}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onCollapse}
              title="Ocultar lista de notas (Ctrl+Shift+L)"
              className="p-1 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
            >
              <ChevronsLeft className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Filter Search */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Filtrar notas…"
            className="w-full h-8 pl-8 pr-7 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[12.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)] transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Cards Stream */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
        {notes.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-6 py-12">
            <div className="w-12 h-12 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-center mb-3 text-[var(--text-muted)]">
              <Plus className="w-5 h-5" />
            </div>
            <p className="font-serif-editorial text-[16px] text-[var(--text-primary)] mb-1">
              {isTrashView ? 'La papelera está vacía' : 'Sin notas aquí todavía'}
            </p>
            <p className="text-[12.5px] text-[var(--text-muted)] mb-4">
              {searchQuery
                ? 'Prueba con otro término de búsqueda.'
                : isTrashView
                ? 'Las notas que elimines aparecerán aquí.'
                : 'Empieza a capturar tu próxima idea.'}
            </p>
            {!isTrashView && !searchQuery && (
              <button
                type="button"
                onClick={onCreateNote}
                className="px-3.5 py-1.5 rounded-lg bg-[var(--accent)] text-[var(--accent-ink)] text-[12.5px] font-semibold cursor-pointer"
              >
                Crear primera nota
              </button>
            )}
          </div>
        ) : (
          notes.map((note) => {
            const isSelected = note.id === selectedNoteId;
            const stats = computeNoteStats(note.content);
            const nb = nbMap.get(note.notebookId);
            const excerpt = stripMarkdownPreview(note.content, 118);

            return (
              <div
                key={note.id}
                onClick={() => onSelectNote(note.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectNote(note.id);
                  }
                }}
                className={`group relative rounded-xl p-3.5 pl-4 transition-all cursor-pointer border ${
                  isSelected
                    ? 'bg-[var(--bg-surface)] border-[var(--accent)]/45 shadow-[var(--shadow-card)]'
                    : 'bg-[var(--bg-surface)]/55 border-[var(--border-subtle)] hover:bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
                }`}
              >
                {/* Ink Accent Bookmark Ribbon */}
                <span
                  className="absolute left-0 top-3 bottom-3 w-[3px] rounded-r-full transition-opacity"
                  style={{
                    backgroundColor: ACCENT_META[note.accent].cssVar,
                    opacity: isSelected ? 1 : 0.65,
                  }}
                />

                {/* Top Meta Row */}
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-[10.5px] font-mono-code text-[var(--text-muted)]">
                    {formatRelativeDate(note.updatedAt)}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {note.pinned && (
                      <Pin className="w-3 h-3 text-[var(--accent)] fill-current" />
                    )}
                    {note.favorite && (
                      <Star className="w-3 h-3 text-[var(--ink-ochre)] fill-current" />
                    )}
                    {stats.tasksTotal > 0 && (
                      <span className="inline-flex items-center gap-0.5 font-mono-code text-[10px] px-1.5 py-0.2 rounded bg-[var(--bg-hover)] text-[var(--text-secondary)]">
                        <CheckSquare className="w-2.5 h-2.5" />
                        {stats.tasksDone}/{stats.tasksTotal}
                      </span>
                    )}
                  </div>
                </div>

                {/* Title */}
                <h3
                  className={`font-serif-editorial text-[16px] leading-snug mb-1 line-clamp-2 flex items-start gap-1.5 ${
                    isSelected ? 'text-[var(--text-primary)] font-medium' : 'text-[var(--text-primary)]'
                  }`}
                >
                  {note.icon && (
                    <span className="text-[14px] leading-snug shrink-0">{note.icon}</span>
                  )}
                  <span className="line-clamp-2">{note.title || 'Sin título'}</span>
                </h3>

                {/* Excerpt */}
                <p className="text-[12.2px] leading-relaxed text-[var(--text-secondary)] line-clamp-2 mb-2.5">
                  {excerpt || 'Hoja en blanco…'}
                </p>

                {/* Bottom Tags & Notebook */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1 flex-wrap overflow-hidden max-h-[20px]">
                    {note.tags.slice(0, 2).map((tag) => (
                      <span
                        key={tag}
                        className="text-[10.5px] px-1.5 py-0.2 rounded bg-[var(--bg-hover)] text-[var(--text-muted)]"
                      >
                        #{tag}
                      </span>
                    ))}
                    {note.tags.length > 2 && (
                      <span className="text-[10px] text-[var(--text-muted)]">
                        +{note.tags.length - 2}
                      </span>
                    )}
                  </div>
                  {nb && (
                    <span className="text-[10px] font-medium text-[var(--text-muted)] truncate max-w-[95px]">
                      {nb.name}
                    </span>
                  )}
                </div>

                {/* Trash Actions */}
                {isTrashView && (
                  <div className="mt-2.5 pt-2 border-t border-[var(--border-subtle)] flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRestoreNote(note.id);
                      }}
                      className="flex-1 flex items-center justify-center gap-1 py-1 rounded-md bg-[var(--bg-hover)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)] text-[11px] font-medium text-[var(--text-secondary)] transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Restaurar
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteForever(note.id);
                      }}
                      className="flex-1 flex items-center justify-center gap-1 py-1 rounded-md bg-[var(--bg-hover)] hover:bg-red-500/15 hover:text-red-500 text-[11px] font-medium text-[var(--text-secondary)] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      Eliminar
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
};
