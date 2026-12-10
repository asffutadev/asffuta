/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, ExternalLink, AlertTriangle } from 'lucide-react';
import { BibleReference, ScriptureReference } from '../../types';
import { buildBibleRoute, formatBibleReference, parseBibleReference } from '../../config/bible.config';
import { isNavigableScriptureReference } from '../../services/bibleStudy/bibleStudy.service';

export type LinkableScriptureReference = BibleReference | ScriptureReference;

export interface BibleReferenceLinkProps {
  reference: string | LinkableScriptureReference;
  variant?: 'inline' | 'badge' | 'button' | 'card';
  mode?: 'navigate' | 'overlay';
  onOverlayOpen?: (refString: string, refObj?: LinkableScriptureReference) => void;
  className?: string;
  showIcon?: boolean;
  children?: React.ReactNode;
}

export const BibleReferenceLink: React.FC<BibleReferenceLinkProps> = ({
  reference,
  variant = 'inline',
  mode = 'navigate',
  onOverlayOpen,
  className = '',
  showIcon = false,
  children,
}) => {
  const navigate = useNavigate();

  const isObjectRef = typeof reference === 'object' && reference !== null;
  const hasConfidenceStatus = isObjectRef && 'confidenceStatus' in reference;
  const isRecognized = isObjectRef ? reference.recognized !== false : true;
  const isConfidenceNavigable = hasConfidenceStatus
    ? isNavigableScriptureReference(reference as ScriptureReference)
    : isRecognized;

  const parsedRef: LinkableScriptureReference | null =
    typeof reference === 'string' ? parseBibleReference(reference) : reference;

  const displayString =
    children ||
    (typeof reference === 'string'
      ? reference
      : reference.raw || formatBibleReference(reference as BibleReference));

  const translationBadge =
    isObjectRef && 'translationLabel' in reference && reference.translationLabel
      ? reference.translationLabel
      : isObjectRef && 'translationId' in reference && reference.translationId
      ? reference.translationId
      : null;

  // Enforce backend confidence gate: low-confidence or unrecognised references must NOT be clickable
  if (isObjectRef && !isConfidenceNavigable) {
    const isLowConfidence =
      hasConfidenceStatus &&
      (reference as ScriptureReference).confidenceStatus === 'low' &&
      reference.recognized === true;

    return (
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border select-none ${
          isLowConfidence
            ? 'bg-amber-50 text-amber-900 border-amber-200'
            : 'bg-rose-50 text-rose-800 border-rose-200'
        } ${className}`}
        title={
          isLowConfidence
            ? 'Low-confidence scripture reference — please verify manually'
            : 'Unrecognized scripture reference — needs manual checking'
        }
        data-confidence-status={
          hasConfidenceStatus ? (reference as ScriptureReference).confidenceStatus : 'unrecognised'
        }
      >
        <AlertTriangle
          className={`w-3.5 h-3.5 shrink-0 ${isLowConfidence ? 'text-amber-600' : 'text-rose-600'}`}
        />
        <span className={isLowConfidence ? '' : 'opacity-85'}>{displayString}</span>
        <span
          className={`text-[10px] uppercase tracking-wider font-bold px-1.5 py-0.2 rounded ${
            isLowConfidence ? 'text-amber-700 bg-amber-100/80' : 'text-rose-600 bg-rose-100/80'
          }`}
        >
          {isLowConfidence ? 'Low Confidence' : 'Needs Check'}
        </span>
      </span>
    );
  }

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const refString =
      typeof reference === 'string'
        ? reference
        : reference.raw || formatBibleReference(reference as BibleReference);

    if (mode === 'overlay' && onOverlayOpen) {
      onOverlayOpen(refString, parsedRef || undefined);
      return;
    }

    if (parsedRef && parsedRef.chapter) {
      const bookId = parsedRef.bookId || ('book' in parsedRef ? parsedRef.book : '') || '';
      const targetRoute = buildBibleRoute({
        book: 'bookName' in parsedRef ? parsedRef.bookName || bookId : (parsedRef as BibleReference).book,
        bookId,
        chapter: parsedRef.chapter,
        verseStart: parsedRef.verseStart,
        verseEnd: parsedRef.verseEnd ?? undefined,
        raw: parsedRef.raw,
      });
      navigate(targetRoute);
    } else if (typeof reference === 'string') {
      navigate(`/bible/search?q=${encodeURIComponent(reference)}`);
    } else {
      navigate('/bible');
    }
  };

  if (variant === 'badge') {
    return (
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[var(--color-primary-tint)] text-[var(--color-primary)] border border-[var(--color-primary)]/20 hover:bg-[var(--color-primary)] hover:text-white transition-all cursor-pointer shadow-2xs ${className}`}
        title={`Read ${displayString} in Holy Bible`}
      >
        {showIcon && <BookOpen className="w-3 h-3 shrink-0" />}
        <span>{displayString}</span>
        {translationBadge && <span className="text-[9px] uppercase opacity-75">[{translationBadge}]</span>}
      </button>
    );
  }

  if (variant === 'button') {
    return (
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-white text-[var(--color-primary)] border border-[var(--color-border)] hover:border-[var(--color-primary)] hover:bg-[var(--color-primary-tint)] transition-all shadow-xs cursor-pointer ${className}`}
      >
        {showIcon && <BookOpen className="w-3.5 h-3.5 text-[var(--color-primary)] shrink-0" />}
        <span>{displayString}</span>
        {translationBadge && <span className="text-[10px] uppercase opacity-75">[{translationBadge}]</span>}
        <ExternalLink className="w-3 h-3 text-[var(--color-text-secondary)] opacity-70 shrink-0" />
      </button>
    );
  }

  if (variant === 'card') {
    return (
      <div
        onClick={handleClick}
        className={`flex items-center justify-between p-3 rounded-xl bg-white border border-[var(--color-border)] hover:border-[var(--color-primary)] hover:shadow-xs transition-all cursor-pointer group ${className}`}
      >
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-[var(--color-primary-tint)] text-[var(--color-primary)] group-hover:bg-[var(--color-primary)] group-hover:text-white transition-colors">
            <BookOpen className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-bold text-[var(--color-text-primary)] group-hover:text-[var(--color-primary)] transition-colors">
              {displayString}
            </p>
            <p className="text-[10px] text-[var(--color-text-secondary)]">
              Holy Bible Scripture Reference{translationBadge ? ` (${translationBadge})` : ''}
            </p>
          </div>
        </div>
        <ExternalLink className="w-3.5 h-3.5 text-[var(--color-text-secondary)] group-hover:text-[var(--color-primary)] transition-colors" />
      </div>
    );
  }

  // Default: 'inline'
  return (
    <span
      onClick={handleClick}
      className={`bible-reference inline-flex items-baseline gap-0.5 cursor-pointer font-semibold text-[var(--color-primary)] hover:underline decoration-1 underline-offset-2 ${className}`}
      role="link"
      tabIndex={0}
      title={`Open ${displayString} in Bible`}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          handleClick(e as any);
        }
      }}
    >
      {showIcon && <BookOpen className="w-3 h-3 inline self-center mr-0.5 text-[var(--color-primary)]" />}
      <span>{displayString}</span>
    </span>
  );
};

export default BibleReferenceLink;
