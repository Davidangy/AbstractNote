import React, { useState } from 'react';
import {
  X,
  Plus,
  Sparkles,
  Trash2,
  BookmarkPlus,
  ArrowRight,
} from 'lucide-react';
import { ACCENT_META, Note, NoteTemplate, ThemeId } from '../types/note';
import { AbstractCover } from './AbstractCover';

interface TemplatesModalProps {
  open: boolean;
  templates: NoteTemplate[];
  currentNote: Note | null;
  theme: ThemeId;
  onClose: () => void;
  onUseTemplate: (template: NoteTemplate) => void;
  onSaveCurrentAsTemplate: (name: string, description: string, category: string) => void;
  onDeleteTemplate: (id: string) => void;
}

export const TemplatesModal: React.FC<TemplatesModalProps> = ({
  open,
  templates,
  currentNote,
  theme,
  onClose,
  onUseTemplate,
  onSaveCurrentAsTemplate,
  onDeleteTemplate,
}) => {
  const [creatingFromCurrent, setCreatingFromCurrent] = useState(false);
  const [tplName, setTplName] = useState('');
  const [tplDesc, setTplDesc] = useState('');
  const [tplCategory, setTplCategory] = useState('Personal');

  if (!open) return null;

  const handleSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tplName.trim()) return;
    onSaveCurrentAsTemplate(
      tplName.trim(),
      tplDesc.trim() || 'Plantilla personalizada creada desde tu estudio.',
      tplCategory.trim() || 'Personal'
    );
    setTplName('');
    setTplDesc('');
    setCreatingFromCurrent(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[3px] flex items-center justify-center p-4 no-print"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[860px] max-h-[85vh] rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] shadow-[var(--shadow-float)] overflow-hidden flex flex-col animate-pop-in"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between gap-4">
          <div>
            <div className="text-[10.5px] font-mono-code uppercase tracking-[0.14em] text-[var(--text-muted)]">
              Biblioteca Editorial
            </div>
            <h2 className="font-serif-editorial text-2xl font-medium text-[var(--text-primary)]">
              Plantillas reutilizables
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {currentNote && !currentNote.trashed && (
              <button
                type="button"
                onClick={() => {
                  setCreatingFromCurrent((v) => !v);
                  setTplName(currentNote.title ? `Plantilla: ${currentNote.title}` : '');
                }}
                className="h-8 px-3 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] text-[12px] font-semibold flex items-center gap-1.5 hover:brightness-95 transition-all cursor-pointer"
              >
                <BookmarkPlus className="w-3.5 h-3.5" />
                <span>Guardar nota actual como plantilla</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Save current note as template form */}
        {creatingFromCurrent && currentNote && (
          <form
            onSubmit={handleSaveSubmit}
            className="px-6 py-4 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-3 animate-fade-slide"
          >
            <div className="text-[12.5px] font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[var(--accent)]" />
              Guardar «{currentNote.title || 'Sin título'}» como plantilla
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                required
                autoFocus
                value={tplName}
                onChange={(e) => setTplName(e.target.value)}
                placeholder="Nombre de la plantilla…"
                className="h-9 px-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[13px] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
              />
              <input
                type="text"
                value={tplDesc}
                onChange={(e) => setTplDesc(e.target.value)}
                placeholder="Descripción breve…"
                className="h-9 px-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[13px] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
              />
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={tplCategory}
                  onChange={(e) => setTplCategory(e.target.value)}
                  placeholder="Categoría"
                  className="flex-1 h-9 px-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[13px] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                />
                <button
                  type="submit"
                  className="h-9 px-3.5 rounded-lg bg-[var(--accent)] text-[var(--accent-ink)] text-[12.5px] font-semibold cursor-pointer shrink-0"
                >
                  Guardar
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Templates Grid */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {templates.map((tpl, idx) => (
              <div
                key={tpl.id}
                className="group rounded-2xl overflow-hidden bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--accent)]/50 shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-card-hover)] transition-all flex flex-col"
              >
                <div className="h-[74px] relative overflow-hidden border-b border-[var(--border-subtle)]">
                  <AbstractCover
                    style={tpl.coverStyle === 'none' ? 'bauhaus' : tpl.coverStyle}
                    seed={111 + idx * 73}
                    accent={tpl.accent}
                    theme={theme}
                    compact
                    className="w-full h-full"
                  />
                  <span className="absolute top-2 left-2.5 px-2 py-0.5 rounded-full bg-[var(--bg-surface)]/90 backdrop-blur-sm text-[10px] font-mono-code uppercase tracking-wider text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                    {tpl.category}
                  </span>
                  {!tpl.builtin && (
                    <button
                      type="button"
                      onClick={() => onDeleteTemplate(tpl.id)}
                      title="Eliminar plantilla personalizada"
                      className="absolute top-2 right-2 p-1 rounded-md bg-[var(--bg-surface)]/90 text-[var(--text-muted)] hover:text-red-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="p-4 flex-1 flex flex-col">
                  <div className="flex items-center gap-1.5 mb-1">
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: ACCENT_META[tpl.accent].cssVar }}
                    />
                    <h3 className="font-serif-editorial text-[17.5px] font-medium text-[var(--text-primary)]">
                      {tpl.name}
                    </h3>
                  </div>

                  <p className="text-[12.5px] text-[var(--text-secondary)] leading-relaxed mb-3 flex-1">
                    {tpl.description}
                  </p>

                  <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[var(--border-subtle)]">
                    <div className="flex items-center gap-1 flex-wrap">
                      {tpl.tags.slice(0, 2).map((tag) => (
                        <span
                          key={tag}
                          className="text-[10.5px] px-1.5 py-0.5 rounded bg-[var(--bg-hover)] text-[var(--text-muted)]"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onUseTemplate(tpl);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] text-[11.5px] font-semibold transition-colors cursor-pointer shrink-0"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Usar</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
