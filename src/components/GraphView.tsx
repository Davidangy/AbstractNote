import React, { useEffect, useMemo, useRef, useState } from 'react';
import { RefreshCw, ArrowUpRight, Sparkles, Tag, Link2 } from 'lucide-react';
import { ACCENT_META, Note, Notebook } from '../types/note';
import { computeNoteStats, stripMarkdownPreview } from '../utils/markdown';

interface GraphViewProps {
  notes: Note[];
  notebooks: Notebook[];
  selectedNoteId: string | null;
  onOpenNote: (id: string) => void;
}

interface SimNode {
  id: string;
  note: Note;
  x: number;
  y: number;
  vx: number;
  vy: number;
  degree: number;
}

interface GraphEdge {
  source: string;
  target: string;
  kind: 'wikilink' | 'tag';
  label?: string;
}

export const GraphView: React.FC<GraphViewProps> = ({
  notes,
  notebooks,
  selectedNoteId,
  onOpenNote,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState({ width: 960, height: 640 });
  const [showTagEdges, setShowTagEdges] = useState(true);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [focusedId, setFocusedId] = useState<string | null>(selectedNoteId);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [layoutTick, setLayoutTick] = useState(0);

  const activeNotes = useMemo(() => notes.filter((n) => !n.trashed), [notes]);
  const nbMap = useMemo(() => new Map(notebooks.map((nb) => [nb.id, nb])), [notebooks]);

  // Measure container
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setSize({ width: rect.width, height: rect.height });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Build edges from [[wiki-links]] and shared tags
  const edges = useMemo<GraphEdge[]>(() => {
    const titleToId = new Map(
      activeNotes.map((n) => [n.title.trim().toLowerCase(), n.id])
    );
    const result: GraphEdge[] = [];
    const seenWiki = new Set<string>();

    activeNotes.forEach((n) => {
      const stats = computeNoteStats(n.content);
      stats.wikiLinks.forEach((linkTitle) => {
        const targetId = titleToId.get(linkTitle.toLowerCase());
        if (targetId && targetId !== n.id) {
          const key = [n.id, targetId].sort().join('::');
          if (!seenWiki.has(key)) {
            seenWiki.add(key);
            result.push({ source: n.id, target: targetId, kind: 'wikilink' });
          }
        }
      });
    });

    if (showTagEdges) {
      for (let i = 0; i < activeNotes.length; i++) {
        for (let j = i + 1; j < activeNotes.length; j++) {
          const a = activeNotes[i];
          const b = activeNotes[j];
          const key = [a.id, b.id].sort().join('::');
          if (seenWiki.has(key)) continue;
          const shared = a.tags.find((t) => b.tags.includes(t));
          if (shared) {
            result.push({ source: a.id, target: b.id, kind: 'tag', label: `#${shared}` });
          }
        }
      }
    }

    return result;
  }, [activeNotes, showTagEdges]);

  const nodesRef = useRef<SimNode[]>([]);
  const [, setRenderFrame] = useState(0);

  // Initialize node positions in a graceful golden-angle spiral
  useEffect(() => {
    const cx = size.width / 2;
    const cy = size.height / 2;
    const degreeMap = new Map<string, number>();
    edges.forEach((e) => {
      degreeMap.set(e.source, (degreeMap.get(e.source) || 0) + 1);
      degreeMap.set(e.target, (degreeMap.get(e.target) || 0) + 1);
    });

    const existing = new Map(nodesRef.current.map((n) => [n.id, n]));
    nodesRef.current = activeNotes.map((note, idx) => {
      const prev = existing.get(note.id);
      if (prev && layoutTick === 0) {
        return { ...prev, note, degree: degreeMap.get(note.id) || 0 };
      }
      const angle = idx * 2.39996 + layoutTick * 0.7;
      const radius = Math.min(size.width, size.height) * 0.24 * Math.sqrt((idx + 1) / Math.max(1, activeNotes.length));
      return {
        id: note.id,
        note,
        x: cx + Math.cos(angle) * radius,
        y: cy + Math.sin(angle) * radius,
        vx: 0,
        vy: 0,
        degree: degreeMap.get(note.id) || 0,
      };
    });
    setRenderFrame((f) => f + 1);
  }, [activeNotes, edges, size.width, size.height, layoutTick]);

  // Smooth spring-repulsion simulation loop
  useEffect(() => {
    let rafId = 0;
    let steps = 0;
    const step = () => {
      const nodes = nodesRef.current;
      const cx = size.width / 2;
      const cy = size.height / 2;
      const map = new Map(nodes.map((n) => [n.id, n]));

      // Repulsion between all nodes
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i];
          const b = nodes[j];
          const dx = b.x - a.x || 0.01;
          const dy = b.y - a.y || 0.01;
          const distSq = dx * dx + dy * dy + 60;
          const force = 5200 / distSq;
          const dist = Math.sqrt(distSq);
          const fx = (dx / dist) * force;
          const fy = (dy / dist) * force;
          a.vx -= fx;
          a.vy -= fy;
          b.vx += fx;
          b.vy += fy;
        }
      }

      // Attraction along edges
      edges.forEach((edge) => {
        const a = map.get(edge.source);
        const b = map.get(edge.target);
        if (!a || !b) return;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        const desired = edge.kind === 'wikilink' ? 155 : 210;
        const strength = edge.kind === 'wikilink' ? 0.016 : 0.006;
        const pull = (dist - desired) * strength;
        const fx = (dx / dist) * pull;
        const fy = (dy / dist) * pull;
        a.vx += fx;
        a.vy += fy;
        b.vx -= fx;
        b.vy -= fy;
      });

      // Gentle center gravity + damping
      let totalMotion = 0;
      nodes.forEach((n) => {
        if (n.id === draggedId) {
          n.vx = 0;
          n.vy = 0;
          return;
        }
        n.vx += (cx - n.x) * 0.0045;
        n.vy += (cy - n.y) * 0.0045;
        n.vx *= 0.84;
        n.vy *= 0.84;
        n.x = Math.max(76, Math.min(size.width - 76, n.x + n.vx));
        n.y = Math.max(70, Math.min(size.height - 70, n.y + n.vy));
        totalMotion += Math.abs(n.vx) + Math.abs(n.vy);
      });

      setRenderFrame((f) => f + 1);
      steps += 1;
      if (steps < 240 && (totalMotion > 0.12 || draggedId !== null)) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [edges, size.width, size.height, draggedId, layoutTick]);

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!draggedId || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const node = nodesRef.current.find((n) => n.id === draggedId);
    if (node) {
      node.x = Math.max(60, Math.min(size.width - 60, x));
      node.y = Math.max(55, Math.min(size.height - 55, y));
      setRenderFrame((f) => f + 1);
    }
  };

  const activeHighlight = hoveredId || focusedId;
  const connectedIds = useMemo(() => {
    const set = new Set<string>();
    if (!activeHighlight) return set;
    set.add(activeHighlight);
    edges.forEach((e) => {
      if (e.source === activeHighlight) set.add(e.target);
      if (e.target === activeHighlight) set.add(e.source);
    });
    return set;
  }, [activeHighlight, edges]);

  const nodes = nodesRef.current;
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const focusedNote = activeNotes.find((n) => n.id === focusedId) || null;
  const wikiEdgeCount = edges.filter((e) => e.kind === 'wikilink').length;

  return (
    <main className="flex-1 h-full flex flex-col bg-[var(--bg-app)] canvas-surface relative overflow-hidden">
      {/* Top Floating HUD */}
      <div className="px-6 py-4 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 backdrop-blur-md flex flex-wrap items-center justify-between gap-3 z-10">
        <div>
          <div className="text-[10.5px] font-mono-code uppercase tracking-[0.14em] text-[var(--text-muted)]">
            Constelación del Conocimiento
          </div>
          <h1 className="font-serif-editorial text-xl font-medium text-[var(--text-primary)] flex items-center gap-2.5">
            <span>Mapa de Conexiones</span>
            <span className="text-xs font-mono-code text-[var(--text-muted)] font-normal">
              {activeNotes.length} nodos · {wikiEdgeCount} enlaces directos
            </span>
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowTagEdges((v) => !v)}
            className={`h-8 px-3 rounded-lg text-[12px] font-medium flex items-center gap-1.5 border transition-colors cursor-pointer ${
              showTagEdges
                ? 'bg-[var(--accent-soft)] border-[var(--accent)]/40 text-[var(--accent)]'
                : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
            }`}
          >
            <Tag className="w-3.5 h-3.5" />
            <span>Afinidad por etiquetas</span>
          </button>
          <button
            type="button"
            onClick={() => setLayoutTick((t) => t + 1)}
            className="h-8 px-3 rounded-lg bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reorganizar</span>
          </button>
        </div>
      </div>

      {/* Interactive SVG Graph Canvas */}
      <div ref={containerRef} className="flex-1 relative select-none overflow-hidden">
        <svg
          width={size.width}
          height={size.height}
          onPointerMove={handlePointerMove}
          onPointerUp={() => setDraggedId(null)}
          onPointerLeave={() => setDraggedId(null)}
          onClick={() => setFocusedId(null)}
          className="block w-full h-full cursor-grab active:cursor-grabbing"
        >
          {/* Decorative Astronomical Coordinate Rings */}
          <g
            fill="none"
            stroke="var(--border-subtle)"
            strokeWidth="1"
            opacity="0.7"
          >
            <circle cx={size.width / 2} cy={size.height / 2} r={Math.min(size.width, size.height) * 0.18} strokeDasharray="3 6" />
            <circle cx={size.width / 2} cy={size.height / 2} r={Math.min(size.width, size.height) * 0.34} />
            <circle cx={size.width / 2} cy={size.height / 2} r={Math.min(size.width, size.height) * 0.48} strokeDasharray="2 8" />
          </g>

          {/* Edges */}
          <g>
            {edges.map((edge, idx) => {
              const a = nodeMap.get(edge.source);
              const b = nodeMap.get(edge.target);
              if (!a || !b) return null;
              const isHighlighted =
                !activeHighlight ||
                edge.source === activeHighlight ||
                edge.target === activeHighlight;
              return (
                <line
                  key={`${edge.source}-${edge.target}-${idx}`}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={edge.kind === 'wikilink' ? 'var(--accent)' : 'var(--text-muted)'}
                  strokeWidth={edge.kind === 'wikilink' ? (isHighlighted ? 2 : 1.3) : 1.1}
                  strokeDasharray={edge.kind === 'tag' ? '4 5' : undefined}
                  strokeOpacity={
                    activeHighlight
                      ? isHighlighted
                        ? edge.kind === 'wikilink'
                          ? 0.85
                          : 0.45
                        : 0.08
                      : edge.kind === 'wikilink'
                      ? 0.52
                      : 0.25
                  }
                />
              );
            })}
          </g>

          {/* Nodes */}
          <g>
            {nodes.map((node) => {
              const r = 10 + Math.min(node.degree * 2.5, 11);
              const isFocused = focusedId === node.id;
              const isHovered = hoveredId === node.id;
              const dimmed = activeHighlight !== null && !connectedIds.has(node.id);
              const color = ACCENT_META[node.note.accent].cssVar;

              return (
                <g
                  key={node.id}
                  transform={`translate(${node.x}, ${node.y})`}
                  opacity={dimmed ? 0.25 : 1}
                  className="cursor-pointer transition-opacity duration-200"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setDraggedId(node.id);
                    setFocusedId(node.id);
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setFocusedId(node.id);
                  }}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    onOpenNote(node.id);
                  }}
                  onPointerEnter={() => setHoveredId(node.id)}
                  onPointerLeave={() => setHoveredId(null)}
                >
                  {/* Soft Halo */}
                  {(isFocused || isHovered) && (
                    <circle r={r + 10} fill={color} fillOpacity={0.18} />
                  )}
                  <circle
                    r={r + 3}
                    fill="var(--bg-surface)"
                    stroke={color}
                    strokeWidth={isFocused || isHovered ? 2.4 : 1.4}
                  />
                  <circle r={r - 2.5} fill={color} fillOpacity={0.88} />

                  {/* Label Pill Backdrop + Text */}
                  {(() => {
                    const label =
                      node.note.title.length > 26
                        ? node.note.title.slice(0, 25) + '…'
                        : node.note.title || 'Sin título';
                    const pillWidth = Math.max(66, label.length * 6.9 + 18);
                    return (
                      <g style={{ pointerEvents: 'none' }}>
                        <rect
                          x={-pillWidth / 2}
                          y={r + 6}
                          width={pillWidth}
                          height={21}
                          rx={6}
                          fill="var(--bg-surface)"
                          fillOpacity={0.88}
                          stroke={isFocused || isHovered ? color : 'var(--border-subtle)'}
                          strokeWidth={isFocused || isHovered ? 1.2 : 0.75}
                        />
                        <text
                          y={r + 20}
                          textAnchor="middle"
                          fill="var(--text-primary)"
                          fontSize={isFocused || isHovered ? '12.5' : '11.5'}
                          fontWeight={isFocused || isHovered ? '600' : '500'}
                          fontFamily="Newsreader, Georgia, serif"
                        >
                          {label}
                        </text>
                      </g>
                    );
                  })()}
                </g>
              );
            })}
          </g>
        </svg>

        {/* Legend (Bottom Left) */}
        <div className="absolute bottom-5 left-5 px-3.5 py-2 rounded-xl bg-[var(--bg-surface)]/90 backdrop-blur-md border border-[var(--border-subtle)] text-[11.5px] text-[var(--text-secondary)] flex items-center gap-4 shadow-sm pointer-events-none">
          <span className="flex items-center gap-1.5">
            <Link2 className="w-3.5 h-3.5 text-[var(--accent)]" />
            Enlace <code className="font-mono-code">[[nota]]</code>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-5 border-t border-dashed border-[var(--text-muted)]" />
            Etiqueta compartida
          </span>
          <span className="hidden md:inline text-[var(--text-muted)]">
            Arrastra nodos · Doble clic para abrir
          </span>
        </div>

        {/* Focused Node Floating Preview Card (Bottom Right) */}
        {focusedNote && (
          <div className="absolute bottom-5 right-5 w-80 rounded-2xl bg-[var(--bg-elevated)]/95 backdrop-blur-md border border-[var(--border-strong)] shadow-[var(--shadow-float)] p-4 space-y-2.5 animate-pop-in">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)]">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: ACCENT_META[focusedNote.accent].cssVar }}
                />
                {nbMap.get(focusedNote.notebookId)?.name || 'Nota'}
              </span>
              <Sparkles className="w-3.5 h-3.5 text-[var(--accent)]" />
            </div>

            <h3 className="font-serif-editorial text-[19px] leading-snug font-medium text-[var(--text-primary)]">
              {focusedNote.title || 'Sin título'}
            </h3>

            <p className="text-[12.5px] text-[var(--text-secondary)] leading-relaxed line-clamp-3">
              {stripMarkdownPreview(focusedNote.content, 140)}
            </p>

            {focusedNote.tags.length > 0 && (
              <div className="flex flex-wrap gap-1 pt-0.5">
                {focusedNote.tags.map((t) => (
                  <span
                    key={t}
                    className="text-[10.5px] px-2 py-0.5 rounded-full bg-[var(--bg-hover)] text-[var(--text-secondary)]"
                  >
                    #{t}
                  </span>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => onOpenNote(focusedNote.id)}
              className="w-full mt-1 h-9 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] text-[12.5px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <span>Abrir en el estudio</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </main>
  );
};
