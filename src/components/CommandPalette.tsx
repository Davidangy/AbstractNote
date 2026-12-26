import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Plus,
  CalendarDays,
  LayoutGrid,
  Network,
  Columns3,
  Palette,
  Maximize2,
  Download,
  FileText,
  ArrowRight,
  LayoutTemplate,
  PenTool,
  PanelLeftClose,
  History,
} from 'lucide-react';
import { ACCENT_META, Note, ThemeId, ViewMode } from '../types/note';

interface CommandPaletteProps {
  open: boolean;
  notes: Note[];
  onClose: () => void;
  onSelectNote: (id: string) => void;
  onCreateNote: () => void;
  onOpenDailyNote: () => void;
  onOpenTemplates: () => void;
  onOpenSketch: () => void;
  onSaveSnapshot: () => void;
  onToggleNoteList: () => void;
  onChangeView: (view: ViewMode) => void;
  onChangeTheme: (theme: ThemeId) => void;
  onToggleFocusMode: () => void;
  onExportWorkspace: () => void;
}

interface PaletteItem {
  id: string;
  section: 'Notas' | 'Acciones';
  title: string;
  subtitle?: string;
  icon: React.ReactNode;
  accentDot?: string;
  action: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  notes,
  onClose,
  onSelectNote,
  onCreateNote,
  onOpenDailyNote,
  onOpenTemplates,
  onOpenSketch,
  onSaveSnapshot,
  onToggleNoteList,
  onChangeView,
  onChangeTheme,
  onToggleFocusMode,
  onExportWorkspace,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIndex(0);
    }
  }, [open]);

  const items = useMemo<PaletteItem[]>(() => {
    const q = query.trim().toLowerCase();

    const noteItems: PaletteItem[] = notes
      .filter((n) => !n.trashed)
      .filter((n) => {
        if (!q) return true;
        return (
          n.title.toLowerCase().includes(q) ||
          n.subtitle.toLowerCase().includes(q) ||
          n.tags.some((t) => t.toLowerCase().includes(q)) ||
          n.content.toLowerCase().includes(q)
        );
      })
      .slice(0, 7)
      .map((n) => ({
        id: `note-${n.id}`,
        section: 'Notas',
        title: n.title || 'Sin título',
        subtitle: n.tags.length > 0 ? n.tags.map((t) => `#${t}`).join(' ') : n.subtitle,
        icon: <FileText className="w-4 h-4" />,
        accentDot: ACCENT_META[n.accent].cssVar,
        action: () => {
          onSelectNote(n.id);
          onClose();
        },
      }));

    const actionDefs: PaletteItem[] = [
      {
        id: 'act-new',
        section: 'Acciones',
        title: 'Crear nueva nota',
        subtitle: 'Hoja editorial en blanco',
        icon: <Plus className="w-4 h-4" />,
        action: () => {
          onCreateNote();
          onClose();
        },
      },
      {
        id: 'act-daily',
        section: 'Acciones',
        title: 'Abrir Nota de Hoy',
        subtitle: 'Diario fechado de hoy',
        icon: <CalendarDays className="w-4 h-4" />,
        action: () => {
          onOpenDailyNote();
          onClose();
        },
      },
      {
        id: 'act-templates',
        section: 'Acciones',
        title: 'Nueva nota desde plantilla…',
        subtitle: 'Reunión, lectura, RFC, revisión semanal o personalizadas',
        icon: <LayoutTemplate className="w-4 h-4" />,
        action: () => {
          onOpenTemplates();
          onClose();
        },
      },
      {
        id: 'act-sketch',
        section: 'Acciones',
        title: 'Insertar boceto a mano alzada',
        subtitle: 'Abre el lienzo de dibujo embebido',
        icon: <PenTool className="w-4 h-4" />,
        action: () => {
          onOpenSketch();
          onClose();
        },
      },
      {
        id: 'act-snapshot',
        section: 'Acciones',
        title: 'Guardar versión (Snapshot)',
        subtitle: 'Crea un punto de control en el historial de la nota',
        icon: <History className="w-4 h-4" />,
        action: () => {
          onSaveSnapshot();
          onClose();
        },
      },
      {
        id: 'act-toggle-list',
        section: 'Acciones',
        title: 'Ocultar / Mostrar lista de notas',
        subtitle: 'Alterna la columna central (Ctrl+Shift+L)',
        icon: <PanelLeftClose className="w-4 h-4" />,
        action: () => {
          onToggleNoteList();
          onClose();
        },
      },
      {
        id: 'act-view-studio',
        section: 'Acciones',
        title: 'Vista Estudio',
        subtitle: 'Editor editorial + lista de notas',
        icon: <Columns3 className="w-4 h-4" />,
        action: () => {
          onChangeView('studio');
          onClose();
        },
      },
      {
        id: 'act-view-gallery',
        section: 'Acciones',
        title: 'Vista Galería (Mesa de Fichas)',
        subtitle: 'Tarjetas táctiles con portadas abstractas',
        icon: <LayoutGrid className="w-4 h-4" />,
        action: () => {
          onChangeView('gallery');
          onClose();
        },
      },
      {
        id: 'act-view-graph',
        section: 'Acciones',
        title: 'Vista Constelación (Grafo)',
        subtitle: 'Mapa interactivo de conexiones entre notas',
        icon: <Network className="w-4 h-4" />,
        action: () => {
          onChangeView('graph');
          onClose();
        },
      },
      {
        id: 'act-theme-atelier',
        section: 'Acciones',
        title: 'Tema: Papel Atelier (Claro)',
        subtitle: 'Papel algodón cálido y tinta terracota',
        icon: <Palette className="w-4 h-4" />,
        action: () => {
          onChangeTheme('atelier');
          onClose();
        },
      },
      {
        id: 'act-theme-obsidian',
        section: 'Acciones',
        title: 'Tema: Tinta Obsidiana (Oscuro)',
        subtitle: 'Carbón cálido editorial y texto marfil',
        icon: <Palette className="w-4 h-4" />,
        action: () => {
          onChangeTheme('obsidian');
          onClose();
        },
      },
      {
        id: 'act-theme-blueprint',
        section: 'Acciones',
        title: 'Tema: Plano Blueprint',
        subtitle: 'Mesa de dibujo arquitectónica azul noche',
        icon: <Palette className="w-4 h-4" />,
        action: () => {
          onChangeTheme('blueprint');
          onClose();
        },
      },
      {
        id: 'act-focus',
        section: 'Acciones',
        title: 'Alternar Modo Enfoque Zen',
        subtitle: 'Oculta barras laterales para máxima calma',
        icon: <Maximize2 className="w-4 h-4" />,
        action: () => {
          onToggleFocusMode();
          onClose();
        },
      },
      {
        id: 'act-export',
        section: 'Acciones',
        title: 'Exportar respaldo JSON',
        subtitle: 'Guarda todas tus notas y cuadernos',
        icon: <Download className="w-4 h-4" />,
        action: () => {
          onExportWorkspace();
          onClose();
        },
      },
    ];

    const filteredActions = q
      ? actionDefs.filter(
          (a) =>
            a.title.toLowerCase().includes(q) ||
            (a.subtitle && a.subtitle.toLowerCase().includes(q))
        )
      : actionDefs.slice(0, 6);

    return [...noteItems, ...filteredActions];
  }, [
    query,
    notes,
    onSelectNote,
    onCreateNote,
    onOpenDailyNote,
    onOpenTemplates,
    onOpenSketch,
    onSaveSnapshot,
    onToggleNoteList,
    onChangeView,
    onChangeTheme,
    onToggleFocusMode,
    onExportWorkspace,
    onClose,
  ]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((i) => (items.length ? (i + 1) % items.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((i) => (items.length ? (i - 1 + items.length) % items.length : 0));
    } else if (e.key === 'Enter' && items[selectedIndex]) {
      e.preventDefault();
      items[selectedIndex].action();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[3px] flex items-start justify-center pt-[12vh] px-4 no-print"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
        className="w-full max-w-[560px] rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] shadow-[var(--shadow-float)] overflow-hidden animate-pop-in"
      >
        {/* Search Input */}
        <div className="flex items-center gap-3 px-4 h-13 border-b border-[var(--border-subtle)]">
          <Search className="w-4 h-4 text-[var(--accent)] shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar notas, etiquetas o ejecutar un comando…"
            className="flex-1 bg-transparent text-[14.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <kbd className="font-mono-code text-[10.5px] px-1.5 py-0.5 rounded bg-[var(--bg-hover)] text-[var(--text-muted)] border border-[var(--border-subtle)]">
            ESC
          </kbd>
        </div>

        {/* Results */}
        <div className="max-h-[380px] overflow-y-auto p-2 space-y-1">
          {items.length === 0 ? (
            <div className="py-10 text-center text-[13.5px] text-[var(--text-muted)]">
              No se encontraron notas ni comandos para «{query}».
            </div>
          ) : (
            items.map((item, idx) => {
              const prevSection = idx > 0 ? items[idx - 1].section : null;
              const showHeader = item.section !== prevSection;
              const active = idx === selectedIndex;

              return (
                <React.Fragment key={item.id}>
                  {showHeader && (
                    <div className="px-2.5 pt-2 pb-1 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[var(--text-muted)]">
                      {item.section}
                    </div>
                  )}
                  <button
                    type="button"
                    onMouseEnter={() => setSelectedIndex(idx)}
                    onClick={item.action}
                    className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                          active
                            ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                            : 'bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {item.icon}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          {item.accentDot && (
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: item.accentDot }}
                            />
                          )}
                          <span className="text-[13.5px] font-medium truncate">
                            {item.title}
                          </span>
                        </div>
                        {item.subtitle && (
                          <div className="text-[11.5px] text-[var(--text-muted)] truncate">
                            {item.subtitle}
                          </div>
                        )}
                      </div>
                    </div>
                    {active && <ArrowRight className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                </React.Fragment>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
