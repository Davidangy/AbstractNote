export type ThemeId = 'atelier' | 'obsidian' | 'blueprint';
export type ViewMode = 'studio' | 'gallery' | 'graph';
export type EditorMode = 'write' | 'split' | 'read';
export type AccentInk = 'terracotta' | 'sage' | 'cobalt' | 'ochre' | 'plum' | 'slate';
export type CoverStyle = 'none' | 'bauhaus' | 'topography' | 'constellation' | 'monolith';
export type SmartFilter = 'all' | 'pinned' | 'favorites' | 'tasks' | 'trash';

export interface Notebook {
  id: string;
  name: string;
  accent: AccentInk;
  createdAt: number;
}

export type FontFamilyPref = 'sans' | 'serif' | 'mono';
export type FontSizePref = 'sm' | 'md' | 'lg';
export type MeasurePref = 'narrow' | 'standard' | 'wide';

export interface TypographyPrefs {
  font: FontFamilyPref;
  size: FontSizePref;
  measure: MeasurePref;
}

export interface Note {
  id: string;
  title: string;
  subtitle: string;
  content: string;
  notebookId: string;
  tags: string[];
  accent: AccentInk;
  coverStyle: CoverStyle;
  coverSeed: number;
  icon?: string;
  locked?: boolean;
  pinned: boolean;
  favorite: boolean;
  trashed: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface NoteSnapshot {
  id: string;
  noteId: string;
  label: string;
  title: string;
  subtitle: string;
  content: string;
  words: number;
  createdAt: number;
  auto?: boolean;
}

export interface NoteTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  accent: AccentInk;
  coverStyle: CoverStyle;
  tags: string[];
  titleTemplate: string;
  subtitleTemplate: string;
  content: string;
  builtin?: boolean;
}

export interface HeadingItem {
  id: string;
  level: 1 | 2 | 3;
  text: string;
  line: number;
}

export interface NoteStats {
  words: number;
  chars: number;
  readingMinutes: number;
  tasksTotal: number;
  tasksDone: number;
  wikiLinks: string[];
  headings: HeadingItem[];
}

export const ACCENT_META: Record<
  AccentInk,
  { label: string; cssVar: string; hexLight: string; hexDark: string }
> = {
  terracotta: {
    label: 'Terracota',
    cssVar: 'var(--ink-terracotta)',
    hexLight: '#C84B31',
    hexDark: '#E27254',
  },
  sage: {
    label: 'Salvia',
    cssVar: 'var(--ink-sage)',
    hexLight: '#4B7A5A',
    hexDark: '#6FA881',
  },
  cobalt: {
    label: 'Cobalto',
    cssVar: 'var(--ink-cobalt)',
    hexLight: '#2F5D8C',
    hexDark: '#6298D1',
  },
  ochre: {
    label: 'Ocre',
    cssVar: 'var(--ink-ochre)',
    hexLight: '#B97E22',
    hexDark: '#DDA546',
  },
  plum: {
    label: 'Ciruela',
    cssVar: 'var(--ink-plum)',
    hexLight: '#7D4674',
    hexDark: '#B87AB0',
  },
  slate: {
    label: 'Pizarra',
    cssVar: 'var(--ink-slate)',
    hexLight: '#525866',
    hexDark: '#8C95A6',
  },
};

export const COVER_STYLE_LABELS: Record<CoverStyle, string> = {
  none: 'Sin portada',
  bauhaus: 'Bauhaus',
  topography: 'Topografía',
  constellation: 'Constelación',
  monolith: 'Monolito',
};
