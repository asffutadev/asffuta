/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { HymnItem } from '../../types';

interface HymnHeaderProps {
  hymn: HymnItem;
  className?: string;
}

export default function HymnHeader({ hymn, className = '' }: HymnHeaderProps) {
  return (
    <header
      className={`text-center mb-8 sm:mb-10 pb-6 sm:pb-8 border-b border-[var(--color-border)] ${className}`}
      id="hymn-header-panel"
    >
      <p className="hymn-number mb-2">
        HYMN {hymn.number}
      </p>

      <div
        className="text-5xl sm:text-6xl font-serif font-light text-[var(--color-primary)] tabular-nums leading-none mb-3 select-none"
        aria-hidden="true"
      >
        {hymn.number}
      </div>

      <h1 className="hymn-title text-2xl sm:text-3xl md:text-4xl font-serif font-bold text-[var(--color-text-primary)] tracking-tight max-w-lg mx-auto text-balance">
        {hymn.title}
      </h1>

      {/* Unboxed editorial metadata with typographic separators */}
      <div className="mt-3 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs sm:text-sm text-[var(--color-text-secondary)] font-sans max-w-md mx-auto">
        <span className="font-medium text-[var(--color-primary)]">
          {hymn.category}
        </span>
        {hymn.isTodayService && (
          <>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-[var(--color-text-primary)]">
              Today's Service
            </span>
          </>
        )}
        {hymn.stanzas?.length > 0 && (
          <>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {hymn.stanzas.length} {hymn.stanzas.length === 1 ? 'verse' : 'verses'}
            </span>
          </>
        )}
      </div>

      {hymn.author && (
        <p className="mt-1.5 text-xs sm:text-sm italic text-[var(--color-text-secondary)] font-serif">
          Words: {hymn.author}
        </p>
      )}

      {(hymn.composer || hymn.meter || hymn.tune || hymn.keySignature) && (
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-[var(--color-text-light)] mt-1.5">
          {hymn.composer && <span>Music: {hymn.composer}</span>}
          {hymn.tune && <span>Tune: {hymn.tune}</span>}
          {hymn.meter && <span>Meter: {hymn.meter}</span>}
          {hymn.keySignature && <span>Key: {hymn.keySignature}</span>}
        </div>
      )}

      {hymn.audioUrl && (
        <div className="mt-6 flex items-center justify-center" id="hymn-audio-player-container">
          <audio
            src={hymn.audioUrl}
            controls
            className="h-10 w-full max-w-sm rounded-full shadow-2xs"
          >
            Your browser does not support audio playback.
          </audio>
        </div>
      )}
    </header>
  );
}
