/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Sparkles, Volume2 } from 'lucide-react';
import { HymnItem } from '../../types';

interface HymnHeaderProps {
  hymn: HymnItem;
  className?: string;
}

export default function HymnHeader({ hymn, className = '' }: HymnHeaderProps) {
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);

  return (
    <div 
      className={`text-center mb-10 pb-8 border-b border-[var(--color-border)] ${className}`}
      id="hymn-header-panel"
    >
      <div className="flex items-center justify-center gap-2 mb-4">
        <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[var(--color-primary-tint)] text-[var(--color-primary)] font-serif font-bold text-xs border border-[var(--color-primary)]/25 tracking-wide shadow-2xs">
          <span>SONG OF PRAISE</span>
          <span>•</span>
          <span>NO. {hymn.number}</span>
        </span>
        {hymn.isTodayService && (
          <span className="text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300 px-2.5 py-0.5 rounded-full uppercase flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-amber-700" />
            <span>Today's Service</span>
          </span>
        )}
      </div>

      <h1 className="text-2xl sm:text-3xl md:text-4xl font-serif font-bold text-[var(--color-text-primary)] mt-2 mb-3 tracking-tight">
        {hymn.title}
      </h1>

      <div className="text-xs sm:text-sm text-[var(--color-text-secondary)] font-sans space-y-1.5 mt-3 max-w-md mx-auto">
        <p className="font-semibold text-[var(--color-primary)] uppercase tracking-wider text-xs">
          {hymn.category}
        </p>

        {hymn.author && (
          <p className="italic text-sm">
            Words: {hymn.author}
          </p>
        )}

        {(hymn.composer || hymn.meter || hymn.tune || hymn.keySignature) && (
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-[var(--color-text-light)] pt-1">
            {hymn.composer && <span>Music: {hymn.composer}</span>}
            {hymn.tune && <span>Tune: {hymn.tune}</span>}
            {hymn.meter && <span>Meter: {hymn.meter}</span>}
            {hymn.keySignature && <span>Key: {hymn.keySignature}</span>}
          </div>
        )}
      </div>

      {/* Backend Audio Player Slot */}
      {hymn.audioUrl && (
        <div className="mt-6 flex items-center justify-center" id="hymn-audio-player-container">
          <audio 
            src={hymn.audioUrl} 
            controls 
            className="h-10 w-full max-w-sm rounded-xl shadow-2xs"
            onPlay={() => setIsPlayingAudio(true)}
            onPause={() => setIsPlayingAudio(false)}
            onEnded={() => setIsPlayingAudio(false)}
          >
            Your browser does not support audio playback.
          </audio>
        </div>
      )}
    </div>
  );
}
