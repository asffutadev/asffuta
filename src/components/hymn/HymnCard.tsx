/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Bookmark, ChevronRight, WifiOff, Sparkles, Music, BookOpen, Volume2 } from 'lucide-react';
import { HymnItem } from '../../types';

interface HymnCardProps {
  key?: React.Key;
  hymn: HymnItem;
  onClick: (hymn: HymnItem) => void;
  isBookmarked?: boolean;
  isOfflineSimulated?: boolean;
  variant?: 'default' | 'compact' | 'featured';
  className?: string;
}

export default function HymnCard({
  hymn,
  onClick,
  isBookmarked = false,
  isOfflineSimulated = false,
  variant = 'default',
  className = '',
}: HymnCardProps) {
  const isUnavailableOffline = isOfflineSimulated && !hymn.isPrebundledOffline;
  const firstLine = hymn.stanzas && hymn.stanzas.length > 0 && hymn.stanzas[0].lines.length > 0 
    ? hymn.stanzas[0].lines[0] 
    : '';

  if (variant === 'featured') {
    return (
      <div
        onClick={() => onClick(hymn)}
        className={`bg-surface rounded-2xl border border-[var(--color-border)] p-5 sm:p-6 relative overflow-hidden shadow-xs hover:shadow-md transition-all cursor-pointer group ${className}`}
        id={`featured-hymn-card-${hymn.id}`}
      >
        <div className="absolute -right-10 -top-10 w-36 h-36 bg-[var(--color-primary)]/5 rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex items-center justify-between mb-3 relative z-10">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold text-[var(--color-primary)] uppercase tracking-widest bg-[var(--color-primary-tint)] px-3 py-1 rounded-full border border-[var(--color-primary)]/20 flex items-center gap-1.5 shadow-2xs">
              <Sparkles className="w-3 h-3 text-[var(--color-primary)]" />
              <span>TODAY'S SERVICE HYMN</span>
            </span>
          </div>
          <span className="text-xs font-bold text-[var(--color-text-secondary)] font-serif bg-[var(--color-background)] px-2.5 py-1 rounded-xl border border-[var(--color-border)]">
            SOP {hymn.number}
          </span>
        </div>

        <div className="space-y-1.5 relative z-10">
          <h3 className="text-lg sm:text-2xl font-serif font-bold text-[var(--color-text-primary)] group-hover:text-[var(--color-primary)] transition-colors">
            {hymn.title}
          </h3>
          {firstLine && (
            <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] italic font-serif line-clamp-1">
              "{firstLine}"
            </p>
          )}
        </div>

        <div className="mt-4 pt-3 border-t border-[var(--color-border)] flex items-center justify-between text-xs text-[var(--color-text-secondary)] relative z-10">
          <span className="font-medium">{hymn.category || 'Praise & Worship'}</span>
          <span className="text-[var(--color-primary)] font-bold flex items-center gap-1 group-hover:translate-x-1 transition-transform">
            <span>Read Lyrics</span>
            <ChevronRight className="w-4 h-4" />
          </span>
        </div>
      </div>
    );
  }

  if (variant === 'compact') {
    return (
      <div
        onClick={() => onClick(hymn)}
        className={`bg-surface border border-[var(--color-border)] rounded-2xl p-3.5 hover:border-[var(--color-primary)] hover:shadow-xs transition-all cursor-pointer group flex items-center gap-3.5 ${
          isUnavailableOffline ? 'opacity-70 bg-gray-50' : ''
        } ${className}`}
        id={`compact-hymn-card-${hymn.id}`}
      >
        <div className="w-11 h-11 rounded-2xl bg-[var(--color-primary-tint)] text-[var(--color-primary)] flex items-center justify-center font-serif font-bold text-sm shrink-0 border border-[var(--color-primary)]/20 group-hover:bg-[var(--color-primary)] group-hover:text-white transition-colors shadow-2xs">
          {hymn.number}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between">
            <h4 className="font-serif font-bold text-sm sm:text-base text-[var(--color-text-primary)] truncate group-hover:text-[var(--color-primary)] transition-colors">
              {hymn.title}
            </h4>
            {isBookmarked && (
              <Bookmark className="w-3.5 h-3.5 text-[var(--color-primary)] fill-current shrink-0 ml-1.5" />
            )}
          </div>
          {firstLine && (
            <p className="text-xs font-serif italic text-[var(--color-text-secondary)] truncate mt-0.5">
              "{firstLine}"
            </p>
          )}
        </div>
      </div>
    );
  }

  // Default List Item Card (Inspired by SDA / FGM Hymnals reference)
  return (
    <div
      onClick={() => onClick(hymn)}
      className={`hymn-card group bg-surface border border-[var(--color-border)] rounded-2xl p-4 sm:p-5 hover:border-[var(--color-primary)] hover:shadow-md transition-all cursor-pointer flex items-center justify-between gap-4 ${
        isUnavailableOffline ? 'opacity-70 bg-gray-50' : ''
      } ${className}`}
      id={`hymn-card-${hymn.id}`}
    >
      <div className="flex items-center gap-4 min-w-0 flex-1">
        {/* Pill-rounded number container */}
        <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-[var(--color-primary-tint)] text-[var(--color-primary)] font-serif font-extrabold text-sm sm:text-base flex flex-col items-center justify-center shrink-0 border border-[var(--color-primary)]/20 group-hover:bg-[var(--color-primary)] group-hover:text-white transition-all shadow-xs">
          <span className="text-[9px] font-sans uppercase tracking-widest opacity-80 leading-none mb-0.5">No.</span>
          <span className="leading-none">{hymn.number}</span>
        </div>

        <div className="space-y-1 min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-serif font-bold text-base sm:text-lg text-[var(--color-text-primary)] group-hover:text-[var(--color-primary)] transition-colors truncate">
              {hymn.title}
            </h3>
            {hymn.isTodayService && (
              <span className="text-[10px] font-bold bg-[var(--color-primary-tint)] text-[var(--color-primary)] px-2 py-0.5 rounded-md border border-[var(--color-primary)]/25 uppercase shrink-0">
                Today
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs text-[var(--color-text-secondary)]">
            {firstLine && (
              <p className="font-serif italic truncate flex-1">
                "{firstLine}"
              </p>
            )}
          </div>

          {/* Unboxed metadata row with typographic separators */}
          <div className="flex items-center gap-2 text-[11px] text-[var(--color-text-light)]">
            <span>{hymn.category || 'Hymn'}</span>
            {hymn.author && (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate">{hymn.author}</span>
              </>
            )}
            {hymn.keySignature && (
              <>
                <span aria-hidden="true">·</span>
                <span>Key: {hymn.keySignature}</span>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        {/* Quick action buttons / badges */}
        <div className="hidden sm:flex items-center gap-1.5">
          <span className="px-2.5 py-1 rounded-lg bg-[var(--color-background)] border border-[var(--color-border)] text-[11px] font-semibold text-[var(--color-text-secondary)] group-hover:border-[var(--color-primary)]/40 group-hover:text-[var(--color-primary)] transition-colors">
            Lyrics
          </span>
          {hymn.audioUrl && (
            <span className="p-1.5 rounded-lg bg-[var(--color-background)] border border-[var(--color-border)] text-[var(--color-primary)]">
              <Volume2 className="w-3.5 h-3.5" />
            </span>
          )}
        </div>

        {isBookmarked && (
          <Bookmark className="w-4 h-4 text-[var(--color-primary)] fill-current" />
        )}
        {isUnavailableOffline && (
          <span title="Requires active connection">
            <WifiOff className="w-4 h-4 text-[var(--color-error)]" />
          </span>
        )}
        <div className="w-8 h-8 rounded-full bg-[var(--color-background)] border border-[var(--color-border)] flex items-center justify-center text-[var(--color-text-secondary)] group-hover:bg-[var(--color-primary)] group-hover:text-white group-hover:border-[var(--color-primary)] transition-all">
          <ChevronRight className="w-4 h-4" />
        </div>
      </div>
    </div>
  );
}
