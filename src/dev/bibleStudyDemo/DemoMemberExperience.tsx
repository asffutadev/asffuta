/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  Calendar,
  ChevronRight,
  List,
  X,
} from 'lucide-react';
import { NestedListItem } from '../../types';
import {
  DEMO_BANNER_PRESETS,
  DEMO_STORAGE_KEYS,
  DemoBibleStudyWorkspaceState,
  DemoLesson,
  lookupDemoOfflineScripture,
} from './triumphantBelieverFixture';

export type MemberDemoTab = 'home' | 'intro' | 'lesson';

interface DemoMemberExperienceProps {
  state: DemoBibleStudyWorkspaceState;
  activeTab: MemberDemoTab;
  activeLessonId: string;
  isMobilePreview: boolean;
  onChangeTab: (tab: MemberDemoTab, lessonId?: string) => void;
}

const SCRIPTURE_INLINE_PATTERN =
  /((?:[1-3]\s*)?(?:Genesis|Gen|Exodus|Exo|Leviticus|Lev|Numbers|Num|Deuteronomy|Deut|Joshua|Josh|Judges|Ruth|Samuel|Sam|Kings|Chronicles|Chron|Ezra|Nehemiah|Esther|Esth|Job|Psalms?|Ps|Proverbs?|Prov?|Ecclesiastes|Isaiah|Isa|Jeremiah|Jer|Daniel|Dan|Hosea|Joel|Amos|Jonah|Matthew|Matt|Mark|Luke|John|Acts|Romans|Rom|Corinthians|Corithians|Cor|Galatians|Gal|Ephesians|Eph|Philippians|Phillipians|Phil|Colossians|Col|Thessalonians|Thess|Timothy|Tim|Titus|Hebrews|Heb|James|Peter|Pet|Jude|Revelations?|Rev)\.?\s+(?:\d+:\s*\d+(?:&\d+|[–\-]\d+)?(?:,\s*\d+(?:[–\-]\d+)?)*|\d+\b)(?:\s*\(?(?:KJV|NKJV|NIV)\)?)?)/gi;

function readBookmarks(): string[] {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEYS.bookmarks);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function readLessonNotes(lessonId: string): Record<string, string> {
  try {
    const raw = localStorage.getItem(`${DEMO_STORAGE_KEYS.notesPrefix}${lessonId}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function formatDemoTuesday(isoDate: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate;
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return dt.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export const DemoMemberExperience: React.FC<DemoMemberExperienceProps> = ({
  state,
  activeTab,
  activeLessonId,
  isMobilePreview,
  onChangeTab,
}) => {
  const [introSection, setIntroSection] = useState<'foreword' | 'preface' | 'introductoryStudy'>(
    'foreword'
  );
  const [fontSizePx, setFontSizePx] = useState<number>(15.5);
  const [showTocDrawer, setShowTocDrawer] = useState<boolean>(false);
  const [bookmarks, setBookmarks] = useState<string[]>(() => readBookmarks());
  const [notesByLesson, setNotesByLesson] = useState<Record<string, Record<string, string>>>({});
  const [modalRef, setModalRef] = useState<string | null>(null);

  const compact = isMobilePreview;

  const publishedLessons = useMemo(
    () => state.lessons.filter((l) => l.publicationStatus === 'published'),
    [state.lessons]
  );

  const currentLesson: DemoLesson | undefined = useMemo(
    () =>
      publishedLessons.find((l) => l.id === activeLessonId) ||
      publishedLessons[0],
    [publishedLessons, activeLessonId]
  );

  const activeBanner = useMemo(
    () => DEMO_BANNER_PRESETS.find((b) => b.id === state.series.linkedBannerId) || null,
    [state.series.linkedBannerId]
  );

  const bannerImageSrc = state.series.customBannerPreviewUrl || activeBanner?.imageUrl || null;

  // Group published lessons cleanly by PDF Sub-theme
  const groupedLessons = useMemo(() => {
    const groups: Array<{ subTheme: string; items: DemoLesson[] }> = [];
    const map = new Map<string, DemoLesson[]>();
    for (const lesson of publishedLessons) {
      const key = lesson.subTheme || 'Closing Study';
      if (!map.has(key)) {
        const arr: DemoLesson[] = [];
        map.set(key, arr);
        groups.push({ subTheme: key, items: arr });
      }
      map.get(key)!.push(lesson);
    }
    return groups;
  }, [publishedLessons]);

  const toggleBookmark = (id: string) => {
    setBookmarks((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(DEMO_STORAGE_KEYS.bookmarks, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const getNoteValue = (lessonId: string, nodePath: string): string => {
    const cached = notesByLesson[lessonId];
    if (cached && cached[nodePath] !== undefined) return cached[nodePath];
    return readLessonNotes(lessonId)[nodePath] || '';
  };

  const setNoteValue = (lessonId: string, nodePath: string, value: string) => {
    setNotesByLesson((prev) => {
      const existing = prev[lessonId] || readLessonNotes(lessonId);
      const nextForLesson = { ...existing, [nodePath]: value };
      try {
        localStorage.setItem(
          `${DEMO_STORAGE_KEYS.notesPrefix}${lessonId}`,
          JSON.stringify(nextForLesson)
        );
      } catch {
        // ignore
      }
      return { ...prev, [lessonId]: nextForLesson };
    });
  };

  const renderInlineScriptures = (text: string): React.ReactNode => {
    const parts = text.split(SCRIPTURE_INLINE_PATTERN);
    return parts.map((part, idx) => {
      const resolved = lookupDemoOfflineScripture(part);
      if (resolved) {
        return (
          <button
            key={idx}
            type="button"
            onClick={() => setModalRef(part)}
            className="text-[#5B0617] font-semibold underline decoration-[#5B0617]/35 underline-offset-4 hover:bg-[#5B0617]/8 rounded px-0.5 cursor-pointer text-left"
          >
            {part}
          </button>
        );
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
  };

  const renderStudyGuideNode = (
    lessonId: string,
    node: NestedListItem,
    path: string
  ): React.ReactNode => {
    const isRoot = node.level === 0;
    const isProseSubPoint = node.level >= 2 || (!node.marker && node.level > 0);
    const hasChildren = node.children && node.children.length > 0;
    const isPromptQuestion =
      isRoot &&
      (node.text.includes('?') ||
        node.text.toLowerCase().includes('discuss') ||
        node.text.toLowerCase().includes('mention'));

    return (
      <div
        key={path}
        className={`${
          isRoot
            ? `bg-white border border-[#E4E4E7] rounded-2xl ${compact ? 'p-3.5' : 'p-3.5 sm:p-5'} space-y-2.5`
            : isProseSubPoint
            ? 'pl-3 border-l border-[#E4E4E7] text-sm text-[#3F3F46] leading-relaxed'
            : 'pl-3 border-l-2 border-[#C9902B]/50 space-y-1.5'
        }`}
      >
        <div className="flex items-start gap-2">
          {node.marker && (
            <span
              className={`shrink-0 font-bold tabular-nums ${
                isRoot
                  ? 'px-2 py-0.5 rounded bg-[#5B0617]/10 text-[#5B0617] text-xs mt-0.5'
                  : 'text-xs text-[#7A1F2B] mt-0.5'
              }`}
            >
              {node.marker}
            </span>
          )}
          <p
            className={`flex-1 min-w-0 leading-relaxed ${
              isRoot
                ? 'font-serif text-[15.5px] font-semibold text-[#18181B]'
                : node.level === 1 && hasChildren
                ? 'font-semibold text-sm text-[#18181B]'
                : 'text-sm text-[#3F3F46]'
            }`}
          >
            {renderInlineScriptures(node.text)}
          </p>
        </div>

        {hasChildren && (
          <div className="space-y-2 pt-0.5">
            {node.children.map((child, idx) =>
              renderStudyGuideNode(lessonId, child, `${path}.${idx}`)
            )}
          </div>
        )}

        {isPromptQuestion && (
          <div className="pt-1">
            <textarea
              rows={2}
              value={getNoteValue(lessonId, path)}
              onChange={(e) => setNoteValue(lessonId, path, e.target.value)}
              placeholder="Write your personal reflection or group takeaway (saved locally)..."
              className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7] bg-[#FDFBF9] text-xs text-[#18181B] focus:outline-none focus:border-[#5B0617]"
            />
          </div>
        )}
      </div>
    );
  };

  const modalResolution = useMemo(() => {
    if (!modalRef) return null;
    const found = lookupDemoOfflineScripture(modalRef);
    return {
      raw: modalRef,
      found,
    };
  }, [modalRef]);

  const activeLessonIndex = currentLesson
    ? publishedLessons.findIndex((l) => l.id === currentLesson.id)
    : -1;
  const prevLesson = activeLessonIndex > 0 ? publishedLessons[activeLessonIndex - 1] : null;
  const nextLesson =
    activeLessonIndex >= 0 && activeLessonIndex < publishedLessons.length - 1
      ? publishedLessons[activeLessonIndex + 1]
      : null;

  return (
    <div
      className={`mx-auto w-full transition-all ${
        isMobilePreview
          ? 'max-w-[360px] border border-[#E4E4E7] rounded-3xl overflow-hidden bg-[#FDFBF9] shadow-lg my-2'
          : 'max-w-4xl'
      }`}
      data-testid="demo-member-experience"
    >
      {/* MEMBER VIEW: BIBLE STUDY HOME */}
      {activeTab === 'home' && (
        <div
          className={
            compact ? 'p-3.5 space-y-4' : 'p-3 sm:p-6 space-y-4 sm:space-y-6'
          }
        >
          {/* Editorial Series Banner */}
          <section
            className={`relative overflow-hidden rounded-2xl text-white border border-black/10 flex flex-col justify-end ${
              compact
                ? 'p-5 min-h-[176px]'
                : 'p-5 sm:p-8 min-h-[180px] sm:min-h-[220px]'
            }`}
            style={{
              background:
                activeBanner?.backgroundStyle ||
                'linear-gradient(135deg, #430410 0%, #5B0617 55%, #7A1F2B 100%)',
            }}
            data-testid="demo-member-hero-banner"
          >
            {bannerImageSrc && (
              <>
                <img
                  src={bannerImageSrc}
                  alt={state.series.title}
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-[#2D020A]/92 via-[#5B0617]/75 to-[#430410]/45"
                  aria-hidden="true"
                />
              </>
            )}

            <div className="relative z-10 space-y-2">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-white/85">
                <span className="whitespace-nowrap">{state.series.academicSession}</span>
                <span className="whitespace-nowrap text-white/75">• {state.series.meetingDay}</span>
              </div>
              <h2
                className={`font-serif font-bold leading-tight ${
                  compact ? 'text-2xl' : 'text-2xl sm:text-3xl'
                }`}
              >
                {state.series.title}
              </h2>
              <p
                className={`text-white/90 max-w-2xl leading-relaxed ${
                  compact ? 'text-xs' : 'text-xs sm:text-sm'
                }`}
              >
                {activeBanner?.subtitle ||
                  'Exploring our Position of Victory, Walking in Victory, and Experiencing Victory in Christ Jesus.'}
              </p>
            </div>
          </section>

          {/* Dedicated Series Introduction & Front Matter Gateway */}
          <section
            className={`bg-white border border-[#E4E4E7] rounded-2xl flex flex-col justify-between gap-3.5 ${
              compact
                ? 'p-4'
                : 'p-4 sm:p-5 sm:flex-row sm:items-center sm:gap-4'
            }`}
            data-testid="demo-member-intro-card"
          >
            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#7A1F2B]">
                Manual Front Matter &amp; Doctrinal Anchor
              </p>
              <h3
                className={`font-serif font-bold text-[#18181B] leading-snug ${
                  compact ? 'text-base' : 'text-base sm:text-lg'
                }`}
              >
                Foreword, Preface &amp; Introductory Study
              </h3>
              <p className="text-xs text-[#52525B] leading-relaxed">
                Read the President’s Foreword, the Bible Study Secretary’s Preface, and{' '}
                {state.introductoryStudy.publicationStatus === 'published'
                  ? 'the Introductory Study (Sit, Walk, Stand).'
                  : 'series orientation.'}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onChangeTab('intro')}
              data-testid="demo-open-series-intro-btn"
              className={`min-h-[44px] px-4 py-2.5 rounded-xl bg-[#FAF8F5] hover:bg-[#5B0617] text-[#5B0617] hover:text-white border border-[#5B0617]/25 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors shrink-0 whitespace-nowrap cursor-pointer ${
                compact ? 'w-full' : 'w-full sm:w-auto'
              }`}
            >
              <span>Read Series Introduction</span>
              <ChevronRight className="w-4 h-4 shrink-0" />
            </button>
          </section>

          {/* Current / Featured Published Lesson */}
          {currentLesson && (
            <section
              className={`bg-white border border-[#E4E4E7] rounded-2xl ${
                compact ? 'p-4 space-y-3' : 'p-4 sm:p-6 space-y-4'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#5B0617]">
                  Current Study •{' '}
                  {currentLesson.studyHeading || `Study ${currentLesson.lessonNumber}`}
                </span>
                <span className="text-xs text-[#52525B] inline-flex items-center gap-1 tabular-nums">
                  <Calendar className="w-3.5 h-3.5 text-[#7A1F2B]" />
                  <span>{formatDemoTuesday(currentLesson.scheduledDate)}</span>
                </span>
              </div>

              <div className="space-y-1">
                {currentLesson.subTheme && (
                  <p className="text-xs font-semibold text-[#7A1F2B]">{currentLesson.subTheme}</p>
                )}
                <h3
                  className={`font-serif font-bold text-[#18181B] leading-snug ${
                    compact ? 'text-lg' : 'text-lg sm:text-2xl'
                  }`}
                >
                  {currentLesson.topic}
                </h3>
                <p className="text-xs text-[#52525B]">
                  Texts:{' '}
                  <span className="font-semibold text-[#18181B]">{currentLesson.textRef}</span>
                </p>
              </div>

              <p
                className={`text-[#52525B] leading-relaxed line-clamp-3 ${
                  compact ? 'text-xs' : 'text-xs sm:text-sm'
                }`}
              >
                {currentLesson.introductionParagraphs[0]}
              </p>

              <div
                className={
                  compact
                    ? 'flex flex-col gap-2 pt-1'
                    : 'flex flex-col sm:flex-row sm:items-center gap-2.5 pt-1'
                }
              >
                <button
                  type="button"
                  onClick={() => onChangeTab('lesson', currentLesson.id)}
                  data-testid="demo-open-current-lesson-btn"
                  className={`min-h-[44px] px-5 py-2.5 rounded-xl bg-[#5B0617] hover:bg-[#7A1F2B] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap ${
                    compact ? 'w-full' : 'w-full sm:w-auto'
                  }`}
                >
                  <BookOpen className="w-4 h-4 shrink-0" />
                  <span>Open Study Outline</span>
                </button>
                <span className="text-[11px] text-[#52525B] tabular-nums">
                  Memory Verse: {currentLesson.memoryVerseRef}
                </span>
              </div>
            </section>
          )}

          {/* Published Studies Grouped by Sub-Theme */}
          <section className="space-y-4" data-testid="demo-member-lesson-groups">
            <div className="flex items-center justify-between border-b border-[#E4E4E7] pb-2">
              <h3 className="font-serif text-lg font-bold text-[#18181B]">
                Weekly Study Outlines
              </h3>
            </div>

            {publishedLessons.length === 0 ? (
              <div className="bg-white border border-dashed border-[#E4E4E7] rounded-2xl p-8 text-center text-xs text-[#52525B]">
                No weekly study outlines are currently published.
              </div>
            ) : (
              groupedLessons.map((group) => (
                <div key={group.subTheme} className="space-y-2.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#7A1F2B] px-1">
                    {group.subTheme}
                  </h4>
                  <div className="grid grid-cols-1 gap-2.5">
                    {group.items.map((lesson) => {
                      const isBookmarked = bookmarks.includes(lesson.id);
                      return (
                        <button
                          key={lesson.id}
                          type="button"
                          onClick={() => onChangeTab('lesson', lesson.id)}
                          data-testid={`demo-member-lesson-card-${lesson.lessonNumber}`}
                          className={`w-full text-left bg-white border border-[#E4E4E7] hover:border-[#5B0617] rounded-2xl flex items-center justify-between gap-2.5 transition-colors cursor-pointer min-h-[60px] ${
                            compact ? 'p-3.5' : 'p-3.5 sm:p-4'
                          }`}
                        >
                          <div className="flex items-start gap-3 min-w-0 flex-1">
                            <span className="w-9 h-9 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] text-[#5B0617] font-bold text-xs tabular-nums flex items-center justify-center shrink-0 mt-0.5">
                              {lesson.lessonNumber}
                            </span>
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <p
                                className={`font-serif font-bold text-[#18181B] leading-snug line-clamp-2 ${
                                  compact ? 'text-sm' : 'text-sm sm:text-base'
                                }`}
                              >
                                {lesson.studyHeading
                                  ? `${lesson.studyHeading}: ${lesson.topic}`
                                  : lesson.topic}
                              </p>
                              <p className="text-[11px] sm:text-xs text-[#52525B] leading-snug">
                                {lesson.textRef} • {formatDemoTuesday(lesson.scheduledDate)}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {isBookmarked && (
                              <Bookmark className="w-4 h-4 text-[#5B0617] fill-[#5B0617]" />
                            )}
                            <ChevronRight className="w-4 h-4 text-[#71717A]" />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </section>
        </div>
      )}

      {/* MEMBER VIEW: DEDICATED SERIES INTRODUCTION (FOREWORD / PREFACE / INTRODUCTORY STUDY) */}
      {activeTab === 'intro' && (
        <div
          className={compact ? 'p-3.5 space-y-4' : 'p-3.5 sm:p-6 space-y-5'}
          data-testid="demo-member-intro-view"
        >
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onChangeTab('home')}
              className="min-h-[44px] px-3 py-1.5 rounded-xl bg-white border border-[#E4E4E7] hover:border-[#5B0617] text-xs font-semibold text-[#18181B] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Bible Study Home</span>
            </button>

            <span className="text-[11px] font-bold uppercase tracking-wider text-[#7A1F2B]">
              Series Introduction
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5 bg-white border border-[#E4E4E7] rounded-2xl p-2">
            <button
              type="button"
              onClick={() => setIntroSection('foreword')}
              data-testid="demo-intro-tab-foreword"
              className={`min-h-[40px] px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                introSection === 'foreword'
                  ? 'bg-[#5B0617] text-white'
                  : 'text-[#52525B] hover:bg-[#FAF8F5]'
              }`}
            >
              Foreword
            </button>
            <button
              type="button"
              onClick={() => setIntroSection('preface')}
              data-testid="demo-intro-tab-preface"
              className={`min-h-[40px] px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                introSection === 'preface'
                  ? 'bg-[#5B0617] text-white'
                  : 'text-[#52525B] hover:bg-[#FAF8F5]'
              }`}
            >
              Preface
            </button>
            {state.introductoryStudy.publicationStatus === 'published' && (
              <button
                type="button"
                onClick={() => setIntroSection('introductoryStudy')}
                data-testid="demo-intro-tab-introductoryStudy"
                className={`min-h-[40px] px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                  introSection === 'introductoryStudy'
                    ? 'bg-[#5B0617] text-white'
                    : 'text-[#52525B] hover:bg-[#FAF8F5]'
                }`}
              >
                Introductory Study (Sit, Walk, Stand)
              </button>
            )}
          </div>

          <article
            className={`bg-white border border-[#E4E4E7] rounded-2xl space-y-5 font-serif text-[#18181B] ${
              compact ? 'p-4' : 'p-4 sm:p-8'
            }`}
          >
            {introSection === 'foreword' && (
              <>
                <header className="space-y-1 border-b border-[#E4E4E7] pb-4 font-sans">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#7A1F2B]">
                    {state.foreword.academicSessionLabel}
                  </p>
                  <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#18181B]">
                    {state.foreword.title}
                  </h2>
                </header>

                <div className="space-y-4 text-[15.5px] leading-relaxed">
                  {state.foreword.paragraphs.map((p, i) => (
                    <p key={i}>{renderInlineScriptures(p)}</p>
                  ))}
                </div>

                <footer className="pt-4 border-t border-[#E4E4E7] font-sans text-xs space-y-1 text-[#52525B]">
                  <p className="font-bold text-[#18181B]">{state.foreword.signatoryName}</p>
                  <p className="font-semibold text-[#7A1F2B]">{state.foreword.signatoryOffice}</p>
                  {state.foreword.fellowshipLine && <p>{state.foreword.fellowshipLine}</p>}
                </footer>
              </>
            )}

            {introSection === 'preface' && (
              <>
                <header className="space-y-1 border-b border-[#E4E4E7] pb-4 font-sans">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#7A1F2B]">
                    {state.preface.academicSessionLabel}
                  </p>
                  <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#18181B]">
                    {state.preface.title}
                  </h2>
                </header>

                <div className="space-y-4 text-[15.5px] leading-relaxed">
                  {state.preface.paragraphs.map((p, i) => (
                    <p key={i}>{renderInlineScriptures(p)}</p>
                  ))}
                </div>

                <footer className="pt-4 border-t border-[#E4E4E7] font-sans text-xs space-y-1 text-[#52525B]">
                  <p className="font-bold text-[#18181B]">{state.preface.signatoryName}</p>
                  <p className="font-semibold text-[#7A1F2B]">{state.preface.signatoryOffice}</p>
                  {state.preface.fellowshipLine && <p>{state.preface.fellowshipLine}</p>}
                </footer>
              </>
            )}

            {introSection === 'introductoryStudy' && (
              <>
                <header className="space-y-2 border-b border-[#E4E4E7] pb-4 font-sans">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#7A1F2B]">
                    Theme: {state.introductoryStudy.theme}
                  </p>
                  <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#18181B]">
                    {state.introductoryStudy.title}
                  </h2>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {state.introductoryStudy.textScriptures.map((ref, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setModalRef(ref)}
                        className="min-h-[36px] px-3 py-1 rounded-lg bg-[#FAF8F5] border border-[#E4E4E7] hover:border-[#5B0617] text-xs font-semibold text-[#5B0617] cursor-pointer"
                      >
                        {ref}
                      </button>
                    ))}
                  </div>
                </header>

                <section className="space-y-3">
                  <h3 className="font-sans text-xs font-bold uppercase tracking-wider text-[#52525B]">
                    Introduction
                  </h3>
                  {state.introductoryStudy.introductionParagraphs.map((p, i) => (
                    <p key={i} className="text-[15.5px] leading-relaxed">
                      {renderInlineScriptures(p)}
                    </p>
                  ))}
                </section>

                <section className="space-y-4">
                  {state.introductoryStudy.subsections.map((sub) => (
                    <div
                      key={sub.id}
                      className="p-4 sm:p-5 rounded-2xl bg-[#FAF8F5] border border-[#E4E4E7] space-y-3"
                    >
                      <h4 className="font-serif text-base sm:text-lg font-bold text-[#5B0617]">
                        {renderInlineScriptures(sub.heading)}
                      </h4>
                      {sub.paragraphs.map((p, pIdx) => (
                        <p key={pIdx} className="text-[15px] leading-relaxed text-[#18181B]">
                          {renderInlineScriptures(p)}
                        </p>
                      ))}
                    </div>
                  ))}
                </section>

                <section className="space-y-2 border-t border-[#E4E4E7] pt-4">
                  <h3 className="font-sans text-xs font-bold uppercase tracking-wider text-[#52525B]">
                    Conclusion
                  </h3>
                  <p className="text-[15.5px] leading-relaxed">
                    {state.introductoryStudy.conclusion}
                  </p>
                </section>

                <section className="bg-[#FAF8F5] border border-[#E4E4E7] rounded-2xl p-4 sm:p-5 text-center space-y-2">
                  <p className="font-sans text-[11px] font-bold uppercase tracking-wider text-[#7A1F2B]">
                    Anchor Memory Verse
                  </p>
                  <blockquote className="font-serif text-base sm:text-lg font-semibold text-[#5B0617] leading-relaxed">
                    {state.introductoryStudy.memoryVerseText}
                  </blockquote>
                  <button
                    type="button"
                    onClick={() => setModalRef(state.introductoryStudy.memoryVerseRef)}
                    className="font-sans text-xs font-bold text-[#52525B] underline cursor-pointer"
                  >
                    {state.introductoryStudy.memoryVerseRef}
                  </button>
                </section>
              </>
            )}
          </article>
        </div>
      )}

      {/* MEMBER VIEW: LESSON OUTLINE READER */}
      {activeTab === 'lesson' && currentLesson && (
        <div
          className={compact ? 'p-3 space-y-3.5' : 'p-3 sm:p-6 space-y-5'}
          data-testid="demo-member-lesson-reader"
        >
          {/* Compact Single-Row Reader Top Bar */}
          <div className="bg-white border border-[#E4E4E7] rounded-2xl px-2.5 py-2 flex items-center justify-between gap-2 sticky top-2 z-20 shadow-xs">
            <div className="flex items-center gap-1.5 min-w-0">
              <button
                type="button"
                onClick={() => onChangeTab('home')}
                className="min-h-[44px] px-2.5 py-1.5 rounded-xl hover:bg-[#FAF8F5] text-xs font-semibold text-[#18181B] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-4 h-4 text-[#5B0617] shrink-0" />
                <span>Home</span>
              </button>

              <button
                type="button"
                onClick={() => setShowTocDrawer((v) => !v)}
                className="min-h-[44px] px-3 py-1.5 rounded-xl border border-[#E4E4E7] hover:border-[#5B0617] text-xs font-semibold text-[#18181B] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                data-testid="demo-reader-lessons-drawer-btn"
              >
                <List className="w-3.5 h-3.5 text-[#5B0617] shrink-0" />
                <span>Lessons</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() =>
                  setFontSizePx((s) => (s === 15.5 ? 17.5 : s === 17.5 ? 14 : 15.5))
                }
                aria-label="Cycle reading font size"
                className="min-h-[44px] min-w-[44px] px-2.5 py-1.5 rounded-xl border border-[#E4E4E7] text-xs font-bold text-[#18181B] inline-flex items-center justify-center cursor-pointer"
              >
                Aa
              </button>

              <button
                type="button"
                onClick={() => toggleBookmark(currentLesson.id)}
                aria-label="Bookmark study"
                data-testid="demo-reader-bookmark-btn"
                className={`min-h-[44px] min-w-[44px] px-2.5 py-1.5 rounded-xl border inline-flex items-center justify-center cursor-pointer ${
                  bookmarks.includes(currentLesson.id)
                    ? 'bg-[#5B0617]/10 border-[#5B0617] text-[#5B0617]'
                    : 'border-[#E4E4E7] text-[#52525B]'
                }`}
              >
                <Bookmark
                  className={`w-4 h-4 ${
                    bookmarks.includes(currentLesson.id) ? 'fill-[#5B0617]' : ''
                  }`}
                />
              </button>
            </div>
          </div>

          {showTocDrawer && (
            <div className="bg-white border border-[#E4E4E7] rounded-2xl p-3 space-y-2">
              <div className="flex items-center justify-between px-1 py-0.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#52525B]">
                  Jump to Study Outline
                </span>
                <button
                  type="button"
                  onClick={() => setShowTocDrawer(false)}
                  className="text-xs font-semibold text-[#52525B] hover:text-[#18181B] px-2 py-1 cursor-pointer"
                >
                  Close
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {publishedLessons.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onChangeTab('lesson', item.id);
                      setShowTocDrawer(false);
                    }}
                    className={`min-h-[40px] text-left px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer truncate ${
                      item.id === currentLesson.id
                        ? 'bg-[#5B0617] text-white'
                        : 'bg-[#FAF8F5] text-[#18181B] hover:bg-[#5B0617]/10'
                    }`}
                  >
                    {item.lessonNumber}. {item.topic}
                  </button>
                ))}
              </div>
            </div>
          )}

          <article
            className={`bg-white border border-[#E4E4E7] rounded-2xl ${
              compact ? 'p-4 space-y-5' : 'p-4 sm:p-8 space-y-7'
            }`}
            style={{ fontSize: `${fontSizePx}px` }}
          >
            {/* 1. Lesson Header */}
            <header
              className={`text-center space-y-1.5 border-b border-[#E4E4E7] ${
                compact ? 'pb-4' : 'pb-4 sm:pb-6'
              }`}
            >
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#7A1F2B]">
                {currentLesson.theme}
                {currentLesson.subTheme ? ` • ${currentLesson.subTheme}` : ''}
              </p>
              <p className="text-xs font-semibold text-[#52525B] tabular-nums">
                {currentLesson.studyHeading || `Lesson ${currentLesson.lessonNumber}`} •{' '}
                {formatDemoTuesday(currentLesson.scheduledDate)}
              </p>
              <h2
                className={`font-serif font-bold text-[#5B0617] leading-tight ${
                  compact ? 'text-xl' : 'text-xl sm:text-3xl'
                }`}
              >
                {currentLesson.topic}
              </h2>
            </header>

            {/* 2. Texts */}
            <section className="bg-[#FAF8F5] border border-[#E4E4E7] rounded-2xl p-3.5 sm:p-4 text-center space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#52525B]">
                Scripture Texts
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {currentLesson.textScriptures.map((ref, idx) => {
                  const resolved = lookupDemoOfflineScripture(ref);
                  return resolved ? (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setModalRef(ref)}
                      data-testid={`demo-scripture-btn-${idx}`}
                      className="min-h-[38px] px-3 py-1.5 rounded-lg bg-white border border-[#E4E4E7] hover:border-[#5B0617] text-xs font-bold text-[#5B0617] cursor-pointer"
                    >
                      {ref}
                    </button>
                  ) : (
                    <span
                      key={idx}
                      className="px-3 py-1.5 rounded-lg bg-white border border-[#E4E4E7] text-xs font-semibold text-[#18181B]"
                    >
                      {ref}
                    </span>
                  );
                })}
              </div>
            </section>

            {/* 3. Aims */}
            {currentLesson.aims.length > 0 && (
              <section className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#7A1F2B]">
                  Aims
                </h3>
                <ol className="list-decimal pl-5 space-y-1.5 font-serif text-[#18181B] leading-relaxed">
                  {currentLesson.aims.map((aim, idx) => (
                    <li key={idx}>{aim}</li>
                  ))}
                </ol>
              </section>
            )}

            {/* 4. Introduction */}
            <section className="space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#7A1F2B]">
                Introduction
              </h3>
              <div className="space-y-3 font-serif text-[#18181B] leading-relaxed">
                {currentLesson.introductionParagraphs.map((p, idx) => (
                  <p key={idx}>{renderInlineScriptures(p)}</p>
                ))}
              </div>
            </section>

            {/* 5. Study Guide */}
            <section className="space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#7A1F2B]">
                Study Guide
              </h3>
              <div className="space-y-3">
                {currentLesson.nestedStudyGuide.map((node, idx) =>
                  renderStudyGuideNode(currentLesson.id, node, String(idx))
                )}
              </div>
            </section>

            {/* 6. Conclusion */}
            <section className="space-y-2 border-t border-[#E4E4E7] pt-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#7A1F2B]">
                Conclusion
              </h3>
              <p className="font-serif text-[#18181B] leading-relaxed">
                {renderInlineScriptures(currentLesson.conclusion)}
              </p>
            </section>

            {/* 7. Food for Thought */}
            {currentLesson.foodForThought && (
              <section className="bg-[#FAF8F5] border border-[#E4E4E7] rounded-2xl p-4 sm:p-5 space-y-1.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#5B0617]">
                  Food for Thought
                </h3>
                <p className="font-serif text-[#18181B] leading-relaxed">
                  {currentLesson.foodForThought}
                </p>
              </section>
            )}

            {/* 8. Memory Verse */}
            <section className="text-center space-y-2 py-2 border-t border-[#E4E4E7] pt-5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#7A1F2B]">
                Memory Verse
              </h3>
              <blockquote
                className={`font-serif font-semibold text-[#5B0617] leading-snug max-w-2xl mx-auto ${
                  compact ? 'text-lg' : 'text-lg sm:text-2xl'
                }`}
              >
                {currentLesson.memoryVerseText}
              </blockquote>
              <button
                type="button"
                onClick={() => setModalRef(currentLesson.memoryVerseRef)}
                className="text-xs font-bold text-[#52525B] underline underline-offset-4 cursor-pointer"
              >
                {currentLesson.memoryVerseRef}
                {currentLesson.memoryVerseTranslation
                  ? ` (${currentLesson.memoryVerseTranslation})`
                  : ''}
              </button>
            </section>
          </article>

          {/* Previous / Next Lesson Navigation */}
          <div className="flex items-center justify-between gap-2.5 pt-1">
            {prevLesson ? (
              <button
                type="button"
                onClick={() => onChangeTab('lesson', prevLesson.id)}
                data-testid="demo-reader-prev-btn"
                className={`min-h-[44px] px-4 py-2.5 rounded-xl bg-white border border-[#E4E4E7] hover:border-[#5B0617] text-xs font-semibold text-[#18181B] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                  compact ? '' : 'sm:max-w-[48%]'
                }`}
              >
                <ArrowLeft className="w-4 h-4 text-[#5B0617] shrink-0" />
                {compact ? (
                  <span>Previous</span>
                ) : (
                  <>
                    <span className="sm:hidden">Previous</span>
                    <span className="hidden sm:inline truncate">
                      Lesson {prevLesson.lessonNumber}: {prevLesson.topic}
                    </span>
                  </>
                )}
              </button>
            ) : (
              <div />
            )}

            {nextLesson && (
              <button
                type="button"
                onClick={() => onChangeTab('lesson', nextLesson.id)}
                data-testid="demo-reader-next-btn"
                className={`min-h-[44px] px-4 py-2.5 rounded-xl bg-[#5B0617] hover:bg-[#7A1F2B] text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                  compact ? '' : 'sm:max-w-[48%]'
                }`}
              >
                {compact ? (
                  <span>Next</span>
                ) : (
                  <>
                    <span className="sm:hidden">Next</span>
                    <span className="hidden sm:inline truncate">
                      Lesson {nextLesson.lessonNumber}: {nextLesson.topic}
                    </span>
                  </>
                )}
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* IN-SCREEN BIBLE REFERENCE MODAL (OFFLINE CURATED DICTIONARY) */}
      {modalResolution && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setModalRef(null)}
          data-testid="demo-bible-modal"
        >
          <div
            className="bg-white border border-[#E4E4E7] rounded-2xl max-w-md w-full overflow-hidden shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-[#E4E4E7] bg-[#FAF8F5] flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <BookOpen className="w-4 h-4 text-[#5B0617] shrink-0" />
                <h4 className="font-serif font-bold text-base text-[#5B0617] truncate">
                  {modalResolution.found?.reference || modalResolution.raw}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setModalRef(null)}
                aria-label="Close scripture modal"
                className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-[#52525B] hover:text-[#18181B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 max-h-[60vh] overflow-y-auto space-y-2.5 font-serif text-[15.5px] leading-relaxed text-[#18181B]">
              {modalResolution.found ? (
                modalResolution.found.verses.map((v) => (
                  <p key={v.verse}>
                    <sup className="font-sans text-[11px] font-bold text-[#5B0617] mr-1">
                      {v.verse}
                    </sup>
                    {v.text}
                  </p>
                ))
              ) : (
                <p className="font-sans text-xs text-[#52525B]">
                  Offline preview verse dictionary does not contain &ldquo;{modalResolution.raw}&rdquo;.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DemoMemberExperience;
