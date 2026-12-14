/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useId } from 'react';
import { FESTIVE_CONFIG } from '../../config/festive.config';

interface FestiveGiftClusterProps {
  tone?: 'dark' | 'light';
  className?: string;
}

/**
 * Dimensional wrapped Christmas gift boxes with striped and polka-dot paper,
 * satin ribbons, and festive bows.
 */
export function FestiveGiftCluster({
  tone = 'dark',
  className = '',
}: FestiveGiftClusterProps) {
  const uid = useId().replace(/:/g, '');
  if (!FESTIVE_CONFIG.enabled) return null;

  return (
    <div
      aria-hidden="true"
      data-festive-component="gift-cluster"
      className={`pointer-events-none select-none ${className}`}
    >
      <svg viewBox="0 0 156 108" fill="none" className="w-full h-full overflow-visible">
        <defs>
          <linearGradient id={`gift-red-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#DB3040" />
            <stop offset="100%" stopColor="#8E0E1C" />
          </linearGradient>
          <linearGradient id={`gift-green-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1B7A50" />
            <stop offset="100%" stopColor="#073D27" />
          </linearGradient>
          <linearGradient id={`gift-cream-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFF8E2" />
            <stop offset="100%" stopColor="#E6C98B" />
          </linearGradient>
        </defs>

        {/* Ground shadow */}
        <ellipse
          cx="78"
          cy="99"
          rx="68"
          ry="7"
          fill={tone === 'dark' ? '#190106' : '#5B0617'}
          opacity={tone === 'dark' ? '0.45' : '0.12'}
        />

        {/* Back Tall Evergreen Polka-Dot Parcel */}
        <g transform="translate(18, 22)">
          <rect x="0" y="14" width="52" height="58" rx="4" fill={`url(#gift-green-${uid})`} />
          <circle cx="11" cy="28" r="2.2" fill="#F7D774" opacity="0.82" />
          <circle cx="40" cy="34" r="2.2" fill="#F7D774" opacity="0.82" />
          <circle cx="13" cy="54" r="2.2" fill="#F7D774" opacity="0.82" />
          <circle cx="38" cy="60" r="2.2" fill="#F7D774" opacity="0.82" />
          <rect x="-2.5" y="8" width="57" height="10" rx="2.5" fill="#1E8759" />
          {/* Crimson ribbon */}
          <rect x="21" y="8" width="10" height="64" fill="#D62839" />
          <rect x="-2" y="38" width="56" height="7" fill="#D62839" opacity="0.85" />
          {/* Bow */}
          <path
            d="M26 8 C17 -3 9 5 19 9 M26 8 C35 -3 43 5 33 9"
            fill="none"
            stroke="#E63946"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <circle cx="26" cy="7.5" r="3" fill="#B81D2B" />
        </g>

        {/* Center Foreground Crimson Gift with Gold Ribbon */}
        <g transform="translate(56, 44)">
          <rect x="0" y="12" width="54" height="42" rx="4" fill={`url(#gift-red-${uid})`} />
          <rect x="-2.5" y="7" width="59" height="9" rx="2.5" fill="#E63946" />
          <rect x="22" y="7" width="10" height="47" fill="#F7D774" />
          <rect x="0" y="29" width="54" height="6" fill="#F7D774" opacity="0.92" />
          <path
            d="M27 7 C17 -4 8 4 19 8 M27 7 C37 -4 46 4 35 8"
            fill="none"
            stroke="#FFE99A"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <circle cx="27" cy="6.5" r="3.2" fill="#D4AF37" />
        </g>

        {/* Right Petite Cream & Gold Gift with Evergreen Bow */}
        <g transform="translate(102, 56)">
          <rect x="0" y="10" width="38" height="32" rx="3.5" fill={`url(#gift-cream-${uid})`} />
          <rect x="-2" y="5.5" width="42" height="7.5" rx="2" fill="#FFFDF4" />
          <rect x="15" y="5.5" width="8" height="36.5" fill="#0E553A" />
          <path
            d="M19 5.5 C12 -2 6 4 13 6.5 M19 5.5 C26 -2 32 4 25 6.5"
            fill="none"
            stroke="#1B7A50"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <circle cx="19" cy="5.5" r="2.6" fill="#0E553A" />
        </g>
      </svg>
    </div>
  );
}
