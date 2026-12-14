/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Bookmark, ChevronRight, WifiOff } from 'lucide-react';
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
  const firstLine =
    hymn.stanzas && hymn.stanzas.length > 0 && hymn.stanzas[0].lines.length > 0
      ? hymn.stanzas[0].lines[0]
      : '';
  const verseCount = hymn.stanzas?.length || 0;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick(hymn);
    }
  };

  if (variant === 'featured') {
    return (
      <div
        role="button"
        tabIndex={0}
        onClick={() => onClick(hymn)}
        onKeyDown={handleKeyDown}
        className={`bg-[var(--color-surface)] rounded-2xl border border-[var(--color-border)] p-4 sm:p-5 shadow-2xs hover:border-[var(--color-primary)]/40 hover:shadow-sm transition-all cursor-pointer group ${className}`}
        id={`featured-hymn-card-${hymn.id}`}
      >
        <div className="flex items-center justify-between text-xs text-[var(--color-text-secondary)] mb-2">
          <span className="font-semibold text-[var(--color-primary)]">
            Today's Service
          </span>
          <span className="font-serif font-semibold tabular-nums">
            SOP {hymn.number}
          </span>
        </div>

        <h3 className="text-lg sm:text-xl font-serif font-bold text-[var(--color-text-primary)] group-hover:text-[var(--color-primary)] transition-colors">
          {hymn.title}
        </h3>

        {firstLine && (
          <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] italic font-serif line-clamp-1 mt-1">
            "{firstLine}"
          </p>
        )}

        <div className="mt-3 pt-2.5 border-t border-[var(--color-border)] flex items-center justify-between text-xs text-[var(--color-text-secondary)]">
          <span>
            {hymn.category || 'Hymn'}
            {verseCount > 0 ? ` · ${verseCount} verses` : ''}
          </span>
          <span className="text-[var(--color-primary)] font-semibold flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
            <span>Read</span>
            <ChevronRight className="w-4 h-4" />
          </span>
        </div>
      </div>
    );
  }

  if (variant === 'compact') {
    return (
      <div
        role="button"
        tabIndex={0}
        onClick={() => onClick(hymn)}
        onKeyDown={handleKeyDown}
        className={`bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-3.5 hover:border-[var(--color-primary)]/40 hover:shadow-xs transition-all cursor-pointer group flex items-center gap-3.5 ${
          isUnavailableOffline ? 'opacity-65' : ''
        } ${className}`}
        id={`compact-hymn-card-${hymn.id}`}
      >
        <div className="w-11 h-11 rounded-2xl bg-[var(--color-surface-warm)] text-[var(--color-primary)] flex items-center justify-center font-serif font-bold text-base shrink-0 border border-[var(--color-border)] group-hover:bg-[var(--color-primary)] group-hover:text-white group-hover:border-[var(--color-primary)] transition-colors tabular-nums">
          {hymn.number}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h4 className="font-serif font-bold text-sm sm:text-base text-[var(--color-text-primary)] truncate group-hover:text-[var(--color-primary)] transition-colors">
              {hymn.title}
            </h4>
            {isBookmarked && (
              <Bookmark className="w-3.5 h-3.5 text-[var(--color-primary)] fill-current shrink-0" />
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

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onClick(hymn)}
      onKeyDown={handleKeyDown}
      className={`hymn-card group ${isUnavailableOffline ? 'opacity-65' : ''} ${className}`}
      id={`hymn-card-${hymn.id}`}
    >
      <div className="flex items-center gap-3.5 min-w-0 flex-1">
        {/* Soft squircle numeral container */}
        <div className="w-12 h-12 rounded-2xl bg-[var(--color-surface-warm)] text-[var(--color-primary)] flex flex-col items-center justify-center shrink-0 border border-[var(--color-border)] group-hover:bg-[var(--color-primary)] group-hover:text-white group-hover:border-[var(--color-primary)] transition-colors">
          <span className="text-[9px] font-sans font-semibold uppercase tracking-wider opacity-70 leading-none">
            No.
          </span>
          <span className="font-serif font-bold text-base leading-tight tabular-nums">
            {hymn.number}
          </span>
        </div>

        <div className="min-w-0 flex-1 space-y-0.5">
          <h3 className="font-serif font-bold text-[15px] sm:text-base text-[var(--color-text-primary)] group-hover:text-[var(--color-primary)] transition-colors truncate">
            {hymn.title}
          </h3>

          {firstLine && (
            <p className="font-serif italic text-xs text-[var(--color-text-secondary)] truncate">
              "{firstLine}"
            </p>
          )}

          {/* Clean unboxed inline metadata with typographic separators */}
          <div className="flex items-center gap-1.5 text-[11px] text-[var(--color-text-light)] truncate pt-0.5">
            <span className="truncate">{hymn.category || 'Hymn'}</span>
            {verseCount > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="shrink-0 tabular-nums">
                  {verseCount} {verseCount === 1 ? 'verse' : 'verses'}
                </span>
              </>
            )}
            {hymn.isTodayService && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[var(--color-primary)] font-semibold shrink-0">
                  Today
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0 ml-2">
        {isBookmarked && (
          <Bookmark
            className="w-4 h-4 text-[var(--color-primary)] fill-current"
            aria-label="Bookmarked"
          />
        )}
        {isUnavailableOffline && (
          <span title="Requires active connection">
            <WifiOff className="w-4 h-4 text-[var(--color-error)]" />
          </span>
        )}
        <div className="w-8 h-8 rounded-full bg-[var(--color-background)] border border-[var(--color-border)] flex items-center justify-center text-[var(--color-text-secondary)] group-hover:bg-[var(--color-primary)] group-hover:text-white group-hover:border-[var(--color-primary)] transition-colors">
          <ChevronRight className="w-4 h-4" />
        </div>
      </div>
    </div>
  );
}
