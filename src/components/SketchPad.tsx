import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  PenTool,
  Highlighter,
  Eraser,
  Undo2,
  Trash2,
  Download,
  Check,
  X,
  Grid3X3,
} from 'lucide-react';
import { ThemeId } from '../types/note';

interface SketchPadProps {
  open: boolean;
  theme: ThemeId;
  onClose: () => void;
  onInsert: (dataUrl: string, caption: string) => Promise<void> | void;
}

type Tool = 'pen' | 'highlighter' | 'eraser';
type PaperStyle = 'plain' | 'dots' | 'grid';

interface Point {
  x: number;
  y: number;
}

interface Stroke {
  tool: Tool;
  color: string;
  size: number;
  points: Point[];
}

const CANVAS_W = 860;
const CANVAS_H = 480;

const PAPER_BG: Record<ThemeId, { fill: string; guide: string; defaultInk: string }> = {
  atelier: {
    fill: '#FBF9F4',
    guide: 'rgba(28, 25, 23, 0.12)',
    defaultInk: '#1C1917',
  },
  obsidian: {
    fill: '#1D1B18',
    guide: 'rgba(242, 236, 225, 0.13)',
    defaultInk: '#F2ECE1',
  },
  blueprint: {
    fill: '#131F38',
    guide: 'rgba(148, 184, 240, 0.18)',
    defaultInk: '#EAF1FF',
  },
};

export const SketchPad: React.FC<SketchPadProps> = ({
  open,
  theme,
  onClose,
  onInsert,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [tool, setTool] = useState<Tool>('pen');
  const [paper, setPaper] = useState<PaperStyle>('dots');
  const [brushSize, setBrushSize] = useState<number>(3.2);
  const [color, setColor] = useState<string>(PAPER_BG[theme].defaultInk);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [caption, setCaption] = useState('');
  const [saving, setSaving] = useState(false);

  const drawingRef = useRef(false);
  const activeStrokeRef = useRef<Stroke | null>(null);

  const swatches = [
    { label: 'Tinta base', value: PAPER_BG[theme].defaultInk },
    { label: 'Terracota', value: theme === 'atelier' ? '#C84B31' : '#E27254' },
    { label: 'Cobalto', value: theme === 'atelier' ? '#2F5D8C' : '#60A5FA' },
    { label: 'Salvia', value: theme === 'atelier' ? '#4B7A5A' : '#6FA881' },
    { label: 'Ocre', value: theme === 'atelier' ? '#B97E22' : '#DDA546' },
    { label: 'Ciruela', value: theme === 'atelier' ? '#7D4674' : '#B87AB0' },
  ];

  useEffect(() => {
    if (open) {
      setColor(PAPER_BG[theme].defaultInk);
      setCaption('');
      setStrokes([]);
      setSaving(false);
    }
  }, [open, theme]);

  const drawScene = useCallback(
    (ctx: CanvasRenderingContext2D, list: Stroke[], extra?: Stroke | null) => {
      const { fill, guide } = PAPER_BG[theme];
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const dpr = ctx.canvas.width / CANVAS_W;
      ctx.scale(dpr, dpr);

      // Paper background
      ctx.fillStyle = fill;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Optional paper guides
      if (paper === 'dots') {
        ctx.fillStyle = guide;
        for (let x = 24; x < CANVAS_W; x += 24) {
          for (let y = 24; y < CANVAS_H; y += 24) {
            ctx.beginPath();
            ctx.arc(x, y, 1.15, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else if (paper === 'grid') {
        ctx.strokeStyle = guide;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        for (let x = 28; x < CANVAS_W; x += 28) {
          ctx.moveTo(x, 0);
          ctx.lineTo(x, CANVAS_H);
        }
        for (let y = 28; y < CANVAS_H; y += 28) {
          ctx.moveTo(0, y);
          ctx.lineTo(CANVAS_W, y);
        }
        ctx.stroke();
      }

      const all = extra ? [...list, extra] : list;
      for (const s of all) {
        if (s.points.length === 0) continue;
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        if (s.tool === 'eraser') {
          ctx.strokeStyle = fill;
          ctx.lineWidth = s.size * 4.2;
          ctx.globalAlpha = 1;
        } else if (s.tool === 'highlighter') {
          ctx.strokeStyle = s.color;
          ctx.lineWidth = s.size * 4.5;
          ctx.globalAlpha = 0.28;
        } else {
          ctx.strokeStyle = s.color;
          ctx.lineWidth = s.size;
          ctx.globalAlpha = 0.96;
        }

        ctx.beginPath();
        if (s.points.length === 1) {
          ctx.arc(s.points[0].x, s.points[0].y, ctx.lineWidth / 2, 0, Math.PI * 2);
          ctx.fillStyle = ctx.strokeStyle;
          ctx.fill();
        } else {
          ctx.moveTo(s.points[0].x, s.points[0].y);
          for (let i = 1; i < s.points.length - 1; i++) {
            const midX = (s.points[i].x + s.points[i + 1].x) / 2;
            const midY = (s.points[i].y + s.points[i + 1].y) / 2;
            ctx.quadraticCurveTo(s.points[i].x, s.points[i].y, midX, midY);
          }
          const last = s.points[s.points.length - 1];
          ctx.lineTo(last.x, last.y);
          ctx.stroke();
        }
        ctx.restore();
      }

      ctx.restore();
    },
    [paper, theme]
  );

  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = CANVAS_W * dpr;
    canvas.height = CANVAS_H * dpr;
    const ctx = canvas.getContext('2d');
    if (ctx) drawScene(ctx, strokes, null);
  }, [open, strokes, drawScene]);

  if (!open) return null;

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * CANVAS_W,
      y: ((e.clientY - rect.top) / rect.height) * CANVAS_H,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pt = getPoint(e);
    const stroke: Stroke = {
      tool,
      color,
      size: brushSize,
      points: [pt],
    };
    activeStrokeRef.current = stroke;
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) drawScene(ctx, strokes, stroke);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !activeStrokeRef.current) return;
    const pt = getPoint(e);
    activeStrokeRef.current.points.push(pt);
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) drawScene(ctx, strokes, activeStrokeRef.current);
  };

  const finishStroke = () => {
    if (!drawingRef.current || !activeStrokeRef.current) return;
    drawingRef.current = false;
    const finished = activeStrokeRef.current;
    activeStrokeRef.current = null;
    setStrokes((prev) => [...prev, finished]);
  };

  const handleSaveInsert = async () => {
    const canvas = canvasRef.current;
    if (!canvas || strokes.length === 0) return;
    setSaving(true);
    try {
      const dataUrl = canvas.toDataURL('image/png');
      const label =
        caption.trim() ||
        `Boceto ${new Intl.DateTimeFormat('es-ES', {
          day: '2-digit',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        }).format(new Date())}`;
      await onInsert(dataUrl, label);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `boceto-${Date.now()}.png`;
    a.click();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[4px] flex items-center justify-center p-4 no-print"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[940px] rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] shadow-[var(--shadow-float)] overflow-hidden animate-pop-in flex flex-col"
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-3">
          <div>
            <div className="text-[10.5px] font-mono-code uppercase tracking-[0.14em] text-[var(--text-muted)]">
              Lienzo de Estudio
            </div>
            <h2 className="font-serif-editorial text-xl font-medium text-[var(--text-primary)]">
              Boceto a mano alzada
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Drawing Toolbar */}
        <div className="px-5 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 flex flex-wrap items-center justify-between gap-3">
          {/* Tools */}
          <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[var(--bg-hover)] border border-[var(--border-subtle)]">
            {(
              [
                { id: 'pen', label: 'Pluma', icon: <PenTool className="w-3.5 h-3.5" /> },
                { id: 'highlighter', label: 'Resaltador', icon: <Highlighter className="w-3.5 h-3.5" /> },
                { id: 'eraser', label: 'Borrador', icon: <Eraser className="w-3.5 h-3.5" /> },
              ] as { id: Tool; label: string; icon: React.ReactNode }[]
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTool(t.id)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[12px] font-medium transition-all cursor-pointer ${
                  tool === t.id
                    ? 'bg-[var(--bg-elevated)] text-[var(--accent)] shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            ))}
          </div>

          {/* Ink Swatches */}
          <div className="flex items-center gap-1.5">
            {swatches.map((sw) => (
              <button
                key={sw.label}
                type="button"
                title={sw.label}
                onClick={() => {
                  setColor(sw.value);
                  if (tool === 'eraser') setTool('pen');
                }}
                className={`w-6 h-6 rounded-full border border-[var(--border-strong)] transition-transform cursor-pointer ${
                  color === sw.value && tool !== 'eraser'
                    ? 'scale-120 ring-2 ring-offset-2 ring-offset-[var(--bg-surface)] ring-[var(--accent)]'
                    : 'opacity-80 hover:opacity-100'
                }`}
                style={{ backgroundColor: sw.value }}
              />
            ))}
          </div>

          {/* Stroke Width */}
          <div className="flex items-center gap-1">
            {[
              { label: 'Fino', size: 2 },
              { label: 'Medio', size: 3.5 },
              { label: 'Grueso', size: 7 },
            ].map((b) => (
              <button
                key={b.label}
                type="button"
                title={b.label}
                onClick={() => setBrushSize(b.size)}
                className={`w-7 h-7 rounded-lg flex items-center justify-center border transition-colors cursor-pointer ${
                  brushSize === b.size
                    ? 'bg-[var(--accent-soft)] border-[var(--accent)]/40 text-[var(--accent)]'
                    : 'border-transparent hover:bg-[var(--bg-hover)] text-[var(--text-secondary)]'
                }`}
              >
                <span
                  className="rounded-full bg-current"
                  style={{ width: b.size + 4, height: b.size + 4 }}
                />
              </button>
            ))}
          </div>

          {/* Paper Guide + Undo/Clear */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                setPaper((p) => (p === 'dots' ? 'grid' : p === 'grid' ? 'plain' : 'dots'))
              }
              title="Cambiar fondo (Puntos / Cuadrícula / Liso)"
              className="h-7 px-2.5 rounded-lg border border-[var(--border-subtle)] text-[11.5px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] flex items-center gap-1.5 cursor-pointer"
            >
              <Grid3X3 className="w-3.5 h-3.5" />
              <span>{paper === 'dots' ? 'Puntos' : paper === 'grid' ? 'Cuadrícula' : 'Liso'}</span>
            </button>
            <button
              type="button"
              disabled={strokes.length === 0}
              onClick={() => setStrokes((prev) => prev.slice(0, -1))}
              title="Deshacer último trazo"
              className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] disabled:opacity-35 cursor-pointer"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={strokes.length === 0}
              onClick={() => setStrokes([])}
              title="Limpiar lienzo"
              className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-red-500 hover:bg-red-500/10 disabled:opacity-35 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Interactive Canvas */}
        <div className="p-4 bg-[var(--bg-app)] flex items-center justify-center">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishStroke}
            onPointerCancel={finishStroke}
            className="w-full max-w-[860px] aspect-[860/480] rounded-xl border border-[var(--border-strong)] shadow-[var(--shadow-card)] touch-none cursor-crosshair"
          />
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex flex-wrap items-center justify-between gap-3">
          <input
            type="text"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Título o pie del boceto (opcional)…"
            className="flex-1 min-w-[200px] h-9 px-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
          />

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={strokes.length === 0}
              onClick={handleDownloadPng}
              className="h-9 px-3 rounded-lg border border-[var(--border-subtle)] text-[12.5px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] disabled:opacity-40 flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>PNG</span>
            </button>
            <button
              type="button"
              disabled={strokes.length === 0 || saving}
              onClick={handleSaveInsert}
              className="h-9 px-4 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-45 text-[var(--accent-ink)] text-[13px] font-semibold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>{saving ? 'Guardando…' : 'Insertar boceto en la nota'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
