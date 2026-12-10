/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUp,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  List,
  Minus,
  Moon,
  Plus,
  Sun,
  X,
} from 'lucide-react';
import {
  HolyEucharistAlternativeBranch,
  HolyEucharistAlternativeGroupNode,
  HolyEucharistContent,
  HolyEucharistNode,
  HolyEucharistSection,
  sortByOrder,
} from '../../types/holyEucharist';

export type EucharistReaderSurface = 'parchment' | 'paper' | 'sanctuary-dark';

interface HolyEucharistReaderViewProps {
  content: HolyEucharistContent;
  title?: string;
  tradition?: string;
  versionNumber?: number;
  publishedAt?: string | null;
  onBack?: () => void;
  backLabel?: string;
  isPreviewMode?: boolean;
  /** Optional scroll container ref when embedded inside an admin preview frame */
  embeddedScrollContainerRef?: React.RefObject<HTMLDivElement | null>;
}

const FONT_SIZE_STORAGE_KEY = 'asf_eucharist_reader_font_size';
const SURFACE_STORAGE_KEY = 'asf_eucharist_reader_surface';

export function LiturgicalCrossMark({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 2.5v19" />
      <path d="M6.5 8.5h11" />
      <path d="M10.25 4.25h3.5" />
    </svg>
  );
}

function isCongregationalSpeaker(speaker: string): boolean {
  const normalized = speaker.trim().toLowerCase();
  return (
    normalized === 'all' ||
    normalized === 'congregation' ||
    normalized === 'people' ||
    normalized.includes('congregation') ||
    normalized.startsWith('all ') ||
    normalized.endsWith(' all')
  );
}

function resolveDefaultBranch(
  node: HolyEucharistAlternativeGroupNode
): HolyEucharistAlternativeBranch | null {
  const enabled = sortByOrder(node.branches || []).filter((branch) => branch.enabled);
  if (enabled.length === 0) return null;
  return enabled.find((branch) => branch.primary) || enabled[0];
}

function nodeContainsReviewFlag(node: HolyEucharistNode): boolean {
  if (node.needsReview || node.type === 'alternative_marker') return true;
  if (node.type === 'alternative_group') {
    return (node.branches || []).some((branch) =>
      (branch.nodes || []).some(nodeContainsReviewFlag)
    );
  }
  return false;
}

interface AlternativeGroupBlockProps {
  node: HolyEucharistAlternativeGroupNode;
  isDark: boolean;
  renderNode: (child: HolyEucharistNode) => React.ReactNode;
  embeddedScrollContainerRef?: React.RefObject<HTMLDivElement | null>;
}

const AlternativeGroupBlock: React.FC<AlternativeGroupBlockProps> = ({
  node,
  isDark,
  renderNode,
  embeddedScrollContainerRef,
}) => {
  const enabledBranches = useMemo(
    () => sortByOrder(node.branches || []).filter((branch) => branch.enabled),
    [node.branches]
  );
  const defaultBranch = useMemo(() => resolveDefaultBranch(node), [node]);

  const [selectedBranchId, setSelectedBranchId] = useState<string>(defaultBranch?.id || '');
  const [isExpanded, setIsExpanded] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const pendingAnchorTopRef = useRef<number | null>(null);

  useEffect(() => {
    if (enabledBranches.length === 0) {
      setSelectedBranchId('');
      return;
    }
    if (!enabledBranches.some((branch) => branch.id === selectedBranchId)) {
      setSelectedBranchId(defaultBranch?.id || enabledBranches[0].id);
    }
  }, [enabledBranches, defaultBranch, selectedBranchId]);

  const activeBranch = useMemo(
    () =>
      enabledBranches.find((branch) => branch.id === selectedBranchId) ||
      defaultBranch ||
      enabledBranches[0] ||
      null,
    [enabledBranches, selectedBranchId, defaultBranch]
  );

  // Preserve exact reading scroll position relative to this alternative block when switching options
  useLayoutEffect(() => {
    const previousTop = pendingAnchorTopRef.current;
    if (previousTop === null || !containerRef.current) return;
    pendingAnchorTopRef.current = null;

    const currentTop = containerRef.current.getBoundingClientRect().top;
    const delta = currentTop - previousTop;
    if (Math.abs(delta) <= 1) return;

    const scrollTarget = embeddedScrollContainerRef?.current;
    if (scrollTarget) {
      scrollTarget.scrollTop += delta;
    } else if (typeof window !== 'undefined' && typeof window.scrollBy === 'function') {
      window.scrollBy(0, delta);
    }
  }, [selectedBranchId, isExpanded, embeddedScrollContainerRef]);

  const handleSelectBranch = (branchId: string) => {
    if (containerRef.current) {
      pendingAnchorTopRef.current = containerRef.current.getBoundingClientRect().top;
    }
    setSelectedBranchId(branchId);
    setIsExpanded(false);
  };

  if (!activeBranch) {
    return null;
  }

  const hasMultipleEnabled = enabledBranches.length > 1;
  const primaryId = defaultBranch?.id;
  const sortedBranchNodes = sortByOrder(activeBranch.nodes || []);

  return (
    <div
      ref={containerRef}
      id={`eucharist-alt-group-${node.id}`}
      data-testid={`alternative-group-${node.id}`}
      data-source-pages={
        node.sourcePageRange
          ? `${node.sourcePageRange.startPage}-${node.sourcePageRange.endPage}`
          : undefined
      }
      data-season-tags={node.seasonTags.length > 0 ? node.seasonTags.join(',') : undefined}
      className={`rounded-2xl border p-4 sm:p-5 space-y-4 transition-colors ${
        isDark
          ? 'border-[#3B312D] bg-[#211B19]/80'
          : 'border-[#E6DDD2] bg-[#FAF7F2]/85'
      }`}
    >
      <div
        className={`flex flex-wrap items-center justify-between gap-2 pb-3 border-b ${
          isDark ? 'border-[#332B28]' : 'border-[#E6DDD2]'
        }`}
      >
        <div className="min-w-0">
          {node.label && (
            <span
              className={`block font-sans text-[10px] font-bold uppercase tracking-[0.15em] ${
                isDark ? 'text-[#B99A68]' : 'text-[#8C6D3F]'
              }`}
            >
              {node.label}
            </span>
          )}
          <p
            className={`font-sans text-xs font-semibold truncate ${
              isDark ? 'text-[#F2ECE6]' : 'text-[#5B0617]'
            }`}
            data-testid={`active-alternative-label-${node.id}`}
          >
            Showing: {activeBranch.label}
          </p>
        </div>

        {hasMultipleEnabled && (
          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            aria-expanded={isExpanded}
            aria-controls={`alt-options-panel-${node.id}`}
            data-testid={`more-options-btn-${node.id}`}
            className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 ${
              isDark
                ? 'border-[#4A3D37] bg-[#2B2320] text-[#E5BD73] hover:bg-[#362C28]'
                : 'border-[#D9CEBF] bg-white text-[#5B0617] hover:bg-[#F5EFE8]'
            }`}
          >
            <span>More options</span>
            {isExpanded ? (
              <ChevronUp className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 shrink-0" />
            )}
          </button>
        )}
      </div>

      {hasMultipleEnabled && isExpanded && (
        <div
          id={`alt-options-panel-${node.id}`}
          role="radiogroup"
          aria-label={node.label || 'Alternative liturgical options'}
          className={`rounded-xl border p-2.5 space-y-1.5 ${
            isDark
              ? 'border-[#3B312D] bg-[#1A1615]'
              : 'border-[#E6DDD2] bg-white'
          }`}
        >
          <p
            className={`px-2 pt-0.5 pb-1 font-sans text-[11px] font-medium ${
              isDark ? 'text-[#A89F97]' : 'text-[#6B6661]'
            }`}
          >
            Select an approved form ({enabledBranches.length} options):
          </p>
          {enabledBranches.map((branch) => {
            const isSelected = branch.id === activeBranch.id;
            const isPrimaryChoice = branch.id === primaryId;
            return (
              <button
                key={branch.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => handleSelectBranch(branch.id)}
                data-testid={`select-alt-${branch.id}`}
                className={`w-full min-h-[42px] px-3 py-2 rounded-lg text-left flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer ${
                  isSelected
                    ? isDark
                      ? 'bg-[#362B27] text-[#F5EFE9] font-semibold'
                      : 'bg-[#5B0617] text-white font-semibold'
                    : isDark
                    ? 'text-[#D7CCC2] hover:bg-[#26201E]'
                    : 'text-[#18181B] hover:bg-[#FAF6F0]'
                }`}
              >
                <span className="min-w-0 truncate">
                  {branch.label}
                  {isPrimaryChoice ? (
                    <span
                      className={`ml-2 text-[10px] font-normal ${
                        isSelected
                          ? isDark
                            ? 'text-[#E5BD73]'
                            : 'text-white/85'
                          : isDark
                          ? 'text-[#B99A68]'
                          : 'text-[#6B6661]'
                      }`}
                    >
                      (Primary)
                    </span>
                  ) : null}
                </span>
                {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}

      <div className="space-y-4">
        {sortedBranchNodes.map((childNode) => renderNode(childNode))}
      </div>
    </div>
  );
};

export const HolyEucharistReaderView: React.FC<HolyEucharistReaderViewProps> = ({
  content,
  title = 'THE ORDER FOR HOLY COMMUNION OR THE EUCHARIST',
  tradition = 'THE LITURGY OF THE CHURCH OF NIGERIA (ANGLICAN COMMUNION)',
  versionNumber,
  publishedAt,
  onBack,
  backLabel = 'Home',
  isPreviewMode = false,
  embeddedScrollContainerRef,
}) => {
  const orderedSections = useMemo(
    () => sortByOrder(content?.sections || []),
    [content?.sections]
  );

  const [fontSize, setFontSize] = useState<number>(() => {
    try {
      const saved = window.localStorage.getItem(FONT_SIZE_STORAGE_KEY);
      if (saved) {
        const parsed = parseInt(saved, 10);
        if (!Number.isNaN(parsed) && parsed >= 15 && parsed <= 24) return parsed;
      }
    } catch {
      // safe fallback
    }
    return 18;
  });

  const [surface, setSurface] = useState<EucharistReaderSurface>(() => {
    try {
      const saved = window.localStorage.getItem(SURFACE_STORAGE_KEY);
      if (saved === 'parchment' || saved === 'paper' || saved === 'sanctuary-dark') {
        return saved;
      }
    } catch {
      // safe fallback
    }
    return 'parchment';
  });

  const [isTocOpen, setIsTocOpen] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeSectionId, setActiveSectionId] = useState<string>(
    orderedSections[0]?.id || ''
  );
  const [showScrollTop, setShowScrollTop] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});

  useEffect(() => {
    try {
      window.localStorage.setItem(FONT_SIZE_STORAGE_KEY, String(fontSize));
    } catch {
      // ignore storage failure
    }
  }, [fontSize]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SURFACE_STORAGE_KEY, surface);
    } catch {
      // ignore storage failure
    }
  }, [surface]);

  useEffect(() => {
    if (
      orderedSections.length > 0 &&
      (!activeSectionId || !orderedSections.some((s) => s.id === activeSectionId))
    ) {
      setActiveSectionId(orderedSections[0].id);
    }
  }, [orderedSections, activeSectionId]);

  useEffect(() => {
    const scrollTarget = embeddedScrollContainerRef?.current;

    const handleScroll = () => {
      if (scrollTarget) {
        const scrollTop = scrollTarget.scrollTop;
        const maxScroll = Math.max(1, scrollTarget.scrollHeight - scrollTarget.clientHeight);
        const pct = Math.min(100, Math.max(0, (scrollTop / maxScroll) * 100));
        setScrollProgress(pct);
        setShowScrollTop(scrollTop > 360);

        const containerRect = scrollTarget.getBoundingClientRect();
        let currentId = orderedSections[0]?.id || '';
        for (const sec of orderedSections) {
          const el = sectionRefs.current[sec.id];
          if (el) {
            const topRel = el.getBoundingClientRect().top - containerRect.top;
            if (topRel <= 120) {
              currentId = sec.id;
            }
          }
        }
        if (currentId) setActiveSectionId(currentId);
      } else {
        const scrollTop = window.scrollY || window.document.documentElement.scrollTop;
        const docHeight =
          window.document.documentElement.scrollHeight - window.innerHeight;
        const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
        setScrollProgress(pct);
        setShowScrollTop(scrollTop > 360);

        let currentId = orderedSections[0]?.id || '';
        for (const sec of orderedSections) {
          const el = sectionRefs.current[sec.id];
          if (el) {
            const rect = el.getBoundingClientRect();
            if (rect.top <= 130) {
              currentId = sec.id;
            }
          }
        }
        if (currentId) setActiveSectionId(currentId);
      }
    };

    handleScroll();
    const target: Window | HTMLElement = scrollTarget || window;
    target.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      target.removeEventListener('scroll', handleScroll);
    };
  }, [orderedSections, embeddedScrollContainerRef]);

  const hasFlaggedReviewItems = useMemo(
    () =>
      orderedSections.some((sec) =>
        (sec.nodes || []).some((node) => nodeContainsReviewFlag(node))
      ),
    [orderedSections]
  );

  const activeSection = useMemo(
    () => orderedSections.find((s) => s.id === activeSectionId) || orderedSections[0],
    [orderedSections, activeSectionId]
  );

  const jumpToSection = (sectionId: string) => {
    const el = sectionRefs.current[sectionId];
    setIsTocOpen(false);
    if (!el) return;

    if (embeddedScrollContainerRef?.current) {
      const container = embeddedScrollContainerRef.current;
      const offsetTop =
        el.getBoundingClientRect().top -
        container.getBoundingClientRect().top +
        container.scrollTop -
        68;
      container.scrollTo({ top: Math.max(0, offsetTop), behavior: 'smooth' });
    } else {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    setActiveSectionId(sectionId);
  };

  const scrollToTop = () => {
    if (embeddedScrollContainerRef?.current) {
      embeddedScrollContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const cycleSurface = () => {
    setSurface((prev) =>
      prev === 'parchment' ? 'paper' : prev === 'paper' ? 'sanctuary-dark' : 'parchment'
    );
  };

  const isDark = surface === 'sanctuary-dark';

  const surfaceContainerClass =
    surface === 'sanctuary-dark'
      ? 'bg-[#1A1615] text-[#F2ECE6]'
      : surface === 'paper'
      ? 'bg-[#FFFFFF] text-[#18181B]'
      : 'bg-[#FDFBF9] text-[#18181B]';

  const headerClass =
    surface === 'sanctuary-dark'
      ? 'bg-[#1A1615]/95 border-[#332B28] text-[#F2ECE6]'
      : surface === 'paper'
      ? 'bg-[#FFFFFF]/95 border-[#E6E0DA] text-[#18181B]'
      : 'bg-[#FDFBF9]/95 border-[#E6E0DA] text-[#18181B]';

  const renderNode = (node: HolyEucharistNode): React.ReactNode => {
    const provenanceAttrs = {
      'data-node-type': node.type,
      'data-source-pages': node.sourcePageRange
        ? `${node.sourcePageRange.startPage}-${node.sourcePageRange.endPage}`
        : undefined,
      'data-season-tags':
        node.seasonTags.length > 0 ? node.seasonTags.join(',') : undefined,
    };

    if (node.type === 'alternative_group') {
      return (
        <AlternativeGroupBlock
          key={node.id}
          node={node}
          isDark={isDark}
          renderNode={renderNode}
          embeddedScrollContainerRef={embeddedScrollContainerRef}
        />
      );
    }

    if (node.type === 'alternative_marker') {
      // Unresolved alternative_marker nodes MUST NEVER render as ordinary mandatory text for members
      if (!isPreviewMode) {
        return null;
      }
      return (
        <div
          key={node.id}
          {...provenanceAttrs}
          data-testid={`preview-alt-marker-${node.id}`}
          className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-amber-950 space-y-1"
        >
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-800">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>Unresolved OR Marker (Hidden from Members Until Grouped)</span>
          </div>
          <p className="font-serif text-sm whitespace-pre-line">{node.text}</p>
        </div>
      );
    }

    if (node.type === 'heading') {
      return (
        <h3
          key={node.id}
          {...provenanceAttrs}
          className={`font-serif font-semibold tracking-tight pt-3 ${
            isDark ? 'text-[#F5EFE9]' : 'text-[#5B0617]'
          }`}
          style={{ fontSize: `${Math.round(fontSize * 1.08)}px`, lineHeight: 1.4 }}
        >
          {node.text}
        </h3>
      );
    }

    if (node.type === 'rubric') {
      return (
        <p
          key={node.id}
          {...provenanceAttrs}
          data-block-type="rubric"
          className={`font-serif italic whitespace-pre-line ${
            isDark ? 'text-[#A89F97]' : 'text-[#6B6661]'
          }`}
          style={{ fontSize: `${Math.max(14, Math.round(fontSize * 0.9))}px`, lineHeight: 1.65 }}
        >
          {node.text}
        </p>
      );
    }

    if (node.type === 'speaker_line') {
      const speakerLabel = node.speaker?.trim() || '';
      const isResponse = speakerLabel ? isCongregationalSpeaker(speakerLabel) : false;

      if (isResponse) {
        return (
          <div
            key={node.id}
            {...provenanceAttrs}
            className={`rounded-xl px-4 py-3.5 transition-colors ${
              isDark
                ? 'bg-[#26201E] border border-[#3B312D]'
                : 'bg-[#F5EFE8] border border-[#E6DDD2]'
            }`}
          >
            {speakerLabel && (
              <span
                className={`block font-sans text-[11px] font-bold uppercase tracking-[0.14em] mb-1 ${
                  isDark ? 'text-[#E5BD73]' : 'text-[#5B0617]'
                }`}
              >
                {speakerLabel}
              </span>
            )}
            <p
              className={`font-serif font-semibold whitespace-pre-line ${
                isDark ? 'text-[#FAF5EE]' : 'text-[#18181B]'
              }`}
              style={{ fontSize: `${fontSize}px`, lineHeight: 1.7 }}
            >
              {node.text}
            </p>
          </div>
        );
      }

      return (
        <div key={node.id} {...provenanceAttrs}>
          {speakerLabel && (
            <span
              className={`block font-sans text-[11px] font-bold uppercase tracking-[0.14em] mb-1 ${
                isDark ? 'text-[#D8B476]' : 'text-[#7A1F2B]'
              }`}
            >
              {speakerLabel}
            </span>
          )}
          <p
            className={`font-serif whitespace-pre-line ${
              isDark ? 'text-[#EDE6DE]' : 'text-[#18181B]'
            }`}
            style={{ fontSize: `${fontSize}px`, lineHeight: 1.75 }}
          >
            {node.text}
          </p>
        </div>
      );
    }

    // Standard liturgical text node
    return (
      <p
        key={node.id}
        {...provenanceAttrs}
        className={`font-serif whitespace-pre-line ${
          isDark ? 'text-[#EDE6DE]' : 'text-[#18181B]'
        }`}
        style={{ fontSize: `${fontSize}px`, lineHeight: 1.75 }}
      >
        {node.text}
      </p>
    );
  };

  return (
    <div
      ref={rootRef}
      className={`min-h-screen flex flex-col transition-colors ${surfaceContainerClass}`}
      id="holy-eucharist-reader"
    >
      {/* Compact Sticky Liturgical Reader Header */}
      <header
        className={`sticky top-0 z-40 border-b backdrop-blur-md select-none ${headerClass}`}
        id="holy-eucharist-reader-header"
      >
        <div className="max-w-3xl mx-auto px-3 sm:px-5 h-13 flex items-center justify-between gap-2">
          {/* Left: Back Navigation */}
          <div className="flex items-center min-w-0">
            {onBack ? (
              <button
                type="button"
                onClick={onBack}
                className={`min-h-[44px] min-w-[44px] px-2 -ml-1.5 rounded-lg flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#5B0617] ${
                  isDark
                    ? 'text-[#E5BD73] hover:bg-white/10'
                    : 'text-[#5B0617] hover:bg-[#5B0617]/8'
                }`}
                aria-label={`Back to ${backLabel}`}
                id="eucharist-back-btn"
              >
                <ArrowLeft className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">{backLabel}</span>
              </button>
            ) : (
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                  isDark ? 'text-[#E5BD73]' : 'text-[#5B0617]'
                }`}
              >
                <LiturgicalCrossMark className="w-4 h-4" />
                <span className="hidden sm:inline">Preview</span>
              </span>
            )}
          </div>

          {/* Center: Title & Active Section */}
          <div className="min-w-0 flex-1 text-center px-1">
            <p className="font-serif font-semibold text-sm sm:text-base truncate">
              {title}
            </p>
            {activeSection && (
              <p
                className={`text-[10px] truncate hidden sm:block ${
                  isDark ? 'text-[#B5A99E]' : 'text-[#716A65]'
                }`}
              >
                {activeSection.title}
              </p>
            )}
          </div>

          {/* Right: Text Size, Surface Theme & Sections Trigger */}
          <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setFontSize((prev) => Math.max(15, prev - 1))}
              disabled={fontSize <= 15}
              aria-label="Decrease text size"
              title="Decrease text size"
              id="eucharist-font-decrease"
              className={`min-w-[40px] min-h-[44px] px-1.5 rounded-lg flex items-center justify-center text-xs font-bold transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                isDark ? 'hover:bg-white/10 text-[#F2ECE6]' : 'hover:bg-black/5 text-[#18181B]'
              }`}
            >
              <span className="inline-flex items-center">
                A<Minus className="w-2.5 h-2.5 ml-0.5" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => setFontSize((prev) => Math.min(24, prev + 1))}
              disabled={fontSize >= 24}
              aria-label="Increase text size"
              title="Increase text size"
              id="eucharist-font-increase"
              className={`min-w-[40px] min-h-[44px] px-1.5 rounded-lg flex items-center justify-center text-xs font-bold transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                isDark ? 'hover:bg-white/10 text-[#F2ECE6]' : 'hover:bg-black/5 text-[#18181B]'
              }`}
            >
              <span className="inline-flex items-center">
                A<Plus className="w-2.5 h-2.5 ml-0.5" />
              </span>
            </button>

            <button
              type="button"
              onClick={cycleSurface}
              aria-label={`Switch reading surface (current: ${surface})`}
              title="Switch reading surface"
              id="eucharist-surface-toggle"
              className={`min-w-[40px] min-h-[44px] px-1.5 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                isDark ? 'hover:bg-white/10 text-[#E5BD73]' : 'hover:bg-black/5 text-[#7A1F2B]'
              }`}
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setIsTocOpen(true)}
              aria-label="Open service sections"
              aria-expanded={isTocOpen}
              id="eucharist-toc-trigger"
              className={`min-h-[44px] min-w-[44px] px-2 sm:px-2.5 rounded-lg flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                isDark
                  ? 'text-[#E5BD73] hover:bg-white/10'
                  : 'text-[#5B0617] hover:bg-[#5B0617]/8'
              }`}
            >
              <List className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Sections</span>
            </button>
          </div>
        </div>

        {/* Continuous Reading Progress Hairline */}
        <div
          className={`h-[2px] w-full ${isDark ? 'bg-[#332B28]' : 'bg-[#EAE3DA]'}`}
          aria-hidden="true"
        >
          <div
            className="h-full bg-[#5B0617] transition-[width] duration-150 ease-out"
            style={{
              width: `${scrollProgress}%`,
              backgroundColor: isDark ? '#B99A68' : '#5B0617',
            }}
          />
        </div>
      </header>

      {/* Main Continuous Liturgical Book Body */}
      <main className="flex-1 w-full max-w-2xl mx-auto px-5 sm:px-8 pt-8 sm:pt-12 pb-20">
        {/* Liturgical Title Leaf */}
        <div className="text-center pb-8 border-b border-[#B99A68]/45 space-y-3">
          <div
            className={`inline-flex items-center justify-center w-9 h-9 rounded-full border ${
              isDark
                ? 'border-[#B99A68]/40 text-[#E5BD73] bg-[#26201E]'
                : 'border-[#B99A68]/50 text-[#5B0617] bg-[#FAF6F0]'
            }`}
          >
            <LiturgicalCrossMark className="w-4 h-4" />
          </div>

          <p
            className={`font-sans text-[11px] font-bold uppercase tracking-[0.18em] ${
              isDark ? 'text-[#D8B476]' : 'text-[#7A1F2B]'
            }`}
          >
            {tradition}
          </p>

          <h1 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight">
            {title}
          </h1>

          <p
            className={`font-serif italic text-sm max-w-md mx-auto ${
              isDark ? 'text-[#C4B8AE]' : 'text-[#52525B]'
            }`}
          >
            Order for the Celebration of the Holy Communion in English
          </p>

          {(versionNumber || publishedAt) && (
            <p
              className={`font-sans text-[11px] tabular-nums ${
                isDark ? 'text-[#A89F97]' : 'text-[#716A65]'
              }`}
            >
              {versionNumber ? `Edition v${versionNumber}` : ''}
              {versionNumber && publishedAt ? ' · ' : ''}
              {publishedAt
                ? `Published ${new Date(publishedAt).toLocaleDateString()}`
                : ''}
            </p>
          )}

          {isPreviewMode && (
            <p
              className={`font-sans text-[11px] font-semibold tracking-wide pt-1 ${
                isDark ? 'text-[#E5BD73]' : 'text-[#5B0617]'
              }`}
            >
              Coordinator Preview Mode — visible even while disabled for members
            </p>
          )}
        </div>

        {/* Review Notice (Preview Mode only) */}
        {isPreviewMode && hasFlaggedReviewItems && (
          <div
            className="mt-6 px-4 py-3 rounded-xl border border-amber-300 bg-amber-50 text-xs leading-relaxed text-amber-950"
            id="eucharist-preview-review-notice"
          >
            <span className="font-bold">Coordinator Review Pending: </span>
            This draft still contains unresolved OR markers or items flagged for review. Resolve them in the editor before approving.
          </div>
        )}

        {/* Continuous Sections */}
        <div className="divide-y divide-transparent">
          {orderedSections.map((section: HolyEucharistSection, idx: number) => {
            const orderedNodes = sortByOrder(section.nodes || []);
            return (
              <section
                key={section.id}
                id={`eucharist-section-${section.id}`}
                ref={(el) => {
                  sectionRefs.current[section.id] = el;
                }}
                data-section-kind={section.kind}
                data-source-pages={
                  section.sourcePageRange
                    ? `${section.sourcePageRange.startPage}-${section.sourcePageRange.endPage}`
                    : undefined
                }
                data-season-tags={
                  section.seasonTags.length > 0 ? section.seasonTags.join(',') : undefined
                }
                className="scroll-mt-20 pt-10 sm:pt-12"
                aria-labelledby={`eucharist-heading-${section.id}`}
              >
                {/* Quiet Section Rule & Heading */}
                <div
                  className={`pb-4 mb-6 border-b ${
                    isDark ? 'border-[#332B28]' : 'border-[#E6E0DA]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                    <span
                      className={`font-sans text-[11px] font-bold uppercase tracking-[0.16em] tabular-nums ${
                        isDark ? 'text-[#B99A68]' : 'text-[#9A7B48]'
                      }`}
                    >
                      Part {String(idx + 1).padStart(2, '0')}
                    </span>
                    {section.seasonTags.length > 0 && (
                      <span
                        className={`font-sans text-[10px] font-semibold uppercase tracking-wider ${
                          isDark ? 'text-[#C4B8AE]' : 'text-[#7A1F2B]'
                        }`}
                      >
                        {section.seasonTags.join(' · ')}
                      </span>
                    )}
                  </div>
                  <h2
                    id={`eucharist-heading-${section.id}`}
                    className={`font-serif text-xl sm:text-2xl font-semibold tracking-tight ${
                      isDark ? 'text-[#F8F3ED]' : 'text-[#5B0617]'
                    }`}
                  >
                    {section.title}
                  </h2>
                </div>

                {/* Generous Liturgical Flow */}
                <div className="space-y-5">
                  {orderedNodes.map((node) => renderNode(node))}
                </div>
              </section>
            );
          })}
        </div>

        {/* Clean Ending / Colophon */}
        <footer
          className={`mt-14 pt-8 border-t text-center space-y-4 ${
            isDark ? 'border-[#332B28]' : 'border-[#B99A68]/45'
          }`}
          id="eucharist-ending-colophon"
        >
          <div className="flex items-center justify-center gap-3 text-[#B99A68]">
            <span className="h-px w-10 bg-current opacity-50" aria-hidden="true" />
            <LiturgicalCrossMark className="w-4 h-4" />
            <span className="h-px w-10 bg-current opacity-50" aria-hidden="true" />
          </div>

          <p
            className={`font-serif italic text-sm ${
              isDark ? 'text-[#C4B8AE]' : 'text-[#52525B]'
            }`}
          >
            End of the Order for the Holy Eucharist
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={scrollToTop}
              className={`min-h-[44px] px-4 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                isDark
                  ? 'border-[#3B312D] text-[#F2ECE6] hover:bg-white/5'
                  : 'border-[#E6E0DA] text-[#18181B] hover:bg-[#FAF8F5]'
              }`}
            >
              <ArrowUp className="w-3.5 h-3.5" />
              <span>Back to Beginning</span>
            </button>

            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-[#5B0617] hover:bg-[#7A1F2B] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Return to {backLabel}</span>
              </button>
            )}
          </div>
        </footer>
      </main>

      {/* Non-Obstructive Floating Return-to-Top Control (only after scrolling) */}
      {showScrollTop && !isTocOpen && (
        <div
          className={`${
            isPreviewMode ? 'sticky bottom-4 self-end mr-4 mb-4' : 'fixed bottom-5 right-4 sm:right-6'
          } z-30 flex items-center gap-2`}
        >
          <button
            type="button"
            onClick={() => setIsTocOpen(true)}
            aria-label="Jump to section"
            className={`min-h-[44px] px-3.5 py-2 rounded-full border shadow-sm text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              isDark
                ? 'bg-[#26201E]/95 border-[#3B312D] text-[#E5BD73] hover:bg-[#312926]'
                : 'bg-[#FFFFFF]/95 border-[#E6E0DA] text-[#5B0617] hover:bg-[#FAF8F5]'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Sections</span>
          </button>

          <button
            type="button"
            onClick={scrollToTop}
            aria-label="Scroll back to top"
            className="min-w-[44px] min-h-[44px] rounded-full bg-[#5B0617] hover:bg-[#7A1F2B] text-white shadow-sm flex items-center justify-center transition-colors cursor-pointer"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Section Navigator Drawer / Sheet */}
      {isTocOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Holy Eucharist sections navigator"
          id="eucharist-toc-drawer"
        >
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
            onClick={() => setIsTocOpen(false)}
          />
          <div
            className={`relative z-10 w-full max-w-sm h-full flex flex-col border-l shadow-xl ${
              isDark
                ? 'bg-[#1F1A18] border-[#332B28] text-[#F2ECE6]'
                : 'bg-[#FDFBF9] border-[#E6E0DA] text-[#18181B]'
            }`}
          >
            <div
              className={`px-5 py-4 border-b flex items-center justify-between ${
                isDark ? 'border-[#332B28]' : 'border-[#E6E0DA]'
              }`}
            >
              <div>
                <p
                  className={`text-[10px] font-bold uppercase tracking-[0.16em] ${
                    isDark ? 'text-[#B99A68]' : 'text-[#7A1F2B]'
                  }`}
                >
                  Order of Service
                </p>
                <h2 className="font-serif text-lg font-semibold">Service Sections</h2>
              </div>
              <button
                type="button"
                onClick={() => setIsTocOpen(false)}
                aria-label="Close sections menu"
                className={`min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center cursor-pointer ${
                  isDark ? 'hover:bg-white/10' : 'hover:bg-black/5'
                }`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto p-3 space-y-1" aria-label="Service Sections">
              {orderedSections.map((section, idx) => {
                const isCurrent = section.id === activeSectionId;
                return (
                  <button
                    key={section.id}
                    type="button"
                    onClick={() => jumpToSection(section.id)}
                    className={`w-full min-h-[48px] px-3.5 py-2.5 rounded-xl text-left flex items-start gap-3 transition-colors cursor-pointer ${
                      isCurrent
                        ? isDark
                          ? 'bg-[#312724] text-[#F8F3ED] font-semibold'
                          : 'bg-[#5B0617]/8 text-[#5B0617] font-semibold'
                        : isDark
                        ? 'text-[#D7CCC2] hover:bg-white/5'
                        : 'text-[#18181B] hover:bg-[#FAF6F0]'
                    }`}
                  >
                    <span
                      className={`text-xs font-bold tabular-nums pt-0.5 shrink-0 ${
                        isCurrent
                          ? isDark
                            ? 'text-[#E5BD73]'
                            : 'text-[#5B0617]'
                          : isDark
                          ? 'text-[#9E9187]'
                          : 'text-[#9A7B48]'
                      }`}
                    >
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="min-w-0">
                      <span className="block font-serif text-sm leading-snug">
                        {section.title}
                      </span>
                      {section.seasonTags.length > 0 && (
                        <span
                          className={`block text-[10px] uppercase tracking-wider font-normal mt-0.5 ${
                            isDark ? 'text-[#A89B90]' : 'text-[#716A65]'
                          }`}
                        >
                          {section.seasonTags.join(', ')}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      )}
    </div>
  );
};
