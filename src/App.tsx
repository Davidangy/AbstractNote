import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Columns3,
  LayoutGrid,
  Network,
  PanelLeft,
  List,
  Sparkles,
  LayoutTemplate,
} from 'lucide-react';
import {
  AccentInk,
  CoverStyle,
  EditorMode,
  Note,
  Notebook,
  NoteSnapshot,
  NoteTemplate,
  SmartFilter,
  ThemeId,
  TypographyPrefs,
  ViewMode,
} from './types/note';
import { SEED_NOTEBOOKS, SEED_NOTES } from './data/seedNotes';
import { BUILTIN_TEMPLATES } from './data/templates';
import { Sidebar } from './components/Sidebar';
import { NoteList, SortOrder } from './components/NoteList';
import { NoteEditor } from './components/NoteEditor';
import { DocumentTabs } from './components/DocumentTabs';
import { InspectorPanel, InspectorTab } from './components/InspectorPanel';
import { GalleryView } from './components/GalleryView';
import { GraphView } from './components/GraphView';
import { CommandPalette } from './components/CommandPalette';
import { SketchPad } from './components/SketchPad';
import { TemplatesModal } from './components/TemplatesModal';
import { computeNoteStats, getTodayJournalTitle } from './utils/markdown';
import {
  checkVaultStatus,
  loadVault,
  saveVaultAsset,
  syncVault,
} from './services/vaultApi';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const STORAGE_KEYS = {
  notes: 'abstractnote.v1.notes',
  notebooks: 'abstractnote.v1.notebooks',
  templates: 'abstractnote.v1.templates',
  snapshots: 'abstractnote.v1.snapshots',
  theme: 'abstractnote.v1.theme',
  editorMode: 'abstractnote.v1.editorMode',
  typography: 'abstractnote.v1.typography',
  noteListOpen: 'abstractnote.v1.noteListOpen',
};

const COVER_ROTATION: CoverStyle[] = [
  'bauhaus',
  'topography',
  'constellation',
  'monolith',
];
const INK_ROTATION: AccentInk[] = [
  'terracotta',
  'cobalt',
  'sage',
  'ochre',
  'plum',
  'slate',
];

function loadStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export const App: React.FC = () => {
  const [notebooks, setNotebooks] = useState<Notebook[]>(() =>
    loadStorage(STORAGE_KEYS.notebooks, SEED_NOTEBOOKS)
  );
  const [notes, setNotes] = useState<Note[]>(() =>
    loadStorage(STORAGE_KEYS.notes, SEED_NOTES)
  );
  const [customTemplates, setCustomTemplates] = useState<NoteTemplate[]>(() =>
    loadStorage(STORAGE_KEYS.templates, [])
  );
  const [snapshots, setSnapshots] = useState<NoteSnapshot[]>(() =>
    loadStorage(STORAGE_KEYS.snapshots, [])
  );
  const [theme, setTheme] = useState<ThemeId>(() =>
    loadStorage<ThemeId>(STORAGE_KEYS.theme, 'atelier')
  );
  const [editorMode, setEditorMode] = useState<EditorMode>(() =>
    loadStorage<EditorMode>(STORAGE_KEYS.editorMode, 'split')
  );
  const [typography, setTypography] = useState<TypographyPrefs>(() =>
    loadStorage<TypographyPrefs>(STORAGE_KEYS.typography, {
      font: 'sans',
      size: 'md',
      measure: 'standard',
    })
  );

  const [viewMode, setViewMode] = useState<ViewMode>('studio');
  const [activeSmartFilter, setActiveSmartFilter] = useState<SmartFilter | null>('all');
  const [activeNotebookId, setActiveNotebookId] = useState<string | null>(null);
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<SortOrder>('updated');

  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(
    () => notes.find((n) => !n.trashed)?.id || null
  );
  const [openTabIds, setOpenTabIds] = useState<string[]>(() => {
    const first = notes.find((n) => !n.trashed)?.id;
    return first ? [first] : [];
  });
  const [sidebarOpen, setSidebarOpen] = useState(
    () => (typeof window !== 'undefined' ? window.innerWidth >= 1024 : true)
  );
  const [noteListOpen, setNoteListOpen] = useState<boolean>(() =>
    loadStorage<boolean>(
      STORAGE_KEYS.noteListOpen,
      typeof window !== 'undefined' ? window.innerWidth >= 900 : true
    )
  );
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('details');
  const [focusMode, setFocusMode] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [sketchOpen, setSketchOpen] = useState(false);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Local Markdown Vault sync state
  const [vaultActive, setVaultActive] = useState(false);
  const [vaultSyncing, setVaultSyncing] = useState(false);
  const vaultReadyRef = useRef(false);

  // PWA Install Prompt state
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallPwa = useCallback(async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') {
      setInstallPrompt(null);
      setToast('AbstractNote instalada en tu dispositivo');
    }
  }, [installPrompt]);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(id);
  }, [toast]);

  // Initial load from local Markdown Vault (/vault/notes/*.md) if dev server middleware is active
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const status = await checkVaultStatus();
      if (cancelled || !status.active) return;
      setVaultActive(true);
      const data = await loadVault();
      if (cancelled) return;
      if (data && data.initialized && data.notes.length > 0) {
        setNotes(data.notes);
        if (data.notebooks.length > 0) setNotebooks(data.notebooks);
        if (Array.isArray(data.templates)) setCustomTemplates(data.templates);
        if (Array.isArray(data.snapshots)) setSnapshots(data.snapshots);
        setSelectedNoteId((prev) =>
          data.notes.some((n) => n.id === prev)
            ? prev
            : data.notes.find((n) => !n.trashed)?.id || null
        );
      }
      vaultReadyRef.current = true;
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Debounced sync to local Markdown Vault disk files
  useEffect(() => {
    if (!vaultActive || !vaultReadyRef.current) return;
    setVaultSyncing(true);
    const id = window.setTimeout(async () => {
      await syncVault({
        notes,
        notebooks,
        templates: customTemplates,
        snapshots,
      });
      setVaultSyncing(false);
    }, 450);
    return () => window.clearTimeout(id);
  }, [vaultActive, notes, notebooks, customTemplates, snapshots]);

  // Sync theme & state to localStorage
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(STORAGE_KEYS.theme, JSON.stringify(theme));
  }, [theme]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.notes, JSON.stringify(notes));
  }, [notes]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.notebooks, JSON.stringify(notebooks));
  }, [notebooks]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.templates, JSON.stringify(customTemplates));
  }, [customTemplates]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.snapshots, JSON.stringify(snapshots));
  }, [snapshots]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.editorMode, JSON.stringify(editorMode));
  }, [editorMode]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.typography, JSON.stringify(typography));
  }, [typography]);

  // Keep selected note in open tabs
  useEffect(() => {
    if (!selectedNoteId) return;
    setOpenTabIds((prev) =>
      prev.includes(selectedNoteId) ? prev : [...prev, selectedNoteId].slice(-8)
    );
  }, [selectedNoteId]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.noteListOpen, JSON.stringify(noteListOpen));
  }, [noteListOpen]);

  const allTemplates = useMemo(
    () => [...customTemplates, ...BUILTIN_TEMPLATES],
    [customTemplates]
  );

  // Create Note helper
  const createNote = useCallback(
    (overrides?: Partial<Note>) => {
      const targetNbId =
        overrides?.notebookId || activeNotebookId || notebooks[0]?.id || 'nb-atelier';
      const targetNb = notebooks.find((n) => n.id === targetNbId);
      const id = `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const seed = Math.floor(Math.random() * 9000) + 100;
      const newNote: Note = {
        id,
        title: '',
        subtitle: '',
        content: '',
        notebookId: targetNbId,
        tags: activeTag ? [activeTag] : [],
        accent:
          overrides?.accent ||
          targetNb?.accent ||
          INK_ROTATION[notes.length % INK_ROTATION.length],
        coverStyle:
          overrides?.coverStyle ||
          COVER_ROTATION[notes.length % COVER_ROTATION.length],
        coverSeed: seed,
        pinned: false,
        favorite: false,
        trashed: false,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        ...overrides,
      };
      setNotes((prev) => [newNote, ...prev]);
      setSelectedNoteId(id);
      if (activeSmartFilter === 'trash') {
        setActiveSmartFilter('all');
      }
      setViewMode('studio');
      if (editorMode === 'read') {
        setEditorMode('split');
      }
      return newNote;
    },
    [activeNotebookId, activeSmartFilter, activeTag, editorMode, notebooks, notes.length]
  );

  // Open or create Daily Journal Note
  const handleOpenDailyNote = useCallback(() => {
    const title = getTodayJournalTitle();
    const existing = notes.find(
      (n) => !n.trashed && n.title.toLowerCase() === title.toLowerCase()
    );
    if (existing) {
      setSelectedNoteId(existing.id);
      setViewMode('studio');
      showToast('Diario de hoy abierto');
      return;
    }
    const journalNb =
      notebooks.find((nb) => nb.name.toLowerCase().includes('diario')) || notebooks[0];
    createNote({
      title,
      subtitle: 'Intención, enfoque y notas breves del día.',
      notebookId: journalNb?.id || notebooks[0]?.id,
      accent: 'sage',
      coverStyle: 'topography',
      tags: ['diario', 'enfoque'],
      content: `> [!idea] Intención del día\n> ¿Qué haría que hoy valga la pena recordar?\n\n## Prioridades clave\n\n- [ ] Definir el foco principal de la mañana\n- [ ] Avanzar un bloque profundo sin distracciones\n- [ ] Cerrar el día con una breve reflexión\n\n## Notas sueltas\n\n- \n`,
    });
    showToast('Nota de hoy creada');
  }, [createNote, notebooks, notes, showToast]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      } else if (e.altKey && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        createNote();
      } else if (
        (e.ctrlKey || e.metaKey) &&
        e.shiftKey &&
        e.key.toLowerCase() === 'f'
      ) {
        e.preventDefault();
        setFocusMode((v) => !v);
      } else if (
        (e.ctrlKey || e.metaKey) &&
        e.shiftKey &&
        e.key.toLowerCase() === 'l'
      ) {
        e.preventDefault();
        setNoteListOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [createNote]);

  // Counts for Sidebar
  const counts = useMemo(() => {
    const active = notes.filter((n) => !n.trashed);
    const byNotebook: Record<string, number> = {};
    const byTag: Record<string, number> = {};
    let tasks = 0;

    active.forEach((n) => {
      byNotebook[n.notebookId] = (byNotebook[n.notebookId] || 0) + 1;
      n.tags.forEach((t) => {
        byTag[t] = (byTag[t] || 0) + 1;
      });
      const st = computeNoteStats(n.content);
      if (st.tasksTotal > st.tasksDone) {
        tasks += 1;
      }
    });

    return {
      all: active.length,
      pinned: active.filter((n) => n.pinned).length,
      favorites: active.filter((n) => n.favorite).length,
      tasks,
      trash: notes.filter((n) => n.trashed).length,
      byNotebook,
      byTag,
    };
  }, [notes]);

  // Filtered & sorted notes
  const filteredNotes = useMemo(() => {
    const isTrash = activeSmartFilter === 'trash' && !activeNotebookId && !activeTag;
    let list = notes.filter((n) => (isTrash ? n.trashed : !n.trashed));

    if (!isTrash) {
      if (activeNotebookId) {
        list = list.filter((n) => n.notebookId === activeNotebookId);
      } else if (activeTag) {
        list = list.filter((n) => n.tags.includes(activeTag));
      } else if (activeSmartFilter === 'pinned') {
        list = list.filter((n) => n.pinned);
      } else if (activeSmartFilter === 'favorites') {
        list = list.filter((n) => n.favorite);
      } else if (activeSmartFilter === 'tasks') {
        list = list.filter((n) => {
          const st = computeNoteStats(n.content);
          return st.tasksTotal > st.tasksDone;
        });
      }
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (n) =>
          n.title.toLowerCase().includes(q) ||
          n.subtitle.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q) ||
          n.tags.some((t) => t.toLowerCase().includes(q))
      );
    }

    return [...list].sort((a, b) => {
      if (!isTrash && a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      if (sortOrder === 'title') {
        return (a.title || 'Sin título').localeCompare(b.title || 'Sin título', 'es');
      }
      if (sortOrder === 'created') return b.createdAt - a.createdAt;
      return b.updatedAt - a.updatedAt;
    });
  }, [
    notes,
    activeSmartFilter,
    activeNotebookId,
    activeTag,
    searchQuery,
    sortOrder,
  ]);

  const currentCollectionTitle = useMemo(() => {
    if (activeNotebookId) {
      return notebooks.find((nb) => nb.id === activeNotebookId)?.name || 'Cuaderno';
    }
    if (activeTag) return `#${activeTag}`;
    const map: Record<SmartFilter, string> = {
      all: 'Todas las notas',
      pinned: 'Fijadas',
      favorites: 'Favoritas',
      tasks: 'Con tareas pendientes',
      trash: 'Papelera',
    };
    return map[activeSmartFilter || 'all'];
  }, [activeNotebookId, activeSmartFilter, activeTag, notebooks]);

  const selectedNote = useMemo(
    () => notes.find((n) => n.id === selectedNoteId) || null,
    [notes, selectedNoteId]
  );

  // Automatic quiet snapshot when content diverges meaningfully
  const maybeAutoSnapshot = useCallback((prevNote: Note, nextContent: string) => {
    setSnapshots((prevSnaps) => {
      const latestForNote = prevSnaps
        .filter((s) => s.noteId === prevNote.id)
        .sort((a, b) => b.createdAt - a.createdAt)[0];
      const elapsed = latestForNote ? Date.now() - latestForNote.createdAt : Infinity;
      const charDelta = Math.abs(
        nextContent.length - (latestForNote ? latestForNote.content.length : prevNote.content.length)
      );
      if (elapsed > 3 * 60 * 1000 && charDelta > 140) {
        const snap: NoteSnapshot = {
          id: `snap-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          noteId: prevNote.id,
          label: 'Respaldo automático',
          title: prevNote.title,
          subtitle: prevNote.subtitle,
          content: prevNote.content,
          words: computeNoteStats(prevNote.content).words,
          createdAt: Date.now(),
          auto: true,
        };
        return [snap, ...prevSnaps].slice(0, 120);
      }
      return prevSnaps;
    });
  }, []);

  // Handlers
  const handleUpdateNote = useCallback(
    (id: string, patch: Partial<Note>) => {
      setNotes((prev) =>
        prev.map((n) => {
          if (n.id !== id) return n;
          if (typeof patch.content === 'string') {
            maybeAutoSnapshot(n, patch.content);
          }
          return { ...n, ...patch, updatedAt: Date.now() };
        })
      );
    },
    [maybeAutoSnapshot]
  );

  const handleCreateSnapshot = useCallback(
    (label: string) => {
      if (!selectedNote) return;
      const snap: NoteSnapshot = {
        id: `snap-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        noteId: selectedNote.id,
        label,
        title: selectedNote.title,
        subtitle: selectedNote.subtitle,
        content: selectedNote.content,
        words: computeNoteStats(selectedNote.content).words,
        createdAt: Date.now(),
      };
      setSnapshots((prev) => [snap, ...prev].slice(0, 120));
      showToast(`Versión «${label}» guardada`);
    },
    [selectedNote, showToast]
  );

  const handleRestoreSnapshot = useCallback(
    (snapshot: NoteSnapshot) => {
      const current = notes.find((n) => n.id === snapshot.noteId);
      if (!current) return;
      // Save safety snapshot of current state before restoring
      const safety: NoteSnapshot = {
        id: `snap-${Date.now()}-pre`,
        noteId: current.id,
        label: 'Antes de restaurar',
        title: current.title,
        subtitle: current.subtitle,
        content: current.content,
        words: computeNoteStats(current.content).words,
        createdAt: Date.now(),
        auto: true,
      };
      setSnapshots((prev) => [safety, ...prev]);
      handleUpdateNote(current.id, {
        title: snapshot.title,
        subtitle: snapshot.subtitle,
        content: snapshot.content,
      });
      showToast(`Restaurada versión «${snapshot.label}»`);
    },
    [handleUpdateNote, notes, showToast]
  );

  const handleDeleteSnapshot = useCallback((snapshotId: string) => {
    setSnapshots((prev) => prev.filter((s) => s.id !== snapshotId));
  }, []);

  const handleInsertSketch = useCallback(
    async (dataUrl: string, caption: string) => {
      if (!selectedNote) return;
      const assetUrl = await saveVaultAsset(dataUrl, caption);
      const mdBlock = `\n\n![${caption}](${assetUrl})\n`;
      handleUpdateNote(selectedNote.id, {
        content: (selectedNote.content || '').trimEnd() + mdBlock,
      });
      showToast('Boceto insertado en la nota');
    },
    [handleUpdateNote, selectedNote, showToast]
  );

  const handleUseTemplate = useCallback(
    (tpl: NoteTemplate) => {
      const todayShort = new Intl.DateTimeFormat('es-ES', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }).format(new Date());
      createNote({
        title: tpl.titleTemplate.replace('{{fecha}}', todayShort),
        subtitle: tpl.subtitleTemplate.replace('{{fecha}}', todayShort),
        content: tpl.content.replace(/\{\{fecha\}\}/g, todayShort),
        accent: tpl.accent,
        coverStyle: tpl.coverStyle,
        tags: [...tpl.tags],
      });
      showToast(`Creada desde plantilla «${tpl.name}»`);
    },
    [createNote, showToast]
  );

  const handleSaveCurrentAsTemplate = useCallback(
    (name: string, description: string, category: string) => {
      if (!selectedNote) return;
      const newTpl: NoteTemplate = {
        id: `tpl-custom-${Date.now()}`,
        name,
        description,
        category,
        accent: selectedNote.accent,
        coverStyle: selectedNote.coverStyle,
        tags: [...selectedNote.tags],
        titleTemplate: selectedNote.title || name,
        subtitleTemplate: selectedNote.subtitle || '',
        content: selectedNote.content,
        builtin: false,
      };
      setCustomTemplates((prev) => [newTpl, ...prev]);
      showToast(`Plantilla «${name}» guardada`);
    },
    [selectedNote, showToast]
  );

  const handleDeleteTemplate = useCallback(
    (id: string) => {
      setCustomTemplates((prev) => prev.filter((t) => t.id !== id));
      showToast('Plantilla eliminada');
    },
    [showToast]
  );

  const handleDuplicateNote = useCallback(
    (id: string) => {
      const src = notes.find((n) => n.id === id);
      if (!src) return;
      createNote({
        title: src.title ? `${src.title} (copia)` : 'Copia sin título',
        subtitle: src.subtitle,
        content: src.content,
        notebookId: src.notebookId,
        tags: [...src.tags],
        accent: src.accent,
        coverStyle: src.coverStyle,
        icon: src.icon,
      });
      showToast('Nota duplicada');
    },
    [createNote, notes, showToast]
  );

  const handleCloseTab = useCallback(
    (tabId: string) => {
      setOpenTabIds((prev) => {
        const next = prev.filter((id) => id !== tabId);
        if (selectedNoteId === tabId) {
          setSelectedNoteId(next[next.length - 1] || null);
        }
        return next;
      });
    },
    [selectedNoteId]
  );

  const handleTrashNote = useCallback(
    (id: string) => {
      setNotes((prev) =>
        prev.map((n) => (n.id === id ? { ...n, trashed: true, pinned: false } : n))
      );
      if (selectedNoteId === id) {
        const next = filteredNotes.find((n) => n.id !== id);
        setSelectedNoteId(next?.id || null);
      }
      showToast('Nota movida a la papelera');
    },
    [filteredNotes, selectedNoteId, showToast]
  );

  const handleRestoreNote = useCallback(
    (id: string) => {
      setNotes((prev) =>
        prev.map((n) => (n.id === id ? { ...n, trashed: false, updatedAt: Date.now() } : n))
      );
      showToast('Nota restaurada');
    },
    [showToast]
  );

  const handleDeleteForever = useCallback(
    (id: string) => {
      setNotes((prev) => prev.filter((n) => n.id !== id));
      setSnapshots((prev) => prev.filter((s) => s.noteId !== id));
      if (selectedNoteId === id) setSelectedNoteId(null);
      showToast('Nota eliminada permanentemente');
    },
    [selectedNoteId, showToast]
  );

  const handleEmptyTrash = useCallback(() => {
    setNotes((prev) => prev.filter((n) => !n.trashed));
    setSelectedNoteId(null);
    showToast('Papelera vaciada');
  }, [showToast]);

  const handleWikiLinkClick = useCallback(
    (targetTitle: string) => {
      const existing = notes.find(
        (n) => !n.trashed && n.title.trim().toLowerCase() === targetTitle.trim().toLowerCase()
      );
      if (existing) {
        setSelectedNoteId(existing.id);
        setViewMode('studio');
        return;
      }
      createNote({
        title: targetTitle.trim(),
        subtitle: 'Nota creada desde un enlace bidireccional.',
        content: `Esta nota nació al enlazarla desde otra página del estudio.\n\n## Ideas iniciales\n\n- `,
      });
      showToast(`Nota «${targetTitle}» creada y enlazada`);
    },
    [createNote, notes, showToast]
  );

  const handleCreateNotebook = useCallback(
    (name: string, accent: AccentInk) => {
      const nb: Notebook = {
        id: `nb-${Date.now()}`,
        name,
        accent,
        createdAt: Date.now(),
      };
      setNotebooks((prev) => [...prev, nb]);
      setActiveNotebookId(nb.id);
      setActiveSmartFilter(null);
      setActiveTag(null);
      showToast(`Cuaderno «${name}» creado`);
    },
    [showToast]
  );

  const handleDeleteNotebook = useCallback(
    (id: string) => {
      if (notebooks.length <= 1) return;
      const fallbackId = notebooks.find((n) => n.id !== id)?.id;
      if (!fallbackId) return;
      setNotes((prev) =>
        prev.map((n) => (n.notebookId === id ? { ...n, notebookId: fallbackId } : n))
      );
      setNotebooks((prev) => prev.filter((nb) => nb.id !== id));
      if (activeNotebookId === id) {
        setActiveNotebookId(null);
        setActiveSmartFilter('all');
      }
      showToast('Cuaderno eliminado (notas reubicadas)');
    },
    [activeNotebookId, notebooks, showToast]
  );

  const handleExportWorkspace = useCallback(() => {
    const payload = {
      app: 'AbstractNote',
      exportedAt: new Date().toISOString(),
      notebooks,
      notes,
      templates: customTemplates,
      snapshots,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `abstractnote-respaldo-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Respaldo JSON descargado');
  }, [notebooks, notes, customTemplates, snapshots, showToast]);

  const handleImportWorkspace = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          if (Array.isArray(parsed.notes) && Array.isArray(parsed.notebooks)) {
            setNotebooks(parsed.notebooks);
            setNotes(parsed.notes);
            if (Array.isArray(parsed.templates)) setCustomTemplates(parsed.templates);
            if (Array.isArray(parsed.snapshots)) setSnapshots(parsed.snapshots);
            setSelectedNoteId(parsed.notes.find((n: Note) => !n.trashed)?.id || null);
            showToast(`Importadas ${parsed.notes.length} notas`);
          } else {
            showToast('Archivo JSON no válido para AbstractNote');
          }
        } catch {
          showToast('No se pudo leer el archivo JSON');
        }
      };
      reader.readAsText(file);
    },
    [showToast]
  );

  const isTrashView = activeSmartFilter === 'trash' && !activeNotebookId && !activeTag;

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[var(--bg-app)] text-[var(--text-primary)]">
      {/* Subtle Tactile Paper Grain Overlay */}
      <div className="paper-grain" aria-hidden="true" />

      {/* Top Minimal Workspace Switcher Ribbon */}
      {!focusMode && (
        <header className="h-11 px-3.5 border-b border-[var(--border-subtle)] bg-[var(--bg-sidebar)] flex items-center justify-between gap-3 shrink-0 z-30 no-print">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              title={sidebarOpen ? 'Ocultar barra lateral' : 'Mostrar barra lateral'}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                sidebarOpen
                  ? 'text-[var(--accent)] bg-[var(--accent-soft)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
              }`}
            >
              <PanelLeft className="w-4 h-4" />
            </button>

            {viewMode === 'studio' && (
              <button
                type="button"
                onClick={() => setNoteListOpen((v) => !v)}
                title={
                  noteListOpen
                    ? 'Ocultar lista de notas (Ctrl+Shift+L)'
                    : 'Mostrar lista de notas (Ctrl+Shift+L)'
                }
                className={`flex items-center gap-1.5 h-7 px-2 rounded-lg text-[12px] font-medium transition-colors cursor-pointer ${
                  noteListOpen
                    ? 'text-[var(--accent)] bg-[var(--accent-soft)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Lista</span>
              </button>
            )}

            <span className="text-[12px] font-medium text-[var(--text-muted)] hidden md:inline ml-1 truncate max-w-[160px]">
              {currentCollectionTitle}
            </span>
          </div>

          {/* Center 3-Workspace Switcher */}
          <nav
            aria-label="Modos de vista"
            className="flex items-center p-0.5 rounded-xl bg-[var(--bg-app)]/80 border border-[var(--border-subtle)]"
          >
            {(
              [
                { id: 'studio', label: 'Estudio', icon: <Columns3 className="w-3.5 h-3.5" /> },
                { id: 'gallery', label: 'Galería', icon: <LayoutGrid className="w-3.5 h-3.5" /> },
                { id: 'graph', label: 'Constelación', icon: <Network className="w-3.5 h-3.5" /> },
              ] as { id: ViewMode; label: string; icon: React.ReactNode }[]
            ).map((v) => {
              const active = viewMode === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setViewMode(v.id)}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-[12px] font-semibold transition-all cursor-pointer ${
                    active
                      ? 'bg-[var(--bg-surface)] text-[var(--accent)] shadow-xs'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {v.icon}
                  <span>{v.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2 text-[11.5px] text-[var(--text-muted)]">
            <button
              type="button"
              onClick={() => setTemplatesOpen(true)}
              title="Biblioteca de plantillas"
              className="hidden sm:inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 hover:bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--accent)] text-[11.5px] font-medium transition-colors cursor-pointer"
            >
              <LayoutTemplate className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Plantillas</span>
            </button>
            <span className="hidden md:inline-flex items-center gap-1 font-mono-code">
              <Sparkles className="w-3 h-3 text-[var(--accent)]" />
              {counts.all} notas
            </span>
          </div>
        </header>
      )}

      {/* Workspace Body */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {!focusMode && sidebarOpen && (
          <Sidebar
            notebooks={notebooks}
            counts={counts}
            activeSmartFilter={activeSmartFilter}
            activeNotebookId={activeNotebookId}
            activeTag={activeTag}
            theme={theme}
            vaultActive={vaultActive}
            canInstallPwa={Boolean(installPrompt)}
            onInstallPwa={handleInstallPwa}
            onSelectSmartFilter={(f) => {
              setActiveSmartFilter(f);
              setActiveNotebookId(null);
              setActiveTag(null);
            }}
            onSelectNotebook={(nbId) => {
              setActiveNotebookId(nbId);
              setActiveSmartFilter(null);
              setActiveTag(null);
            }}
            onSelectTag={(tag) => {
              setActiveTag((prev) => (prev === tag ? null : tag));
              setActiveNotebookId(null);
              setActiveSmartFilter('all');
            }}
            onCreateNote={() => createNote()}
            onOpenDailyNote={handleOpenDailyNote}
            onOpenTemplates={() => setTemplatesOpen(true)}
            onCreateNotebook={handleCreateNotebook}
            onDeleteNotebook={handleDeleteNotebook}
            onChangeTheme={setTheme}
            onOpenCommandPalette={() => setPaletteOpen(true)}
            onExportWorkspace={handleExportWorkspace}
            onImportWorkspace={handleImportWorkspace}
          />
        )}

        {viewMode === 'studio' && (
          <>
            {!focusMode && noteListOpen && (
              <NoteList
                title={currentCollectionTitle}
                notes={filteredNotes}
                notebooks={notebooks}
                selectedNoteId={selectedNoteId}
                searchQuery={searchQuery}
                sortOrder={sortOrder}
                isTrashView={isTrashView}
                onSearchChange={setSearchQuery}
                onSortChange={setSortOrder}
                onSelectNote={(id) => setSelectedNoteId(id)}
                onCreateNote={() => createNote()}
                onRestoreNote={handleRestoreNote}
                onDeleteForever={handleDeleteForever}
                onEmptyTrash={handleEmptyTrash}
                onCollapse={() => setNoteListOpen(false)}
              />
            )}

            <div className="flex-1 min-w-0 h-full flex flex-col overflow-hidden">
              {!focusMode && (
                <DocumentTabs
                  openTabIds={openTabIds}
                  notes={notes}
                  activeNoteId={selectedNoteId}
                  onSelectTab={(id) => setSelectedNoteId(id)}
                  onCloseTab={handleCloseTab}
                  onNewTab={() => createNote()}
                />
              )}

              <NoteEditor
                note={selectedNote}
                allNotes={notes}
                notebooks={notebooks}
                theme={theme}
                editorMode={editorMode}
                typography={typography}
                focusMode={focusMode}
                inspectorOpen={inspectorOpen}
                vaultActive={vaultActive}
                vaultSyncing={vaultSyncing}
                onChangeEditorMode={setEditorMode}
                onChangeTypography={setTypography}
                onToggleFocusMode={() => setFocusMode((v) => !v)}
                onToggleInspector={() => {
                  setInspectorTab('details');
                  setInspectorOpen((v) => !v);
                }}
                onOpenHistory={() => {
                  setInspectorTab('history');
                  setInspectorOpen(true);
                }}
                onOpenSketch={() => setSketchOpen(true)}
                onUpdateNote={handleUpdateNote}
                onDuplicateNote={handleDuplicateNote}
                onTrashNote={handleTrashNote}
                onWikiLinkClick={handleWikiLinkClick}
                onCreateNote={() => createNote()}
                onNotify={showToast}
              />
            </div>

            {!focusMode && inspectorOpen && (
              <InspectorPanel
                note={selectedNote}
                allNotes={notes}
                snapshots={snapshots}
                activeTab={inspectorTab}
                onChangeTab={setInspectorTab}
                onSelectNote={(id) => setSelectedNoteId(id)}
                onWikiLinkClick={handleWikiLinkClick}
                onCreateSnapshot={handleCreateSnapshot}
                onRestoreSnapshot={handleRestoreSnapshot}
                onDeleteSnapshot={handleDeleteSnapshot}
                onClose={() => setInspectorOpen(false)}
              />
            )}
          </>
        )}

        {viewMode === 'gallery' && (
          <GalleryView
            title={currentCollectionTitle}
            notes={filteredNotes}
            notebooks={notebooks}
            theme={theme}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onOpenNote={(id) => {
              setSelectedNoteId(id);
              setViewMode('studio');
            }}
            onTogglePin={(id) => {
              const target = notes.find((n) => n.id === id);
              if (target) handleUpdateNote(id, { pinned: !target.pinned });
            }}
            onToggleFavorite={(id) => {
              const target = notes.find((n) => n.id === id);
              if (target) handleUpdateNote(id, { favorite: !target.favorite });
            }}
            onCreateNote={() => createNote()}
          />
        )}

        {viewMode === 'graph' && (
          <GraphView
            notes={notes}
            notebooks={notebooks}
            selectedNoteId={selectedNoteId}
            onOpenNote={(id) => {
              setSelectedNoteId(id);
              setViewMode('studio');
            }}
          />
        )}
      </div>

      {/* Embedded SketchPad Studio */}
      <SketchPad
        open={sketchOpen}
        theme={theme}
        onClose={() => setSketchOpen(false)}
        onInsert={handleInsertSketch}
      />

      {/* Reusable Templates Modal */}
      <TemplatesModal
        open={templatesOpen}
        templates={allTemplates}
        currentNote={selectedNote}
        theme={theme}
        onClose={() => setTemplatesOpen(false)}
        onUseTemplate={handleUseTemplate}
        onSaveCurrentAsTemplate={handleSaveCurrentAsTemplate}
        onDeleteTemplate={handleDeleteTemplate}
      />

      {/* Global Command Palette (Ctrl+K) */}
      <CommandPalette
        open={paletteOpen}
        notes={notes}
        onClose={() => setPaletteOpen(false)}
        onSelectNote={(id) => {
          setSelectedNoteId(id);
          setViewMode('studio');
        }}
        onCreateNote={() => createNote()}
        onOpenDailyNote={handleOpenDailyNote}
        onOpenTemplates={() => setTemplatesOpen(true)}
        onOpenSketch={() => setSketchOpen(true)}
        onSaveSnapshot={() => {
          handleCreateSnapshot('Versión rápida');
          setInspectorTab('history');
          setInspectorOpen(true);
        }}
        onToggleNoteList={() => setNoteListOpen((v) => !v)}
        onChangeView={(v) => {
          setFocusMode(false);
          setViewMode(v);
        }}
        onChangeTheme={setTheme}
        onToggleFocusMode={() => setFocusMode((v) => !v)}
        onExportWorkspace={handleExportWorkspace}
      />

      {/* Toast Feedback Notification */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-[var(--text-primary)] text-[var(--bg-surface)] text-[12.5px] font-medium shadow-[var(--shadow-float)] animate-pop-in no-print">
          {toast}
        </div>
      )}
    </div>
  );
};

export default App;
