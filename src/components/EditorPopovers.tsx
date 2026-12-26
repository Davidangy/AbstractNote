import React from 'react';
import { createPortal } from 'react-dom';
import {
  Bold,
  Italic,
  Strikethrough,
  Highlighter,
  Code2,
  Link2,
  Quote,
  Search,
  Replace,
  ChevronUp,
  ChevronDown,
  X,
} from 'lucide-react';
import {
  FontFamilyPref,
  FontSizePref,
  MeasurePref,
  TypographyPrefs,
} from '../types/note';

/* ---------- 1. Floating Selection Bubble Menu (Novel / Tiptap / Outline style) ---------- */
interface SelectionBubbleMenuProps {
  visible: boolean;
  coords: { top: number; left: number };
  onAction: (before: string, after: string) => void;
}

export const SelectionBubbleMenu: React.FC<SelectionBubbleMenuProps> = ({
  visible,
  coords,
  onAction,
}) => {
  if (!visible) return null;

  const actions = [
    { icon: <Bold className="w-3.5 h-3.5" />, label: 'Negrita', before: '**', after: '**' },
    { icon: <Italic className="w-3.5 h-3.5" />, label: 'Cursiva', before: '*', after: '*' },
    { icon: <Strikethrough className="w-3.5 h-3.5" />, label: 'Tachado', before: '~~', after: '~~' },
    { icon: <Highlighter className="w-3.5 h-3.5" />, label: 'Resaltar ==', before: '==', after: '==' },
    { icon: <Code2 className="w-3.5 h-3.5" />, label: 'Código', before: '`', after: '`' },
    { icon: <Link2 className="w-3.5 h-3.5" />, label: 'Enlazar [[nota]]', before: '[[', after: ']]' },
    { icon: <Quote className="w-3.5 h-3.5" />, label: 'Cita', before: '> ', after: '' },
  ];

  return createPortal(
    <div
      style={{
        top: Math.max(12, coords.top),
        left: Math.max(16, Math.min(coords.left, window.innerWidth - 290)),
      }}
      className="fixed z-[9998] flex items-center gap-0.5 px-1.5 py-1 rounded-xl bg-[var(--text-primary)] text-[var(--bg-surface)] shadow-[var(--shadow-float)] border border-[var(--border-strong)] animate-pop-in no-print"
    >
      {actions.map((act) => (
        <button
          key={act.label}
          type="button"
          title={act.label}
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onAction(act.before, act.after);
          }}
          className="p-1.5 rounded-lg hover:bg-white/15 active:scale-95 transition-all cursor-pointer"
        >
          {act.icon}
        </button>
      ))}
    </div>,
    document.body
  );
};

/* ---------- 2. Inline Find & Replace Floating Bar (Ctrl+F) ---------- */
interface FindReplaceBarProps {
  open: boolean;
  query: string;
  replaceText: string;
  showReplace: boolean;
  matchCount: number;
  activeMatchIndex: number;
  onQueryChange: (q: string) => void;
  onReplaceTextChange: (r: string) => void;
  onToggleReplace: () => void;
  onPrev: () => void;
  onNext: () => void;
  onReplaceOne: () => void;
  onReplaceAll: () => void;
  onClose: () => void;
}

export const FindReplaceBar: React.FC<FindReplaceBarProps> = ({
  open,
  query,
  replaceText,
  showReplace,
  matchCount,
  activeMatchIndex,
  onQueryChange,
  onReplaceTextChange,
  onToggleReplace,
  onPrev,
  onNext,
  onReplaceOne,
  onReplaceAll,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div className="absolute top-14 right-5 z-40 w-[320px] rounded-2xl bg-[var(--bg-elevated)]/95 surface-glass border border-[var(--border-strong)] shadow-[var(--shadow-float)] p-2.5 space-y-2 animate-pop-in no-print">
      <div className="flex items-center gap-1.5">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
              if (e.key === 'Enter') {
                e.preventDefault();
                if (e.shiftKey) onPrev();
                else onNext();
              }
            }}
            placeholder="Buscar en esta nota…"
            className="w-full h-8 pl-8 pr-12 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[12.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
          />
          {query && (
            <span className="absolute right-2 top-1/2 -translate-y-1/2 font-mono-code text-[10.5px] text-[var(--text-muted)]">
              {matchCount > 0 ? `${activeMatchIndex + 1}/${matchCount}` : '0'}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onPrev}
          disabled={matchCount === 0}
          title="Anterior (Shift+Enter)"
          className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] disabled:opacity-35 cursor-pointer"
        >
          <ChevronUp className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onNext}
          disabled={matchCount === 0}
          title="Siguiente (Enter)"
          className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] disabled:opacity-35 cursor-pointer"
        >
          <ChevronDown className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onToggleReplace}
          title="Reemplazar"
          className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
            showReplace
              ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
          }`}
        >
          <Replace className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onClose}
          title="Cerrar (Esc)"
          className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {showReplace && (
        <div className="flex items-center gap-1.5 animate-fade-slide">
          <input
            type="text"
            value={replaceText}
            onChange={(e) => onReplaceTextChange(e.target.value)}
            placeholder="Reemplazar por…"
            className="flex-1 h-8 px-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[12.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
          />
          <button
            type="button"
            disabled={matchCount === 0}
            onClick={onReplaceOne}
            className="h-8 px-2.5 rounded-lg bg-[var(--bg-hover)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)] text-[11.5px] font-semibold text-[var(--text-secondary)] disabled:opacity-35 cursor-pointer"
          >
            Uno
          </button>
          <button
            type="button"
            disabled={matchCount === 0}
            onClick={onReplaceAll}
            className="h-8 px-2.5 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] text-[11.5px] font-semibold disabled:opacity-35 cursor-pointer"
          >
            Todos
          </button>
        </div>
      )}
    </div>
  );
};

/* ---------- 3. Typography & Reading Craft Popover (Aa — Bear / Craft style) ---------- */
interface TypographyPopoverProps {
  prefs: TypographyPrefs;
  onChange: (next: TypographyPrefs) => void;
}

export const TypographyPopover: React.FC<TypographyPopoverProps> = ({
  prefs,
  onChange,
}) => {
  return (
    <div className="absolute right-0 top-9 w-64 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] shadow-[var(--shadow-float)] p-3.5 z-50 space-y-3.5 animate-pop-in">
      <div>
        <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
          Tipografía de lectura
        </div>
        <div className="grid grid-cols-3 gap-1">
          {(
            [
              { id: 'sans', label: 'Sans', cls: 'font-sans' },
              { id: 'serif', label: 'Editorial', cls: 'font-serif-editorial' },
              { id: 'mono', label: 'Mono', cls: 'font-mono-code' },
            ] as { id: FontFamilyPref; label: string; cls: string }[]
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => onChange({ ...prefs, font: f.id })}
              className={`py-1.5 px-2 rounded-lg text-[12px] font-medium transition-all cursor-pointer border ${f.cls} ${
                prefs.font === f.id
                  ? 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent)]/40'
                  : 'bg-[var(--bg-hover)] text-[var(--text-secondary)] border-transparent hover:text-[var(--text-primary)]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
          Tamaño de texto
        </div>
        <div className="grid grid-cols-3 gap-1">
          {(
            [
              { id: 'sm', label: 'Compacto' },
              { id: 'md', label: 'Estándar' },
              { id: 'lg', label: 'Amplio' },
            ] as { id: FontSizePref; label: string }[]
          ).map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onChange({ ...prefs, size: s.id })}
              className={`py-1.5 px-2 rounded-lg text-[11.5px] font-medium transition-all cursor-pointer border ${
                prefs.size === s.id
                  ? 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent)]/40'
                  : 'bg-[var(--bg-hover)] text-[var(--text-secondary)] border-transparent hover:text-[var(--text-primary)]'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
          Ancho del lienzo
        </div>
        <div className="grid grid-cols-3 gap-1">
          {(
            [
              { id: 'narrow', label: 'Estrecho' },
              { id: 'standard', label: 'Estándar' },
              { id: 'wide', label: 'Amplio' },
            ] as { id: MeasurePref; label: string }[]
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onChange({ ...prefs, measure: m.id })}
              className={`py-1.5 px-2 rounded-lg text-[11.5px] font-medium transition-all cursor-pointer border ${
                prefs.measure === m.id
                  ? 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent)]/40'
                  : 'bg-[var(--bg-hover)] text-[var(--text-secondary)] border-transparent hover:text-[var(--text-primary)]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ---------- 4. Minimalist Note Icon Picker (Notion / Anytype style) ---------- */
export const NOTE_ICON_CHOICES = [
  '✦',
  '◈',
  '◎',
  '⌘',
  '✎',
  '📖',
  '🧭',
  '💡',
  '🌿',
  '⚡',
  '🎨',
  '📐',
  '🏛️',
  '🧠',
  '🎯',
  '🔬',
  '📝',
  '📌',
  '🗂️',
  '✨',
];

interface IconPickerPopoverProps {
  current?: string;
  onSelect: (icon: string | undefined) => void;
  onClose: () => void;
}

export const IconPickerPopover: React.FC<IconPickerPopoverProps> = ({
  current,
  onSelect,
  onClose,
}) => {
  return (
    <div className="absolute left-0 top-12 w-60 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] shadow-[var(--shadow-float)] p-3 z-50 space-y-2.5 animate-pop-in no-print">
      <div className="flex items-center justify-between">
        <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Emblema de nota
        </span>
        {current && (
          <button
            type="button"
            onClick={() => {
              onSelect(undefined);
              onClose();
            }}
            className="text-[11px] text-[var(--accent)] hover:underline cursor-pointer"
          >
            Quitar
          </button>
        )}
      </div>
      <div className="grid grid-cols-5 gap-1.5">
        {NOTE_ICON_CHOICES.map((glyph) => (
          <button
            key={glyph}
            type="button"
            onClick={() => {
              onSelect(glyph);
              onClose();
            }}
            className={`h-9 rounded-lg flex items-center justify-center text-[17px] transition-all cursor-pointer ${
              current === glyph
                ? 'bg-[var(--accent-soft)] ring-1 ring-[var(--accent)]'
                : 'hover:bg-[var(--bg-hover)]'
            }`}
          >
            {glyph}
          </button>
        ))}
      </div>
    </div>
  );
};
