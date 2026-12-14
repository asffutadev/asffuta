/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useReducedMotion } from 'motion/react';
import { FESTIVE_CONFIG } from '../../config/festive.config';

interface FestiveSnowfallProps {
  intensity?: 'subtle' | 'minimal';
  className?: string;
}

interface FlakeSpec {
  left: string;
  size: number;
  duration: string;
  delay: string;
  opacity: number;
  driftX: string;
  rot: string;
  kind: 'snowflake' | 'confetti-gold' | 'confetti-berry' | 'dot';
  desktopOnly?: boolean;
}

const FLAKES: readonly FlakeSpec[] = [
  { left: '7%', size: 12, duration: '15s', delay: '-2s', opacity: 0.62, driftX: '16px', rot: '110deg', kind: 'snowflake' },
  { left: '16%', size: 6, duration: '17s', delay: '-7s', opacity: 0.55, driftX: '-12px', rot: '140deg', kind: 'confetti-gold' },
  { left: '26%', size: 10, duration: '14s', delay: '-4s', opacity: 0.5, driftX: '12px', rot: '90deg', kind: 'snowflake', desktopOnly: true },
  { left: '38%', size: 5, duration: '19s', delay: '-11s', opacity: 0.45, driftX: '18px', rot: '160deg', kind: 'dot', desktopOnly: true },
  { left: '49%', size: 6, duration: '16s', delay: '-3s', opacity: 0.58, driftX: '-14px', rot: '130deg', kind: 'confetti-berry' },
  { left: '61%', size: 13, duration: '18s', delay: '-9s', opacity: 0.6, driftX: '15px', rot: '100deg', kind: 'snowflake' },
  { left: '73%', size: 5.5, duration: '15s', delay: '-6s', opacity: 0.52, driftX: '-10px', rot: '150deg', kind: 'confetti-gold', desktopOnly: true },
  { left: '84%', size: 11, duration: '14.5s', delay: '-5s', opacity: 0.58, driftX: '-12px', rot: '95deg', kind: 'snowflake' },
  { left: '93%', size: 4.5, duration: '20s', delay: '-13s', opacity: 0.48, driftX: '14px', rot: '110deg', kind: 'dot', desktopOnly: true },
];

export function FestiveSnowfall({
  intensity = 'subtle',
  className = '',
}: FestiveSnowfallProps) {
  const shouldReduceMotion = Boolean(useReducedMotion());
  if (!FESTIVE_CONFIG.enabled || shouldReduceMotion) return null;

  const activeFlakes = intensity === 'minimal' ? FLAKES.slice(0, 5) : FLAKES;

  return (
    <div
      aria-hidden="true"
      data-festive-component="snowfall"
      className={`festive-snow-layer pointer-events-none select-none overflow-hidden ${className}`}
    >
      {activeFlakes.map((flake, index) => (
        <span
          key={index}
          className={`festive-anim-snow absolute top-0 ${flake.desktopOnly ? 'hidden sm:block' : 'block'}`}
          style={
            {
              left: flake.left,
              '--festive-snow-duration': flake.duration,
              '--festive-snow-delay': flake.delay,
              '--festive-snow-opacity': String(flake.opacity),
              '--festive-snow-drift-x': flake.driftX,
              '--festive-snow-rot': flake.rot,
            } as React.CSSProperties
          }
        >
          {flake.kind === 'snowflake' ? (
            <svg width={flake.size} height={flake.size} viewBox="0 0 24 24" fill="none" className="block">
              <path
                d="M12 2 V22 M3.34 7 L20.66 17 M20.66 7 L3.34 17 M9.5 4.5 L12 7 L14.5 4.5 M9.5 19.5 L12 17 L14.5 19.5 M5.5 9.5 L8.5 10 L7.5 13 M18.5 9.5 L15.5 10 L16.5 13"
                stroke="#FFFBE9"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          ) : flake.kind === 'confetti-gold' ? (
            <span
              className="block rounded-[1px] bg-[#F7D774] shadow-[0_0_6px_rgba(247,215,116,0.45)]"
              style={{ width: `${flake.size}px`, height: `${flake.size * 1.4}px` }}
            />
          ) : flake.kind === 'confetti-berry' ? (
            <span
              className="block rounded-[1px] bg-[#E84A5F]"
              style={{ width: `${flake.size}px`, height: `${flake.size * 1.3}px` }}
            />
          ) : (
            <span
              className="block rounded-full bg-[#FFFBE9]"
              style={{ width: `${flake.size}px`, height: `${flake.size}px` }}
            />
          )}
        </span>
      ))}
    </div>
  );
}
