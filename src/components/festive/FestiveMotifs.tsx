/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useId } from 'react';
import { FESTIVE_CONFIG } from '../../config/festive.config';

interface FestiveStarMotifProps {
  className?: string;
  twinkle?: boolean;
}

/** Crisp 8-point / 4-point faceted Bethlehem star SVG motif. */
export function FestiveStarMotif({
  className = 'w-4 h-4 text-[#D4AF37]',
  twinkle = false,
}: FestiveStarMotifProps) {
  if (!FESTIVE_CONFIG.enabled) return null;

  return (
    <svg
      aria-hidden="true"
      data-festive-component="star-motif"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={`${className} ${twinkle ? 'festive-anim-twinkle' : ''}`}
    >
      <path d="M12 1.2 L14.4 9.2 L22.8 12 L14.4 14.8 L12 22.8 L9.6 14.8 L1.2 12 L9.6 9.2 Z" />
      <path
        d="M12 4.8 L13.1 10.7 L19.2 12 L13.1 13.3 L12 19.2 L10.9 13.3 L4.8 12 L10.9 10.7 Z"
        fill="#FFFBE9"
        opacity="0.55"
      />
    </svg>
  );
}

interface FestiveCornerGarlandProps {
  variant?: 'light' | 'dark';
  position?: 'top-right' | 'bottom-right';
  className?: string;
}

/**
 * Rich shaded evergreen pine bough with holly leaves, crimson berries,
 * and a hanging shaded Christmas bauble for card and panel corners.
 */
export function FestiveCornerGarland({
  variant = 'light',
  position = 'top-right',
  className = '',
}: FestiveCornerGarlandProps) {
  const uid = useId().replace(/:/g, '');
  if (!FESTIVE_CONFIG.enabled) return null;

  const isBottom = position === 'bottom-right';

  return (
    <div
      aria-hidden="true"
      data-festive-component="corner-garland"
      className={`pointer-events-none select-none ${className}`}
    >
      <svg
        viewBox="0 0 112 88"
        fill="none"
        className={`w-full h-full overflow-visible ${isBottom ? '-scale-y-100' : ''}`}
      >
        <defs>
          <radialGradient id={`cg-bauble-${uid}`} cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#FFA2AD" />
            <stop offset="50%" stopColor="#C81E32" />
            <stop offset="100%" stopColor="#6E0916" />
          </radialGradient>
          <radialGradient id={`cg-gold-${uid}`} cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#FFF7C8" />
            <stop offset="55%" stopColor="#E4B53B" />
            <stop offset="100%" stopColor="#946510" />
          </radialGradient>
        </defs>

        {/* Lush layered pine needles */}
        <path
          d="M108 6 C82 9 62 20 42 36"
          stroke="#063B27"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M98 11 C88 2 76 6 72 17 C83 19 93 17 98 11 Z"
          fill="#156C47"
        />
        <path
          d="M78 21 C64 14 54 20 53 31 C65 32 74 28 78 21 Z"
          fill="#0E553A"
        />
        <path
          d="M84 22 C82 36 92 46 105 42 C102 31 94 24 84 22 Z"
          fill="#1B7A50"
        />
        <path
          d="M60 28 L45 24 M55 32 L40 35 M49 36 L39 46 M68 18 L57 11"
          stroke={variant === 'dark' ? '#369469' : '#1B7A50'}
          strokeWidth="2.1"
          strokeLinecap="round"
        />

        {/* Hanging mini bauble & golden accent */}
        <g className="festive-anim-sway">
          <line x1="78" y1="22" x2="78" y2="41" stroke="#E2B94D" strokeWidth="1.2" />
          <rect x="75.5" y="40" width="5" height="3.2" rx="1" fill="#F7D774" />
          <circle cx="78" cy="52" r="9.2" fill={`url(#cg-bauble-${uid})`} />
          <circle cx="74.8" cy="48.5" r="2.6" fill="#FFFFFF" opacity="0.45" />
        </g>

        <g className="festive-anim-sway" style={{ animationDelay: '0.9s' }}>
          <line x1="56" y1="28" x2="56" y2="41" stroke="#E2B94D" strokeWidth="1" />
          <circle cx="56" cy="47" r="6" fill={`url(#cg-gold-${uid})`} />
          <circle cx="54" cy="45" r="1.8" fill="#FFFFFF" opacity="0.55" />
        </g>

        {/* Glossy red holly berries */}
        <circle cx="70" cy="21" r="3" fill="#D12638" />
        <circle cx="76" cy="24" r="2.7" fill="#B81D2B" />
        <circle cx="71.5" cy="27" r="2.6" fill="#DC3545" />
        <circle cx="69" cy="20" r="0.9" fill="#FFD1D6" opacity="0.85" />
      </svg>
    </div>
  );
}

interface FestiveDividerProps {
  variant?: 'light' | 'dark';
  className?: string;
}

/**
 * Celebratory pine garland, holly berries, and centered golden ornament divider
 * suitable for footer caps and major section transitions.
 */
export function FestiveDivider({
  variant = 'dark',
  className = '',
}: FestiveDividerProps) {
  const uid = useId().replace(/:/g, '');
  if (!FESTIVE_CONFIG.enabled) return null;

  const lineClass = variant === 'dark' ? 'bg-[#D4AF37]/35' : 'bg-[#D5CEC7]';

  return (
    <div
      aria-hidden="true"
      data-festive-component="festive-divider"
      className={`pointer-events-none select-none flex items-center justify-center gap-3 ${className}`}
    >
      <span className={`h-px flex-1 max-w-[180px] ${lineClass}`} />
      <svg viewBox="0 0 180 34" fill="none" className="w-40 sm:w-48 h-8 shrink-0 overflow-visible">
        <defs>
          <radialGradient id={`div-gold-${uid}`} cx="35%" cy="35%" r="70%">
            <stop offset="0%" stopColor="#FFF7C8" />
            <stop offset="55%" stopColor="#E4B53B" />
            <stop offset="100%" stopColor="#8E6010" />
          </radialGradient>
        </defs>
        {/* Left pine bough */}
        <path
          d="M12 17 C36 11 58 14 78 17"
          stroke="#156C47"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path d="M26 15 L18 8 M42 14 L34 6 M58 15 L50 8 M36 16 L28 24 M54 16 L46 25" stroke="#289463" strokeWidth="2.2" strokeLinecap="round" />
        {/* Right pine bough */}
        <path
          d="M168 17 C144 11 122 14 102 17"
          stroke="#156C47"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path d="M154 15 L162 8 M138 14 L146 6 M122 15 L130 8 M144 16 L152 24 M126 16 L134 25" stroke="#289463" strokeWidth="2.2" strokeLinecap="round" />

        {/* Berries */}
        <circle cx="66" cy="14" r="2.7" fill="#D12638" />
        <circle cx="71" cy="18" r="2.4" fill="#B81D2B" />
        <circle cx="114" cy="14" r="2.7" fill="#D12638" />
        <circle cx="109" cy="18" r="2.4" fill="#B81D2B" />

        {/* Center Golden Bauble / Star Emblem */}
        <circle cx="90" cy="17" r="9.5" fill={`url(#div-gold-${uid})`} />
        <path
          d="M90 10 L91.8 15.2 L97 17 L91.8 18.8 L90 24 L88.2 18.8 L83 17 L88.2 15.2 Z"
          fill="#FFFBE9"
        />
      </svg>
      <span className={`h-px flex-1 max-w-[180px] ${lineClass}`} />
    </div>
  );
}
