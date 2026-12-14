/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { HymnStanza } from '../../types';

export type HymnFontSize = 'sm' | 'md' | 'lg';

interface HymnLyricsProps {
  stanzas: HymnStanza[];
  chorus?: string[];
  chorusPosition?: 'after-stanza-1' | 'after-each-stanza' | 'top';
  fontSize?: HymnFontSize;
  className?: string;
}

const FONT_SIZE_CLASSES: Record<HymnFontSize, string> = {
  sm: 'text-[16px] sm:text-[17px] leading-[1.72]',
  md: 'text-[18px] sm:text-[20px] leading-[1.78]',
  lg: 'text-[21px] sm:text-[23px] leading-[1.82]',
};

export default function HymnLyrics({
  stanzas,
  chorus,
  chorusPosition = 'after-stanza-1',
  fontSize = 'md',
  className = '',
}: HymnLyricsProps) {
  if (!stanzas || stanzas.length === 0) {
    return (
      <div className="text-center py-16 text-sm text-[var(--color-text-secondary)] italic font-serif">
        No lyrics recorded for this hymn.
      </div>
    );
  }

  const textSizeClass = FONT_SIZE_CLASSES[fontSize];

  const renderChorus = (keyPrefix: string) => {
    if (!chorus || chorus.length === 0) return null;
    return (
      <div
        key={`${keyPrefix}-chorus`}
        className="hymn-chorus my-6"
        id="hymn-chorus-block"
      >
        <span className="font-sans font-bold text-[11px] uppercase tracking-[0.14em] text-[var(--color-primary)] block mb-2.5">
          Refrain / Chorus
        </span>
        <div className={`font-serif italic text-[var(--color-text-primary)] space-y-1 ${textSizeClass}`}>
          {chorus.map((line, cIdx) => (
            <p key={cIdx}>{line}</p>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className={`space-y-8 sm:space-y-9 pt-1 ${className}`} id="hymn-lyrics-body">
      {chorusPosition === 'top' && renderChorus('top')}

      {stanzas.map((stanza, sIdx) => (
        <React.Fragment key={stanza.number || sIdx + 1}>
          {/* Classic hymnal stanza with hanging serif numeral */}
          <div
            className="hymn-stanza flex items-baseline gap-4 sm:gap-6"
            id={`hymn-stanza-${stanza.number}`}
          >
            <span
              className="hymn-stanza-number w-6 sm:w-7 shrink-0 text-right font-serif font-semibold text-xl sm:text-2xl text-[var(--color-primary)] tabular-nums select-none"
              aria-label={`Verse ${stanza.number}`}
            >
              {stanza.number}
            </span>

            <div className={`flex-1 min-w-0 font-serif text-[var(--color-text-primary)] space-y-1 ${textSizeClass}`}>
              {stanza.lines.map((line, lIdx) => (
                <p
                  key={lIdx}
                  className={
                    sIdx === 0 && lIdx === 0
                      ? 'first-letter:font-bold first-letter:text-[var(--color-primary)]'
                      : undefined
                  }
                >
                  {line}
                </p>
              ))}
            </div>
          </div>

          {chorusPosition === 'after-stanza-1' && sIdx === 0 && renderChorus(`s-${sIdx}`)}
          {chorusPosition === 'after-each-stanza' && renderChorus(`s-${sIdx}`)}
        </React.Fragment>
      ))}
    </div>
  );
}
