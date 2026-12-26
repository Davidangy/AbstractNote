import React, { useMemo } from 'react';
import { AccentInk, CoverStyle, ThemeId } from '../types/note';

interface AbstractCoverProps {
  style: CoverStyle;
  seed: number;
  accent: AccentInk;
  theme: ThemeId;
  className?: string;
  compact?: boolean;
}

// Deterministic Mulberry32 PRNG
function createRng(seed: number) {
  let a = (seed | 0) + 0x6d2b79f5;
  return () => {
    a = Math.imul(a ^ (a >>> 15), a | 1);
    a ^= a + Math.imul(a ^ (a >>> 7), a | 61);
    return ((a ^ (a >>> 14)) >>> 0) / 4294967296;
  };
}

const PALETTES: Record<
  AccentInk,
  { light: [string, string, string, string]; dark: [string, string, string, string] }
> = {
  terracotta: {
    light: ['#F3E8DD', '#C84B31', '#D99B52', '#2C3E50'],
    dark: ['#261C18', '#E27254', '#DDA546', '#6298D1'],
  },
  sage: {
    light: ['#E6EEE7', '#4B7A5A', '#C88D48', '#2F4858'],
    dark: ['#19251E', '#6FA881', '#D8A657', '#638FB8'],
  },
  cobalt: {
    light: ['#E4ECF5', '#2F5D8C', '#C85A3F', '#5E8B7E'],
    dark: ['#142033', '#60A5FA', '#E27254', '#5AC4A0'],
  },
  ochre: {
    light: ['#F5ECD9', '#B97E22', '#B84A39', '#3A5A6B'],
    dark: ['#262015', '#DDA546', '#E06D53', '#6A9BC3'],
  },
  plum: {
    light: ['#EFE6EE', '#7D4674', '#C97B4B', '#3E606F'],
    dark: ['#241923', '#B87AB0', '#E08E5A', '#6A9AC4'],
  },
  slate: {
    light: ['#E8EAEF', '#4A5568', '#C84B31', '#4B7A5A'],
    dark: ['#1B1E24', '#8C95A6', '#E27254', '#6FA881'],
  },
};

export const AbstractCover: React.FC<AbstractCoverProps> = ({
  style,
  seed,
  accent,
  theme,
  className = '',
  compact = false,
}) => {
  const isDark = theme !== 'atelier';
  const [bg, primary, secondary, tertiary] = PALETTES[accent][isDark ? 'dark' : 'light'];

  const elements = useMemo(() => {
    const rng = createRng(seed * 7919 + style.length * 31);
    const W = 800;
    const H = compact ? 220 : 260;

    if (style === 'bauhaus') {
      const cx1 = 110 + rng() * 240;
      const cy1 = 50 + rng() * (H - 100);
      const r1 = 58 + rng() * 68;
      const cx2 = 430 + rng() * 250;
      const cy2 = 40 + rng() * (H - 80);
      const r2 = 45 + rng() * 72;
      const rectX = 240 + rng() * 220;
      const rectY = 20 + rng() * 60;
      const rectW = 120 + rng() * 140;
      const rectH = 120 + rng() * 100;
      const lineY = 45 + rng() * (H - 90);
      const dotX = 60 + rng() * 680;
      const dotY = 40 + rng() * (H - 80);

      return (
        <>
          <rect width={W} height={H} fill={bg} />
          {/* Architectural drafting lines */}
          <g stroke={isDark ? 'rgba(255,255,255,0.08)' : 'rgba(28,25,23,0.08)'} strokeWidth="1">
            {[160, 320, 480, 640].map((x) => (
              <line key={x} x1={x} y1={0} x2={x} y2={H} />
            ))}
            <line x1={0} y1={lineY} x2={W} y2={lineY} />
          </g>
          {/* Main Bauhaus shapes */}
          <rect
            x={rectX}
            y={rectY}
            width={rectW}
            height={rectH}
            rx={6}
            fill={secondary}
            fillOpacity={isDark ? 0.28 : 0.24}
          />
          <circle cx={cx1} cy={cy1} r={r1} fill={primary} fillOpacity={isDark ? 0.78 : 0.85} />
          <path
            d={`M ${cx2 - r2} ${cy2} A ${r2} ${r2} 0 0 1 ${cx2 + r2} ${cy2} Z`}
            fill={tertiary}
            fillOpacity={isDark ? 0.65 : 0.75}
            transform={`rotate(${Math.floor(rng() * 4) * 90} ${cx2} ${cy2})`}
          />
          <circle
            cx={cx1 + r1 * 0.55}
            cy={cy1 - r1 * 0.25}
            r={r1 * 0.42}
            fill="none"
            stroke={isDark ? '#F5F0E6' : '#1C1917'}
            strokeWidth="1.5"
            strokeOpacity="0.45"
          />
          {/* Crosshair accent */}
          <g stroke={isDark ? '#F5F0E6' : '#1C1917'} strokeWidth="1.2" strokeOpacity="0.45">
            <line x1={dotX - 10} y1={dotY} x2={dotX + 10} y2={dotY} />
            <line x1={dotX} y1={dotY - 10} x2={dotX} y2={dotY + 10} />
            <circle cx={dotX} cy={dotY} r="3.5" fill={primary} stroke="none" />
          </g>
          {/* Diagonal editorial line */}
          <line
            x1={cx1 - 80}
            y1={H}
            x2={cx2 + 90}
            y2={0}
            stroke={primary}
            strokeWidth="1.25"
            strokeOpacity="0.4"
            strokeDasharray="4 6"
          />
        </>
      );
    }

    if (style === 'topography') {
      const peak1X = 180 + rng() * 180;
      const peak1Y = 60 + rng() * (H - 120);
      const peak2X = 500 + rng() * 190;
      const peak2Y = 50 + rng() * (H - 100);
      const rings = [24, 48, 76, 108, 144, 186, 232];

      return (
        <>
          <rect width={W} height={H} fill={bg} />
          <g fill="none">
            {rings.map((r, i) => {
              const rx = r * (1.35 + rng() * 0.25);
              const ry = r * (0.72 + rng() * 0.2);
              const rot = -22 + rng() * 44;
              return (
                <ellipse
                  key={`p1-${i}`}
                  cx={peak1X}
                  cy={peak1Y}
                  rx={rx}
                  ry={ry}
                  transform={`rotate(${rot} ${peak1X} ${peak1Y})`}
                  stroke={primary}
                  strokeWidth={i === 0 ? 1.8 : 1.1}
                  strokeOpacity={0.62 - i * 0.065}
                />
              );
            })}
            {rings.slice(0, 6).map((r, i) => {
              const rx = r * (1.2 + rng() * 0.3);
              const ry = r * (0.78 + rng() * 0.18);
              const rot = -30 + rng() * 60;
              return (
                <ellipse
                  key={`p2-${i}`}
                  cx={peak2X}
                  cy={peak2Y}
                  rx={rx}
                  ry={ry}
                  transform={`rotate(${rot} ${peak2X} ${peak2Y})`}
                  stroke={secondary}
                  strokeWidth="1.15"
                  strokeOpacity={0.55 - i * 0.06}
                  strokeDasharray={i % 2 === 1 ? '5 4' : undefined}
                />
              );
            })}
          </g>
          {/* Elevation markers */}
          <circle cx={peak1X} cy={peak1Y} r="4" fill={primary} />
          <circle cx={peak2X} cy={peak2Y} r="3.5" fill={tertiary} />
          <text
            x={peak1X + 10}
            y={peak1Y + 4}
            fill={isDark ? 'rgba(255,255,255,0.45)' : 'rgba(28,25,23,0.45)'}
            fontSize="10"
            fontFamily="JetBrains Mono, monospace"
          >
            {Math.floor(1100 + rng() * 1400)}m
          </text>
        </>
      );
    }

    if (style === 'constellation') {
      const pts = Array.from({ length: 12 }, (_, idx) => ({
        x: 65 + (idx / 11) * 670 + (rng() - 0.5) * 45,
        y: 35 + rng() * (H - 70),
        r: idx % 3 === 0 ? 5.2 : 2.6 + rng() * 2,
      }));
      const orbitX = 280 + rng() * 240;
      const orbitY = H * 0.55;

      return (
        <>
          <rect width={W} height={H} fill={bg} />
          <g
            fill="none"
            stroke={isDark ? 'rgba(255,255,255,0.1)' : 'rgba(28,25,23,0.1)'}
            strokeWidth="1"
          >
            <circle cx={orbitX} cy={orbitY} r={85} strokeDasharray="3 5" />
            <circle cx={orbitX} cy={orbitY} r={155} />
            <circle cx={orbitX} cy={orbitY} r={235} strokeDasharray="2 7" />
          </g>
          <g stroke={primary} strokeWidth="1.2" strokeOpacity="0.45">
            {pts.slice(0, -1).map((p, i) => {
              const next = pts[i + 1];
              return <line key={`l-${i}`} x1={p.x} y1={p.y} x2={next.x} y2={next.y} />;
            })}
            <line
              x1={pts[2].x}
              y1={pts[2].y}
              x2={pts[7].x}
              y2={pts[7].y}
              stroke={secondary}
              strokeDasharray="4 4"
            />
          </g>
          {pts.map((p, i) => (
            <g key={`pt-${i}`}>
              {i % 3 === 0 && (
                <circle cx={p.x} cy={p.y} r={p.r * 2.4} fill={primary} fillOpacity="0.18" />
              )}
              <circle
                cx={p.x}
                cy={p.y}
                r={p.r}
                fill={i % 4 === 0 ? secondary : i % 2 === 0 ? primary : tertiary}
              />
            </g>
          ))}
        </>
      );
    }

    // monolith
    const cols = Array.from({ length: 7 }, (_, i) => {
      const w = 65 + rng() * 95;
      const h = 80 + rng() * (H - 60);
      const x = 40 + i * 104 + (rng() - 0.5) * 24;
      const y = H - h + (rng() * 35);
      return { x, y, w, h, color: i % 3 === 0 ? primary : i % 3 === 1 ? secondary : tertiary };
    });

    return (
      <>
        <rect width={W} height={H} fill={bg} />
        <polygon
          points={`0,${H} ${W * 0.45},0 ${W * 0.78},0 ${W * 0.35},${H}`}
          fill={primary}
          fillOpacity={isDark ? 0.1 : 0.08}
        />
        {cols.map((c, i) => (
          <rect
            key={i}
            x={c.x}
            y={c.y}
            width={c.w}
            height={c.h}
            rx={3}
            fill={c.color}
            fillOpacity={0.22 + (i % 3) * 0.18}
          />
        ))}
        <line
          x1={0}
          y1={H * 0.62}
          x2={W}
          y2={H * 0.62}
          stroke={isDark ? 'rgba(255,255,255,0.18)' : 'rgba(28,25,23,0.16)'}
          strokeWidth="1"
        />
      </>
    );
  }, [style, seed, bg, primary, secondary, tertiary, isDark, compact]);

  if (style === 'none') return null;

  return (
    <div className={`relative overflow-hidden select-none ${className}`}>
      <svg
        viewBox={`0 0 800 ${compact ? 220 : 260}`}
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full block"
        aria-hidden="true"
      >
        {elements}
      </svg>
    </div>
  );
};
