/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  BookMarked,
  Music,
  ChevronRight,
  Bookmark,
  Trash2,
  AlertCircle,
  RefreshCw,
  Info,
} from 'lucide-react';
import {
  bibleStudyService,
  formatStudyDate,
  isPublishedBibleStudy,
} from '../services/bibleStudy/bibleStudy.service';
import { hymnsService } from '../services/hymns/hymns.service';
import { BibleStudyItem, HymnItem } from '../types';
import {
  BIBLE_BOOKS_CATALOG,
  buildBibleRoute,
  buildBibleStudyRoute,
  normalizeBookId,
} from '../config/bible.config';

interface BookmarksPageProps {
  bookmarkedStudyIds?: string[];
  bookmarkedHymnIds?: string[];
  onToggleBookmarkStudy?: (id: string) => void;
  onToggleBookmarkHymn?: (id: string) => void;
}

interface ParsedBibleBookmark {
  key: string;
  bookId: string;
  bookName: string;
  chapter: number;
  reference: string;
}

function readStoredStringArray(storageKey: string): string[] {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

function parseBibleBookmarkKey(key: string): ParsedBibleBookmark | null {
  const parts = key.split('_');
  if (parts.length < 2) return null;
  const chapterStr = parts[parts.length - 1];
  const rawBookPart = parts.slice(0, -1).join('_');
  const chapter = Number(chapterStr);
  if (!rawBookPart || !Number.isFinite(chapter) || chapter <= 0) return null;

  const canonicalId = normalizeBookId(rawBookPart) || rawBookPart.toLowerCase();
  const bookMeta = BIBLE_BOOKS_CATALOG.find((b) => b.id === canonicalId);
  const bookName = bookMeta ? bookMeta.name : rawBookPart;

  return {
    key,
    bookId: canonicalId,
    bookName,
    chapter,
    reference: `${bookName} ${chapter}`,
  };
}

export default function BookmarksPage({
  bookmarkedStudyIds: propStudyIds,
  bookmarkedHymnIds: propHymnIds,
  onToggleBookmarkStudy,
  onToggleBookmarkHymn,
}: BookmarksPageProps) {
  const navigate = useNavigate();

  // Fallback local state if rendered standalone without App props
  const [localStudyIds, setLocalStudyIds] = useState<string[]>(() =>
    readStoredStringArray('asf_bookmarked_studies')
  );
  const [localHymnIds, setLocalHymnIds] = useState<string[]>(() =>
    readStoredStringArray('asf_bookmarked_hymns')
  );
  const [bibleBookmarkKeys, setBibleBookmarkKeys] = useState<string[]>(() =>
    readStoredStringArray('asf_bible_bookmarks')
  );

  const studyIds = propStudyIds ?? localStudyIds;
  const hymnIds = propHymnIds ?? localHymnIds;

  const [studies, setStudies] = useState<BibleStudyItem[]>([]);
  const [isLoadingStudies, setIsLoadingStudies] = useState(false);
  const [studiesError, setStudiesError] = useState<string | null>(null);

  const [hymns, setHymns] = useState<HymnItem[]>([]);
  const [isLoadingHymns, setIsLoadingHymns] = useState(false);
  const [hymnsError, setHymnsError] = useState<string | null>(null);

  const loadBookmarkedStudies = useCallback(async () => {
    if (studyIds.length === 0) {
      setStudies([]);
      setStudiesError(null);
      setIsLoadingStudies(false);
      return;
    }

    setIsLoadingStudies(true);
    setStudiesError(null);
    try {
      const publishedList = await bibleStudyService.getStudies({ status: 'published' });
      const publishedById = new Map(
        (publishedList || []).filter(isPublishedBibleStudy).map((item) => [item.id, item])
      );

      const missingIds = studyIds.filter((id) => !publishedById.has(id));
      if (missingIds.length > 0) {
        const fetchedMissing = await Promise.allSettled(
          missingIds.map((id) => bibleStudyService.getStudyById(id))
        );
        fetchedMissing.forEach((res) => {
          if (res.status === 'fulfilled' && res.value && isPublishedBibleStudy(res.value)) {
            publishedById.set(res.value.id, res.value);
          }
        });
      }

      const matched = studyIds
        .map((id) => publishedById.get(id))
        .filter((item): item is BibleStudyItem => Boolean(item));
      setStudies(matched);
    } catch (err: any) {
      const isUnauth =
        err?.statusCode === 401 || err?.code === 'NO_SESSION' || err?.code === 'UNAUTHENTICATED';
      if (isUnauth) {
        setStudiesError('Your session is not active. Please sign in to load saved Bible study outlines.');
      } else {
        console.warn('Failed to load bookmarked studies:', err);
        setStudiesError(err?.message || 'Unable to load saved Bible study outlines.');
      }
    } finally {
      setIsLoadingStudies(false);
    }
  }, [studyIds]);

  const loadBookmarkedHymns = useCallback(async () => {
    if (hymnIds.length === 0) {
      setHymns([]);
      setHymnsError(null);
      setIsLoadingHymns(false);
      return;
    }

    setIsLoadingHymns(true);
    setHymnsError(null);
    try {
      const allHymns = await hymnsService.getHymns();
      const normalizedIds = new Set(hymnIds.map((id) => id.trim().toLowerCase()));
      const matched = (allHymns || []).filter(
        (hymn) =>
          normalizedIds.has(hymn.id.toLowerCase()) ||
          normalizedIds.has(`sop-${hymn.number}`) ||
          normalizedIds.has(String(hymn.number))
      );
      setHymns(matched);
    } catch (err: any) {
      console.error('Failed to load bookmarked hymns:', err);
      setHymnsError(err?.message || 'Unable to load saved hymns.');
    } finally {
      setIsLoadingHymns(false);
    }
  }, [hymnIds]);

  useEffect(() => {
    loadBookmarkedStudies();
  }, [loadBookmarkedStudies]);

  useEffect(() => {
    loadBookmarkedHymns();
  }, [loadBookmarkedHymns]);

  const parsedPassages = useMemo(
    () =>
      bibleBookmarkKeys
        .map(parseBibleBookmarkKey)
        .filter((item): item is ParsedBibleBookmark => Boolean(item)),
    [bibleBookmarkKeys]
  );

  const handleRemoveStudyBookmark = (id: string) => {
    if (onToggleBookmarkStudy) {
      onToggleBookmarkStudy(id);
      return;
    }
    const next = localStudyIds.filter((item) => item !== id);
    setLocalStudyIds(next);
    localStorage.setItem('asf_bookmarked_studies', JSON.stringify(next));
  };

  const handleRemoveHymnBookmark = (id: string) => {
    if (onToggleBookmarkHymn) {
      onToggleBookmarkHymn(id);
      return;
    }
    const next = localHymnIds.filter((item) => item !== id);
    setLocalHymnIds(next);
    localStorage.setItem('asf_bookmarked_hymns', JSON.stringify(next));
  };

  const handleRemoveBibleBookmark = (key: string) => {
    const next = bibleBookmarkKeys.filter((item) => item !== key);
    setBibleBookmarkKeys(next);
    localStorage.setItem('asf_bible_bookmarks', JSON.stringify(next));
  };

  const isAllEmpty =
    !isLoadingStudies &&
    !isLoadingHymns &&
    !studiesError &&
    !hymnsError &&
    studies.length === 0 &&
    parsedPassages.length === 0 &&
    hymns.length === 0;

  return (
    <div
      className="flex-1 bg-[#FDFBF9] text-[#18181B] min-h-screen font-sans pb-16"
      id="bookmarks-screen"
    >
      {/* Top App Bar */}
      <header className="sticky top-0 z-40 bg-white border-b border-[#E4E4E7] h-14 px-4 flex items-center justify-between shadow-xs">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="p-2 rounded-full text-[#7A1F2B] hover:bg-[#FAF8F5] transition-colors active:scale-95 cursor-pointer"
          aria-label="Go back"
          id="bookmarks-back-btn"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <h1 className="text-base font-bold text-[#7A1F2B] tracking-tight">My Bookmarks</h1>

        <div className="w-9" />
      </header>

      {/* Main Container */}
      <main className="max-w-2xl mx-auto px-4 py-6 space-y-6">
        {/* Local-device notice */}
        <div
          className="flex items-start gap-2.5 p-3 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] text-xs text-[#52525B]"
          id="bookmarks-local-storage-notice"
        >
          <Info className="w-4 h-4 text-[#7A1F2B] shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            Bookmarks are saved locally on this device in browser storage and are not synced across devices.
          </p>
        </div>

        {isAllEmpty ? (
          <div
            className="bg-white border border-[#E4E4E7] rounded-2xl p-8 text-center space-y-3 shadow-xs"
            id="bookmarks-empty-state"
          >
            <div className="w-12 h-12 rounded-full bg-[#FAF8F5] border border-[#E4E4E7] flex items-center justify-center mx-auto text-[#7A1F2B]">
              <Bookmark className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h2 className="text-sm font-bold text-[#18181B]">No Bookmarks Saved Yet</h2>
              <p className="text-xs text-[#52525B] max-w-sm mx-auto leading-relaxed">
                Save Bible study lessons, Scripture chapters, or Song of Praise hymns while reading to find them quickly here.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <Link
                to="/bible-study"
                className="px-4 py-2 rounded-xl bg-[#5B0617] text-white text-xs font-bold hover:bg-[#7A1F2B] transition-colors"
              >
                Browse Bible Study
              </Link>
              <Link
                to="/bible"
                className="px-4 py-2 rounded-xl bg-white border border-[#E4E4E7] text-[#18181B] text-xs font-bold hover:border-[#7A1F2B] transition-colors"
              >
                Open Holy Bible
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* Category 1: Bible Study */}
            <section className="space-y-2" id="bookmarks-studies-section">
              <div className="flex items-center gap-2 pb-1 border-b border-[#E4E4E7]">
                <BookMarked className="w-4 h-4 text-[#7A1F2B]" />
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#52525B]">
                  Bible Study Outlines
                </h2>
              </div>

              {isLoadingStudies ? (
                <div className="bg-white border border-[#E4E4E7] rounded-xl p-6 flex items-center justify-center gap-2 text-xs text-[#52525B]">
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-[#7A1F2B] border-t-transparent" />
                  <span>Loading saved studies...</span>
                </div>
              ) : studiesError ? (
                <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center justify-between gap-3 text-xs text-red-700">
                  <span className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{studiesError}</span>
                  </span>
                  <button
                    type="button"
                    onClick={loadBookmarkedStudies}
                    className="px-3 py-1.5 rounded-lg bg-white border border-red-200 text-[#7A1F2B] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Retry</span>
                  </button>
                </div>
              ) : studies.length === 0 ? (
                <div className="bg-white border border-[#E4E4E7] rounded-xl p-4 text-xs text-[#52525B]">
                  No saved Bible study outlines yet.
                </div>
              ) : (
                <div className="bg-white border border-[#E4E4E7] rounded-xl divide-y divide-[#E4E4E7] overflow-hidden shadow-xs">
                  {studies.map((study) => {
                    const displayDate = study.scheduledDate
                      ? formatStudyDate(study.scheduledDate)
                      : study.studyDate
                      ? formatStudyDate(study.studyDate)
                      : formatStudyDate(study.date);
                    return (
                      <div
                        key={study.id}
                        className="p-4 flex items-center justify-between gap-3 hover:bg-[#FAF8F5] transition-colors group"
                        id={`bookmark-study-item-${study.id}`}
                      >
                        <Link
                          to={buildBibleStudyRoute(study.id)}
                          className="flex-1 min-w-0 block"
                        >
                          <h3 className="font-serif text-sm font-bold text-[#18181B] group-hover:text-[#7A1F2B] transition-colors truncate">
                            {study.title || study.topic}
                          </h3>
                          <p className="text-xs text-[#52525B] mt-0.5 truncate">
                            Lesson {study.lessonNumber}
                            {study.textRef || study.keyScripture
                              ? ` • ${study.textRef || study.keyScripture}`
                              : ''}
                          </p>
                        </Link>

                        <div className="flex items-center gap-2 shrink-0">
                          {displayDate && (
                            <span className="text-[10px] text-[#52525B] font-medium hidden sm:inline">
                              {displayDate}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => handleRemoveStudyBookmark(study.id)}
                            aria-label={`Remove ${study.title || study.topic} bookmark`}
                            className="p-1.5 rounded-lg text-[#52525B] hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                          <Link
                            to={buildBibleStudyRoute(study.id)}
                            aria-label={`Open ${study.title || study.topic}`}
                            className="text-[#52525B] group-hover:text-[#7A1F2B]"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Category 2: Bible Scriptures */}
            <section className="space-y-2" id="bookmarks-passages-section">
              <div className="flex items-center gap-2 pb-1 border-b border-[#E4E4E7]">
                <BookOpen className="w-4 h-4 text-[#7A1F2B]" />
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#52525B]">
                  Scripture Passages
                </h2>
              </div>

              {parsedPassages.length === 0 ? (
                <div className="bg-white border border-[#E4E4E7] rounded-xl p-4 text-xs text-[#52525B]">
                  No saved scripture passages yet.
                </div>
              ) : (
                <div className="bg-white border border-[#E4E4E7] rounded-xl divide-y divide-[#E4E4E7] overflow-hidden shadow-xs">
                  {parsedPassages.map((p) => (
                    <div
                      key={p.key}
                      className="p-4 flex items-center justify-between gap-3 hover:bg-[#FAF8F5] transition-colors group"
                      id={`bookmark-passage-item-${p.key}`}
                    >
                      <Link
                        to={buildBibleRoute(p.bookId, p.chapter)}
                        className="flex-1 min-w-0 block"
                      >
                        <h3 className="font-serif text-sm font-bold text-[#18181B] group-hover:text-[#7A1F2B] transition-colors">
                          {p.reference}
                        </h3>
                        <p className="text-xs text-[#52525B] mt-0.5">Saved Chapter Bookmark</p>
                      </Link>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleRemoveBibleBookmark(p.key)}
                          aria-label={`Remove ${p.reference} bookmark`}
                          className="p-1.5 rounded-lg text-[#52525B] hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                        <Link
                          to={buildBibleRoute(p.bookId, p.chapter)}
                          aria-label={`Open ${p.reference}`}
                          className="text-[#52525B] group-hover:text-[#7A1F2B]"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Category 3: Hymns */}
            <section className="space-y-2" id="bookmarks-hymns-section">
              <div className="flex items-center gap-2 pb-1 border-b border-[#E4E4E7]">
                <Music className="w-4 h-4 text-[#7A1F2B]" />
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#52525B]">
                  Hymn Book
                </h2>
              </div>

              {isLoadingHymns ? (
                <div className="bg-white border border-[#E4E4E7] rounded-xl p-6 flex items-center justify-center gap-2 text-xs text-[#52525B]">
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-[#7A1F2B] border-t-transparent" />
                  <span>Loading saved hymns...</span>
                </div>
              ) : hymnsError ? (
                <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center justify-between gap-3 text-xs text-red-700">
                  <span className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{hymnsError}</span>
                  </span>
                  <button
                    type="button"
                    onClick={loadBookmarkedHymns}
                    className="px-3 py-1.5 rounded-lg bg-white border border-red-200 text-[#7A1F2B] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Retry</span>
                  </button>
                </div>
              ) : hymns.length === 0 ? (
                <div className="bg-white border border-[#E4E4E7] rounded-xl p-4 text-xs text-[#52525B]">
                  No saved hymns yet.
                </div>
              ) : (
                <div className="bg-white border border-[#E4E4E7] rounded-xl divide-y divide-[#E4E4E7] overflow-hidden shadow-xs">
                  {hymns.map((hymn) => (
                    <div
                      key={hymn.id}
                      className="p-4 flex items-center justify-between gap-3 hover:bg-[#FAF8F5] transition-colors group"
                      id={`bookmark-hymn-item-${hymn.id}`}
                    >
                      <Link
                        to={`/hymns/read/${hymn.id}`}
                        className="flex-1 min-w-0 block"
                      >
                        <h3 className="font-serif text-sm font-bold text-[#18181B] group-hover:text-[#7A1F2B] transition-colors truncate">
                          SOP {hymn.number}: {hymn.title}
                        </h3>
                        <p className="text-xs text-[#52525B] mt-0.5 truncate">{hymn.category}</p>
                      </Link>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleRemoveHymnBookmark(hymn.id)}
                          aria-label={`Remove SOP ${hymn.number} bookmark`}
                          className="p-1.5 rounded-lg text-[#52525B] hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                        <Link
                          to={`/hymns/read/${hymn.id}`}
                          aria-label={`Open SOP ${hymn.number}`}
                          className="text-[#52525B] group-hover:text-[#7A1F2B]"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
