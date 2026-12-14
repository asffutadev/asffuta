/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { FESTIVE_CONFIG } from '../../config/festive.config';

interface FestiveStringLightsProps {
  variant?: 'dark' | 'light';
  density?: 'full' | 'compact';
  className?: string;
}

interface BulbPoint {
  x: number;
  y: number;
  angle: number;
  tone: 'gold' | 'crimson' | 'evergreen' | 'ivory';
  phase: 'a' | 'b';
  delay: string;
}

interface ArchSpec {
  x0: number;
  y0: number;
  cx: number;
  cy: number;
  x1: number;
  y1: number;
}

const TONES: readonly BulbPoint['tone'][] = ['crimson', 'gold', 'evergreen', 'ivory'];
const SAMPLES_FOUR = [0.15, 0.39, 0.61, 0.85] as const;
const SAMPLES_THREE = [0.2, 0.5, 0.8] as const;

function buildArches(width: number, count: number, peakY: number, sagY: number): ArchSpec[] {
  const step = width / count;
  return Array.from({ length: count }, (_, idx) => {
    const x0 = idx * step;
    const x1 = (idx + 1) * step;
    return {
      x0,
      y0: peakY,
      cx: (x0 + x1) / 2,
      cy: sagY,
      x1,
      y1: peakY,
    };
  });
}

function buildWirePath(arches: readonly ArchSpec[]): string {
  if (arches.length === 0) return '';
  return arches
    .map((arch, idx) =>
      idx === 0
        ? `M${arch.x0.toFixed(1)} ${arch.y0.toFixed(1)} Q${arch.cx.toFixed(1)} ${arch.cy.toFixed(1)} ${arch.x1.toFixed(1)} ${arch.y1.toFixed(1)}`
        : `Q${arch.cx.toFixed(1)} ${arch.cy.toFixed(1)} ${arch.x1.toFixed(1)} ${arch.y1.toFixed(1)}`
    )
    .join(' ');
}

function buildBulbsForArches(arches: readonly ArchSpec[], samples: readonly number[]): BulbPoint[] {
  const points: BulbPoint[] = [];
  let bulbIdx = 0;

  for (const arch of arches) {
    for (const t of samples) {
      const omt = 1 - t;
      const x = omt * omt * arch.x0 + 2 * omt * t * arch.cx + t * t * arch.x1;
      const y = omt * omt * arch.y0 + 2 * omt * t * arch.cy + t * t * arch.y1;
      const dx = 2 * omt * (arch.cx - arch.x0) + 2 * t * (arch.x1 - arch.cx);
      const dy = 2 * omt * (arch.cy - arch.y0) + 2 * t * (arch.y1 - arch.cy);
      // Gentle natural gravity swing weighted slightly by wire slope
      const angle = Math.max(-8, Math.min(8, -Math.atan2(dy, dx) * (180 / Math.PI) * 0.42));

      points.push({
        x,
        y,
        angle,
        tone: TONES[bulbIdx % TONES.length],
        phase: bulbIdx % 2 === 0 ? 'a' : 'b',
        delay: `${((bulbIdx * 0.27) % 1.45).toFixed(2)}s`,
      });
      bulbIdx += 1;
    }
  }

  return points;
}

const TONE_PALETTE: Record<
  BulbPoint['tone'],
  { light: string; mid: string; deep: string; halo: string }
> = {
  gold: { light: '#FFF8CE', mid: '#F7D774', deep: '#C98A1A', halo: '#F7D774' },
  crimson: { light: '#FFB0B8', mid: '#E03146', deep: '#8B0F20', halo: '#E84A5F' },
  evergreen: { light: '#98F0C2', mid: '#1E8A56', deep: '#0A4B2E', halo: '#2DAE71' },
  ivory: { light: '#FFFFFF', mid: '#FFF4D2', deep: '#D8B979', halo: '#FFF5CF' },
};

export function FestiveStringLights({
  variant = 'dark',
  density = 'full',
  className = '',
}: FestiveStringLightsProps) {
  const uid = useId().replace(/:/g, '');
  const containerRef = useRef<HTMLDivElement>(null);
  const isCompact = density === 'compact';

  const [measuredSize, setMeasuredSize] = useState<{ width: number; height: number }>(() => ({
    width: isCompact ? 360 : 1080,
    height: isCompact ? 34 : 46,
  }));

  useEffect(() => {
    if (!FESTIVE_CONFIG.enabled) return;
    const el = containerRef.current;
    if (!el) return;

    const updateMeasurement = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 20 && rect.height > 10) {
        const nextW = Math.round(rect.width);
        const nextH = Math.round(rect.height);
        setMeasuredSize((prev) =>
          prev.width === nextW && prev.height === nextH ? prev : { width: nextW, height: nextH }
        );
      }
    };

    updateMeasurement();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(() => {
        updateMeasurement();
      });
      observer.observe(el);
      return () => observer.disconnect();
    }

    if (typeof window !== 'undefined') {
      window.addEventListener('resize', updateMeasurement);
      return () => window.removeEventListener('resize', updateMeasurement);
    }

    return undefined;
  }, [isCompact]);

  const geometry = useMemo(() => {
    const svgW = Math.max(160, measuredSize.width);
    const svgH = Math.max(isCompact ? 30 : 36, measuredSize.height);
    const targetSpan = isCompact ? 155 : 225;
    const archCount = Math.max(2, Math.min(8, Math.round(svgW / targetSpan)));
    const archSpan = svgW / archCount;

    // Proportional uniform scale so bulb & socket stay crisp inside container height without stretching
    const bulbScale = Number(
      Math.min(isCompact ? 0.96 : 1.12, Math.max(0.76, svgH / 40)).toFixed(2)
    );
    const peakY = Math.max(4, Math.round(svgH * 0.14));
    const maxSafeSag = Math.max(peakY + 8, svgH - Math.ceil(15.5 * bulbScale));
    const sagY = Math.min(maxSafeSag, Math.max(peakY + 9, Math.round(svgH * 0.56)));

    const samples = archSpan < 115 ? SAMPLES_THREE : SAMPLES_FOUR;
    const arches = buildArches(svgW, archCount, peakY, sagY);
    const wirePath = buildWirePath(arches);
    const bulbs = buildBulbsForArches(arches, samples);

    return {
      viewBox: `0 0 ${svgW} ${svgH}`,
      wirePath,
      bulbs,
      bulbScale,
    };
  }, [measuredSize.width, measuredSize.height, isCompact]);

  if (!FESTIVE_CONFIG.enabled) return null;

  const isDark = variant === 'dark';
  const wireColor = isDark ? '#1A241E' : '#2C2224';
  const wireHighlight = isDark ? 'rgba(212, 175, 55, 0.42)' : 'rgba(91, 6, 23, 0.25)';
  const socketBody = isDark ? '#323E37' : '#2E3B33';
  const socketRim = isDark ? '#D4AF37' : '#8A6D3B';

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      data-festive-component="string-lights"
      className={`pointer-events-none select-none overflow-hidden ${className}`}
    >
      <svg
        viewBox={geometry.viewBox}
        preserveAspectRatio="xMidYMin meet"
        className="w-full h-full block overflow-visible"
      >
        <defs>
          {TONES.map((tone) => {
            const p = TONE_PALETTE[tone];
            return (
              <React.Fragment key={tone}>
                <radialGradient id={`fsl-halo-${tone}-${uid}`} cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor={p.light} stopOpacity={isDark ? '0.82' : '0.52'} />
                  <stop offset="48%" stopColor={p.halo} stopOpacity={isDark ? '0.35' : '0.18'} />
                  <stop offset="100%" stopColor={p.halo} stopOpacity="0" />
                </radialGradient>
                <radialGradient id={`fsl-bulb-${tone}-${uid}`} cx="36%" cy="32%" r="72%">
                  <stop offset="0%" stopColor={p.light} />
                  <stop offset="48%" stopColor={p.mid} />
                  <stop offset="100%" stopColor={p.deep} />
                </radialGradient>
              </React.Fragment>
            );
          })}
        </defs>

        {/* Braided cord shadow + warm metallic thread highlight */}
        <path
          d={geometry.wirePath}
          fill="none"
          stroke={wireColor}
          strokeWidth={isCompact ? 1.9 : 2.1}
          strokeLinecap="round"
        />
        <path
          d={geometry.wirePath}
          fill="none"
          stroke={wireHighlight}
          strokeWidth={isCompact ? 0.75 : 0.85}
          strokeLinecap="round"
        />

        {geometry.bulbs.map((bulb, idx) => {
          const animClass = bulb.phase === 'a' ? 'festive-anim-bulb-a' : 'festive-anim-bulb-b';

          return (
            <g
              key={idx}
              transform={`translate(${bulb.x.toFixed(1)}, ${bulb.y.toFixed(1)}) rotate(${bulb.angle.toFixed(1)}) scale(${geometry.bulbScale})`}
            >
              {/* Inner animated group keeps CSS pulse transform separate from SVG translate/rotate */}
              <g className={animClass} style={{ animationDelay: bulb.delay }}>
                {/* Luminous ambient halo */}
                <circle cx="0" cy="9.5" r="14.5" fill={`url(#fsl-halo-${bulb.tone}-${uid})`} />

                {/* Socket stem & brass collar */}
                <rect x="-2.5" y="-1" width="5" height="4.2" rx="1" fill={socketBody} />
                <rect x="-2.9" y="2.4" width="5.8" height="1.6" rx="0.6" fill={socketRim} />

                {/* Volumetric teardrop Christmas bulb */}
                <path
                  d="M-2.5 3.8 C-4.9 6.6 -5.1 11.2 -2.1 13.8 C-0.9 14.9 0.9 14.9 2.1 13.8 C5.1 11.2 4.9 6.6 2.5 3.8 Z"
                  fill={`url(#fsl-bulb-${bulb.tone}-${uid})`}
                />

                {/* Crisp specular highlight streak */}
                <path
                  d="M-1.8 5.4 C-2.8 7.3 -2.6 10.1 -1.2 11.7"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="1.05"
                  strokeLinecap="round"
                  opacity="0.9"
                />
              </g>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
