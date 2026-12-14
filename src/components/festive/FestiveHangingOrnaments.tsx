/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useId } from 'react';
import { FESTIVE_CONFIG } from '../../config/festive.config';

interface FestiveHangingOrnamentsProps {
  position?: 'top-left' | 'top-right';
  variant?: 'dark' | 'light';
  className?: string;
}

/**
 * Dimensional, shaded hanging Christmas baubles inspired by classic ornament sets:
 * a glossy striped crimson-and-gold sphere paired with a lush evergreen snowflake sphere.
 */
export function FestiveHangingOrnaments({
  position = 'top-left',
  variant = 'dark',
  className = '',
}: FestiveHangingOrnamentsProps) {
  const uid = useId().replace(/:/g, '');
  if (!FESTIVE_CONFIG.enabled) return null;

  const isRight = position === 'top-right';
  const cordColor = variant === 'dark' ? '#E9CA6B' : '#9E7730';

  return (
    <div
      aria-hidden="true"
      data-festive-component={`hanging-ornaments-${position}`}
      className={`pointer-events-none select-none ${className}`}
    >
      <svg
        viewBox="0 0 132 152"
        fill="none"
        className={`w-full h-full overflow-visible ${isRight ? '-scale-x-100' : ''}`}
      >
        <defs>
          <radialGradient id={`orn-red-${uid}`} cx="34%" cy="30%" r="72%">
            <stop offset="0%" stopColor="#FFA2AD" />
            <stop offset="44%" stopColor="#C81E32" />
            <stop offset="100%" stopColor="#610815" />
          </radialGradient>

          <radialGradient id={`orn-green-${uid}`} cx="34%" cy="30%" r="72%">
            <stop offset="0%" stopColor="#72D39F" />
            <stop offset="48%" stopColor="#126846" />
            <stop offset="100%" stopColor="#05301F" />
          </radialGradient>

          <linearGradient id={`orn-cap-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#9E7621" />
            <stop offset="45%" stopColor="#FFF0A8" />
            <stop offset="100%" stopColor="#B88725" />
          </linearGradient>

          <clipPath id={`orn-clip-red-${uid}`}>
            <circle cx="38" cy="88" r="22" />
          </clipPath>
        </defs>

        {/* Primary Larger Striped Crimson & Gold Bauble */}
        <g className="festive-anim-sway">
          <line x1="38" y1="0" x2="38" y2="57" stroke={cordColor} strokeWidth="1.4" />
          {/* Crimson satin bow on cap */}
          <path
            d="M38 59 C28 52 24 61 34 62 M38 59 C48 52 52 61 42 62"
            stroke="#D92D40"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          <circle cx="38" cy="57" r="3" fill="none" stroke={`url(#orn-cap-${uid})`} strokeWidth="1.6" />
          <rect x="33" y="59" width="10" height="6.5" rx="1.6" fill={`url(#orn-cap-${uid})`} />

          {/* Sphere body + warm gold diagonal ribbon bands */}
          <circle cx="38" cy="88" r="22" fill={`url(#orn-red-${uid})`} />
          <g clipPath={`url(#orn-clip-red-${uid})`} opacity="0.86">
            <path d="M12 79 Q38 92 64 79" stroke="#F7D774" strokeWidth="4.2" fill="none" />
            <path d="M12 96 Q38 109 64 96" stroke="#FFF4C8" strokeWidth="2.5" fill="none" />
          </g>
          {/* Specular glass reflection */}
          <ellipse cx="29" cy="79" rx="5.5" ry="9.5" transform="rotate(-24 29 79)" fill="#FFFFFF" opacity="0.34" />
        </g>

        {/* Secondary Staggered Evergreen Medallion Bauble */}
        <g className="festive-anim-sway" style={{ animationDelay: '1.15s' }}>
          <line x1="88" y1="0" x2="88" y2="38" stroke={cordColor} strokeWidth="1.25" />
          <circle cx="88" cy="38" r="2.4" fill="none" stroke={`url(#orn-cap-${uid})`} strokeWidth="1.4" />
          <rect x="84" y="40" width="8" height="5" rx="1.2" fill={`url(#orn-cap-${uid})`} />

          <circle cx="88" cy="61" r="16.5" fill={`url(#orn-green-${uid})`} />
          {/* Crisp gold Bethlehem snowflake crest */}
          <path
            d="M88 51 V71 M78 61 H98 M81.5 54.5 L94.5 67.5 M94.5 54.5 L81.5 67.5"
            stroke="#FFF4C2"
            strokeWidth="1.4"
            strokeLinecap="round"
            opacity="0.92"
          />
          <circle cx="88" cy="61" r="3.2" fill="#F7D774" />
          <ellipse cx="81" cy="54" rx="4" ry="6.8" transform="rotate(-24 81 54)" fill="#FFFFFF" opacity="0.32" />
        </g>

        {/* Petite Hanging Gold Drop / Star Glint */}
        <g className="festive-anim-twinkle">
          <path
            d="M112 18 L114.2 23.8 L120 26 L114.2 28.2 L112 34 L109.8 28.2 L104 26 L109.8 23.8 Z"
            fill="#F7D774"
          />
        </g>
      </svg>
    </div>
  );
}
