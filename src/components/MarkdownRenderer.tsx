import React, { useState } from 'react';
import {
  Check,
  Copy,
  Lightbulb,
  Info,
  Sparkles,
  Quote,
  AlertTriangle,
  Link2,
  Plus,
  Maximize2,
  X,
  ChevronRight,
} from 'lucide-react';
import { slugifyHeading } from '../utils/markdown';

interface MarkdownRendererProps {
  content: string;
  existingTitles: Set<string>;
  onToggleTask: (lineIndex: number) => void;
  onWikiLinkClick: (targetTitle: string) => void;
}

const CALLOUT_STYLES: Record<
  string,
  { icon: React.ReactNode; label: string; colorVar: string }
> = {
  idea: {
    icon: <Lightbulb className="w-4 h-4" />,
    label: 'Idea',
    colorVar: 'var(--ink-ochre)',
  },
  note: {
    icon: <Info className="w-4 h-4" />,
    label: 'Nota',
    colorVar: 'var(--ink-cobalt)',
  },
  tip: {
    icon: <Sparkles className="w-4 h-4" />,
    label: 'Consejo',
    colorVar: 'var(--ink-sage)',
  },
  quote: {
    icon: <Quote className="w-4 h-4" />,
    label: 'Cita',
    colorVar: 'var(--ink-plum)',
  },
  warning: {
    icon: <AlertTriangle className="w-4 h-4" />,
    label: 'Atención',
    colorVar: 'var(--ink-terracotta)',
  },
};

function CodeBlock({ lang, code }: { lang: string; code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard?.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="my-5 rounded-xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-code)]">
      <div className="flex items-center justify-between px-3.5 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-hover)]">
        <span className="font-mono-code text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
          {lang || 'código'}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-[var(--ink-sage)]" />
              Copiado
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              Copiar
            </>
          )}
        </button>
      </div>
      <pre className="!m-0 !border-0 !rounded-none !bg-transparent p-4 overflow-x-auto">
        <code className="font-mono-code text-[13.5px] leading-relaxed text-[var(--text-primary)]">
          {code}
        </code>
      </pre>
    </div>
  );
}

function ImageFigure({ alt, src }: { alt: string; src: string }) {
  const [zoomed, setZoomed] = useState(false);

  return (
    <>
      <figure className="my-5 rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-elevated)] shadow-[var(--shadow-card)] group">
        <div
          onClick={() => setZoomed(true)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') setZoomed(true);
          }}
          className="relative cursor-zoom-in overflow-hidden"
        >
          <img
            src={src}
            alt={alt || 'Boceto'}
            className="w-full h-auto block max-h-[420px] object-contain mx-auto"
          />
          <span className="absolute top-2.5 right-2.5 p-1.5 rounded-lg bg-[var(--bg-surface)]/85 backdrop-blur-sm border border-[var(--border-subtle)] text-[var(--text-secondary)] opacity-0 group-hover:opacity-100 transition-opacity">
            <Maximize2 className="w-3.5 h-3.5" />
          </span>
        </div>
        {alt && (
          <figcaption className="px-4 py-2 border-t border-[var(--border-subtle)] text-[12px] font-serif-editorial italic text-[var(--text-muted)]">
            {alt}
          </figcaption>
        )}
      </figure>

      {zoomed && (
        <div
          onClick={() => setZoomed(false)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-6 cursor-zoom-out no-print"
        >
          <button
            type="button"
            onClick={() => setZoomed(false)}
            className="absolute top-5 right-5 p-2 rounded-full bg-white/15 text-white hover:bg-white/25 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={src}
            alt={alt || 'Boceto'}
            className="max-w-full max-h-[90vh] rounded-xl shadow-2xl border border-white/15"
          />
        </div>
      )}
    </>
  );
}

function CollapsibleToggle({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(true);
  return (
    <div className="my-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/80 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full px-3.5 py-2.5 flex items-center gap-2 text-left text-[14.5px] font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
      >
        <ChevronRight
          className={`w-4 h-4 text-[var(--accent)] shrink-0 transition-transform duration-150 ${
            open ? 'rotate-90' : ''
          }`}
        />
        <span>{title}</span>
      </button>
      {open && (
        <div className="px-4 pb-3.5 pt-1 border-t border-[var(--border-subtle)]/70 text-[15px] text-[var(--text-secondary)] space-y-1.5">
          {children}
        </div>
      )}
    </div>
  );
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({
  content,
  existingTitles,
  onToggleTask,
  onWikiLinkClick,
}) => {
  const renderInline = (text: string, keyPrefix: string): React.ReactNode[] => {
    const tokens: React.ReactNode[] = [];
    // Regex for wikilinks, inline code, highlight ==text==, bold, italic, strike, markdown links
    const pattern =
      /(\[\[[^\]|]+(?:\|[^\]]+)?\]\]|`[^`]+`|==[^=]+==|\*\*[^*]+\*\*|~~[^~]+~~|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    let part = 0;

    while ((match = pattern.exec(text)) !== null) {
      if (match.index > lastIndex) {
        tokens.push(text.slice(lastIndex, match.index));
      }
      const token = match[0];
      const key = `${keyPrefix}-${part++}`;

      if (token.startsWith('[[')) {
        const inner = token.slice(2, -2);
        const [rawTarget, rawAlias] = inner.split('|');
        const target = rawTarget.trim();
        const label = (rawAlias || rawTarget).trim();
        const exists = existingTitles.has(target.toLowerCase());
        tokens.push(
          <button
            key={key}
            type="button"
            onClick={() => onWikiLinkClick(target)}
            title={exists ? `Abrir "${target}"` : `Crear nota "${target}"`}
            className={`inline-flex items-center gap-1 px-2 py-0.5 mx-0.5 rounded-md text-[0.9em] font-medium transition-all align-baseline cursor-pointer ${
              exists
                ? 'bg-[var(--accent-soft)] text-[var(--accent)] hover:brightness-95 border border-transparent'
                : 'bg-[var(--bg-hover)] text-[var(--text-secondary)] border border-dashed border-[var(--border-strong)] hover:border-[var(--accent)] hover:text-[var(--accent)]'
            }`}
          >
            {exists ? <Link2 className="w-3 h-3 shrink-0" /> : <Plus className="w-3 h-3 shrink-0" />}
            <span>{label}</span>
          </button>
        );
      } else if (token.startsWith('`')) {
        tokens.push(
          <code key={key} className="font-mono-code">
            {token.slice(1, -1)}
          </code>
        );
      } else if (token.startsWith('==')) {
        tokens.push(<mark key={key}>{renderInline(token.slice(2, -2), key)}</mark>);
      } else if (token.startsWith('**')) {
        tokens.push(<strong key={key}>{renderInline(token.slice(2, -2), key)}</strong>);
      } else if (token.startsWith('~~')) {
        tokens.push(
          <del key={key} className="opacity-65">
            {renderInline(token.slice(2, -2), key)}
          </del>
        );
      } else if (token.startsWith('*')) {
        tokens.push(<em key={key}>{renderInline(token.slice(1, -1), key)}</em>);
      } else if (token.startsWith('[')) {
        const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
        if (linkMatch) {
          tokens.push(
            <a
              key={key}
              href={linkMatch[2]}
              target="_blank"
              rel="noreferrer"
              className="text-[var(--accent)] underline decoration-[var(--accent)]/40 underline-offset-4 hover:decoration-[var(--accent)] transition-colors"
            >
              {linkMatch[1]}
            </a>
          );
        } else {
          tokens.push(token);
        }
      }

      lastIndex = match.index + token.length;
    }

    if (lastIndex < text.length) {
      tokens.push(text.slice(lastIndex));
    }
    return tokens;
  };

  const lines = content.split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const loopStartI = i;
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Collapsible Toggle Block: ::: Title ... :::
    if (trimmed.startsWith(':::') && trimmed.length > 3) {
      const start = i;
      const toggleTitle = trimmed.slice(3).trim() || 'Desplegable';
      const innerLines: string[] = [];
      i++;
      while (i < lines.length && lines[i].trim() !== ':::') {
        innerLines.push(lines[i]);
        i++;
      }
      if (i < lines.length && lines[i].trim() === ':::') {
        i++; // consume closing :::
      }
      blocks.push(
        <CollapsibleToggle key={`tog-${start}`} title={toggleTitle}>
          {innerLines.filter((l) => l.trim() !== '').length === 0 ? (
            <p className="!my-0 text-[var(--text-muted)] italic">Contenido oculto…</p>
          ) : (
            innerLines
              .filter((l) => l.trim() !== '')
              .map((il, idx) => (
                <p key={idx} className="!my-0.5">
                  {renderInline(il, `tog-${start}-${idx}`)}
                </p>
              ))
          )}
        </CollapsibleToggle>
      );
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim();
      const start = i;
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // consume closing ```
      blocks.push(<CodeBlock key={`code-${start}`} lang={lang} code={codeLines.join('\n')} />);
      continue;
    }

    // Standalone Markdown image / sketch figure: ![alt](src)
    const imgMatch = /^!\[([^\]]*)\]\(([^)]+)\)$/.exec(trimmed);
    if (imgMatch) {
      blocks.push(<ImageFigure key={`img-${i}`} alt={imgMatch[1]} src={imgMatch[2]} />);
      i++;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push(<hr key={`hr-${i}`} />);
      i++;
      continue;
    }

    // Headings (# .. ###### followed by space or end-of-line; #hashtag stays paragraph)
    const headingMatch = /^(#{1,6})(?:\s+(.*))?$/.exec(trimmed);
    if (headingMatch) {
      const level = Math.min(headingMatch[1].length, 3);
      const rawText = (headingMatch[2] || '').trim();
      const id = `${slugifyHeading(rawText.replace(/[*_`]/g, ''))}-${i}`;
      const Tag = level === 1 ? 'h1' : level === 2 ? 'h2' : 'h3';
      blocks.push(
        <Tag key={`h-${i}`} id={id} className="scroll-mt-8">
          {rawText ? (
            renderInline(rawText, `h-${i}`)
          ) : (
            <span className="text-[var(--text-muted)] opacity-45 italic">Encabezado…</span>
          )}
        </Tag>
      );
      i++;
      continue;
    }

    // Callout or Blockquote
    if (trimmed.startsWith('>')) {
      const start = i;
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      const calloutMatch = /^\[!(\w+)\]\s*(.*)$/.exec(quoteLines[0] || '');
      if (calloutMatch) {
        const type = calloutMatch[1].toLowerCase();
        const meta = CALLOUT_STYLES[type] || CALLOUT_STYLES.note;
        const customTitle = calloutMatch[2].trim() || meta.label;
        const bodyLines = quoteLines.slice(1);
        blocks.push(
          <div
            key={`callout-${start}`}
            className="my-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 shadow-xs"
            style={{ borderLeftWidth: '3.5px', borderLeftColor: meta.colorVar }}
          >
            <div
              className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider mb-1.5"
              style={{ color: meta.colorVar }}
            >
              {meta.icon}
              <span>{customTitle}</span>
            </div>
            <div className="text-[15px] leading-relaxed text-[var(--text-secondary)] space-y-1.5">
              {bodyLines.map((bl, idx) => (
                <p key={idx} className="!my-0">
                  {renderInline(bl, `callout-${start}-${idx}`)}
                </p>
              ))}
            </div>
          </div>
        );
      } else {
        blocks.push(
          <blockquote key={`bq-${start}`}>
            {quoteLines.map((ql, idx) => (
              <p key={idx} className="!my-1">
                {renderInline(ql, `bq-${start}-${idx}`)}
              </p>
            ))}
          </blockquote>
        );
      }
      continue;
    }

    // Markdown Table
    if (
      trimmed.startsWith('|') &&
      i + 1 < lines.length &&
      /^\|[\s:-]+\|/.test(lines[i + 1].trim())
    ) {
      const start = i;
      const parseCells = (row: string) =>
        row
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => c.trim());
      const headers = parseCells(lines[i]);
      i += 2; // skip header & separator
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(parseCells(lines[i]));
        i++;
      }
      blocks.push(
        <div key={`tbl-${start}`} className="my-5 overflow-x-auto">
          <table>
            <thead>
              <tr>
                {headers.map((h, idx) => (
                  <th key={idx}>{renderInline(h, `th-${start}-${idx}`)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, rIdx) => (
                <tr key={rIdx}>
                  {row.map((cell, cIdx) => (
                    <td key={cIdx}>{renderInline(cell, `td-${start}-${rIdx}-${cIdx}`)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Checklist items
    if (/^\s*[-*]\s+\[([ xX])\]\s+/.test(line)) {
      const start = i;
      const items: { lineIndex: number; checked: boolean; text: string }[] = [];
      while (i < lines.length) {
        const m = /^\s*[-*]\s+\[([ xX])\]\s+(.*)$/.exec(lines[i]);
        if (!m) break;
        items.push({
          lineIndex: i,
          checked: m[1].toLowerCase() === 'x',
          text: m[2],
        });
        i++;
      }
      blocks.push(
        <div key={`tasks-${start}`} className="my-4 space-y-2">
          {items.map((item) => (
            <label
              key={item.lineIndex}
              className="flex items-start gap-3 group cursor-pointer select-none py-0.5"
            >
              <button
                type="button"
                role="checkbox"
                aria-checked={item.checked}
                onClick={() => onToggleTask(item.lineIndex)}
                className={`mt-1 w-[18px] h-[18px] rounded-[5px] flex items-center justify-center border transition-all shrink-0 cursor-pointer ${
                  item.checked
                    ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-ink)]'
                    : 'border-[var(--border-strong)] bg-[var(--bg-elevated)] group-hover:border-[var(--accent)]'
                }`}
              >
                {item.checked && <Check className="w-3 h-3 stroke-[2.75]" />}
              </button>
              <span
                className={`text-[15.5px] leading-relaxed transition-colors ${
                  item.checked ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'
                }`}
              >
                {renderInline(item.text, `task-${item.lineIndex}`)}
              </span>
            </label>
          ))}
        </div>
      );
      continue;
    }

    // Unordered list
    if (/^\s*[-*]\s+/.test(line)) {
      const start = i;
      const items: string[] = [];
      while (
        i < lines.length &&
        /^\s*[-*]\s+/.test(lines[i]) &&
        !/^\s*[-*]\s+\[([ xX])\]\s+/.test(lines[i])
      ) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, ''));
        i++;
      }
      blocks.push(
        <ul key={`ul-${start}`}>
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item, `ul-${start}-${idx}`)}</li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const start = i;
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ''));
        i++;
      }
      blocks.push(
        <ol key={`ol-${start}`}>
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item, `ol-${start}-${idx}`)}</li>
          ))}
        </ol>
      );
      continue;
    }

    // Regular paragraph (always consumes at least the current line)
    const start = i;
    const paraLines: string[] = [lines[i]];
    i++;
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^#{1,6}(?:\s|$)/.test(lines[i].trim()) &&
      !lines[i].trim().startsWith('>') &&
      !lines[i].trim().startsWith('```') &&
      !lines[i].trim().startsWith(':::') &&
      !/^!\[[^\]]*\]\([^)]+\)$/.test(lines[i].trim()) &&
      !/^\s*[-*]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i]) &&
      !/^(-{3,}|\*{3,}|_{3,})$/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i]);
      i++;
    }
    blocks.push(
      <p key={`p-${start}`}>{renderInline(paraLines.join(' '), `p-${start}`)}</p>
    );

    // Absolute invariant guard against any infinite loop
    if (i === loopStartI) {
      i++;
    }
  }

  if (blocks.length === 0) {
    return (
      <p className="text-[var(--text-muted)] italic font-serif-editorial text-lg">
        Esta hoja aún está en blanco. Comienza a escribir tus ideas…
      </p>
    );
  }

  return <div className="editorial-prose">{blocks}</div>;
};
