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
  MoreHorizontal,
  Copy,
  CopyPlus,
  Lock,
  Unlock,
  Search,
  Highlighter,
  ChevronRight,
  SmilePlus,
  Type,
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
  TypographyPrefs,
} from '../types/note';
import { AbstractCover } from './AbstractCover';
import { MarkdownRenderer } from './MarkdownRenderer';
import { FloatingToc } from './FloatingToc';
import {
  FindReplaceBar,
  IconPickerPopover,
  SelectionBubbleMenu,
  TypographyPopover,
} from './EditorPopovers';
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
  typography: TypographyPrefs;
  focusMode: boolean;
  inspectorOpen: boolean;
  vaultActive: boolean;
  vaultSyncing: boolean;
  onChangeEditorMode: (mode: EditorMode) => void;
  onChangeTypography: (prefs: TypographyPrefs) => void;
  onToggleFocusMode: () => void;
  onToggleInspector: () => void;
  onOpenHistory: () => void;
  onOpenSketch: () => void;
  onUpdateNote: (id: string, patch: Partial<Note>) => void;
  onDuplicateNote: (id: string) => void;
  onTrashNote: (id: string) => void;
  onWikiLinkClick: (targetTitle: string) => void;
  onCreateNote: () => void;
  onNotify: (msg: string) => void;
}

interface SlashCommand {
  id: string;
  label: string;
  description: string;
  snippet: string;
  selectRange?: [number, number];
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
    id: 'toggle',
    label: 'Bloque desplegable',
    description: 'Acordeón colapsable (:::)',
    snippet: '::: Título desplegable\nContenido oculto aquí\n:::',
    selectRange: [4, 22],
    icon: <ChevronRight className="w-4 h-4" />,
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

const FONT_FAMILY_CSS: Record<TypographyPrefs['font'], string> = {
  sans: '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif',
  serif: '"Newsreader", Georgia, "Times New Roman", serif',
  mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace',
};

const FONT_SIZE_CSS: Record<TypographyPrefs['size'], string> = {
  sm: '15px',
  md: '16.5px',
  lg: '18px',
};

const MEASURE_CLASS: Record<TypographyPrefs['measure'], string> = {
  narrow: 'max-w-[660px]',
  standard: 'max-w-[780px]',
  wide: 'max-w-[980px]',
};

export const NoteEditor: React.FC<NoteEditorProps> = ({
  note,
  allNotes,
  notebooks,
  theme,
  editorMode,
  typography,
  focusMode,
  inspectorOpen,
  vaultActive,
  vaultSyncing,
  onChangeEditorMode,
  onChangeTypography,
  onToggleFocusMode,
  onToggleInspector,
  onOpenHistory,
  onOpenSketch,
  onUpdateNote,
  onDuplicateNote,
  onTrashNote,
  onWikiLinkClick,
  onCreateNote,
  onNotify,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [addingTag, setAddingTag] = useState(false);
  const [tagDraft, setTagDraft] = useState('');
  const [showStyleMenu, setShowStyleMenu] = useState(false);
  const [showTypoMenu, setShowTypoMenu] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showIconPicker, setShowIconPicker] = useState(false);

  // Floating Selection Bubble Menu
  const [bubbleVisible, setBubbleVisible] = useState(false);
  const [bubbleCoords, setBubbleCoords] = useState({ top: 100, left: 200 });

  // Inline Find & Replace (Ctrl+F)
  const [findOpen, setFindOpen] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [replaceText, setReplaceText] = useState('');
  const [showReplace, setShowReplace] = useState(false);
  const [activeMatchIdx, setActiveMatchIdx] = useState(0);

  // Slash & WikiLink Autocomplete state
  const [slashOpen, setSlashOpen] = useState(false);
  const [slashQuery, setSlashQuery] = useState('');
  const [slashIndex, setSlashIndex] = useState(0);
  const [menuCoords, setMenuCoords] = useState<{ top: number; left: number }>({
    top: 180,
    left: 300,
  });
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

  // Reset transient menus on note switch
  useEffect(() => {
    setSlashOpen(false);
    setWikiOpen(false);
    setBubbleVisible(false);
    setShowStyleMenu(false);
    setShowTypoMenu(false);
    setShowMoreMenu(false);
    setShowIconPicker(false);
    setAddingTag(false);
    setTagDraft('');
    slashRangeRef.current = null;
    wikiRangeRef.current = null;
  }, [note?.id]);

  // Ctrl+F shortcut to open inline Find & Replace
  useEffect(() => {
    if (!note) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setFindOpen(true);
        if (editorMode === 'read') {
          onChangeEditorMode('split');
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [note, editorMode, onChangeEditorMode]);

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

  // Global keyboard navigation when slash/wiki menu is open
  useEffect(() => {
    if (!slashOpen && !wikiOpen) return;
    const handleGlobalKey = (e: KeyboardEvent) => {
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

  // Find matches inside note.content
  const findMatches = useMemo(() => {
    if (!note || !findQuery) return [];
    const indices: number[] = [];
    const hay = note.content.toLowerCase();
    const needle = findQuery.toLowerCase();
    let idx = hay.indexOf(needle);
    while (idx !== -1) {
      indices.push(idx);
      idx = hay.indexOf(needle, idx + needle.length);
    }
    return indices;
  }, [note, findQuery]);

  useEffect(() => {
    setActiveMatchIdx(0);
  }, [findQuery, note?.id]);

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

  const isLocked = Boolean(note.locked);
  const effectiveMode: EditorMode = isLocked ? 'read' : editorMode;

  const updateContent = (newContent: string) => {
    if (isLocked) return;
    onUpdateNote(note.id, { content: newContent });
  };

  const focusMatchAt = (matchIdx: number) => {
    const pos = findMatches[matchIdx];
    const ta = textareaRef.current;
    if (pos === undefined || !ta) return;
    ta.focus();
    ta.setSelectionRange(pos, pos + findQuery.length);
  };

  const handleFindNext = () => {
    if (findMatches.length === 0) return;
    const next = (activeMatchIdx + 1) % findMatches.length;
    setActiveMatchIdx(next);
    focusMatchAt(next);
  };

  const handleFindPrev = () => {
    if (findMatches.length === 0) return;
    const prev = (activeMatchIdx - 1 + findMatches.length) % findMatches.length;
    setActiveMatchIdx(prev);
    focusMatchAt(prev);
  };

  const handleReplaceOne = () => {
    if (isLocked || findMatches.length === 0) return;
    const pos = findMatches[activeMatchIdx] ?? findMatches[0];
    const next =
      note.content.slice(0, pos) +
      replaceText +
      note.content.slice(pos + findQuery.length);
    updateContent(next);
    onNotify('Coincidencia reemplazada');
  };

  const handleReplaceAll = () => {
    if (isLocked || !findQuery || findMatches.length === 0) return;
    const escaped = findQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const next = note.content.replace(new RegExp(escaped, 'gi'), replaceText);
    updateContent(next);
    onNotify(`${findMatches.length} coincidencias reemplazadas`);
  };

  const computeViewportMenuCoords = (beforeCursor: string) => {
    const ta = textareaRef.current;
    if (!ta) return { top: 180, left: 300 };
    const rect = ta.getBoundingClientRect();
    const lineIndex = beforeCursor.split('\n').length - 1;
    const rawTop = rect.top + (lineIndex + 1) * 26 + 8;
    const menuH = 320;
    const menuW = 288;
    const top = Math.max(64, Math.min(rawTop, window.innerHeight - menuH - 20));
    const left = Math.max(16, Math.min(rect.left, window.innerWidth - menuW - 16));
    return { top, left };
  };

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    const pos = e.target.selectionStart ?? val.length;
    updateContent(val);
    setBubbleVisible(false);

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
      const slashToken = slashMatch[2];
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

  const handleSelectionCheck = (e: React.MouseEvent<HTMLTextAreaElement>) => {
    const ta = textareaRef.current;
    if (!ta || isLocked) return;
    if (ta.selectionEnd > ta.selectionStart) {
      setBubbleCoords({
        top: e.clientY - 50,
        left: e.clientX - 125,
      });
      setBubbleVisible(true);
    } else {
      setBubbleVisible(false);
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
    if (isLocked) return;
    setBubbleVisible(false);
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

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
      e.preventDefault();
      wrapSelection('**', '**', 'texto en negrita');
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'i') {
      e.preventDefault();
      wrapSelection('*', '*', 'texto en cursiva');
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'h') {
      e.preventDefault();
      wrapSelection('==', '==', 'resaltado');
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
    onNotify('Markdown (.md) descargado');
  };

  const handleCopyMarkdown = () => {
    const md = `# ${note.title}\n${note.subtitle ? `> ${note.subtitle}\n` : ''}\n${note.content}`;
    navigator.clipboard?.writeText(md);
    onNotify('Markdown copiado al portapapeles');
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60)
      .toString()
      .padStart(2, '0');
    const s = (sec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const closeAllMenus = () => {
    setShowStyleMenu(false);
    setShowTypoMenu(false);
    setShowMoreMenu(false);
    setShowIconPicker(false);
  };

  return (
    <main
      className="flex-1 min-w-0 min-h-0 flex flex-col bg-[var(--bg-surface)] canvas-surface relative"
      style={
        {
          '--editor-font-family': FONT_FAMILY_CSS[typography.font],
          '--editor-font-size': FONT_SIZE_CSS[typography.size],
        } as React.CSSProperties
      }
    >
      {/* Top Editorial Action Bar (Outline / Craft minimal density) */}
      <div className="min-h-12 px-4 py-1.5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2 shrink-0 bg-[var(--bg-surface)]/85 surface-glass z-20 no-print">
        {/* Left: Notebook Breadcrumb & Style */}
        <div className="flex items-center gap-1.5 min-w-0 shrink">
          <select
            value={note.notebookId}
            onChange={(e) => onUpdateNote(note.id, { notebookId: e.target.value })}
            aria-label="Cuaderno"
            className="h-7 px-2 rounded-lg bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)] cursor-pointer max-w-[140px] 2xl:max-w-[180px] truncate"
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
              onClick={() => {
                const next = !showStyleMenu;
                closeAllMenus();
                setShowStyleMenu(next);
              }}
              title="Portada y tinta"
              className={`h-7 px-2 rounded-lg flex items-center gap-1.5 text-[12px] font-medium border transition-colors cursor-pointer ${
                showStyleMenu
                  ? 'bg-[var(--accent-soft)] border-[var(--accent)]/40 text-[var(--accent)]'
                  : 'bg-transparent border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Palette className="w-3.5 h-3.5 shrink-0" />
              <span className={inspectorOpen ? 'hidden 2xl:inline' : 'hidden xl:inline'}>
                Estilo
              </span>
            </button>

            {showStyleMenu && (
              <div className="absolute left-0 top-9 w-72 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] shadow-[var(--shadow-float)] p-3.5 z-50 space-y-3.5 animate-pop-in">
                <div>
                  <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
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
                    <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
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

          {isLocked && (
            <button
              type="button"
              onClick={() => {
                onUpdateNote(note.id, { locked: false });
                onNotify('Nota desbloqueada para edición');
              }}
              className="h-7 px-2 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] text-[11.5px] font-semibold flex items-center gap-1 cursor-pointer shrink-0"
              title="Clic para desbloquear edición"
            >
              <Lock className="w-3 h-3" />
              <span className="hidden md:inline">Solo lectura</span>
            </button>
          )}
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
              disabled={isLocked && m.id !== 'read'}
              onClick={() => onChangeEditorMode(m.id)}
              title={m.label}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[12px] font-medium transition-all cursor-pointer disabled:opacity-35 ${
                effectiveMode === m.id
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

        {/* Right: Curated Essential Actions + ••• Overflow */}
        <div className="flex items-center gap-1 shrink-0">
          {/* Focus Pomodoro Timer Pill */}
          {showTimer ? (
            <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-[var(--accent-soft)] border border-[var(--accent)]/25 mr-0.5">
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

          {/* Typography Aa Popover */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                const next = !showTypoMenu;
                closeAllMenus();
                setShowTypoMenu(next);
              }}
              title="Tipografía y ancho de lectura (Aa)"
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                showTypoMenu
                  ? 'text-[var(--accent)] bg-[var(--accent-soft)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
              }`}
            >
              <Type className="w-4 h-4" />
            </button>
            {showTypoMenu && (
              <TypographyPopover prefs={typography} onChange={onChangeTypography} />
            )}
          </div>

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
            onClick={onToggleInspector}
            title="Panel Inspector (Índice, Conexiones e Historial)"
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              inspectorOpen
                ? 'text-[var(--accent)] bg-[var(--accent-soft)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
            }`}
          >
            <PanelRight className="w-4 h-4" />
          </button>

          {/* Clean Outline-style ••• Overflow Menu */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                const next = !showMoreMenu;
                closeAllMenus();
                setShowMoreMenu(next);
              }}
              title="Más acciones de nota"
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                showMoreMenu
                  ? 'text-[var(--accent)] bg-[var(--accent-soft)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
              }`}
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>

            {showMoreMenu && (
              <div className="absolute right-0 top-9 w-56 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] shadow-[var(--shadow-float)] p-1.5 z-50 space-y-0.5 animate-pop-in">
                {[
                  {
                    icon: <Search className="w-3.5 h-3.5" />,
                    label: 'Buscar en la nota',
                    kbd: 'Ctrl F',
                    fn: () => {
                      setFindOpen(true);
                      if (editorMode === 'read') onChangeEditorMode('split');
                    },
                  },
                  {
                    icon: <History className="w-3.5 h-3.5" />,
                    label: 'Historial de versiones',
                    fn: onOpenHistory,
                  },
                  {
                    icon: <Pin className={`w-3.5 h-3.5 ${note.pinned ? 'fill-current text-[var(--accent)]' : ''}`} />,
                    label: note.pinned ? 'Desfijar nota' : 'Fijar arriba',
                    fn: () => onUpdateNote(note.id, { pinned: !note.pinned }),
                  },
                  {
                    icon: isLocked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />,
                    label: isLocked ? 'Desbloquear edición' : 'Bloquear (Solo lectura)',
                    fn: () => {
                      onUpdateNote(note.id, { locked: !isLocked });
                      onNotify(!isLocked ? 'Nota bloqueada en solo lectura' : 'Nota desbloqueada');
                    },
                  },
                  {
                    icon: <CopyPlus className="w-3.5 h-3.5" />,
                    label: 'Duplicar nota',
                    fn: () => onDuplicateNote(note.id),
                  },
                  {
                    icon: <Copy className="w-3.5 h-3.5" />,
                    label: 'Copiar Markdown',
                    fn: handleCopyMarkdown,
                  },
                  {
                    icon: <Download className="w-3.5 h-3.5" />,
                    label: 'Exportar como .md',
                    fn: handleExportMarkdown,
                  },
                  {
                    icon: <Printer className="w-3.5 h-3.5" />,
                    label: 'Imprimir / PDF',
                    fn: () => window.print(),
                  },
                ].map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => {
                      setShowMoreMenu(false);
                      item.fn();
                    }}
                    className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[12.5px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      <span className="text-[var(--text-muted)]">{item.icon}</span>
                      <span>{item.label}</span>
                    </span>
                    {item.kbd && (
                      <kbd className="font-mono-code text-[10px] text-[var(--text-muted)]">
                        {item.kbd}
                      </kbd>
                    )}
                  </button>
                ))}

                {!note.trashed && (
                  <>
                    <div className="my-1 border-t border-[var(--border-subtle)]" />
                    <button
                      type="button"
                      onClick={() => {
                        setShowMoreMenu(false);
                        onTrashNote(note.id);
                      }}
                      className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[12.5px] font-medium text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Mover a la papelera</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Inline Find & Replace Bar (Ctrl+F) */}
      <FindReplaceBar
        open={findOpen}
        query={findQuery}
        replaceText={replaceText}
        showReplace={showReplace}
        matchCount={findMatches.length}
        activeMatchIndex={activeMatchIdx}
        onQueryChange={setFindQuery}
        onReplaceTextChange={setReplaceText}
        onToggleReplace={() => setShowReplace((v) => !v)}
        onPrev={handleFindPrev}
        onNext={handleFindNext}
        onReplaceOne={handleReplaceOne}
        onReplaceAll={handleReplaceAll}
        onClose={() => setFindOpen(false)}
      />

      {/* Right-Edge Minimalist Craft/Outline TOC Scrubber */}
      {stats && !inspectorOpen && <FloatingToc headings={stats.headings} />}

      {/* Main Scrollable Document Canvas */}
      <div
        className="flex-1 overflow-y-auto"
        onClick={() => {
          if (showStyleMenu || showTypoMenu || showMoreMenu || showIconPicker) {
            closeAllMenus();
          }
        }}
      >
        <div
          className={`mx-auto px-6 sm:px-10 pt-7 pb-24 transition-all ${
            effectiveMode === 'split'
              ? 'max-w-[1180px]'
              : MEASURE_CLASS[typography.measure]
          }`}
        >
          {/* Generative Abstract Art Cover + Overlapping Note Icon */}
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

          {/* Editorial Title Header with Custom Icon Emblem */}
          <div className="mb-6">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-2 relative">
                {/* Note Icon Emblem / Add Icon Button */}
                <div className="relative">
                  {note.icon ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowIconPicker((v) => !v);
                      }}
                      title="Cambiar emblema de nota"
                      className="w-9 h-9 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] shadow-xs flex items-center justify-center text-[19px] hover:border-[var(--accent)]/50 transition-all cursor-pointer"
                    >
                      {note.icon}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowIconPicker((v) => !v);
                      }}
                      title="Añadir emblema a la nota"
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] text-[var(--text-muted)] hover:text-[var(--accent)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer no-print"
                    >
                      <SmilePlus className="w-3.5 h-3.5" />
                      <span>Emblema</span>
                    </button>
                  )}

                  {showIconPicker && (
                    <div onClick={(e) => e.stopPropagation()}>
                      <IconPickerPopover
                        current={note.icon}
                        onSelect={(icon) => onUpdateNote(note.id, { icon })}
                        onClose={() => setShowIconPicker(false)}
                      />
                    </div>
                  )}
                </div>

                <span
                  className="inline-block w-5 h-[3px] rounded-full"
                  style={{ backgroundColor: ACCENT_META[note.accent].cssVar }}
                />
                <span className="font-mono-code text-[11px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
                  {ACCENT_META[note.accent].label} · {formatRelativeDate(note.updatedAt)}
                </span>
              </div>
            </div>

            <input
              type="text"
              readOnly={isLocked}
              value={note.title}
              onChange={(e) => onUpdateNote(note.id, { title: e.target.value })}
              placeholder="Título de la nota…"
              className="w-full bg-transparent font-serif-editorial text-[34px] sm:text-[40px] font-medium leading-[1.14] tracking-[-0.02em] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/55 focus:outline-none mb-2"
            />

            <textarea
              rows={2}
              readOnly={isLocked}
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
                  {!isLocked && (
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(tag)}
                      className="p-0.5 rounded-full hover:bg-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer no-print"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </span>
              ))}

              {!isLocked &&
                (addingTag ? (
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
                ))}
            </div>
          </div>

          {/* Subtle Formatting Bar (Write / Split) */}
          {effectiveMode !== 'read' && (
            <div className="mb-4 pb-2.5 border-b border-[var(--border-subtle)] flex items-center flex-wrap gap-1 no-print">
              {[
                { icon: <Bold className="w-3.5 h-3.5" />, label: 'Negrita (Ctrl+B)', fn: () => wrapSelection('**', '**', 'negrita') },
                { icon: <Italic className="w-3.5 h-3.5" />, label: 'Cursiva (Ctrl+I)', fn: () => wrapSelection('*', '*', 'cursiva') },
                { icon: <Highlighter className="w-3.5 h-3.5" />, label: 'Resaltar == (Ctrl+H)', fn: () => wrapSelection('==', '==', 'resaltado') },
                { icon: <Heading2 className="w-3.5 h-3.5" />, label: 'Subtítulo H2', fn: () => wrapSelection('\n## ', '', 'Sección') },
                { icon: <ChevronRight className="w-3.5 h-3.5" />, label: 'Desplegable (:::)', fn: () => wrapSelection('\n::: ', '\nContenido oculto\n:::', 'Título desplegable') },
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
                / bloques · [[ enlazar · selecciona texto para formato
              </span>
            </div>
          )}

          {/* Editor / Split / Read Area */}
          {effectiveMode === 'read' ? (
            <MarkdownRenderer
              content={note.content}
              existingTitles={existingTitles}
              onToggleTask={(lineIdx) => {
                if (!isLocked) updateContent(toggleChecklistLine(note.content, lineIdx));
              }}
              onWikiLinkClick={onWikiLinkClick}
            />
          ) : (
            <div
              className={
                effectiveMode === 'split'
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
                  onMouseUp={handleSelectionCheck}
                  onBlur={() => {
                    window.setTimeout(() => setBubbleVisible(false), 150);
                  }}
                  placeholder="Comienza a escribir en Markdown… Escribe / para insertar bloques, [[ para conectar notas, o selecciona texto para la barra flotante."
                  spellCheck
                  className="w-full min-h-[460px] bg-transparent resize-y font-mono-code text-[14.2px] leading-[1.82] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/60 focus:outline-none"
                  style={{ height: Math.max(460, note.content.split('\n').length * 27 + 90) }}
                />

                {/* Floating Selection Bubble Menu */}
                <SelectionBubbleMenu
                  visible={bubbleVisible && !slashOpen && !wikiOpen}
                  coords={bubbleCoords}
                  onAction={(before, after) => wrapSelection(before, after)}
                />

                {/* Slash Command Floating Palette (Portal) */}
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

                {/* Wiki-Link Floating Autocomplete (Portal) */}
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
              {effectiveMode === 'split' && (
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
