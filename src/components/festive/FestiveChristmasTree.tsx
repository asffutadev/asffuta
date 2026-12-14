/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useId } from 'react';
import { FESTIVE_CONFIG } from '../../config/festive.config';

interface FestiveChristmasTreeProps {
  variant?: 'scene' | 'compact';
  tone?: 'dark' | 'light';
  className?: string;
}

/**
 * Richly illustrated evergreen Christmas tree with golden star topper,
 * ribbon garland, colorful shaded ornaments, glowing lights, and wrapped gifts.
 */
export function FestiveChristmasTree({
  variant = 'scene',
  tone = 'dark',
  className = '',
}: FestiveChristmasTreeProps) {
  const uid = useId().replace(/:/g, '');
  if (!FESTIVE_CONFIG.enabled) return null;

  const isCompact = variant === 'compact';
  const showWarmBackdropGlow = tone === 'dark';

  return (
    <div
      aria-hidden="true"
      data-festive-component={`christmas-tree-${variant}`}
      className={`pointer-events-none select-none ${className}`}
    >
      <svg viewBox="0 0 180 220" fill="none" className="w-full h-full overflow-visible">
        <defs>
          <radialGradient id={`tree-glow-${uid}`} cx="50%" cy="46%" r="50%">
            <stop offset="0%" stopColor="#F7D774" stopOpacity={showWarmBackdropGlow ? '0.28' : '0.18'} />
            <stop offset="65%" stopColor="#D4AF37" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#D4AF37" stopOpacity="0" />
          </radialGradient>

          <linearGradient id={`tree-bough-${uid}`} x1="25%" y1="0%" x2="80%" y2="100%">
            <stop offset="0%" stopColor="#26875B" />
            <stop offset="55%" stopColor="#0E553A" />
            <stop offset="100%" stopColor="#063623" />
          </linearGradient>

          <linearGradient id={`tree-bough-deep-${uid}`} x1="50%" y1="0%" x2="50%" y2="100%">
            <stop offset="0%" stopColor="#166947" />
            <stop offset="100%" stopColor="#052D1D" />
          </linearGradient>

          <linearGradient id={`tree-star-${uid}`} x1="20%" y1="0%" x2="85%" y2="100%">
            <stop offset="0%" stopColor="#FFF7C8" />
            <stop offset="52%" stopColor="#F7D774" />
            <stop offset="100%" stopColor="#B88318" />
          </linearGradient>

          <radialGradient id={`bauble-red-${uid}`} cx="35%" cy="32%" r="70%">
            <stop offset="0%" stopColor="#FF9CA6" />
            <stop offset="45%" stopColor="#C81E32" />
            <stop offset="100%" stopColor="#6E0A17" />
          </radialGradient>

          <radialGradient id={`bauble-gold-${uid}`} cx="35%" cy="32%" r="70%">
            <stop offset="0%" stopColor="#FFF8CE" />
            <stop offset="48%" stopColor="#E6BA41" />
            <stop offset="100%" stopColor="#8F6112" />
          </radialGradient>

          <radialGradient id={`bauble-ivory-${uid}`} cx="35%" cy="32%" r="70%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="58%" stopColor="#F8E7BF" />
            <stop offset="100%" stopColor="#BA9B62" />
          </radialGradient>

          <linearGradient id={`trunk-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#7C3C15" />
            <stop offset="60%" stopColor="#562400" />
            <stop offset="100%" stopColor="#381600" />
          </linearGradient>
        </defs>

        {/* Soft floor/tree glow */}
        <ellipse cx="90" cy="112" rx="76" ry="88" fill={`url(#tree-glow-${uid})`} />
        <ellipse
          cx="90"
          cy="196"
          rx="66"
          ry="10"
          fill={tone === 'dark' ? '#190106' : '#5B0617'}
          opacity={tone === 'dark' ? '0.45' : '0.12'}
        />

        {/* Wooden Trunk */}
        <rect x="79" y="168" width="22" height="26" rx="3" fill={`url(#trunk-${uid})`} />

        {/* Tier 4 (Bottom lush boughs) */}
        <path
          d="M90 105 C62 128 36 149 22 171 C43 177 65 178 90 177 C115 178 137 177 158 171 C144 149 118 128 90 105 Z"
          fill={`url(#tree-bough-deep-${uid})`}
        />
        <path
          d="M22 171 Q41 180 57 172 Q73 182 90 174 Q107 182 123 172 Q139 180 158 171 C140 151 117 132 90 111 C63 132 40 151 22 171 Z"
          fill={`url(#tree-bough-${uid})`}
        />

        {/* Tier 3 */}
        <path
          d="M90 77 C65 98 44 117 31 138 C51 144 71 145 90 144 C109 145 129 144 149 138 C136 117 115 98 90 77 Z"
          fill={`url(#tree-bough-deep-${uid})`}
        />
        <path
          d="M31 138 Q48 147 64 139 Q77 148 90 140 Q103 148 116 139 Q132 147 149 138 C132 119 114 101 90 83 C66 101 48 119 31 138 Z"
          fill={`url(#tree-bough-${uid})`}
        />

        {/* Tier 2 */}
        <path
          d="M90 50 C70 69 54 85 43 105 C60 111 75 111 90 110 C105 111 120 111 137 105 C126 85 110 69 90 50 Z"
          fill={`url(#tree-bough-deep-${uid})`}
        />
        <path
          d="M43 105 Q57 113 71 105 Q80 113 90 106 Q100 113 109 105 Q123 113 137 105 C124 87 109 71 90 55 C71 71 56 87 43 105 Z"
          fill={`url(#tree-bough-${uid})`}
        />

        {/* Tier 1 (Top Crown) */}
        <path
          d="M90 27 C75 43 63 57 55 75 C67 80 79 80 90 79 C101 80 113 80 125 75 C117 57 105 43 90 27 Z"
          fill={`url(#tree-bough-${uid})`}
        />

        {/* Crisp pine needle accents for depth */}
        <path
          d="M78 57 L71 67 M102 60 L108 69 M63 90 L55 100 M117 90 L126 100 M51 124 L43 134 M128 124 L137 134 M41 157 L33 167 M138 156 L147 166"
          stroke="#4AB682"
          strokeWidth="1.4"
          strokeLinecap="round"
          opacity="0.5"
        />

        {/* Festive Golden Garland Sweeps */}
        <path
          d="M62 68 Q92 84 119 71"
          stroke="#F7D774"
          strokeWidth="2.4"
          strokeDasharray="1 5.5"
          strokeLinecap="round"
        />
        <path
          d="M49 101 Q92 121 132 100"
          stroke="#F7D774"
          strokeWidth="2.8"
          strokeDasharray="1 6"
          strokeLinecap="round"
        />
        <path
          d="M36 134 Q90 158 144 134"
          stroke="#F7D774"
          strokeWidth="3"
          strokeDasharray="1 6.5"
          strokeLinecap="round"
        />
        <path
          d="M28 164 Q90 184 152 165"
          stroke="#D4AF37"
          strokeWidth="2.8"
          strokeDasharray="1 6.5"
          strokeLinecap="round"
        />

        {/* Crimson Velvet Ribbon Bows on Tree */}
        <g>
          <path
            d="M84 85 C77 80 75 87 82 88 M84 85 C91 80 93 87 86 88 M83 87 L80 94 M85 87 L88 94"
            stroke="#D62839"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <path
            d="M112 121 C105 116 103 123 110 124 M112 121 C119 116 121 123 114 124 M111 123 L108 130 M113 123 L116 130"
            stroke="#D62839"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M58 148 C51 143 49 150 56 151 M58 148 C65 143 67 150 60 151 M57 150 L54 157 M59 150 L62 157"
            stroke="#D62839"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </g>

        {/* Glossy Shaded Ornaments */}
        {[
          { cx: 79, cy: 61, r: 4.8, fill: `url(#bauble-red-${uid})` },
          { cx: 103, cy: 64, r: 4.5, fill: `url(#bauble-gold-${uid})` },
          { cx: 68, cy: 95, r: 5.5, fill: `url(#bauble-ivory-${uid})` },
          { cx: 95, cy: 99, r: 5.6, fill: `url(#bauble-red-${uid})` },
          { cx: 120, cy: 96, r: 5, fill: `url(#bauble-gold-${uid})` },
          { cx: 53, cy: 128, r: 5.8, fill: `url(#bauble-gold-${uid})` },
          { cx: 83, cy: 132, r: 6.2, fill: `url(#bauble-red-${uid})` },
          { cx: 129, cy: 129, r: 5.5, fill: `url(#bauble-ivory-${uid})` },
          { cx: 43, cy: 160, r: 6.2, fill: `url(#bauble-red-${uid})` },
          { cx: 74, cy: 164, r: 5.8, fill: `url(#bauble-ivory-${uid})` },
          { cx: 104, cy: 163, r: 6.3, fill: `url(#bauble-gold-${uid})` },
          { cx: 136, cy: 160, r: 6.2, fill: `url(#bauble-red-${uid})` },
        ].map((b, i) => (
          <g key={i}>
            <circle cx={b.cx} cy={b.cy} r={b.r} fill={b.fill} />
            <circle cx={b.cx - b.r * 0.32} cy={b.cy - b.r * 0.32} r={b.r * 0.28} fill="#FFFFFF" opacity="0.82" />
          </g>
        ))}

        {/* Warm Twinkling Fairy Bulbs on Boughs */}
        {[
          { x: 91, y: 47, phase: 'a', delay: '0s' },
          { x: 64, y: 76, phase: 'b', delay: '0.4s' },
          { x: 112, y: 80, phase: 'a', delay: '0.8s' },
          { x: 56, y: 112, phase: 'b', delay: '0.2s' },
          { x: 103, y: 114, phase: 'a', delay: '1.1s' },
          { x: 40, y: 147, phase: 'b', delay: '0.6s' },
          { x: 92, y: 149, phase: 'a', delay: '0.9s' },
          { x: 140, y: 146, phase: 'b', delay: '0.3s' },
        ].map((l, i) => (
          <g
            key={i}
            className={l.phase === 'a' ? 'festive-anim-bulb-a' : 'festive-anim-bulb-b'}
            style={{ animationDelay: l.delay }}
          >
            <circle cx={l.x} cy={l.y} r="5.5" fill="#FFF4B5" opacity="0.35" />
            <circle cx={l.x} cy={l.y} r="2.3" fill="#FFFBE9" />
          </g>
        ))}

        {/* Golden Bethlehem Star Topper */}
        <g className="festive-anim-twinkle">
          <circle cx="90" cy="18" r="14" fill="#F7D774" opacity="0.28" />
          <path
            d="M90 4 L93.9 12.6 L103.3 13.7 L96.3 20 L98.2 29.2 L90 24.4 L81.8 29.2 L83.7 20 L76.7 13.7 L86.1 12.6 Z"
            fill={`url(#tree-star-${uid})`}
            stroke="#FFF9DC"
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
        </g>

        {/* Wrapped Christmas Gifts Tucked Under the Tree */}
        {!isCompact && (
          <g>
            {/* Left Crimson Gift with Gold Ribbon */}
            <g transform="translate(26, 169)">
              <rect x="0" y="7" width="32" height="23" rx="2.5" fill="#B81D2B" />
              <rect x="-1.5" y="4" width="35" height="6" rx="2" fill="#D12737" />
              <rect x="13" y="4" width="6" height="26" fill="#F7D774" />
              <path
                d="M16 4 C10 -2 5 4 13 5 M16 4 C22 -2 27 4 19 5"
                fill="none"
                stroke="#F7D774"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </g>
            {/* Right Gold/Cream Gift with Evergreen Ribbon */}
            <g transform="translate(120, 173)">
              <rect x="0" y="6" width="30" height="20" rx="2.5" fill="#FFECC5" />
              <rect x="-1.5" y="3.5" width="33" height="5.5" rx="2" fill="#FFF6DF" />
              <rect x="12" y="3.5" width="6" height="22.5" fill="#0E553A" />
              <path
                d="M15 3.5 C10 -2 5 3.5 12 4.5 M15 3.5 C20 -2 25 3.5 18 4.5"
                fill="none"
                stroke="#1B734E"
                strokeWidth="2.3"
                strokeLinecap="round"
              />
            </g>
            {/* Small Center Green Polka-Dot Parcel */}
            <g transform="translate(97, 181)">
              <rect x="0" y="3" width="22" height="15" rx="2" fill="#0E553A" />
              <circle cx="5" cy="9" r="1.2" fill="#F7D774" opacity="0.85" />
              <circle cx="17" cy="13" r="1.2" fill="#F7D774" opacity="0.85" />
              <rect x="9" y="3" width="4" height="15" fill="#D62839" />
              <path
                d="M11 3 C7 -1 4 3 9 3.8 M11 3 C15 -1 18 3 13 3.8"
                fill="none"
                stroke="#D62839"
                strokeWidth="1.9"
                strokeLinecap="round"
              />
            </g>
          </g>
        )}

        {/* Compact single gift beside trunk so mobile vignette remains unmistakable */}
        {isCompact && (
          <g transform="translate(122, 174)">
            <rect x="0" y="4" width="28" height="20" rx="2.5" fill="#B81D2B" />
            <rect x="-1.5" y="2" width="31" height="5" rx="1.8" fill="#D62E3E" />
            <rect x="11.5" y="2" width="5" height="22" fill="#F7D774" />
            <path
              d="M14 2 C9 -3 5 2 11 3 M14 2 C19 -3 23 2 17 3"
              fill="none"
              stroke="#F7D774"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </g>
        )}
      </svg>
    </div>
  );
}
