/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useId } from 'react';
import { FESTIVE_CONFIG } from '../../config/festive.config';

interface FestiveBellsAndSprigProps {
  variant?: 'twin-bells' | 'corner-sprig' | 'candy-cane';
  tone?: 'dark' | 'light';
  className?: string;
}

/**
 * Dimensional golden twin Christmas bells with holly & crimson velvet bow,
 * or peppermint candy-cane + holly corner flourish.
 */
export function FestiveBellsAndSprig({
  variant = 'twin-bells',
  tone = 'dark',
  className = '',
}: FestiveBellsAndSprigProps) {
  const uid = useId().replace(/:/g, '');
  if (!FESTIVE_CONFIG.enabled) return null;

  if (variant === 'corner-sprig' || variant === 'candy-cane') {
    return (
      <div
        aria-hidden="true"
        data-festive-component={variant}
        className={`pointer-events-none select-none ${className}`}
      >
        <svg viewBox="0 0 96 86" fill="none" className="w-full h-full overflow-visible">
          <defs>
            <linearGradient id={`cane-base-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#F1E7D5" />
            </linearGradient>
            <clipPath id={`cane-clip-${uid}`}>
              <path d="M56 68 V31 C56 17 34 17 34 31 C34 35 42 35 42 31 C42 25 48 25 48 31 V68 C48 72 56 72 56 68 Z" />
            </clipPath>
          </defs>

          {/* Lush green holly leaves behind candy cane */}
          <path
            d="M46 42 C30 34 18 41 18 54 C30 57 42 52 46 42 Z"
            fill="#146B47"
            stroke="#063B27"
            strokeWidth="1"
          />
          <path
            d="M54 44 C69 36 81 44 79 56 C67 59 57 54 54 44 Z"
            fill="#0E553A"
            stroke="#063B27"
            strokeWidth="1"
          />

          {/* Peppermint-striped curved candy cane */}
          <g transform="rotate(14 48 44)">
            <path
              d="M56 68 V31 C56 17 34 17 34 31 C34 35 42 35 42 31 C42 25 48 25 48 31 V68 C48 72 56 72 56 68 Z"
              fill={`url(#cane-base-${uid})`}
            />
            <g clipPath={`url(#cane-clip-${uid})`}>
              {[18, 28, 38, 48, 58, 68].map((yPos) => (
                <path
                  key={yPos}
                  d={`M28 ${yPos} L64 ${yPos - 10}`}
                  stroke="#C81E32"
                  strokeWidth="4.6"
                />
              ))}
            </g>
            {/* Satin emerald ribbon bow tied on cane */}
            <path
              d="M52 42 C43 36 39 43 48 44 M52 42 C61 36 65 43 56 44"
              stroke="#1B7A50"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <circle cx="52" cy="43" r="2.6" fill="#F7D774" />
          </g>

          {/* Glossy crimson holly berries */}
          <circle cx="48" cy="46" r="3.4" fill="#D12638" />
          <circle cx="54" cy="48" r="3" fill="#B81D2B" />
          <circle cx="50" cy="52" r="2.8" fill="#DC3545" />
          <circle cx="47" cy="45" r="1" fill="#FFD1D6" opacity="0.85" />
        </svg>
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      data-festive-component="twin-bells"
      className={`pointer-events-none select-none ${className}`}
    >
      <svg viewBox="0 0 112 92" fill="none" className="w-full h-full overflow-visible">
        <defs>
          <linearGradient id={`bell-gold-${uid}`} x1="15%" y1="5%" x2="85%" y2="95%">
            <stop offset="0%" stopColor="#FFF5BE" />
            <stop offset="42%" stopColor="#E9BA40" />
            <stop offset="100%" stopColor="#9A6B12" />
          </linearGradient>
          <linearGradient id={`bell-bow-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#E63946" />
            <stop offset="100%" stopColor="#8E0E1C" />
          </linearGradient>
        </defs>

        {/* Lush Evergreen Holly Leaves */}
        <path
          d="M56 22 C43 9 29 12 27 25 C38 28 49 26 56 22 Z"
          fill="#156C47"
          stroke="#063B27"
          strokeWidth="1"
        />
        <path
          d="M56 22 C69 9 83 12 85 25 C74 28 63 26 56 22 Z"
          fill="#0E553A"
          stroke="#063B27"
          strokeWidth="1"
        />
        <path
          d="M56 20 C48 6 56 2 64 10 C62 16 59 19 56 20 Z"
          fill="#1B7A50"
        />

        {/* Swinging Volumetric Twin Golden Bells */}
        <g className="festive-anim-bell">
          <g transform="rotate(-15 51 28)">
            <circle cx="40" cy="64" r="4" fill="#9A6B12" />
            <path
              d="M40 30 C32 30 28 38 26 51 L21 60 H59 L54 51 C52 38 48 30 40 30 Z"
              fill={`url(#bell-gold-${uid})`}
              stroke={tone === 'dark' ? '#FFF6C8' : '#7C530D'}
              strokeWidth="0.9"
            />
            <ellipse cx="40" cy="60" rx="16" ry="3.2" fill="#634106" />
            <circle cx="40" cy="63" r="3.4" fill="#FFE68D" />
            <path
              d="M34 36 C32 42 31 48 29 55"
              stroke="#FFFFFF"
              strokeWidth="2"
              strokeLinecap="round"
              opacity="0.7"
            />
          </g>

          <g transform="rotate(15 61 28)">
            <circle cx="72" cy="64" r="4" fill="#9A6B12" />
            <path
              d="M72 30 C64 30 60 38 58 51 L53 60 H91 L86 51 C84 38 80 30 72 30 Z"
              fill={`url(#bell-gold-${uid})`}
              stroke={tone === 'dark' ? '#FFF6C8' : '#7C530D'}
              strokeWidth="0.9"
            />
            <ellipse cx="72" cy="60" rx="16" ry="3.2" fill="#634106" />
            <circle cx="72" cy="63" r="3.4" fill="#FFE68D" />
            <path
              d="M66 36 C64 42 63 48 61 55"
              stroke="#FFFFFF"
              strokeWidth="2"
              strokeLinecap="round"
              opacity="0.7"
            />
          </g>
        </g>

        {/* Velvet Crimson Ribbon Bow & Holly Berries */}
        <path
          d="M54 24 C42 14 34 21 38 28 C41 33 50 30 55 26 Z"
          fill={`url(#bell-bow-${uid})`}
        />
        <path
          d="M58 24 C70 14 78 21 74 28 C71 33 62 30 57 26 Z"
          fill={`url(#bell-bow-${uid})`}
        />
        <circle cx="52" cy="21" r="3" fill="#D92638" />
        <circle cx="60" cy="21" r="3" fill="#D92638" />
        <circle cx="56" cy="18" r="3.2" fill="#E63946" />
        <rect x="52" y="21" width="8" height="7" rx="2.5" fill="#B81D2B" />
      </svg>
    </div>
  );
}
