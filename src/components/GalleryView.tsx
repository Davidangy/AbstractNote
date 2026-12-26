import React from 'react';
import { Pin, Star, Plus, CheckSquare, Search, X, Sparkles } from 'lucide-react';
import { ACCENT_META, Note, Notebook, ThemeId } from '../types/note';
import { AbstractCover } from './AbstractCover';
import {
  computeNoteStats,
  formatRelativeDate,
  stripMarkdownPreview,
} from '../utils/markdown';

interface GalleryViewProps {
  title: string;
  notes: Note[];
  notebooks: Notebook[];
  theme: ThemeId;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenNote: (id: string) => void;
  onTogglePin: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onCreateNote: () => void;
}

export const GalleryView: React.FC<GalleryViewProps> = ({
  title,
  notes,
  notebooks,
  theme,
  searchQuery,
  onSearchChange,
  onOpenNote,
  onTogglePin,
  onToggleFavorite,
  onCreateNote,
}) => {
  const nbMap = new Map(notebooks.map((nb) => [nb.id, nb]));

  return (
    <main className="flex-1 h-full flex flex-col bg-[var(--bg-app)] canvas-surface overflow-hidden">
      {/* Gallery Header */}
      <div className="px-7 py-5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 backdrop-blur-md flex flex-wrap items-center justify-between gap-4 shrink-0">
        <div>
          <div className="text-[10.5px] font-mono-code uppercase tracking-[0.14em] text-[var(--text-muted)]">
            Mesa de Fichas
          </div>
          <h1 className="font-serif-editorial text-2xl font-medium text-[var(--text-primary)]">
            {title}
            <span className="ml-2.5 text-sm font-mono-code text-[var(--text-muted)] font-normal">
              ({notes.length})
            </span>
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative w-60">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Filtrar fichas…"
              className="w-full h-9 pl-8 pr-7 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={onCreateNote}
            className="h-9 px-3.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] text-[13px] font-semibold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Nueva ficha</span>
          </button>
        </div>
      </div>

      {/* Cards Grid */}
      <div className="flex-1 overflow-y-auto p-7">
        {notes.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center max-w-sm mx-auto">
            <div className="w-14 h-14 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-center mb-3 text-[var(--accent)]">
              <Sparkles className="w-6 h-6" />
            </div>
            <h3 className="font-serif-editorial text-xl text-[var(--text-primary)] mb-1">
              Mesa despejada
            </h3>
            <p className="text-[13.5px] text-[var(--text-secondary)] mb-4">
              No hay notas que coincidan con este filtro. Crea una nueva ficha para llenar tu estudio.
            </p>
            <button
              type="button"
              onClick={onCreateNote}
              className="px-4 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-[13px] font-semibold cursor-pointer"
            >
              Crear ficha
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 max-w-[1400px] mx-auto">
            {notes.map((note, idx) => {
              const stats = computeNoteStats(note.content);
              const nb = nbMap.get(note.notebookId);
              const excerpt = stripMarkdownPreview(note.content, 145);

              return (
                <article
                  key={note.id}
                  onClick={() => onOpenNote(note.id)}
                  className="group relative flex flex-col rounded-2xl overflow-hidden bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-card-hover)] hover:-translate-y-1 hover:border-[var(--accent)]/40 transition-all duration-200 cursor-pointer"
                >
                  {/* Abstract Art Header or Editorial Ribbon */}
                  {note.coverStyle !== 'none' ? (
                    <div className="h-[104px] w-full relative overflow-hidden border-b border-[var(--border-subtle)]">
                      <AbstractCover
                        style={note.coverStyle}
                        seed={note.coverSeed}
                        accent={note.accent}
                        theme={theme}
                        compact
                        className="w-full h-full group-hover:scale-[1.03] transition-transform duration-500"
                      />
                    </div>
                  ) : (
                    <div
                      className="h-2 w-full"
                      style={{ backgroundColor: ACCENT_META[note.accent].cssVar }}
                    />
                  )}

                  {/* Quick Hover Pin/Star Overlay */}
                  <div className="absolute top-2.5 right-2.5 flex items-center gap-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onTogglePin(note.id);
                      }}
                      title={note.pinned ? 'Desfijar' : 'Fijar'}
                      className={`p-1.5 rounded-lg backdrop-blur-md border transition-all cursor-pointer ${
                        note.pinned
                          ? 'bg-[var(--bg-surface)]/95 border-[var(--accent)]/40 text-[var(--accent)] opacity-100'
                          : 'bg-[var(--bg-surface)]/80 border-[var(--border-subtle)] text-[var(--text-secondary)] opacity-0 group-hover:opacity-100 hover:text-[var(--accent)]'
                      }`}
                    >
                      <Pin className={`w-3.5 h-3.5 ${note.pinned ? 'fill-current' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleFavorite(note.id);
                      }}
                      title={note.favorite ? 'Quitar favorita' : 'Marcar favorita'}
                      className={`p-1.5 rounded-lg backdrop-blur-md border transition-all cursor-pointer ${
                        note.favorite
                          ? 'bg-[var(--bg-surface)]/95 border-[var(--ink-ochre)]/40 text-[var(--ink-ochre)] opacity-100'
                          : 'bg-[var(--bg-surface)]/80 border-[var(--border-subtle)] text-[var(--text-secondary)] opacity-0 group-hover:opacity-100 hover:text-[var(--ink-ochre)]'
                      }`}
                    >
                      <Star className={`w-3.5 h-3.5 ${note.favorite ? 'fill-current' : ''}`} />
                    </button>
                  </div>

                  {/* Card Body */}
                  <div className="p-4 flex-1 flex flex-col">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      {nb && (
                        <span className="inline-flex items-center gap-1.5 text-[10.5px] font-medium text-[var(--text-muted)] truncate">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: ACCENT_META[nb.accent].cssVar }}
                          />
                          {nb.name}
                        </span>
                      )}
                      <span className="font-mono-code text-[10px] text-[var(--text-muted)] shrink-0">
                        {formatRelativeDate(note.updatedAt)}
                      </span>
                    </div>

                    <h3 className="font-serif-editorial text-[19px] font-medium leading-snug text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors mb-1.5 flex items-start gap-1.5">
                      {note.icon && (
                        <span className="text-[17px] leading-snug shrink-0">{note.icon}</span>
                      )}
                      <span className="line-clamp-2">{note.title || 'Sin título'}</span>
                    </h3>

                    <div className="flex-1 mb-4">
                      <p className="text-[12.8px] leading-[1.58] text-[var(--text-secondary)] line-clamp-3 overflow-hidden">
                        {excerpt || 'Hoja en blanco lista para tus ideas…'}
                      </p>
                    </div>

                    {/* Footer: Tasks & Tags */}
                    <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1 flex-wrap overflow-hidden max-h-[22px]">
                        {note.tags.slice(0, 3).map((tag) => (
                          <span
                            key={tag}
                            className="text-[10.5px] px-2 py-0.5 rounded-full bg-[var(--bg-hover)] text-[var(--text-secondary)]"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                      {stats.tasksTotal > 0 && (
                        <span className="inline-flex items-center gap-1 font-mono-code text-[10.5px] text-[var(--text-secondary)] shrink-0">
                          <CheckSquare className="w-3 h-3 text-[var(--accent)]" />
                          {stats.tasksDone}/{stats.tasksTotal}
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
};
