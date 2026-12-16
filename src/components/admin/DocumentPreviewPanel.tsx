/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Archive,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cloud,
  ExternalLink,
  FileText,
  Loader2,
  Save,
  Send,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  AcceptImportLessonInput,
  BibleStudyImportStatus,
  DetectedScriptureReference,
  DocumentPreviewResponse,
  ExtractedStudy,
  ExtractedStudyFields,
  FrontMatterSection,
  IntroductoryStudy,
  ScriptureReference,
} from '../../types';
import { AcademicSession } from '../../types/academicSession';
import {
  formatStudyDate,
  isDateTuesday,
  getUpcomingTuesday,
} from '../../services/bibleStudy/bibleStudy.service';
import { DetectedStudyEditor } from './DetectedStudyEditor';

interface DocumentPreviewPanelProps {
  preview: DocumentPreviewResponse;
  importStatus: BibleStudyImportStatus;
  archiveUrl?: string | null;
  rejectionReason?: string | null;
  acceptedSeriesId?: string | null;
  editedStudies: ExtractedStudy[];
  onStudyFieldsChange: (index: number, updated: ExtractedStudyFields) => void;
  seriesTitle: string;
  onSeriesTitleChange: (val: string) => void;
  seriesTheme: string;
  onSeriesThemeChange: (val: string) => void;
  seriesStartDate: string;
  onSeriesStartDateChange: (val: string) => void;
  academicSessionId: string;
  onAcademicSessionIdChange: (val: string) => void;
  academicSessions: AcademicSession[];
  onSaveDraft: () => Promise<void>;
  isSavingDraft: boolean;
  onRejectImport: (reason: string) => Promise<void>;
  isRejecting: boolean;
  onAcceptImport: () => Promise<void>;
  isAccepting: boolean;
  acceptResultBanner?: { acceptedSeriesId: string; duplicate: boolean } | null;
  actionError?: string | null;
  onDismiss: () => void;
  onOpenPassage: (ref: DetectedScriptureReference | ScriptureReference) => void;
  onViewAcceptedSeries?: (seriesId: string) => void;
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function buildAcceptLessonsFromStudies(
  studies: ExtractedStudy[],
  fallbackTheme: string
): AcceptImportLessonInput[] {
  return studies.map((s, idx) => {
    const ext = s.extracted;
    const topic = (ext.topic || ext.title || `Lesson ${idx + 1}`).trim();
    const title = (ext.title || topic).trim();
    const theme = (ext.subTheme || ext.theme || fallbackTheme || '').trim();
    const textRef = (ext.textRef || ext.textScriptures?.[0] || '').trim();
    const aims = Array.isArray(ext.aims)
      ? ext.aims.map((a) => String(a).trim()).filter(Boolean)
      : ext.aim?.trim()
      ? [ext.aim.trim()]
      : [];

    return {
      lessonNumber: idx + 1,
      title,
      topic,
      theme,
      textRef,
      textContent: ext.textContent ?? undefined,
      memoryVerseRef: (ext.memoryVerseRef || '').trim(),
      memoryVerseText: (ext.memoryVerseText || '').trim(),
      aim: (ext.aim || aims[0] || '').trim(),
      aims,
      introduction: (ext.introduction || '').trim(),
      studyGuide: Array.isArray(ext.studyGuide) ? ext.studyGuide : [],
      nestedStudyGuide: Array.isArray(ext.nestedStudyGuide) ? ext.nestedStudyGuide : [],
      discussionQuestions: Array.isArray(ext.discussionQuestions) ? ext.discussionQuestions : [],
      scriptureReferences: Array.isArray(ext.scriptureReferences) ? ext.scriptureReferences : [],
      conclusion: (ext.conclusion || '').trim(),
      prayerPoints: Array.isArray(ext.prayerPoints) ? ext.prayerPoints : [],
      studyHeading: ext.studyHeading ?? null,
      foodForThought: ext.foodForThought ?? null,
      sourcePageRange:
        s.startPage !== undefined && s.endPage !== undefined
          ? { startPage: s.startPage, endPage: s.endPage }
          : null,
    };
  });
}

const FrontMatterCard: React.FC<{ section: FrontMatterSection; label: string }> = ({
  section,
  label,
}) => (
  <div className="p-4 rounded-xl bg-white border border-[#E4E4E7] space-y-2" data-testid={`front-matter-${section.type}`}>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        <span className="px-2 py-0.5 rounded bg-[#5B0617]/10 text-[#5B0617] text-[10px] font-bold uppercase tracking-wider">
          {label}
        </span>
        <h4 className="font-serif font-bold text-sm text-[#18181B]">{section.title || label}</h4>
      </div>
      {section.pageRange && (
        <span className="text-[11px] font-semibold text-[#52525B]">
          Pages {section.pageRange.startPage}–{section.pageRange.endPage}
        </span>
      )}
    </div>
    <p className="text-xs text-[#3F3F46] whitespace-pre-line leading-relaxed">{section.text}</p>
    {Array.isArray(section.scriptureReferences) && section.scriptureReferences.length > 0 && (
      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <strong className="text-[#18181B]">Scripture References:</strong>
        {section.scriptureReferences.map((reference, index) => (
          <span
            key={`${reference.raw}-${index}`}
            className="px-2 py-0.5 rounded bg-[#FAF8F5] border border-[#E4E4E7] text-[#5B0617] font-semibold text-[11px]"
          >
            {reference.raw}
          </span>
        ))}
      </div>
    )}
    {(section.signatory || section.signatoryTitle) && (
      <div className="pt-2 border-t border-[#E4E4E7]/70 text-[11px] text-[#52525B]">
        <strong className="text-[#18181B]">{section.signatory}</strong>
        {section.signatoryTitle && <span> — {section.signatoryTitle}</span>}
      </div>
    )}
  </div>
);

const IntroductoryStudyCard: React.FC<{ intro: IntroductoryStudy }> = ({ intro }) => {
  const [showIntroRaw, setShowIntroRaw] = useState(false);
  const otherEntries = Object.entries(intro.otherFields || {});

  return (
    <div
      className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] space-y-3"
      data-testid="introductory-study-card"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-200 text-[10px] font-bold uppercase tracking-wider">
            Introductory Study
          </span>
          <h4 className="font-serif font-bold text-sm text-[#18181B]">{intro.title}</h4>
        </div>
        {intro.pageRange && (
          <span className="text-[11px] font-semibold text-[#52525B]">
            Pages {intro.pageRange.startPage}–{intro.pageRange.endPage}
          </span>
        )}
      </div>

      {intro.theme && (
        <p className="text-xs text-[#52525B]">
          <strong className="text-[#18181B]">Theme:</strong> {intro.theme}
        </p>
      )}

      {Array.isArray(intro.textReferences) && intro.textReferences.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <strong className="text-[#18181B]">Text References:</strong>
          {intro.textReferences.map((ref, idx) => (
            <span
              key={idx}
              className="px-2 py-0.5 rounded bg-white border border-[#E4E4E7] text-[#5B0617] font-semibold text-[11px]"
            >
              {ref}
            </span>
          ))}
        </div>
      )}

      {Array.isArray(intro.scriptureReferences) && intro.scriptureReferences.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <strong className="text-[#18181B]">Scripture References:</strong>
          {intro.scriptureReferences.map((reference, index) => (
            <span
              key={`${reference.raw}-${index}`}
              className="px-2 py-0.5 rounded bg-white border border-[#E4E4E7] text-[#5B0617] font-semibold text-[11px]"
            >
              {reference.raw}
            </span>
          ))}
        </div>
      )}

      {intro.introduction && (
        <div className="text-xs text-[#3F3F46] whitespace-pre-line leading-relaxed">
          <strong className="block text-[#18181B] mb-0.5">Introduction:</strong>
          {intro.introduction}
        </div>
      )}

      {(intro.memoryVerseRef || intro.memoryVerseText) && (
        <div className="p-3 rounded-lg bg-white border border-[#E4E4E7] text-xs space-y-1">
          <span className="font-bold text-[#5B0617]">
            Memory Verse{intro.memoryVerseRef ? `: ${intro.memoryVerseRef}` : ''}
          </span>
          {intro.memoryVerseText && (
            <p className="italic text-[#3F3F46]">&ldquo;{intro.memoryVerseText}&rdquo;</p>
          )}
        </div>
      )}

      {otherEntries.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {otherEntries.map(([k, v]) => (
            <div key={k} className="p-2.5 rounded-lg bg-white border border-[#E4E4E7] text-xs">
              <span className="font-bold text-[#18181B] block mb-0.5">{k}</span>
              <span className="text-[#52525B] whitespace-pre-line">{v}</span>
            </div>
          ))}
        </div>
      )}

      {intro.conclusion && (
        <div className="text-xs text-[#3F3F46] whitespace-pre-line leading-relaxed">
          <strong className="block text-[#18181B] mb-0.5">Conclusion:</strong>
          {intro.conclusion}
        </div>
      )}

      {Array.isArray(intro.warnings) && intro.warnings.length > 0 && (
        <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-1">
          {intro.warnings.map((w, i) => (
            <div key={i} className="flex items-start gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
              <span>{w}</span>
            </div>
          ))}
        </div>
      )}

      {intro.rawText && (
        <div>
          <button
            type="button"
            onClick={() => setShowIntroRaw(!showIntroRaw)}
            className="text-[11px] font-bold text-[#5B0617] hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            {showIntroRaw ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            <span>{showIntroRaw ? 'Hide introductory study raw text' : 'Show introductory study raw text'}</span>
          </button>
          {showIntroRaw && (
            <pre className="mt-2 p-3 rounded-lg bg-white border border-[#E4E4E7] text-[11px] font-mono text-zinc-700 whitespace-pre-wrap max-h-48 overflow-y-auto">
              {intro.rawText}
            </pre>
          )}
        </div>
      )}
    </div>
  );
};

export const DocumentPreviewPanel: React.FC<DocumentPreviewPanelProps> = ({
  preview,
  importStatus,
  archiveUrl,
  rejectionReason,
  acceptedSeriesId,
  editedStudies,
  onStudyFieldsChange,
  seriesTitle,
  onSeriesTitleChange,
  seriesTheme,
  onSeriesThemeChange,
  seriesStartDate,
  onSeriesStartDateChange,
  academicSessionId,
  onAcademicSessionIdChange,
  academicSessions,
  onSaveDraft,
  isSavingDraft,
  onRejectImport,
  isRejecting,
  onAcceptImport,
  isAccepting,
  acceptResultBanner,
  actionError,
  onDismiss,
  onOpenPassage,
  onViewAcceptedSeries,
}) => {
  const [showDocMeta, setShowDocMeta] = useState(true);
  const [showContents, setShowContents] = useState(false);
  const [showFullRawText, setShowFullRawText] = useState(false);
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [rejectReasonInput, setRejectReasonInput] = useState('');
  const [rejectConfirmError, setRejectConfirmError] = useState<string | null>(null);

  const doc = preview.document;
  const effectiveArchiveUrl = preview.outlineArchive?.secureUrl || archiveUrl || null;
  const hasCloudinaryArchive =
    Boolean(effectiveArchiveUrl) || preview.persistence?.cloudinarySave === true;
  const isEditable = importStatus === 'pending_review';
  const emptyPages = (preview.pages || []).filter((p) => p.empty);

  const handleRejectConfirm = async () => {
    const trimmed = rejectReasonInput.trim();
    if (trimmed.length < 3 || trimmed.length > 1000) {
      setRejectConfirmError('Rejection reason must be between 3 and 1000 characters.');
      return;
    }
    setRejectConfirmError(null);
    await onRejectImport(trimmed);
    setShowRejectBox(false);
    setRejectReasonInput('');
  };

  // Render document front-matter sections according to backend sectionOrder when provided
  const orderedFrontMatter = (() => {
    const items: React.ReactNode[] = [];
    const seen = new Set<string>();
    for (const entry of preview.sectionOrder || []) {
      if (entry.sectionType === 'foreword' && doc.foreword && !seen.has('foreword')) {
        seen.add('foreword');
        items.push(<FrontMatterCard key="foreword" section={doc.foreword} label="Foreword" />);
      } else if (entry.sectionType === 'preface' && doc.preface && !seen.has('preface')) {
        seen.add('preface');
        items.push(<FrontMatterCard key="preface" section={doc.preface} label="Preface" />);
      } else if (
        entry.sectionType === 'introductory-study' &&
        doc.introductoryStudy &&
        !seen.has('introductory-study')
      ) {
        seen.add('introductory-study');
        items.push(
          <IntroductoryStudyCard key="introductory-study" intro={doc.introductoryStudy} />
        );
      }
    }
    if (doc.foreword && !seen.has('foreword')) {
      items.unshift(<FrontMatterCard key="foreword" section={doc.foreword} label="Foreword" />);
    }
    if (doc.preface && !seen.has('preface')) {
      items.push(<FrontMatterCard key="preface" section={doc.preface} label="Preface" />);
    }
    if (doc.introductoryStudy && !seen.has('introductory-study')) {
      items.push(
        <IntroductoryStudyCard key="introductory-study" intro={doc.introductoryStudy} />
      );
    }
    return items;
  })();

  return (
    <section className="space-y-4" id="detected-studies-review-section">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#5B0617] text-white p-4 sm:p-5 rounded-2xl shadow-sm">
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5 text-amber-300" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-serif font-bold text-base tracking-tight">
                {doc.title || doc.originalFilename || 'Bible Study Manual Preview'}
              </h2>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-white/15 text-white">
                {importStatus.replace('_', ' ')}
              </span>
            </div>
            <p className="text-xs text-white/85 mt-0.5">
              {preview.studiesFound} {preview.studiesFound === 1 ? 'Study' : 'Studies'} Detected •{' '}
              {preview.pagesProcessed} Pages Processed ({doc.originalFilename || 'Manual PDF'},{' '}
              {formatBytes(doc.sizeBytes)})
              {doc.academicSession ? ` • Session ${doc.academicSession}` : ''}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          className="text-xs font-medium text-white/80 hover:text-white underline self-start sm:self-auto cursor-pointer"
          id="bs-dismiss-review-btn"
        >
          Close Review
        </button>
      </div>

      {/* Persistence & Cloudinary Archive Truth Banner */}
      <div
        className={`p-4 rounded-2xl border text-xs flex flex-col md:flex-row md:items-center justify-between gap-3 ${
          hasCloudinaryArchive
            ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
            : 'bg-rose-50 border-rose-200 text-rose-900'
        }`}
        id="bs-persistence-status-banner"
      >
        <div className="flex items-start gap-2.5">
          {hasCloudinaryArchive ? (
            <Cloud className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          )}
          <div className="space-y-0.5">
            <p className="font-bold">
              {hasCloudinaryArchive
                ? 'Import Record Saved & Cloudinary PDF Archived'
                : 'Cloudinary Archive Missing — Series Creation Blocked'}
            </p>
            <p className="text-[11px] opacity-90">
              Review draft persisted in Neon; final series and lessons are created only after acceptance. Import ID:{' '}
              <code className="font-mono font-bold">{preview.importId || 'pending'}</code>.
              {!hasCloudinaryArchive &&
                ' Acceptance requires a valid Cloudinary PDF archive. Re-upload the manual PDF to proceed.'}
            </p>
          </div>
        </div>

        {effectiveArchiveUrl && (
          <a
            href={effectiveArchiveUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-emerald-300 text-emerald-900 font-bold text-xs hover:bg-emerald-100 shrink-0"
            id="bs-archive-pdf-link"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Open Archived PDF</span>
          </a>
        )}
      </div>

      {/* Import Non-Editable Status Banners */}
      {importStatus === 'rejected' && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs flex items-start gap-2">
          <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">This import has been rejected.</p>
            {rejectionReason && <p className="mt-0.5">Reason: {rejectionReason}</p>}
          </div>
        </div>
      )}

      {(importStatus === 'accepted' || acceptResultBanner) && (
        <div
          className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          id="bs-import-accepted-banner"
        >
          <div className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">
                {acceptResultBanner?.duplicate
                  ? 'Import was already accepted (idempotent return).'
                  : 'Import accepted and draft series created!'}
              </p>
              <p className="mt-0.5">
                Series ID: <code className="font-mono font-bold">{acceptResultBanner?.acceptedSeriesId || acceptedSeriesId}</code>.
                Created lessons remain in <strong>draft</strong> status until explicitly published.
              </p>
            </div>
          </div>
          {onViewAcceptedSeries && (acceptResultBanner?.acceptedSeriesId || acceptedSeriesId) && (
            <button
              type="button"
              onClick={() =>
                onViewAcceptedSeries(acceptResultBanner?.acceptedSeriesId || acceptedSeriesId || '')
              }
              className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shrink-0 cursor-pointer"
            >
              Inspect Created Series
            </button>
          )}
        </div>
      )}

      {/* Document Warnings & Empty Pages */}
      {((doc.warnings && doc.warnings.length > 0) || emptyPages.length > 0) && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs space-y-1.5" id="bs-document-warnings">
          <div className="flex items-center gap-2 font-bold">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
            <span>Extraction Warnings &amp; Page Coverage Notes</span>
          </div>
          {doc.warnings.map((w, i) => (
            <p key={i} className="pl-6">• {w}</p>
          ))}
          {emptyPages.length > 0 && (
            <p className="pl-6">
              • Empty/blank pages detected ({emptyPages.length}): Pages{' '}
              {emptyPages.map((p) => p.pageNumber).join(', ')}
            </p>
          )}
        </div>
      )}

      {/* Collapsible Document Structure: Themes, Signatories, Foreword, Preface, Contents, Introductory Study */}
      <div className="bg-[#FAF8F5] rounded-2xl border border-[#E4E4E7] overflow-hidden">
        <button
          type="button"
          onClick={() => setShowDocMeta(!showDocMeta)}
          className="w-full flex items-center justify-between px-5 py-3.5 bg-white hover:bg-zinc-50 border-b border-[#E4E4E7] text-xs font-bold text-[#18181B] cursor-pointer"
          id="bs-toggle-doc-metadata-btn"
        >
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#5B0617]" />
            <span>Document Metadata, Front Matter &amp; Introductory Study</span>
          </div>
          {showDocMeta ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {showDocMeta && (
          <div className="p-5 space-y-4 text-xs">
            {/* Themes & Signatories */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl bg-white border border-[#E4E4E7] space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#52525B]">
                  Main Themes ({doc.mainThemes.length})
                </span>
                {doc.mainThemes.length === 0 ? (
                  <p className="text-[#71717A] italic">None detected</p>
                ) : (
                  <ul className="space-y-1">
                    {doc.mainThemes.map((t, i) => (
                      <li key={i} className="font-semibold text-[#18181B]">• {t}</li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="p-3.5 rounded-xl bg-white border border-[#E4E4E7] space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#52525B]">
                  Sub-Themes ({doc.subThemes.length})
                </span>
                {doc.subThemes.length === 0 ? (
                  <p className="text-[#71717A] italic">None detected</p>
                ) : (
                  <ul className="space-y-1">
                    {doc.subThemes.map((t, i) => (
                      <li key={i} className="text-[#3F3F46]">• {t}</li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="p-3.5 rounded-xl bg-white border border-[#E4E4E7] space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#52525B]">
                  Signatories ({doc.signatories.length})
                </span>
                {doc.signatories.length === 0 ? (
                  <p className="text-[#71717A] italic">None detected</p>
                ) : (
                  <ul className="space-y-1">
                    {doc.signatories.map((sig, i) => (
                      <li key={i} className="text-[#18181B]">
                        <strong>{sig.name}</strong>
                        {sig.title && <span className="text-[#52525B]"> — {sig.title}</span>}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {/* Table of Contents */}
            {doc.contents && (
              <div className="bg-white rounded-xl border border-[#E4E4E7] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowContents(!showContents)}
                  className="w-full flex items-center justify-between px-4 py-2.5 text-xs font-bold text-[#18181B] hover:bg-zinc-50 cursor-pointer"
                >
                  <span>Table of Contents</span>
                  {showContents ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
                {showContents && (
                  <pre className="p-4 border-t border-[#E4E4E7] text-[11px] font-mono text-zinc-700 whitespace-pre-wrap max-h-56 overflow-y-auto">
                    {doc.contents}
                  </pre>
                )}
              </div>
            )}

            {/* Foreword, Preface, Introductory Study */}
            {orderedFrontMatter.length > 0 && (
              <div className="space-y-3">{orderedFrontMatter}</div>
            )}

            {/* Full Raw Document Text */}
            {preview.rawText && (
              <div className="bg-white rounded-xl border border-[#E4E4E7] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowFullRawText(!showFullRawText)}
                  className="w-full flex items-center justify-between px-4 py-2.5 text-xs font-bold text-[#18181B] hover:bg-zinc-50 cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <FileText className="w-4 h-4 text-[#52525B]" />
                    <span>Full Document Raw Text</span>
                  </span>
                  {showFullRawText ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
                {showFullRawText && (
                  <pre className="p-4 border-t border-[#E4E4E7] text-[11px] font-mono text-zinc-700 whitespace-pre-wrap max-h-72 overflow-y-auto">
                    {preview.rawText}
                  </pre>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* IMPORT REVIEW & ACCEPT / REJECT CONTROL PANEL */}
      <div className="bg-[#FAF8F5] border-2 border-[#5B0617]/20 p-5 rounded-2xl space-y-4 shadow-2xs" id="commit-series-panel">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-serif font-bold text-sm sm:text-base text-[#18181B] flex items-center gap-2">
              <Send className="w-4 h-4 text-[#5B0617]" />
              <span>Import Lifecycle: Save Review, Reject, or Accept as Draft Series</span>
            </h3>
            <p className="text-xs text-[#52525B] mt-0.5">
              Save draft edits without publishing, or accept the reviewed studies to create a Tuesday-scheduled series with draft lessons.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div>
            <label className="block font-bold text-[#18181B] mb-1" htmlFor="bs-accept-series-title">
              Series Title *
            </label>
            <input
              id="bs-accept-series-title"
              type="text"
              disabled={!isEditable}
              value={seriesTitle}
              onChange={(e) => onSeriesTitleChange(e.target.value)}
              placeholder="Series title"
              className="w-full px-3 py-2 bg-white rounded-xl border border-[#E4E4E7] focus:outline-none focus:border-[#5B0617] font-medium disabled:bg-zinc-100"
            />
          </div>

          <div>
            <label className="block font-bold text-[#18181B] mb-1" htmlFor="bs-accept-series-theme">
              Series Theme
            </label>
            <input
              id="bs-accept-series-theme"
              type="text"
              disabled={!isEditable}
              value={seriesTheme}
              onChange={(e) => onSeriesThemeChange(e.target.value)}
              placeholder="Optional umbrella theme"
              className="w-full px-3 py-2 bg-white rounded-xl border border-[#E4E4E7] focus:outline-none focus:border-[#5B0617] font-medium disabled:bg-zinc-100"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="font-bold text-[#18181B]" htmlFor="bs-accept-start-date">
                Start Date (Tuesday) *
              </label>
              {isEditable && !isDateTuesday(seriesStartDate) && (
                <button
                  type="button"
                  onClick={() => onSeriesStartDateChange(getUpcomingTuesday())}
                  className="text-[10px] text-[#5B0617] font-bold hover:underline cursor-pointer"
                >
                  Use Next Tuesday
                </button>
              )}
            </div>
            <input
              id="bs-accept-start-date"
              type="date"
              disabled={!isEditable}
              value={seriesStartDate}
              onChange={(e) => onSeriesStartDateChange(e.target.value)}
              className={`w-full px-3 py-2 bg-white rounded-xl border font-medium focus:outline-none disabled:bg-zinc-100 ${
                isDateTuesday(seriesStartDate)
                  ? 'border-[#E4E4E7] focus:border-[#5B0617]'
                  : 'border-amber-400 bg-amber-50 focus:border-amber-500'
              }`}
            />
            {!isDateTuesday(seriesStartDate) ? (
              <p className="text-[11px] text-amber-700 mt-1 flex items-center gap-1 font-medium">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>Selected date must fall on a Tuesday.</span>
              </p>
            ) : (
              <p className="text-[11px] text-emerald-700 mt-1 flex items-center gap-1 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>Valid: {formatStudyDate(seriesStartDate)}</span>
              </p>
            )}
          </div>

          <div>
            <label className="block font-bold text-[#18181B] mb-1" htmlFor="bs-accept-session-select">
              Academic Session (Optional)
            </label>
            <select
              id="bs-accept-session-select"
              disabled={!isEditable}
              value={academicSessionId}
              onChange={(e) => onAcademicSessionIdChange(e.target.value)}
              className="w-full px-3 py-2 bg-white rounded-xl border border-[#E4E4E7] focus:outline-none focus:border-[#5B0617] font-medium disabled:bg-zinc-100"
            >
              <option value="">Unassigned / Default</option>
              {academicSessions.map((sess) => (
                <option key={sess.id} value={sess.id}>
                  {sess.name || sess.id} {sess.isActive ? '(Active)' : ''}
                </option>
              ))}
            </select>
          </div>
        </div>

        {actionError && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-start gap-2" id="bs-import-action-error">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{actionError}</span>
          </div>
        )}

        {/* Inline Reject Confirmation Panel */}
        {showRejectBox && isEditable && (
          <div className="p-4 rounded-xl bg-rose-50/70 border border-rose-200 space-y-3" id="bs-reject-import-box">
            <label className="block font-bold text-rose-900 text-xs" htmlFor="bs-reject-reason-input">
              Rejection Reason (3–1000 characters) *
            </label>
            <textarea
              id="bs-reject-reason-input"
              rows={2}
              value={rejectReasonInput}
              onChange={(e) => setRejectReasonInput(e.target.value)}
              placeholder="Explain why this extracted manual import is being rejected..."
              className="w-full px-3 py-2 rounded-lg border border-rose-300 bg-white text-xs focus:outline-none focus:border-rose-500"
            />
            {rejectConfirmError && (
              <p className="text-[11px] font-bold text-rose-700">{rejectConfirmError}</p>
            )}
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowRejectBox(false);
                  setRejectConfirmError(null);
                }}
                className="px-3 py-1.5 rounded-lg bg-white border border-[#E4E4E7] text-xs font-bold text-[#18181B] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isRejecting}
                onClick={handleRejectConfirm}
                id="bs-confirm-reject-btn"
                className="px-4 py-1.5 rounded-lg bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {isRejecting ? 'Rejecting...' : 'Confirm Reject Import'}
              </button>
            </div>
          </div>
        )}

        {/* Lifecycle Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E4E4E7]">
          <div className="flex flex-wrap items-center gap-2">
            {isEditable && !showRejectBox && (
              <button
                type="button"
                onClick={() => setShowRejectBox(true)}
                id="bs-open-reject-btn"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-300 bg-white hover:bg-rose-50 text-rose-700 text-xs font-bold cursor-pointer"
              >
                <Archive className="w-3.5 h-3.5" />
                <span>Reject Import</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {isEditable && (
              <button
                type="button"
                onClick={onSaveDraft}
                disabled={isSavingDraft}
                id="bs-save-import-draft-btn"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#5B0617]/30 bg-white hover:bg-[#5B0617]/5 text-[#5B0617] text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {isSavingDraft ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                <span>{isSavingDraft ? 'Saving Draft...' : 'Save Review Draft'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onAcceptImport}
              disabled={
                !isEditable ||
                !hasCloudinaryArchive ||
                isAccepting ||
                !isDateTuesday(seriesStartDate) ||
                !seriesTitle.trim() ||
                editedStudies.length === 0
              }
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#5B0617] hover:bg-[#7A1F2B] text-white text-xs font-bold transition-all shadow-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              id="commit-series-submit-btn"
            >
              {isAccepting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Accepting Import...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Accept &amp; Create Draft Series ({editedStudies.length} Lessons)</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Individual Extracted Study Editors */}
      {editedStudies.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E4E4E7] p-8 text-center text-xs text-[#71717A]">
          No individual Bible study lessons were segmented from this document. Inspect the document metadata or raw text above.
        </div>
      ) : (
        <div className="space-y-6">
          {editedStudies.map((studyItem, idx) => (
            <DetectedStudyEditor
              key={studyItem.id || idx}
              study={studyItem}
              index={idx}
              total={editedStudies.length}
              readOnly={!isEditable}
              onChange={(updated) => onStudyFieldsChange(idx, updated)}
              onOpenPassage={onOpenPassage}
            />
          ))}
        </div>
      )}
    </section>
  );
};
