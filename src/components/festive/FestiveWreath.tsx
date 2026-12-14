/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useId } from 'react';
import { FESTIVE_CONFIG } from '../../config/festive.config';

interface FestiveWreathProps {
  tone?: 'dark' | 'light';
  className?: string;
}

/**
 * Lush layered evergreen Christmas wreath adorned with red berries,
 * golden mini baubles, and a crimson velvet bow.
 */
export function FestiveWreath({
  tone = 'dark',
  className = '',
}: FestiveWreathProps) {
  const uid = useId().replace(/:/g, '');
  if (!FESTIVE_CONFIG.enabled) return null;

  return (
    <div
      aria-hidden="true"
      data-festive-component="wreath"
      className={`pointer-events-none select-none ${className}`}
    >
      <svg viewBox="0 0 120 124" fill="none" className="w-full h-full overflow-visible">
        <defs>
          <radialGradient id={`wreath-ring-${uid}`} cx="50%" cy="45%" r="55%">
            <stop offset="55%" stopColor="#1B7A50" />
            <stop offset="82%" stopColor="#0E553A" />
            <stop offset="100%" stopColor="#053321" />
          </radialGradient>
          <linearGradient id={`wreath-bow-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#E63946" />
            <stop offset="55%" stopColor="#B81D2B" />
            <stop offset="100%" stopColor="#7A0B18" />
          </linearGradient>
        </defs>

        {/* Subtle backdrop shadow */}
        <circle
          cx="60"
          cy="60"
          r="43"
          stroke={tone === 'dark' ? 'rgba(0,0,0,0.32)' : 'rgba(91,6,23,0.12)'}
          strokeWidth="16"
        />

        {/* Sculpted evergreen bough ring */}
        <circle
          cx="60"
          cy="58"
          r="38"
          stroke={`url(#wreath-ring-${uid})`}
          strokeWidth="22"
        />
        <circle
          cx="60"
          cy="58"
          r="38"
          stroke="#2FA16D"
          strokeWidth="12"
          strokeDasharray="6 9"
          strokeLinecap="round"
          opacity="0.58"
        />
        <circle
          cx="60"
          cy="58"
          r="33"
          stroke="#063623"
          strokeWidth="5"
          strokeDasharray="4 8"
          strokeLinecap="round"
          opacity="0.7"
        />

        {/* Delicate gold ribbon coil woven around wreath */}
        <circle
          cx="60"
          cy="58"
          r="38"
          stroke="#F7D774"
          strokeWidth="2.1"
          strokeDasharray="14 26"
          strokeLinecap="round"
          opacity="0.88"
        />

        {/* Holly berry clusters & mini golden baubles */}
        {[
          { x: 25, y: 46, type: 'berry' },
          { x: 28, y: 52, type: 'berry' },
          { x: 23, y: 54, type: 'berry' },
          { x: 94, y: 48, type: 'berry' },
          { x: 91, y: 54, type: 'berry' },
          { x: 96, y: 55, type: 'berry' },
          { x: 35, y: 84, type: 'berry' },
          { x: 39, y: 88, type: 'berry' },
          { x: 83, y: 85, type: 'berry' },
          { x: 78, y: 89, type: 'berry' },
          { x: 60, y: 96, type: 'gold' },
          { x: 36, y: 31, type: 'gold' },
          { x: 85, y: 31, type: 'gold' },
          { x: 24, y: 71, type: 'gold' },
          { x: 95, y: 71, type: 'gold' },
        ].map((item, i) =>
          item.type === 'berry' ? (
            <g key={i}>
              <circle cx={item.x} cy={item.y} r="3.2" fill="#D12638" />
              <circle cx={item.x - 1} cy={item.y - 1} r="1" fill="#FFB3BA" opacity="0.85" />
            </g>
          ) : (
            <g key={i}>
              <circle cx={item.x} cy={item.y} r="3.8" fill="#F7D774" />
              <circle cx={item.x - 1.1} cy={item.y - 1.1} r="1.2" fill="#FFFFFF" opacity="0.85" />
            </g>
          )
        )}

        {/* Prominent Crimson Velvet Bow at Crown */}
        <g>
          {/* Trailing ribbons */}
          <path
            d="M57 25 L43 51 L51 48 L54 54 L60 28 Z"
            fill="#9E1322"
          />
          <path
            d="M63 25 L77 51 L69 48 L66 54 L60 28 Z"
            fill="#9E1322"
          />
          {/* Left & Right Bow Loops */}
          <path
            d="M58 22 C44 8 33 15 36 26 C39 35 51 31 58 24 Z"
            fill={`url(#wreath-bow-${uid})`}
          />
          <path
            d="M62 22 C76 8 87 15 84 26 C81 35 69 31 62 24 Z"
            fill={`url(#wreath-bow-${uid})`}
          />
          {/* Center Ribbon Knot */}
          <rect x="54.5" y="17.5" width="11" height="10" rx="3.5" fill="#DC3545" stroke="#8C0D1A" strokeWidth="1" />
          <ellipse cx="58.5" cy="20.5" rx="2.5" ry="1.3" fill="#FFA6AE" opacity="0.7" />
        </g>
      </svg>
    </div>
  );
}
