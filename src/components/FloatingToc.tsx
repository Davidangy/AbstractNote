import React, { useState } from 'react';
import { HeadingItem } from '../types/note';

interface FloatingTocProps {
  headings: HeadingItem[];
}

export const FloatingToc: React.FC<FloatingTocProps> = ({ headings }) => {
  const [hovered, setHovered] = useState(false);

  if (headings.length < 2) return null;

  const jumpTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="hidden xl:flex fixed right-5 top-1/2 -translate-y-1/2 z-30 items-center no-print"
    >
      {/* Expanded Floating Glass TOC Popover */}
      {hovered && (
        <nav
          aria-label="Índice rápido"
          className="mr-3 w-56 max-h-[340px] overflow-y-auto rounded-2xl bg-[var(--bg-elevated)]/92 surface-glass border border-[var(--border-strong)] shadow-[var(--shadow-float)] p-3 space-y-1 animate-pop-in"
        >
          <div className="px-2 pb-1.5 text-[10px] font-mono-code uppercase tracking-[0.14em] text-[var(--text-muted)]">
            En esta nota
          </div>
          {headings.map((h) => (
            <button
              key={h.id}
              type="button"
              onClick={() => jumpTo(h.id)}
              className="w-full text-left py-1 px-2 rounded-lg text-[12px] text-[var(--text-secondary)] hover:text-[var(--accent)] hover:bg-[var(--bg-hover)] truncate transition-colors cursor-pointer"
              style={{ paddingLeft: `${8 + (h.level - 1) * 10}px` }}
            >
              {h.text}
            </button>
          ))}
        </nav>
      )}

      {/* Minimalist Craft/Outline Hairline Scrubber Bars */}
      <div
        className="flex flex-col items-end gap-2 py-3 px-1.5 rounded-full cursor-pointer"
        title="Índice rápido del documento"
      >
        {headings.slice(0, 14).map((h) => (
          <span
            key={h.id}
            className={`block h-[2px] rounded-full transition-all ${
              hovered ? 'bg-[var(--accent)]/80' : 'bg-[var(--text-muted)]/40'
            }`}
            style={{
              width: h.level === 1 ? '18px' : h.level === 2 ? '12px' : '8px',
            }}
          />
        ))}
      </div>
    </div>
  );
};
