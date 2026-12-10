/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { HymnStanza } from '../../types';

interface HymnLyricsProps {
  stanzas: HymnStanza[];
  chorus?: string[];
  chorusPosition?: 'after-stanza-1' | 'after-each-stanza' | 'top';
  className?: string;
}

export default function HymnLyrics({
  stanzas,
  chorus,
  chorusPosition = 'after-stanza-1',
  className = '',
}: HymnLyricsProps) {
  if (!stanzas || stanzas.length === 0) {
    return (
      <div className="text-center py-16 text-sm text-[var(--color-text-secondary)] italic font-serif">
        No lyrics recorded for this hymn.
      </div>
    );
  }

  const renderChorus = (keyPrefix: string) => {
    if (!chorus || chorus.length === 0) return null;
    return (
      <div 
        key={`${keyPrefix}-chorus`}
        className="hymn-chorus my-8 p-6 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl shadow-2xs relative overflow-hidden"
        id="hymn-chorus-block"
      >
        <div className="absolute top-0 left-0 w-1.5 h-full bg-[var(--color-primary)]" />
        <span className="font-sans font-bold text-[11px] uppercase tracking-widest text-[var(--color-primary)] block mb-3">
          Refrain / Chorus
        </span>
        <div className="font-serif text-lg sm:text-xl leading-loose text-[var(--color-text-primary)] space-y-1.5 pl-2">
          {chorus.map((line, cIdx) => (
            <p key={cIdx} className="leading-relaxed">
              {line}
            </p>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className={`space-y-10 pt-4 ${className}`} id="hymn-lyrics-body">
      {chorusPosition === 'top' && renderChorus('top')}

      {stanzas.map((stanza, sIdx) => (
        <React.Fragment key={stanza.number || sIdx + 1}>
          {/* Stanza Block with pristine editorial typography */}
          <div className="hymn-stanza space-y-3" id={`hymn-stanza-${stanza.number}`}>
            <div className="flex items-center gap-2">
              <span className="font-sans font-bold text-xs uppercase tracking-wider text-[var(--color-primary)] bg-[var(--color-primary-tint)] px-2.5 py-0.5 rounded-md border border-[var(--color-primary)]/20">
                VERSE {stanza.number}
              </span>
            </div>

            <div className="font-serif text-lg sm:text-xl leading-loose text-[var(--color-text-primary)] pl-1 space-y-1">
              {stanza.lines.map((line, lIdx) => (
                <p key={lIdx} className="leading-relaxed">
                  {line}
                </p>
              ))}
            </div>
          </div>

          {/* Refrain after stanza 1 or after each stanza */}
          {chorusPosition === 'after-stanza-1' && sIdx === 0 && renderChorus(`s-${sIdx}`)}
          {chorusPosition === 'after-each-stanza' && renderChorus(`s-${sIdx}`)}
        </React.Fragment>
      ))}
    </div>
  );
}
