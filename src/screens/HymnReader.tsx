/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  BookMarked,
  ChevronLeft,
  ChevronRight,
  Share2,
  Copy,
  Check,
  WifiOff,
  AlertCircle,
  Loader2,
  Type,
} from 'lucide-react';
import { HymnItem } from '../types';
import { hymnsService } from '../services/hymns/hymns.service';
import { buildHymnRoute, HYMN_ROUTES } from '../config/hymns.config';
import { HymnHeader, HymnLyrics } from '../components/hymn';
import type { HymnFontSize } from '../components/hymn/HymnLyrics';

interface HymnReaderProps {
  isOfflineSimulated: boolean;
  bookmarkedHymnIds: string[];
  onToggleBookmark: (hymnId: string) => void;
}

const FONT_SIZE_ORDER: HymnFontSize[] = ['sm', 'md', 'lg'];
const FONT_SIZE_LABELS: Record<HymnFontSize, string> = {
  sm: 'Small text',
  md: 'Medium text',
  lg: 'Large text',
};

export default function HymnReader({
  isOfflineSimulated,
  bookmarkedHymnIds,
  onToggleBookmark,
}: HymnReaderProps) {
  const { hymnId } = useParams<{ hymnId: string }>();
  const navigate = useNavigate();

  const [hymn, setHymn] = useState<HymnItem | null>(null);
  const [prevHymn, setPrevHymn] = useState<HymnItem | null>(null);
  const [nextHymn, setNextHymn] = useState<HymnItem | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState('');
  const [isCopied, setIsCopied] = useState(false);
  const [fontSize, setFontSize] = useState<HymnFontSize>(() => {
    const saved = localStorage.getItem('asf_hymn_font_size');
    return saved === 'sm' || saved === 'md' || saved === 'lg' ? saved : 'md';
  });

  const handleCycleFontSize = () => {
    const idx = FONT_SIZE_ORDER.indexOf(fontSize);
    const nextSize = FONT_SIZE_ORDER[(idx + 1) % FONT_SIZE_ORDER.length];
    setFontSize(nextSize);
    localStorage.setItem('asf_hymn_font_size', nextSize);
    setToastMessage(`Text size: ${FONT_SIZE_LABELS[nextSize]}`);
    setTimeout(() => setToastMessage(''), 2000);
  };

  const loadHymn = useCallback(async (id: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await hymnsService.getHymnByIdOrNumber(id);
      if (!data) {
        setHymn(null);
        setError(`Hymn "${id}" was not found.`);
      } else {
        setHymn(data);
        const adjacent = await hymnsService.getAdjacentHymns(data.number);
        setPrevHymn(adjacent.prev);
        setNextHymn(adjacent.next);
      }
    } catch (err: any) {
      console.error('Failed to load hymn:', err);
      setError('Unable to load hymn details. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (hymnId) {
      loadHymn(hymnId);
      window.scrollTo(0, 0);
    }
  }, [hymnId, loadHymn]);

  const isBookmarked = hymn ? bookmarkedHymnIds.includes(hymn.id) : false;
  const isUnavailableOffline = isOfflineSimulated && hymn ? !hymn.isPrebundledOffline : false;

  const handleBookmarkClick = () => {
    if (!hymn) return;
    onToggleBookmark(hymn.id);
    setToastMessage(!isBookmarked ? 'Hymn saved to bookmarks' : 'Removed from bookmarks');
    setTimeout(() => setToastMessage(''), 2500);
  };

  const handleShareClick = () => {
    if (!hymn) return;
    if (navigator.share) {
      navigator
        .share({
          title: `SOP ${hymn.number}: ${hymn.title}`,
          text: `Song of Praise ${hymn.number}: ${hymn.title}`,
          url: window.location.href,
        })
        .catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
      setToastMessage('Hymn link copied to clipboard');
      setTimeout(() => setToastMessage(''), 2500);
    }
  };

  const handleCopyLyrics = () => {
    if (!hymn) return;
    let text = `SOP ${hymn.number}: ${hymn.title}\n`;
    if (hymn.author) text += `Words: ${hymn.author}\n\n`;

    const pos = hymn.chorusPosition || 'after-stanza-1';
    hymn.stanzas.forEach((stanza, idx) => {
      text += `Stanza ${stanza.number}:\n${stanza.lines.join('\n')}\n\n`;
      if (
        hymn.chorus &&
        (pos === 'after-each-stanza' || (pos === 'after-stanza-1' && idx === 0))
      ) {
        text += `Chorus:\n${hymn.chorus.join('\n')}\n\n`;
      }
    });

    navigator.clipboard.writeText(text.trim());
    setIsCopied(true);
    setToastMessage('Hymn lyrics copied to clipboard');
    setTimeout(() => {
      setIsCopied(false);
      setToastMessage('');
    }, 2500);
  };

  return (
    <div
      className="flex-1 flex flex-col bg-[var(--color-background)] select-none min-h-screen"
      id="hymn-reader-screen"
    >
      {/* Compact Sticky Top Navigation Bar */}
      <header
        className="sticky top-0 z-40 h-14 bg-[var(--color-background)]/90 backdrop-blur-md border-b border-[var(--color-border)] px-3 sm:px-5 flex items-center justify-between gap-2"
        id="hymn-reader-controls"
      >
        <button
          type="button"
          onClick={() => navigate(HYMN_ROUTES.HOME)}
          className="min-h-[40px] px-3 py-1.5 rounded-full bg-[var(--color-surface)] border border-[var(--color-border)] flex items-center gap-1.5 text-xs font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] hover:border-[var(--color-primary)]/40 transition-colors cursor-pointer whitespace-nowrap shrink-0 active:scale-95"
          id="hymn-reader-back-btn"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Hymns</span>
        </button>

        {hymn && (
          <div className="flex items-center rounded-full bg-[var(--color-surface)] border border-[var(--color-border)] p-0.5 shadow-2xs shrink-0">
            <button
              type="button"
              onClick={handleCycleFontSize}
              className="min-w-[40px] min-h-[38px] px-2.5 flex items-center justify-center rounded-full hover:bg-[var(--color-background)] text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] transition-colors cursor-pointer active:scale-95"
              title={`Adjust text size (${FONT_SIZE_LABELS[fontSize]})`}
              aria-label={`Adjust text size, current ${FONT_SIZE_LABELS[fontSize]}`}
              id="hymn-font-size-btn"
            >
              <Type className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleCopyLyrics}
              className="min-w-[40px] min-h-[38px] flex items-center justify-center rounded-full hover:bg-[var(--color-background)] text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] transition-colors cursor-pointer active:scale-95"
              title="Copy hymn lyrics"
              aria-label="Copy hymn lyrics"
              id="hymn-copy-btn"
            >
              {isCopied ? (
                <Check className="w-4 h-4 text-[var(--color-success)]" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={handleShareClick}
              className="min-w-[40px] min-h-[38px] flex items-center justify-center rounded-full hover:bg-[var(--color-background)] text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] transition-colors cursor-pointer active:scale-95"
              title="Share hymn"
              aria-label="Share hymn"
              id="hymn-share-btn"
            >
              <Share2 className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleBookmarkClick}
              className={`min-w-[40px] min-h-[38px] sm:px-3 rounded-full transition-colors flex items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer active:scale-95 ${
                isBookmarked
                  ? 'bg-[var(--color-primary-tint)] text-[var(--color-primary)]'
                  : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-background)] hover:text-[var(--color-primary)]'
              }`}
              aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark hymn'}
              id="hymn-bookmark-btn"
            >
              {isBookmarked ? (
                <BookMarked className="w-4 h-4 fill-current text-[var(--color-primary)]" />
              ) : (
                <Bookmark className="w-4 h-4" />
              )}
              <span className="hidden sm:inline whitespace-nowrap">
                {isBookmarked ? 'Saved' : 'Save'}
              </span>
            </button>
          </div>
        )}
      </header>

      {/* Main Reading Workspace */}
      <main
        className="flex-1 overflow-y-auto px-5 sm:px-6 pt-8 pb-28 md:py-12 flex flex-col items-center"
        id="hymn-reader-workspace"
      >
        {isLoading && (
          <div
            className="flex flex-col items-center justify-center py-24 text-center space-y-3"
            id="hymn-reader-loading"
          >
            <Loader2 className="w-7 h-7 text-[var(--color-primary)] animate-spin" />
            <p className="text-xs text-[var(--color-text-secondary)] font-medium">
              Opening Hymn...
            </p>
          </div>
        )}

        {!isLoading && (error || !hymn) && (
          <div
            className="max-w-md w-full bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-8 text-center space-y-4 shadow-2xs my-12"
            id="hymn-not-found-card"
          >
            <div className="w-12 h-12 bg-red-100 text-[var(--color-error)] rounded-full flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--color-text-primary)]">
                Hymn Not Found
              </h2>
              <p className="text-xs text-[var(--color-text-secondary)] mt-1">
                {error ||
                  `We couldn't locate hymn "${hymnId}". It may not exist in the Song of Praise collection.`}
              </p>
            </div>
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => navigate(HYMN_ROUTES.HOME)}
                className="w-full sm:w-auto px-5 py-2.5 bg-[var(--color-primary)] text-white text-xs font-semibold rounded-full hover:bg-[var(--color-primary-hover)] transition-colors cursor-pointer"
              >
                Browse All Hymns
              </button>
            </div>
          </div>
        )}

        {!isLoading && hymn && (
          <article className="hymn-reader select-text w-full max-w-[640px]">
            <HymnHeader hymn={hymn} />

            {isUnavailableOffline ? (
              <div
                className="hymn-offline space-y-3 text-center my-8 p-6 rounded-2xl"
                id="hymn-offline-unbundled-alert"
              >
                <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto text-[var(--color-error)]">
                  <WifiOff className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-red-900">
                    Hymn Unavailable Offline
                  </h4>
                  <p className="text-xs text-red-800 mt-1 max-w-xs mx-auto leading-relaxed">
                    SOP {hymn.number} requires an active internet connection to download lyrics.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(HYMN_ROUTES.HOME)}
                  className="btn-secondary text-xs py-2 px-4 mt-2 cursor-pointer"
                >
                  Return to Hymn Book
                </button>
              </div>
            ) : (
              <HymnLyrics
                stanzas={hymn.stanzas}
                chorus={hymn.chorus}
                chorusPosition={hymn.chorusPosition || 'after-stanza-1'}
                fontSize={fontSize}
              />
            )}

            {/* Sequential Pill Navigator */}
            <div
              className="mt-12 pt-6 border-t border-[var(--color-border)] flex items-center justify-center"
              id="hymn-prev-next-bar"
            >
              <div className="inline-flex items-center rounded-full bg-[var(--color-surface)] border border-[var(--color-border)] p-1 shadow-2xs gap-1">
                {prevHymn ? (
                  <button
                    type="button"
                    onClick={() => navigate(buildHymnRoute(prevHymn.id))}
                    className="min-h-[40px] px-3.5 py-2 rounded-full flex items-center gap-1 text-xs font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] hover:bg-[var(--color-background)] transition-colors cursor-pointer active:scale-95 whitespace-nowrap"
                    id="prev-hymn-btn"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>SOP {prevHymn.number}</span>
                  </button>
                ) : (
                  <span className="min-h-[40px] px-3.5 py-2 flex items-center gap-1 text-xs font-medium text-[var(--color-text-light)]/50 cursor-default select-none whitespace-nowrap">
                    <ChevronLeft className="w-4 h-4" />
                    <span>Prev</span>
                  </span>
                )}

                <span className="px-3 text-xs font-serif font-bold text-[var(--color-primary)] tabular-nums whitespace-nowrap">
                  Hymn {hymn.number}
                </span>

                {nextHymn ? (
                  <button
                    type="button"
                    onClick={() => navigate(buildHymnRoute(nextHymn.id))}
                    className="min-h-[40px] px-3.5 py-2 rounded-full flex items-center gap-1 text-xs font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] hover:bg-[var(--color-background)] transition-colors cursor-pointer active:scale-95 whitespace-nowrap"
                    id="next-hymn-btn"
                  >
                    <span>SOP {nextHymn.number}</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                ) : (
                  <span className="min-h-[40px] px-3.5 py-2 flex items-center gap-1 text-xs font-medium text-[var(--color-text-light)]/50 cursor-default select-none whitespace-nowrap">
                    <span>Next</span>
                    <ChevronRight className="w-4 h-4" />
                  </span>
                )}
              </div>
            </div>
          </article>
        )}
      </main>

      {/* Subtle Toast Confirmation */}
      {toastMessage && (
        <div
          className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] md:bottom-6 left-1/2 -translate-x-1/2 bg-[var(--color-text-primary)] text-white text-xs font-medium px-4 py-2.5 rounded-full shadow-lg z-50 whitespace-nowrap"
          id="hymn-reader-toast"
          role="status"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
