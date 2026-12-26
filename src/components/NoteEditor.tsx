import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Pin,
  Star,
  Trash2,
  Maximize2,
  Minimize2,
  PanelRight,
  Sparkles,
  Shuffle,
  Download,
  Printer,
  Bold,
  Italic,
  Heading2,
  Quote,
  CheckSquare,
  Code2,
  Link2,
  Table,
  Minus,
  Clock,
  Lightbulb,
  Tag,
  X,
  Plus,
  Play,
  Pause,
  RotateCcw,
  Eye,
  Columns2,
  PenLine,
  Palette,
  PenTool,
  History,
} from 'lucide-react';
import {
  ACCENT_META,
  AccentInk,
  COVER_STYLE_LABELS,
  CoverStyle,
  EditorMode,
  Note,
  Notebook,
  ThemeId,
} from '../types/note';
import { AbstractCover } from './AbstractCover';
import { MarkdownRenderer } from './MarkdownRenderer';
import {
  computeNoteStats,
  formatRelativeDate,
  toggleChecklistLine,
} from '../utils/markdown';

interface NoteEditorProps {
  note: Note | null;
  allNotes: Note[];
  notebooks: Notebook[];
  theme: ThemeId;
  editorMode: EditorMode;
  focusMode: boolean;
  inspectorOpen: boolean;
  vaultActive: boolean;
  vaultSyncing: boolean;
  onChangeEditorMode: (mode: EditorMode) => void;
  onToggleFocusMode: () => void;
  onToggleInspector: () => void;
  onOpenHistory: () => void;
  onOpenSketch: () => void;
  onUpdateNote: (id: string, patch: Partial<Note>) => void;
  onTrashNote: (id: string) => void;
  onWikiLinkClick: (targetTitle: string) => void;
  onCreateNote: () => void;
}

interface SlashCommand {
  id: string;
  label: string;
  description: string;
  snippet: string;
  selectRange?: [number, number]; // [startOffset, endOffset] relative to snippet start
  icon: React.ReactNode;
}

const SLASH_COMMANDS: SlashCommand[] = [
  {
    id: 'h1',
    label: 'Título grande',
    description: 'Encabezado principal H1',
    snippet: '# Título',
    selectRange: [2, 8],
    icon: <span className="font-serif-editorial font-semibold text-sm">H1</span>,
  },
  {
    id: 'h2',
    label: 'Subtítulo de sección',
    description: 'Encabezado con línea divisoria H2',
    snippet: '## Subtítulo',
    selectRange: [3, 12],
    icon: <span className="font-serif-editorial font-semibold text-sm">H2</span>,
  },
  {
    id: 'task',
    label: 'Lista de tareas',
    description: 'Casilla interactiva completable',
    snippet: '- [ ] Nueva tarea',
    selectRange: [6, 17],
    icon: <CheckSquare className="w-4 h-4" />,
  },
  {
    id: 'idea',
    label: 'Caja de Idea',
    description: 'Bloque destacado editorial [!idea]',
    snippet: '> [!idea] Idea clave\n> Escribe tu idea aquí',
    selectRange: [23, 43],
    icon: <Lightbulb className="w-4 h-4" />,
  },
  {
    id: 'quote',
    label: 'Cita editorial',
    description: 'Bloque en cursiva Newsreader',
    snippet: '> Cita destacada',
    selectRange: [2, 16],
    icon: <Quote className="w-4 h-4" />,
  },
  {
    id: 'code',
    label: 'Bloque de código',
    description: 'Bloque monoespaciado copiable',
    snippet: '```ts\n// código\n```',
    selectRange: [6, 15],
    icon: <Code2 className="w-4 h-4" />,
  },
  {
    id: 'table',
    label: 'Tabla Markdown',
    description: 'Tabla de 2 columnas estructurada',
    snippet: '| Concepto | Detalle |\n| --- | --- |\n| Dato | Descripción |\n',
    selectRange: [39, 43],
    icon: <Table className="w-4 h-4" />,
  },
  {
    id: 'hr',
    label: 'Separador sutil',
    description: 'Línea divisoria horizontal',
    snippet: '\n---\n',
    icon: <Minus className="w-4 h-4" />,
  },
  {
    id: 'sketch',
    label: 'Boceto a mano alzada',
    description: 'Abre el lienzo de dibujo embebido',
    snippet: '__SKETCH__',
    icon: <PenTool className="w-4 h-4" />,
  },
  {
    id: 'time',
    label: 'Marca de tiempo',
    description: 'Inserta la fecha y hora actual',
    snippet: '__TIMESTAMP__',
    icon: <Clock className="w-4 h-4" />,
  },
];

const ACCENT_KEYS: AccentInk[] = ['terracotta', 'sage', 'cobalt', 'ochre', 'plum', 'slate'];
const COVER_STYLES: CoverStyle[] = ['none', 'bauhaus', 'topography', 'constellation', 'monolith'];

export const NoteEditor: React.FC<NoteEditorProps> = ({
  note,
  allNotes,
  notebooks,
  theme,
  editorMode,
  focusMode,
  inspectorOpen,
  vaultActive,
  vaultSyncing,
  onChangeEditorMode,
  onToggleFocusMode,
  onToggleInspector,
  onOpenHistory,
  onOpenSketch,
  onUpdateNote,
  onTrashNote,
  onWikiLinkClick,
  onCreateNote,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [addingTag, setAddingTag] = useState(false);
  const [tagDraft, setTagDraft] = useState('');
  const [showStyleMenu, setShowStyleMenu] = useState(false);

  // Slash & WikiLink Autocomplete state
  const [slashOpen, setSlashOpen] = useState(false);
  const [slashQuery, setSlashQuery] = useState('');
  const [slashIndex, setSlashIndex] = useState(0);
  const [menuCoords, setMenuCoords] = useState<{ top: number; left: number }>({ top: 180, left: 300 });
  const slashRangeRef = useRef<{ start: number; end: number } | null>(null);
  const [wikiOpen, setWikiOpen] = useState(false);
  const [wikiQuery, setWikiQuery] = useState('');
  const [wikiIndex, setWikiIndex] = useState(0);
  const wikiRangeRef = useRef<{ start: number; end: number } | null>(null);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);
  const lastSelectTsRef = useRef<number>(0);

  // Pomodoro Focus Timer (25 min default)
  const [timerSeconds, setTimerSeconds] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [showTimer, setShowTimer] = useState(false);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 25 * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  // Reset menus on note switch
  useEffect(() => {
    setSlashOpen(false);
    setWikiOpen(false);
    setShowStyleMenu(false);
    setAddingTag(false);
    setTagDraft('');
    slashRangeRef.current = null;
    wikiRangeRef.current = null;
  }, [note?.id]);

  // Close slash/wiki menus when clicking outside
  useEffect(() => {
    if (!slashOpen && !wikiOpen) return;
    const handleDocPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (
        menuContainerRef.current?.contains(target) ||
        textareaRef.current?.contains(target)
      ) {
        return;
      }
      setSlashOpen(false);
      setWikiOpen(false);
    };
    document.addEventListener('pointerdown', handleDocPointerDown);
    return () => document.removeEventListener('pointerdown', handleDocPointerDown);
  }, [slashOpen, wikiOpen]);

  // Global keyboard navigation when slash/wiki menu is open (works even if focus leaves textarea)
  useEffect(() => {
    if (!slashOpen && !wikiOpen) return;
    const handleGlobalKey = (e: KeyboardEvent) => {
      // Skip if textarea itself is focused (handled by handleEditorKeyDown to avoid double fire)
      if (document.activeElement === textareaRef.current) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        setSlashOpen(false);
        setWikiOpen(false);
      } else if (slashOpen && filteredSlash.length > 0) {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          setSlashIndex((i) => (i + 1) % filteredSlash.length);
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          setSlashIndex((i) => (i - 1 + filteredSlash.length) % filteredSlash.length);
        } else if (e.key === 'Enter') {
          e.preventDefault();
          applySlashCommand(filteredSlash[slashIndex] || filteredSlash[0]);
        }
      } else if (wikiOpen && filteredWikiNotes.length > 0) {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          setWikiIndex((i) => (i + 1) % filteredWikiNotes.length);
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          setWikiIndex((i) => (i - 1 + filteredWikiNotes.length) % filteredWikiNotes.length);
        } else if (e.key === 'Enter') {
          e.preventDefault();
          applyWikiLink((filteredWikiNotes[wikiIndex] || filteredWikiNotes[0]).title);
        }
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  });

  const existingTitles = useMemo(
    () => new Set(allNotes.filter((n) => !n.trashed).map((n) => n.title.trim().toLowerCase())),
    [allNotes]
  );

  const stats = useMemo(() => (note ? computeNoteStats(note.content) : null), [note]);

  const filteredSlash = useMemo(() => {
    const q = slashQuery.toLowerCase();
    return SLASH_COMMANDS.filter(
      (c) => c.label.toLowerCase().includes(q) || c.description.toLowerCase().includes(q)
    );
  }, [slashQuery]);

  const filteredWikiNotes = useMemo(() => {
    if (!note) return [];
    const q = wikiQuery.toLowerCase();
    return allNotes
      .filter((n) => !n.trashed && n.id !== note.id && n.title.toLowerCase().includes(q))
      .slice(0, 6);
  }, [allNotes, note, wikiQuery]);

  if (!note) {
    return (
      <main className="flex-1 h-full flex flex-col items-center justify-center bg-[var(--bg-surface)] canvas-surface px-8 text-center">
        <div className="max-w-md space-y-4 animate-fade-slide">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] shadow-[var(--shadow-card)] flex items-center justify-center">
            <Sparkles className="w-7 h-7 text-[var(--accent)]" />
          </div>
          <h2 className="font-serif-editorial text-3xl text-[var(--text-primary)]">
            Lienzo listo para tus ideas
          </h2>
          <p className="text-[14.5px] text-[var(--text-secondary)] leading-relaxed">
            Selecciona una nota de tu biblioteca o crea una nueva hoja editorial para empezar a escribir.
          </p>
          <button
            type="button"
            onClick={onCreateNote}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] text-sm font-semibold shadow-sm transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Nueva nota
          </button>
        </div>
      </main>
    );
  }

  const updateContent = (newContent: string) => {
    onUpdateNote(note.id, { content: newContent });
  };

  const computeViewportMenuCoords = (beforeCursor: string) => {
    const ta = textareaRef.current;
    if (!ta) return { top: 180, left: 300 };
    const rect = ta.getBoundingClientRect();
    const lineIndex = beforeCursor.split('\n').length - 1;
    const rawTop = rect.top + (lineIndex + 1) * 26 + 8;
    const menuH = 320;
    const menuW = 288;
    const top = Math.max(
      64,
      Math.min(rawTop, window.innerHeight - menuH - 20)
    );
    const left = Math.max(
      16,
      Math.min(rect.left, window.innerWidth - menuW - 16)
    );
    return { top, left };
  };

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    const pos = e.target.selectionStart ?? val.length;
    updateContent(val);

    const beforeCursor = val.slice(0, pos);

    // Check for [[ wiki trigger
    const wikiMatch = /\[\[([^\]\n]*)$/.exec(beforeCursor);
    if (wikiMatch) {
      wikiRangeRef.current = {
        start: pos - wikiMatch[0].length,
        end: pos,
      };
      setMenuCoords(computeViewportMenuCoords(beforeCursor));
      setWikiOpen(true);
      setWikiQuery(wikiMatch[1]);
      setWikiIndex(0);
      setSlashOpen(false);
      return;
    } else {
      setWikiOpen(false);
      wikiRangeRef.current = null;
    }

    // Check for / slash command trigger at line start or after space
    const slashMatch = /(^|\n|\s)(\/[a-zA-Záéíóúñ0-9]*)$/.exec(beforeCursor);
    if (slashMatch) {
      const slashToken = slashMatch[2]; // includes leading '/'
      slashRangeRef.current = {
        start: pos - slashToken.length,
        end: pos,
      };
      setMenuCoords(computeViewportMenuCoords(beforeCursor));
      setSlashOpen(true);
      setSlashQuery(slashToken.slice(1));
      setSlashIndex(0);
    } else {
      setSlashOpen(false);
      slashRangeRef.current = null;
    }
  };

  const applySlashCommand = (cmd: SlashCommand) => {
    const now = Date.now();
    if (now - lastSelectTsRef.current < 120) return;
    lastSelectTsRef.current = now;

    const val = note.content;
    const ta = textareaRef.current;
    const range = slashRangeRef.current;

    let before: string;
    let after: string;

    if (range && range.start >= 0 && range.end <= val.length) {
      before = val.slice(0, range.start);
      after = val.slice(range.end);
    } else {
      const pos = ta ? ta.selectionStart : val.length;
      before = val.slice(0, pos).replace(/\/[a-zA-Záéíóúñ0-9]*$/, '');
      after = val.slice(pos);
    }

    let snippet = cmd.snippet;
    if (snippet === '__SKETCH__') {
      updateContent(before + after);
      setSlashOpen(false);
      slashRangeRef.current = null;
      onOpenSketch();
      return;
    }
    if (snippet === '__TIMESTAMP__') {
      snippet = new Intl.DateTimeFormat('es-ES', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date());
    }

    const nextContent = before + snippet + after;
    updateContent(nextContent);
    setSlashOpen(false);
    slashRangeRef.current = null;

    requestAnimationFrame(() => {
      if (!ta) return;
      ta.focus();
      if (cmd.selectRange) {
        ta.setSelectionRange(
          before.length + cmd.selectRange[0],
          before.length + cmd.selectRange[1]
        );
      } else {
        const cursor = before.length + snippet.length;
        ta.setSelectionRange(cursor, cursor);
      }
    });
  };

  const applyWikiLink = (targetTitle: string) => {
    const now = Date.now();
    if (now - lastSelectTsRef.current < 120) return;
    lastSelectTsRef.current = now;

    const val = note.content;
    const ta = textareaRef.current;
    const range = wikiRangeRef.current;

    let before: string;
    let after: string;

    if (range && range.start >= 0 && range.end <= val.length) {
      before = val.slice(0, range.start);
      after = val.slice(range.end);
    } else {
      const pos = ta ? ta.selectionStart : val.length;
      before = val.slice(0, pos).replace(/\[\[[^\]\n]*$/, '');
      after = val.slice(pos);
    }

    const inserted = `[[${targetTitle}]]`;
    const nextContent = before + inserted + after;
    updateContent(nextContent);
    setWikiOpen(false);
    wikiRangeRef.current = null;

    requestAnimationFrame(() => {
      if (!ta) return;
      ta.focus();
      const cursor = before.length + inserted.length;
      ta.setSelectionRange(cursor, cursor);
    });
  };

  const wrapSelection = (before: string, after = '', placeholder = '') => {
    const ta = textareaRef.current;
    if (!ta) {
      updateContent(note.content + '\n' + before + placeholder + after);
      return;
    }
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const selected = note.content.slice(start, end) || placeholder;
    const next =
      note.content.slice(0, start) + before + selected + after + note.content.slice(end);
    updateContent(next);
    requestAnimationFrame(() => {
      ta.focus();
      ta.setSelectionRange(start + before.length, start + before.length + selected.length);
    });
  };

  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (slashOpen && filteredSlash.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSlashIndex((i) => (i + 1) % filteredSlash.length);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSlashIndex((i) => (i - 1 + filteredSlash.length) % filteredSlash.length);
        return;
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        applySlashCommand(filteredSlash[slashIndex] || filteredSlash[0]);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        setSlashOpen(false);
        return;
      }
    }

    if (wikiOpen && filteredWikiNotes.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setWikiIndex((i) => (i + 1) % filteredWikiNotes.length);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setWikiIndex((i) => (i - 1 + filteredWikiNotes.length) % filteredWikiNotes.length);
        return;
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        applyWikiLink((filteredWikiNotes[wikiIndex] || filteredWikiNotes[0]).title);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        setWikiOpen(false);
        return;
      }
    }

    // Standard rich shortcuts
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
      e.preventDefault();
      wrapSelection('**', '**', 'texto en negrita');
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'i') {
      e.preventDefault();
      wrapSelection('*', '*', 'texto en cursiva');
    }
  };

  const handleAddTag = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = tagDraft
      .trim()
      .toLowerCase()
      .replace(/^#/, '')
      .replace(/\s+/g, '-');
    if (clean && !note.tags.includes(clean)) {
      onUpdateNote(note.id, { tags: [...note.tags, clean] });
    }
    setTagDraft('');
    setAddingTag(false);
  };

  const handleRemoveTag = (tag: string) => {
    onUpdateNote(note.id, { tags: note.tags.filter((t) => t !== tag) });
  };

  const handleExportMarkdown = () => {
    const md = `# ${note.title}\n${note.subtitle ? `> ${note.subtitle}\n` : ''}\n${note.content}`;
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(note.title || 'nota').toLowerCase().replace(/[^a-z0-9]+/gi, '-')}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60)
      .toString()
      .padStart(2, '0');
    const s = (sec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <main className="flex-1 min-w-0 h-full flex flex-col bg-[var(--bg-surface)] canvas-surface relative">
      {/* Top Action Bar */}
      <div className="min-h-12 px-4 py-1.5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2 shrink-0 bg-[var(--bg-surface)]/85 backdrop-blur-md z-20 no-print">
        {/* Left: Notebook & Style */}
        <div className="flex items-center gap-1.5 min-w-0 shrink">
          <select
            value={note.notebookId}
            onChange={(e) => onUpdateNote(note.id, { notebookId: e.target.value })}
            aria-label="Cuaderno"
            className="h-7 px-2 rounded-lg bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)] cursor-pointer max-w-[138px] 2xl:max-w-[175px] truncate"
          >
            {notebooks.map((nb) => (
              <option key={nb.id} value={nb.id} className="bg-[var(--bg-elevated)] text-[var(--text-primary)]">
                {nb.name}
              </option>
            ))}
          </select>

          {/* Cover & Ink Style Popover */}
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => setShowStyleMenu((v) => !v)}
              title="Portada y tinta"
              className={`h-7 px-2 rounded-lg flex items-center gap-1.5 text-[12px] font-medium border transition-colors cursor-pointer ${
                showStyleMenu
                  ? 'bg-[var(--accent-soft)] border-[var(--accent)]/40 text-[var(--accent)]'
                  : 'bg-transparent border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Palette className="w-3.5 h-3.5 shrink-0" />
              <span className={inspectorOpen ? 'hidden 2xl:inline' : 'hidden xl:inline'}>
                Portada y tinta
              </span>
            </button>

            {showStyleMenu && (
              <div className="absolute left-0 top-9 w-72 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] shadow-[var(--shadow-float)] p-3.5 z-50 space-y-3.5 animate-pop-in">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
                    Tinta de acento
                  </div>
                  <div className="flex items-center justify-between gap-1.5">
                    {ACCENT_KEYS.map((ink) => (
                      <button
                        key={ink}
                        type="button"
                        onClick={() => onUpdateNote(note.id, { accent: ink })}
                        title={ACCENT_META[ink].label}
                        className={`w-7 h-7 rounded-full transition-transform cursor-pointer flex items-center justify-center ${
                          note.accent === ink
                            ? 'scale-110 ring-2 ring-offset-2 ring-offset-[var(--bg-elevated)] ring-[var(--text-primary)]'
                            : 'opacity-80 hover:opacity-100 hover:scale-105'
                        }`}
                        style={{ backgroundColor: ACCENT_META[ink].cssVar }}
                      />
                    ))}
                  </div>
                </div>

                <div className="pt-2 border-t border-[var(--border-subtle)]">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      Arte abstracto generativo
                    </span>
                    {note.coverStyle !== 'none' && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateNote(note.id, {
                            coverSeed: Math.floor(Math.random() * 9999) + 1,
                          })
                        }
                        className="flex items-center gap-1 text-[11px] font-medium text-[var(--accent)] hover:underline cursor-pointer"
                      >
                        <Shuffle className="w-3 h-3" />
                        Regenerar
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {COVER_STYLES.map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => onUpdateNote(note.id, { coverStyle: st })}
                        className={`px-2.5 py-1.5 rounded-lg text-[12px] font-medium text-left transition-colors cursor-pointer ${
                          note.coverStyle === st
                            ? 'bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent)]/40'
                            : 'bg-[var(--bg-hover)] text-[var(--text-secondary)] border border-transparent hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {COVER_STYLE_LABELS[st]}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Center: Editor Mode Segmented Control */}
        <div className="flex items-center p-0.5 rounded-lg bg-[var(--bg-hover)] border border-[var(--border-subtle)] shrink-0">
          {(
            [
              { id: 'write', label: 'Escribir', icon: <PenLine className="w-3.5 h-3.5" /> },
              { id: 'split', label: 'Dividida', icon: <Columns2 className="w-3.5 h-3.5" /> },
              { id: 'read', label: 'Lectura', icon: <Eye className="w-3.5 h-3.5" /> },
            ] as { id: EditorMode; label: string; icon: React.ReactNode }[]
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onChangeEditorMode(m.id)}
              title={m.label}
              className={`flex items-center gap-1.5 px-2 py-1 rounded-md text-[12px] font-medium transition-all cursor-pointer ${
                editorMode === m.id
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
              }`}
            >
              {m.icon}
              <span className={inspectorOpen ? 'hidden 2xl:inline' : 'hidden lg:inline'}>
                {m.label}
              </span>
            </button>
          ))}
        </div>

        {/* Right: Actions & Focus Timer */}
        <div className="flex items-center gap-1">
          {/* Focus Pomodoro Timer Pill */}
          {showTimer ? (
            <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-[var(--accent-soft)] border border-[var(--accent)]/25 mr-1">
              <span className="font-mono-code text-[12px] font-semibold text-[var(--accent)] min-w-[42px] text-center">
                {formatTimer(timerSeconds)}
              </span>
              <button
                type="button"
                onClick={() => setTimerRunning((r) => !r)}
                title={timerRunning ? 'Pausar enfoque' : 'Iniciar 25 min'}
                className="p-0.5 rounded hover:bg-[var(--accent)]/15 text-[var(--accent)] cursor-pointer"
              >
                {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  setTimerSeconds(25 * 60);
                }}
                title="Reiniciar"
                className="p-0.5 rounded hover:bg-[var(--accent)]/15 text-[var(--accent)] cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  setShowTimer(false);
                }}
                className="p-0.5 text-[var(--accent)]/70 hover:text-[var(--accent)] cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowTimer(true)}
              title="Temporizador de Enfoque (Pomodoro 25 min)"
              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
            >
              <Clock className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={() => onUpdateNote(note.id, { pinned: !note.pinned })}
            title={note.pinned ? 'Desfijar nota' : 'Fijar nota'}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              note.pinned
                ? 'text-[var(--accent)] bg-[var(--accent-soft)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
            }`}
          >
            <Pin className={`w-4 h-4 ${note.pinned ? 'fill-current' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => onUpdateNote(note.id, { favorite: !note.favorite })}
            title={note.favorite ? 'Quitar de favoritas' : 'Marcar como favorita'}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              note.favorite
                ? 'text-[var(--ink-ochre)] bg-[var(--ink-ochre)]/12'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
            }`}
          >
            <Star className={`w-4 h-4 ${note.favorite ? 'fill-current' : ''}`} />
          </button>

          <button
            type="button"
            onClick={handleExportMarkdown}
            title="Descargar como Markdown (.md)"
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            title="Imprimir / Guardar PDF"
            className="hidden sm:flex p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onToggleFocusMode}
            title={focusMode ? 'Salir de Modo Enfoque (Ctrl+Shift+F)' : 'Modo Enfoque Zen (Ctrl+Shift+F)'}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              focusMode
                ? 'text-[var(--accent)] bg-[var(--accent-soft)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
            }`}
          >
            {focusMode ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onOpenHistory}
            title="Historial de versiones (Snapshots)"
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
          >
            <History className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onToggleInspector}
            title="Panel Inspector (Índice y Conexiones)"
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              inspectorOpen
                ? 'text-[var(--accent)] bg-[var(--accent-soft)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
            }`}
          >
            <PanelRight className="w-4 h-4" />
          </button>

          {!note.trashed && (
            <button
              type="button"
              onClick={() => onTrashNote(note.id)}
              title="Mover a la papelera"
              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Main Scrollable Document Canvas */}
      <div className="flex-1 overflow-y-auto">
        <div
          className={`mx-auto px-6 sm:px-10 pt-7 pb-20 transition-all ${
            editorMode === 'split' ? 'max-w-[1160px]' : 'max-w-[780px]'
          }`}
        >
          {/* Generative Abstract Art Cover */}
          {note.coverStyle !== 'none' && (
            <div className="group relative mb-7 rounded-2xl overflow-hidden border border-[var(--border-subtle)] shadow-[var(--shadow-card)] h-[156px]">
              <AbstractCover
                style={note.coverStyle}
                seed={note.coverSeed}
                accent={note.accent}
                theme={theme}
                className="w-full h-full"
              />
              <div className="absolute bottom-3 right-3 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity no-print">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateNote(note.id, {
                      coverSeed: Math.floor(Math.random() * 9999) + 1,
                    })
                  }
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--bg-surface)]/90 backdrop-blur-md border border-[var(--border-strong)] text-[11.5px] font-medium text-[var(--text-primary)] shadow-sm hover:scale-[1.02] transition-transform cursor-pointer"
                >
                  <Shuffle className="w-3 h-3" />
                  Nueva variación
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const styles: CoverStyle[] = [
                      'bauhaus',
                      'topography',
                      'constellation',
                      'monolith',
                    ];
                    const next = styles[(styles.indexOf(note.coverStyle) + 1) % styles.length];
                    onUpdateNote(note.id, { coverStyle: next });
                  }}
                  className="px-2.5 py-1 rounded-lg bg-[var(--bg-surface)]/90 backdrop-blur-md border border-[var(--border-strong)] text-[11.5px] font-medium text-[var(--text-primary)] shadow-sm cursor-pointer"
                >
                  {COVER_STYLE_LABELS[note.coverStyle]}
                </button>
              </div>
            </div>
          )}

          {/* Editorial Title Header */}
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-2.5">
              <span
                className="inline-block w-6 h-[3px] rounded-full"
                style={{ backgroundColor: ACCENT_META[note.accent].cssVar }}
              />
              <span className="font-mono-code text-[11px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
                {ACCENT_META[note.accent].label} · Actualizada {formatRelativeDate(note.updatedAt)}
              </span>
            </div>

            <input
              type="text"
              value={note.title}
              onChange={(e) => onUpdateNote(note.id, { title: e.target.value })}
              placeholder="Título de la nota…"
              className="w-full bg-transparent font-serif-editorial text-[34px] sm:text-[40px] font-medium leading-[1.14] tracking-[-0.02em] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/55 focus:outline-none mb-2"
            />

            <textarea
              rows={2}
              value={note.subtitle}
              onChange={(e) => onUpdateNote(note.id, { subtitle: e.target.value })}
              placeholder="Añade una breve síntesis o subtítulo editorial…"
              className="w-full bg-transparent resize-none font-serif-editorial italic text-[17px] leading-snug text-[var(--text-secondary)] placeholder:text-[var(--text-muted)]/55 focus:outline-none mb-3"
            />

            {/* Inline Tags Row */}
            <div className="flex items-center flex-wrap gap-1.5">
              {note.tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 pl-2.5 pr-1.5 py-0.5 rounded-full text-[12px] font-medium bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[var(--text-secondary)]"
                >
                  <span>#{tag}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveTag(tag)}
                    className="p-0.5 rounded-full hover:bg-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer no-print"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}

              {addingTag ? (
                <form onSubmit={handleAddTag} className="inline-flex items-center no-print">
                  <input
                    type="text"
                    autoFocus
                    value={tagDraft}
                    onChange={(e) => setTagDraft(e.target.value)}
                    onBlur={() => {
                      if (!tagDraft.trim()) setAddingTag(false);
                    }}
                    placeholder="nueva-etiqueta"
                    className="h-6 w-32 px-2.5 rounded-full text-[12px] bg-[var(--bg-elevated)] border border-[var(--accent)] text-[var(--text-primary)] focus:outline-none"
                  />
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setAddingTag(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[12px] text-[var(--text-muted)] hover:text-[var(--accent)] hover:bg-[var(--accent-soft)] border border-dashed border-[var(--border-strong)] hover:border-[var(--accent)]/40 transition-colors cursor-pointer no-print"
                >
                  <Tag className="w-3 h-3" />
                  <span>Añadir etiqueta</span>
                </button>
              )}
            </div>
          </div>

          {/* Subtle Formatting Bar (Write / Split) */}
          {editorMode !== 'read' && (
            <div className="mb-4 pb-2.5 border-b border-[var(--border-subtle)] flex items-center flex-wrap gap-1 no-print">
              {[
                { icon: <Bold className="w-3.5 h-3.5" />, label: 'Negrita (Ctrl+B)', fn: () => wrapSelection('**', '**', 'negrita') },
                { icon: <Italic className="w-3.5 h-3.5" />, label: 'Cursiva (Ctrl+I)', fn: () => wrapSelection('*', '*', 'cursiva') },
                { icon: <Heading2 className="w-3.5 h-3.5" />, label: 'Subtítulo H2', fn: () => wrapSelection('\n## ', '', 'Sección') },
                { icon: <Quote className="w-3.5 h-3.5" />, label: 'Cita', fn: () => wrapSelection('\n> ', '', 'Cita editorial') },
                { icon: <Lightbulb className="w-3.5 h-3.5" />, label: 'Caja de Idea', fn: () => wrapSelection('\n> [!idea] Idea\n> ', '', 'Escribe tu idea') },
                { icon: <CheckSquare className="w-3.5 h-3.5" />, label: 'Tarea', fn: () => wrapSelection('\n- [ ] ', '', 'Nueva tarea') },
                { icon: <Code2 className="w-3.5 h-3.5" />, label: 'Código', fn: () => wrapSelection('\n```ts\n', '\n```', '// código') },
                { icon: <Link2 className="w-3.5 h-3.5" />, label: 'Enlazar nota [[', fn: () => wrapSelection('[[', ']]', 'Nombre de nota') },
                { icon: <Table className="w-3.5 h-3.5" />, label: 'Tabla', fn: () => wrapSelection('\n| Columna 1 | Columna 2 |\n| --- | --- |\n| ', ' |  |\n', 'Dato') },
                { icon: <PenTool className="w-3.5 h-3.5" />, label: 'Insertar boceto a mano alzada', fn: onOpenSketch },
              ].map((btn, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={btn.fn}
                  title={btn.label}
                  className="p-1.5 rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                >
                  {btn.icon}
                </button>
              ))}
              <span className="ml-auto text-[11px] font-mono-code text-[var(--text-muted)] hidden sm:inline">
                / comandos · [[ enlazar nota
              </span>
            </div>
          )}

          {/* Editor / Split / Read Area */}
          {editorMode === 'read' ? (
            <MarkdownRenderer
              content={note.content}
              existingTitles={existingTitles}
              onToggleTask={(lineIdx) => updateContent(toggleChecklistLine(note.content, lineIdx))}
              onWikiLinkClick={onWikiLinkClick}
            />
          ) : (
            <div
              className={
                editorMode === 'split'
                  ? 'grid grid-cols-1 lg:grid-cols-2 gap-8 items-start'
                  : 'relative'
              }
            >
              {/* Write Textarea Column */}
              <div className="relative">
                <textarea
                  ref={textareaRef}
                  value={note.content}
                  onChange={handleTextareaChange}
                  onKeyDown={handleEditorKeyDown}
                  placeholder="Comienza a escribir en Markdown… Escribe / para insertar bloques o [[ para conectar con otra nota."
                  spellCheck
                  className="w-full min-h-[460px] bg-transparent resize-y font-mono-code text-[14.2px] leading-[1.82] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/60 focus:outline-none"
                  style={{ height: Math.max(460, note.content.split('\n').length * 27 + 90) }}
                />

                {/* Slash Command Floating Palette (Portal above all stacking contexts) */}
                {slashOpen &&
                  filteredSlash.length > 0 &&
                  createPortal(
                    <div
                      ref={menuContainerRef}
                      style={{ top: menuCoords.top, left: menuCoords.left }}
                      className="fixed w-72 max-h-[320px] overflow-y-auto rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] shadow-[var(--shadow-float)] p-1.5 z-[9999] animate-pop-in no-print"
                    >
                      <div className="px-2.5 py-1 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        <span>Insertar bloque</span>
                        <button
                          type="button"
                          onPointerDown={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setSlashOpen(false);
                          }}
                          className="p-0.5 rounded hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                          title="Cerrar (Esc)"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                      {filteredSlash.map((cmd, idx) => (
                        <button
                          key={cmd.id}
                          type="button"
                          onMouseEnter={() => setSlashIndex(idx)}
                          onPointerDown={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            applySlashCommand(cmd);
                          }}
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            applySlashCommand(cmd);
                          }}
                          className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-left transition-colors cursor-pointer ${
                            idx === slashIndex
                              ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                              : 'text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                          }`}
                        >
                          <span className="w-7 h-7 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0">
                            {cmd.icon}
                          </span>
                          <span className="min-w-0">
                            <span className="block text-[12.5px] font-semibold leading-tight">
                              {cmd.label}
                            </span>
                            <span className="block text-[11px] text-[var(--text-muted)] truncate">
                              {cmd.description}
                            </span>
                          </span>
                        </button>
                      ))}
                    </div>,
                    document.body
                  )}

                {/* Wiki-Link Floating Autocomplete (Portal above all stacking contexts) */}
                {wikiOpen &&
                  createPortal(
                    <div
                      ref={menuContainerRef}
                      style={{ top: menuCoords.top, left: menuCoords.left }}
                      className="fixed w-72 max-h-[260px] overflow-y-auto rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] shadow-[var(--shadow-float)] p-1.5 z-[9999] animate-pop-in no-print"
                    >
                      <div className="px-2.5 py-1 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        <span>Enlazar nota existente</span>
                        <button
                          type="button"
                          onPointerDown={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setWikiOpen(false);
                          }}
                          className="p-0.5 rounded hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                          title="Cerrar (Esc)"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                      {filteredWikiNotes.length === 0 ? (
                        <div className="px-2.5 py-2 text-[12px] text-[var(--text-muted)]">
                          No hay coincidencias. Cierra con <code className="font-mono-code">]]</code> para crear el vínculo.
                        </div>
                      ) : (
                        filteredWikiNotes.map((target, idx) => (
                          <button
                            key={target.id}
                            type="button"
                            onMouseEnter={() => setWikiIndex(idx)}
                            onPointerDown={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              applyWikiLink(target.title);
                            }}
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              applyWikiLink(target.title);
                            }}
                            className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-left text-[12.5px] transition-colors cursor-pointer ${
                              idx === wikiIndex
                                ? 'bg-[var(--accent-soft)] text-[var(--accent)] font-semibold'
                                : 'text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                            }`}
                          >
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: ACCENT_META[target.accent].cssVar }}
                            />
                            <span className="truncate">{target.title}</span>
                          </button>
                        ))
                      )}
                    </div>,
                    document.body
                  )}
              </div>

              {/* Split Live Preview Column */}
              {editorMode === 'split' && (
                <div className="lg:border-l lg:border-[var(--border-subtle)] lg:pl-8 min-h-[460px]">
                  <MarkdownRenderer
                    content={note.content}
                    existingTitles={existingTitles}
                    onToggleTask={(lineIdx) =>
                      updateContent(toggleChecklistLine(note.content, lineIdx))
                    }
                    onWikiLinkClick={onWikiLinkClick}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Subtle Bottom Telemetry Bar */}
      {stats && (
        <footer className="h-8 px-5 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 flex items-center justify-between text-[11px] font-mono-code text-[var(--text-muted)] shrink-0 no-print">
          <div className="flex items-center gap-3.5">
            <span>{stats.words} palabras</span>
            <span className="hidden sm:inline">{stats.readingMinutes} min lectura</span>
            {stats.tasksTotal > 0 && (
              <span className="flex items-center gap-2">
                <span>
                  {stats.tasksDone}/{stats.tasksTotal} tareas
                </span>
                <span className="w-16 h-1.5 rounded-full bg-[var(--bg-hover)] overflow-hidden">
                  <span
                    className="block h-full rounded-full bg-[var(--accent)] transition-all"
                    style={{
                      width: `${Math.round((stats.tasksDone / stats.tasksTotal) * 100)}%`,
                    }}
                  />
                </span>
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`w-1.5 h-1.5 rounded-full transition-colors ${
                vaultSyncing ? 'bg-[var(--ink-ochre)]' : 'bg-[var(--ink-sage)]'
              }`}
            />
            <span>
              {vaultActive
                ? vaultSyncing
                  ? 'Sincronizando vault/*.md…'
                  : 'Vault .md en disco · Sincronizado'
                : 'Guardado automáticamente'}
            </span>
          </div>
        </footer>
      )}
    </main>
  );
};
