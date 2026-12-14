/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import {
  Bookmark,
  AlertCircle,
  Loader2,
  ChevronRight,
  CheckCircle2,
  BookOpen,
} from 'lucide-react';
import { HymnItem, HymnCategorySummary } from '../types';
import { hymnsService } from '../services/hymns/hymns.service';
import { buildHymnRoute } from '../config/hymns.config';
import { HymnCard, HymnSearchBar } from '../components/hymn';
import EmptyState from '../components/EmptyState';
import {
  FestiveBellsAndSprig,
  FestiveStarMotif,
  FestiveWreath,
} from '../components/festive';

interface HymnHomeProps {
  isOfflineSimulated: boolean;
  onToggleOffline: () => void;
  bookmarkedHymnIds: string[];
}

export default function HymnHome({
  isOfflineSimulated,
  onToggleOffline,
  bookmarkedHymnIds,
}: HymnHomeProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';

  const [searchTerm, setSearchTerm] = useState(initialQuery);
  const [activeTab, setActiveTab] = useState<'all' | 'today' | 'bookmarked'>(
    location.pathname.includes('/bookmarks') ? 'bookmarked' : 'all'
  );
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const [hymns, setHymns] = useState<HymnItem[]>([]);
  const [categorySummaries, setCategorySummaries] = useState<HymnCategorySummary[]>([]);
  const [todayHymn, setTodayHymn] = useState<HymnItem | null>(null);
  const [quickNumbers, setQuickNumbers] = useState<number[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (location.pathname.includes('/bookmarks')) {
      setActiveTab('bookmarked');
    }
  }, [location.pathname]);

  const loadHymnData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [hymnsRes, todayRes] = await Promise.allSettled([
        hymnsService.getHymns(),
        hymnsService.getTodayHymn(),
      ]);

      if (hymnsRes.status === 'rejected') {
        throw hymnsRes.reason;
      }

      const allHymns = hymnsRes.value;
      const categoryMap = new Map<string, number>();
      allHymns.forEach((h) => {
        const cat = h.category || 'General';
        categoryMap.set(cat, (categoryMap.get(cat) || 0) + 1);
      });
      const catSummaries: HymnCategorySummary[] = Array.from(categoryMap.entries())
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => a.name.localeCompare(b.name));
      const numbers = allHymns.map((h) => h.number).sort((a, b) => a - b);
      const today =
        todayRes.status === 'fulfilled' && todayRes.value
          ? todayRes.value
          : allHymns.find((h) => h.isTodayService) || allHymns[0] || null;

      setHymns(allHymns);
      setCategorySummaries(catSummaries);
      setTodayHymn(today);
      setQuickNumbers(numbers);
    } catch (err: any) {
      console.error('Failed to load hymn data:', err);
      setError('Unable to load hymns. Please check your connection and try again.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHymnData();
  }, [loadHymnData]);

  const handleSearchChange = (val: string) => {
    setSearchTerm(val);
    if (val.trim()) {
      setSearchParams({ q: val });
    } else {
      setSearchParams({});
    }
  };

  const handleClearSearch = () => {
    setSearchTerm('');
    setSearchParams({});
  };

  const handleHymnClick = (hymn: HymnItem) => {
    navigate(buildHymnRoute(hymn.id));
  };

  const isSearchActive = searchTerm.trim().length > 0;

  const filteredHymns = useMemo(() => {
    let list = hymns;

    if (selectedCategory !== 'All') {
      list = list.filter((h) => h.category.toLowerCase() === selectedCategory.toLowerCase());
    }

    if (isSearchActive) {
      const term = searchTerm.trim().toLowerCase();
      const isNum = /^\d+$/.test(term);
      if (isNum) {
        const num = parseInt(term, 10);
        return list.filter((h) => h.number === num || h.number.toString().includes(term));
      }
      return list.filter(
        (h) =>
          h.title.toLowerCase().includes(term) ||
          h.category.toLowerCase().includes(term) ||
          (h.author && h.author.toLowerCase().includes(term)) ||
          (h.chorus && h.chorus.some((line) => line.toLowerCase().includes(term))) ||
          h.stanzas.some((s) => s.lines.some((l) => l.toLowerCase().includes(term)))
      );
    }

    if (activeTab === 'today') {
      return list.filter((h) => h.isTodayService);
    }
    if (activeTab === 'bookmarked') {
      return list.filter((h) => bookmarkedHymnIds.includes(h.id));
    }

    return list;
  }, [hymns, selectedCategory, isSearchActive, searchTerm, activeTab, bookmarkedHymnIds]);

  const exactMatch = useMemo(() => {
    if (!isSearchActive) return null;
    const term = searchTerm.trim().toLowerCase();
    return (
      filteredHymns.find(
        (h) => h.number.toString() === term || h.title.toLowerCase() === term
      ) || null
    );
  }, [isSearchActive, searchTerm, filteredHymns]);

  const relatedMatches = useMemo(() => {
    if (!isSearchActive) return filteredHymns;
    return exactMatch ? filteredHymns.filter((h) => h.id !== exactMatch.id) : filteredHymns;
  }, [isSearchActive, exactMatch, filteredHymns]);

  const featuredHymn = todayHymn || hymns[0];

  return (
    <div className="hymn-page select-none space-y-5" id="hymn-home-screen">
      {/* Page Title & Saved Shortcut */}
      <header className="flex items-start justify-between gap-3 pt-1" id="hymn-home-header">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[var(--color-text-primary)] tracking-tight leading-tight">
              Hymn Book
            </h1>
            <FestiveWreath tone="light" className="w-6 h-6 shrink-0" />
          </div>
          <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] mt-0.5 truncate">
            Song of Praise · Praise and worship hymns
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setActiveTab(activeTab === 'bookmarked' ? 'all' : 'bookmarked');
            setSelectedCategory('All');
            handleClearSearch();
          }}
          className={`min-h-[42px] px-3.5 py-2 rounded-full text-xs font-semibold transition-all border flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer active:scale-95 ${
            activeTab === 'bookmarked' && !isSearchActive
              ? 'bg-[var(--color-primary)] text-white border-[var(--color-primary)] shadow-xs'
              : 'bg-[var(--color-surface)] text-[var(--color-primary)] border-[var(--color-border)] hover:border-[var(--color-primary)]/40'
          }`}
          id="hymn-home-bookmarks-quick-btn"
        >
          <Bookmark className={`w-3.5 h-3.5 ${activeTab === 'bookmarked' ? 'fill-current' : ''}`} />
          <span>Saved ({bookmarkedHymnIds.length})</span>
        </button>
      </header>

      {/* Pill Search Bar */}
      <section id="hymn-search-section">
        <HymnSearchBar
          value={searchTerm}
          onChange={handleSearchChange}
          onClear={handleClearSearch}
        />
      </section>

      {/* Offline Alert Banner */}
      {isOfflineSimulated && (
        <div
          className="hymn-offline space-y-1 text-center"
          id="hymn-offline-alert"
          role="status"
        >
          <div className="flex items-center justify-center gap-1.5 font-semibold text-xs">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>Offline mode — viewing prebundled local SOP hymns</span>
          </div>
          <p className="text-[11px] opacity-90 leading-relaxed">
            Bundled hymns ({quickNumbers.join(', ')}) remain available offline.{' '}
            <button
              type="button"
              onClick={onToggleOffline}
              className="underline font-semibold cursor-pointer"
            >
              Reconnect
            </button>
          </p>
        </div>
      )}

      {/* Compact Today's Service Spotlight (Leaves main hymn list immediately visible on mobile) */}
      {!isLoading && !error && !isSearchActive && activeTab === 'all' && featuredHymn && (
        <button
          type="button"
          onClick={() => handleHymnClick(featuredHymn)}
          className="w-full text-left bg-[var(--color-surface)] border border-[var(--color-border)] hover:border-[var(--color-primary)]/50 rounded-2xl p-3.5 sm:p-4 flex items-center justify-between gap-3.5 shadow-2xs hover:shadow-sm transition-all cursor-pointer group active:scale-[0.99]"
          id="todays-hymn-hero-card"
        >
          <div className="flex items-center gap-3.5 min-w-0 flex-1">
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-[var(--color-primary)] text-white flex flex-col items-center justify-center shrink-0 shadow-2xs">
              <span className="text-[9px] font-sans uppercase tracking-wider opacity-80 leading-none">
                SOP
              </span>
              <span className="font-serif font-bold text-base leading-tight tabular-nums">
                {featuredHymn.number}
              </span>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--color-primary)]">
                <BookOpen className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Today's Service Hymn</span>
                <FestiveStarMotif className="w-3 h-3 text-[#D4AF37] shrink-0" twinkle />
              </div>
              <h2 className="font-serif font-bold text-base sm:text-lg text-[var(--color-text-primary)] truncate group-hover:text-[var(--color-primary)] transition-colors">
                {featuredHymn.title}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <FestiveBellsAndSprig variant="twin-bells" tone="light" className="w-6 h-5 hidden sm:block shrink-0" />
            <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[var(--color-primary-tint)] text-[var(--color-primary)] text-xs font-semibold whitespace-nowrap shrink-0 group-hover:bg-[var(--color-primary)] group-hover:text-white transition-colors">
              <span>Open</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </span>
          </div>
        </button>
      )}

      {/* Loading State */}
      {isLoading && (
        <div
          className="flex flex-col items-center justify-center py-16 text-center space-y-3"
          id="hymn-loading-state"
        >
          <Loader2 className="w-7 h-7 text-[var(--color-primary)] animate-spin" />
          <p className="text-xs text-[var(--color-text-secondary)] font-medium">
            Loading Hymn Book...
          </p>
        </div>
      )}

      {/* Error State */}
      {error && !isLoading && (
        <div
          className="bg-red-50 border border-red-200 rounded-2xl p-6 text-center space-y-3"
          id="hymn-error-state"
        >
          <AlertCircle className="w-7 h-7 text-[var(--color-error)] mx-auto" />
          <p className="text-xs text-red-800 font-semibold">{error}</p>
          <button
            type="button"
            onClick={loadHymnData}
            className="px-4 py-2 bg-[var(--color-primary)] text-white text-xs font-semibold rounded-full hover:bg-[var(--color-primary-hover)] transition-all cursor-pointer"
          >
            Retry Loading
          </button>
        </div>
      )}

      {/* Search Results View */}
      {!isLoading && !error && isSearchActive && (
        <div className="space-y-5 pt-1" id="hymn-search-results-canvas">
          <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-2.5">
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-[var(--color-text-primary)]">
                Search Results
              </h2>
              <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
                {filteredHymns.length} match{filteredHymns.length === 1 ? '' : 'es'} for "
                <span className="font-semibold text-[var(--color-primary)]">{searchTerm}</span>"
              </p>
            </div>

            <button
              type="button"
              onClick={handleClearSearch}
              className="text-xs font-semibold text-[var(--color-primary)] hover:underline whitespace-nowrap shrink-0 min-h-[40px] px-2 cursor-pointer"
            >
              Clear
            </button>
          </div>

          {filteredHymns.length === 0 ? (
            <EmptyState
              iconName="Search"
              title="No Matching Hymns Found"
              description={`We couldn't find any hymn matching "${searchTerm}". Try searching by number (1–5), title, or a lyric phrase.`}
            />
          ) : (
            <div className="space-y-5">
              {exactMatch && (
                <section className="space-y-2.5" id="hymn-exact-match-section">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--color-primary)]">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Best Match</span>
                  </div>

                  <HymnCard
                    hymn={exactMatch}
                    onClick={handleHymnClick}
                    isBookmarked={bookmarkedHymnIds.includes(exactMatch.id)}
                    isOfflineSimulated={isOfflineSimulated}
                    className="border-[var(--color-primary)]/60"
                  />
                </section>
              )}

              {relatedMatches.length > 0 && (
                <section className="space-y-2.5" id="hymn-related-matches-section">
                  <h3 className="text-xs font-semibold text-[var(--color-text-secondary)]">
                    {exactMatch ? 'Other Matching Hymns' : 'Matching Hymns'} ({relatedMatches.length})
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {relatedMatches.map((hymn) => (
                      <HymnCard
                        key={hymn.id}
                        hymn={hymn}
                        variant="compact"
                        onClick={handleHymnClick}
                        isBookmarked={bookmarkedHymnIds.includes(hymn.id)}
                        isOfflineSimulated={isOfflineSimulated}
                      />
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}
        </div>
      )}

      {/* Main Hymns Index */}
      {!isLoading && !error && !isSearchActive && (
        <div className="space-y-4">
          {/* Segmented View Tabs */}
          <div
            className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5"
            id="hymn-tabs-bar"
            role="tablist"
            aria-label="Hymn views"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'all'}
              onClick={() => {
                setActiveTab('all');
                setSelectedCategory('All');
              }}
              className={`min-h-[40px] px-4 py-2 rounded-full text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'all'
                  ? 'bg-[var(--color-primary)] text-white shadow-2xs'
                  : 'bg-[var(--color-surface)] text-[var(--color-text-secondary)] border border-[var(--color-border)] hover:text-[var(--color-text-primary)]'
              }`}
              id="tab-all-hymns"
            >
              All Hymns ({hymns.length})
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'today'}
              onClick={() => {
                setActiveTab('today');
                setSelectedCategory('All');
              }}
              className={`min-h-[40px] px-4 py-2 rounded-full text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'today'
                  ? 'bg-[var(--color-primary)] text-white shadow-2xs'
                  : 'bg-[var(--color-surface)] text-[var(--color-text-secondary)] border border-[var(--color-border)] hover:text-[var(--color-text-primary)]'
              }`}
              id="tab-today-hymns"
            >
              Today's Service ({hymns.filter((h) => h.isTodayService).length})
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'bookmarked'}
              onClick={() => {
                setActiveTab('bookmarked');
                setSelectedCategory('All');
              }}
              className={`min-h-[40px] px-4 py-2 rounded-full text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'bookmarked'
                  ? 'bg-[var(--color-primary)] text-white shadow-2xs'
                  : 'bg-[var(--color-surface)] text-[var(--color-text-secondary)] border border-[var(--color-border)] hover:text-[var(--color-text-primary)]'
              }`}
              id="tab-bookmarked-hymns"
            >
              Bookmarks ({bookmarkedHymnIds.length})
            </button>
          </div>

          {/* Category Filter Pills (shown when browsing All Hymns) */}
          {activeTab === 'all' && categorySummaries.length > 1 && (
            <div
              className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none"
              id="hymn-category-chips"
            >
              <button
                type="button"
                onClick={() => setSelectedCategory('All')}
                className={`min-h-[36px] px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  selectedCategory === 'All'
                    ? 'bg-[var(--color-text-primary)] text-white'
                    : 'bg-transparent text-[var(--color-text-secondary)] border border-[var(--color-border)] hover:bg-[var(--color-surface)]'
                }`}
              >
                All Topics
              </button>
              {categorySummaries.map((cat) => (
                <button
                  type="button"
                  key={cat.name}
                  onClick={() => setSelectedCategory(cat.name)}
                  className={`min-h-[36px] px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                    selectedCategory === cat.name
                      ? 'bg-[var(--color-text-primary)] text-white'
                      : 'bg-transparent text-[var(--color-text-secondary)] border border-[var(--color-border)] hover:bg-[var(--color-surface)]'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          )}

          {/* Hymn Cards List */}
          <section id="hymn-list-section" className="pt-1">
            <h2 className="sr-only">Hymn List</h2>

            {filteredHymns.length === 0 ? (
              <EmptyState
                iconName="Music"
                title={
                  activeTab === 'bookmarked' ? 'No Saved Hymns' : 'No Hymns Found'
                }
                description={
                  activeTab === 'bookmarked'
                    ? 'You have not bookmarked any hymns yet. Tap the bookmark icon while reading a hymn to save it here.'
                    : 'No hymns match this filter.'
                }
              />
            ) : (
              <div
                className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-3"
                id="hymn-cards-container"
              >
                {filteredHymns.map((hymn) => (
                  <HymnCard
                    key={hymn.id}
                    hymn={hymn}
                    onClick={handleHymnClick}
                    isBookmarked={bookmarkedHymnIds.includes(hymn.id)}
                    isOfflineSimulated={isOfflineSimulated}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
