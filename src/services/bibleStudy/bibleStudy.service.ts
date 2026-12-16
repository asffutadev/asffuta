/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  AcceptImportLessonInput,
  AcceptImportRequest,
  AcceptImportResponseData,
  BibleReference,
  BibleStudyImport,
  BibleStudyImportStatus,
  BibleStudyItem,
  BibleStudyLesson,
  BibleStudyMemoryVerse,
  BibleStudyPublicationStatus,
  BibleStudySeries,
  BibleStudySeriesDetail,
  BibleStudySeriesResponseData,
  BookAliasItem,
  CreateBibleStudyLessonRequest,
  CreateBibleStudySeriesPayload,
  DocumentPreviewDocument,
  DocumentPreviewResponse,
  ExtractedStudy,
  ExtractedStudyFields,
  ImportListQuery,
  NestedListItem,
  OriginalPdfInfo,
  PageProvenance,
  ScriptureConfidenceStatus,
  ScriptureReference,
  SectionAliasItem,
  UpdateBibleStudyLessonRequest,
  UpdateBibleStudySeriesRequest,
} from '../../types';
import { mockBibleStudies } from '../../data/bibleStudyData';
import { parseBibleReference } from '../../config/bible.config';
import { APP_CONFIG } from '../../config/app.config';
import { API_CONFIG } from '../../config/api.config';
import { apiClient } from '../api/client';
import { ApiError } from '../api/types';

export const MAX_PDF_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_PDF_PAGES = 50;
export const PDF_UPLOAD_TIMEOUT_MS = 120_000; // 2 minutes for multi-page extraction + Cloudinary archive

/**
 * Format ISO YYYY-MM-DD or date string to readable Tuesday, Mon DD format
 */
export function formatStudyDate(isoDateStr?: string | null): string {
  if (!isoDateStr || typeof isoDateStr !== 'string') return '';
  const trimmed = isoDateStr.trim();
  if (!trimmed || trimmed === 'null' || trimmed === 'undefined' || trimmed === 'Invalid Date') return '';
  if (trimmed.includes(',')) return trimmed;
  try {
    const parts = trimmed.split('-');
    if (parts.length === 3) {
      const year = Number(parts[0]);
      const month = Number(parts[1]) - 1;
      const day = Number(parts[2]);
      if (!isNaN(year) && !isNaN(month) && !isNaN(day)) {
        const d = new Date(Date.UTC(year, month, day, 12, 0, 0));
        if (!isNaN(d.getTime())) {
          return d.toLocaleDateString('en-US', {
            weekday: 'long',
            month: 'short',
            day: 'numeric',
            timeZone: 'UTC',
          });
        }
      }
    }
    const d = new Date(trimmed);
    if (!isNaN(d.getTime())) {
      const formatted = d.toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
      });
      if (formatted && formatted !== 'Invalid Date') return formatted;
    }
  } catch {
    // fallback
  }
  return trimmed === 'Invalid Date' ? '' : trimmed;
}

/**
 * Helper to check whether a YYYY-MM-DD date falls on a Tuesday (UTC safe).
 */
export function isDateTuesday(dateStr: string): boolean {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dateObj = new Date(Date.UTC(y, m - 1, d));
  return dateObj.getUTCDay() === 2;
}

/**
 * Returns the upcoming Tuesday in YYYY-MM-DD format (including today if today is Tuesday).
 */
export function getUpcomingTuesday(): string {
  const now = new Date();
  const day = now.getDay(); // 0 is Sunday, 2 is Tuesday
  const diff = (2 - day + 7) % 7;
  const target = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diff);
  const year = target.getFullYear();
  const month = String(target.getMonth() + 1).padStart(2, '0');
  const dayStr = String(target.getDate()).padStart(2, '0');
  return `${year}-${month}-${dayStr}`;
}

/**
 * Authoritative confidence gate for Bible popup navigation:
 * Only recognized references with high or medium confidence may open the Bible popup.
 */
export function isNavigableScriptureReference(ref?: Partial<ScriptureReference> | null): boolean {
  if (!ref) return false;
  return (
    ref.recognized === true &&
    (ref.confidenceStatus === 'high' || ref.confidenceStatus === 'medium')
  );
}

/**
 * Authoritative visibility check for member-facing Bible study readers and lists.
 */
export function isPublishedBibleStudy(study?: Partial<BibleStudyItem> | null): boolean {
  if (!study) return false;
  if (study.publicationStatus !== undefined && study.publicationStatus !== null) {
    if (String(study.publicationStatus).toLowerCase() !== 'published') {
      return false;
    }
  }
  if (study.isPublished === false) {
    return false;
  }
  return true;
}

/**
 * Recursively normalizes a NestedListItem tree without flattening children.
 */
export function normalizeNestedStudyGuide(raw: unknown, depth: number = 0): NestedListItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item: any): NestedListItem | null => {
      if (typeof item === 'string') {
        const text = item.trim();
        if (!text) return null;
        return {
          marker: null,
          text,
          level: depth,
          children: [],
        };
      }
      if (!item || typeof item !== 'object') return null;
      const text = typeof item.text === 'string'
        ? item.text
        : typeof item.question === 'string'
        ? item.question
        : '';
      const marker = item.marker === null || item.marker === undefined ? null : String(item.marker);
      const level = typeof item.level === 'number' && !Number.isNaN(item.level) ? item.level : depth;
      const children = normalizeNestedStudyGuide(item.children, level + 1);
      if (!text.trim() && children.length === 0) return null;
      return {
        marker,
        text,
        level,
        children,
      };
    })
    .filter((n): n is NestedListItem => n !== null);
}

/**
 * Produces a flat string summary of NestedListItem[] ONLY when flat `studyGuide: string[]`
 * is needed alongside `nestedStudyGuide`. Never replaces `nestedStudyGuide`.
 */
export function flattenNestedStudyGuide(items: NestedListItem[]): string[] {
  const result: string[] = [];
  const visit = (nodes: NestedListItem[], prefix: string = '') => {
    for (const node of nodes) {
      const label = node.marker ? `${node.marker} ` : '';
      const line = `${prefix}${label}${node.text}`.trim();
      if (line) result.push(line);
      if (Array.isArray(node.children) && node.children.length > 0) {
        visit(node.children, `${prefix}  `);
      }
    }
  };
  visit(items);
  return result;
}

export function normalizeScriptureReferences(raw: unknown): ScriptureReference[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((r): r is Record<string, any> => Boolean(r && typeof r === 'object'))
    .map((r) => {
      const recognized = r.recognized === true;
      const rawStatus = r.confidenceStatus;
      let confidenceStatus: ScriptureConfidenceStatus;
      if (
        rawStatus === 'high' ||
        rawStatus === 'medium' ||
        rawStatus === 'low' ||
        rawStatus === 'unrecognised'
      ) {
        confidenceStatus = rawStatus;
      } else {
        confidenceStatus = recognized ? 'high' : 'unrecognised';
      }

      return {
        raw: String(r.raw || ''),
        recognized,
        bookId: r.bookId ?? null,
        bookName: r.bookName ?? r.book ?? null,
        chapter: Number(r.chapter) || 0,
        verseStart: Number(r.verseStart) || 0,
        verseEnd: r.verseEnd !== undefined && r.verseEnd !== null ? Number(r.verseEnd) : null,
        confidenceStatus,
        confidence: typeof r.confidence === 'number' ? r.confidence : recognized ? 1 : 0,
        translationLabel: r.translationLabel ?? r.translationId ?? null,
      };
    });
}

function normalizePageProvenance(raw: any): PageProvenance | null {
  if (!raw || typeof raw !== 'object') return null;
  const startPage = Number(raw.startPage);
  const endPage = Number(raw.endPage);
  if (Number.isNaN(startPage) || Number.isNaN(endPage)) return null;
  return { startPage, endPage };
}

function normalizeExtractedStudy(raw: any, idx: number): ExtractedStudy {
  const ext = raw?.extracted && typeof raw.extracted === 'object' ? raw.extracted : {};
  const nestedStudyGuide = normalizeNestedStudyGuide(ext.nestedStudyGuide);
  const studyGuide: string[] = Array.isArray(ext.studyGuide)
    ? ext.studyGuide.map((g: any) => (typeof g === 'string' ? g : String(g?.question || g?.text || ''))).filter(Boolean)
    : [];
  const aims: string[] = Array.isArray(ext.aims)
    ? ext.aims.map((a: any) => String(a)).filter(Boolean)
    : ext.aim
    ? [String(ext.aim)]
    : [];
  const textScriptures: string[] = Array.isArray(ext.textScriptures)
    ? ext.textScriptures.map((s: any) => String(s)).filter(Boolean)
    : ext.textRef
    ? [String(ext.textRef)]
    : [];

  const scriptureReferences = normalizeScriptureReferences(
    Array.isArray(ext.scriptureReferences) && ext.scriptureReferences.length > 0
      ? ext.scriptureReferences
      : raw?.scriptureReferences
  );

  const memoryVerseRef =
    ext.memoryVerseRef !== undefined
      ? ext.memoryVerseRef
      : ext.memoryVerse?.reference ?? null;
  const memoryVerseText =
    ext.memoryVerseText !== undefined
      ? ext.memoryVerseText
      : ext.memoryVerse?.text ?? null;

  return {
    id: raw?.id || `detected-study-${idx + 1}`,
    lessonNumberGuess:
      raw?.lessonNumberGuess !== undefined
        ? raw.lessonNumberGuess
        : ext.lessonNumber ?? null,
    startPage: Number(raw?.startPage) || 1,
    endPage: Number(raw?.endPage) || Number(raw?.startPage) || 1,
    rawBlockText: typeof raw?.rawBlockText === 'string' ? raw.rawBlockText : '',
    extracted: {
      title: ext.title ?? null,
      lessonNumber:
        ext.lessonNumber !== undefined
          ? ext.lessonNumber
          : raw?.lessonNumberGuess ?? null,
      studyHeading: ext.studyHeading ?? null,
      topic: ext.topic ?? null,
      theme: ext.theme ?? null,
      subTheme: ext.subTheme ?? null,
      textRef: ext.textRef ?? ext.keyScripture ?? null,
      textScriptures,
      memoryVerseRef,
      memoryVerseText,
      aim: ext.aim ?? null,
      aims,
      introduction: ext.introduction ?? null,
      studyGuide,
      nestedStudyGuide,
      discussionQuestions: Array.isArray(ext.discussionQuestions)
        ? ext.discussionQuestions.map((q: any) => String(q)).filter(Boolean)
        : [],
      conclusion: ext.conclusion ?? null,
      prayerPoints: Array.isArray(ext.prayerPoints)
        ? ext.prayerPoints.map((p: any) => String(p)).filter(Boolean)
        : [],
      foodForThought: ext.foodForThought ?? null,
      scriptureReferences,
      textContent: ext.textContent ?? null,
    },
  };
}

export function normalizeDocumentPreviewResponse(raw: any): DocumentPreviewResponse {
  const doc = raw?.document && typeof raw.document === 'object' ? raw.document : {};
  const rawStudies = Array.isArray(raw?.studies) ? raw.studies : [];
  const studies = rawStudies.map((s: any, idx: number) => normalizeExtractedStudy(s, idx));

  const normalizedDoc: DocumentPreviewDocument = {
    title: doc.title ?? null,
    documentType: 'Bible Study Manual',
    academicSession: doc.academicSession ?? null,
    originalFilename: doc.originalFilename || '',
    mimeType: doc.mimeType || 'application/pdf',
    sizeBytes: Number(doc.sizeBytes) || 0,
    sha256: doc.sha256 || '',
    pageCount: Number(doc.pageCount) || Number(raw?.pagesProcessed) || 0,
    foreword: doc.foreword ?? null,
    preface: doc.preface ?? null,
    contents: doc.contents ?? null,
    introductoryStudy: doc.introductoryStudy ?? null,
    mainThemes: Array.isArray(doc.mainThemes) ? doc.mainThemes : [],
    subThemes: Array.isArray(doc.subThemes) ? doc.subThemes : [],
    signatories: Array.isArray(doc.signatories) ? doc.signatories : [],
    extractionStatus: 'pending-review',
    warnings: Array.isArray(doc.warnings) ? doc.warnings : [],
  };

  return {
    document: normalizedDoc,
    pagesProcessed: Number(raw?.pagesProcessed) || normalizedDoc.pageCount || 0,
    pages: Array.isArray(raw?.pages) ? raw.pages : [],
    studiesFound: typeof raw?.studiesFound === 'number' ? raw.studiesFound : studies.length,
    studies,
    sectionOrder: Array.isArray(raw?.sectionOrder) ? raw.sectionOrder : [],
    persistence: {
      previewOnly: true,
      uploadToNeon: false,
      importRecordSaved: true,
      cloudinarySave: Boolean(raw?.persistence?.cloudinarySave),
    },
    importId: String(raw?.importId || ''),
    outlineArchive: raw?.outlineArchive,
    rawText: raw?.rawText,
  };
}

export function normalizeBibleStudySeries(raw: any): BibleStudySeries {
  return {
    id: String(raw?.id || ''),
    title: String(raw?.title || raw?.theme || ''),
    theme: raw?.theme ?? null,
    startDate: String(raw?.startDate || raw?.start_date || ''),
    status: raw?.status || 'Draft',
    academicSessionId: raw?.academicSessionId ?? raw?.academic_session_id ?? null,
    createdBy: raw?.createdBy ?? raw?.created_by ?? null,
    createdAt: String(raw?.createdAt || raw?.created_at || ''),
    updatedAt: String(raw?.updatedAt || raw?.updated_at || ''),
  };
}

export function normalizeBibleStudyImport(raw: any): BibleStudyImport {
  const payload = raw?.extractedPayload || raw?.extracted_payload || {};
  const normalizedPayload = normalizeDocumentPreviewResponse({
    ...payload,
    importId: raw?.id || '',
  });
  const { importId: _unused, ...extractedWithoutImportId } = normalizedPayload;

  return {
    id: String(raw?.id || ''),
    originalFilename: String(raw?.originalFilename || raw?.original_filename || ''),
    mimeType: String(raw?.mimeType || raw?.mime_type || 'application/pdf'),
    sizeBytes: Number(raw?.sizeBytes ?? raw?.size_bytes ?? 0),
    sha256: String(raw?.sha256 || ''),
    pageCount: Number(raw?.pageCount ?? raw?.page_count ?? 0),
    extractedPayload: extractedWithoutImportId,
    reviewedPayload: raw?.reviewedPayload ?? raw?.reviewed_payload ?? null,
    archiveProvider: raw?.archiveProvider ?? raw?.archive_provider ?? null,
    archivePublicId: raw?.archivePublicId ?? raw?.archive_public_id ?? null,
    archiveUrl: raw?.archiveUrl ?? raw?.archive_url ?? null,
    archiveFormat: raw?.archiveFormat ?? raw?.archive_format ?? null,
    archiveBytes:
      raw?.archiveBytes !== undefined && raw?.archiveBytes !== null
        ? Number(raw.archiveBytes)
        : raw?.archive_bytes !== undefined && raw?.archive_bytes !== null
        ? Number(raw.archive_bytes)
        : null,
    status: (raw?.status || 'pending_review') as BibleStudyImportStatus,
    createdBy: String(raw?.createdBy || raw?.created_by || ''),
    reviewedBy: raw?.reviewedBy ?? raw?.reviewed_by ?? null,
    reviewedAt: raw?.reviewedAt ?? raw?.reviewed_at ?? null,
    acceptedSeriesId: raw?.acceptedSeriesId ?? raw?.accepted_series_id ?? null,
    rejectionReason: raw?.rejectionReason ?? raw?.rejection_reason ?? null,
    expiresAt: raw?.expiresAt ?? raw?.expires_at ?? null,
    createdAt: String(raw?.createdAt || raw?.created_at || ''),
    updatedAt: String(raw?.updatedAt || raw?.updated_at || ''),
  };
}

// In-memory mock storage for mock/test mode only
let mockSectionAliases: SectionAliasItem[] = [
  { alias: 'Verse to Memorize', target: 'Memory Verse' },
  { alias: 'Central Truth', target: 'Introduction' },
  { alias: 'Daily Living Application', target: 'Discussion Questions' },
];

let mockBookAliases: BookAliasItem[] = [
  { alias: 'Mat', bookId: 'mat' },
  { alias: 'Matt', bookId: 'mat' },
  { alias: 'Mt', bookId: 'mat' },
  { alias: '1 Cor', bookId: '1co' },
  { alias: 'Canticles', bookId: 'sng' },
];

const mockImports: BibleStudyImport[] = [];
const mockSeriesList: BibleStudySeries[] = [];

export function normalizeBibleStudyItem(raw: any): BibleStudyItem {
  if (!raw || typeof raw !== 'object') {
    return {
      id: '',
      lessonNumber: 1,
      title: 'Untitled Lesson',
      studyHeading: null,
      topic: '',
      theme: '',
      annualTheme: '',
      subTheme: '',
      date: '',
      scheduledDate: undefined,
      studyDate: undefined,
      keyScripture: '',
      textRef: '',
      textScriptures: [],
      textContent: null,
      scriptureReferences: [],
      summary: '',
      aims: [],
      aim: '',
      introduction: '',
      sections: [],
      studyGuide: undefined,
      nestedStudyGuide: [],
      discussionQuestions: [],
      conclusion: '',
      foodForThought: null,
      memoryVerse: { reference: '', text: '' },
      prayerPoints: [],
      author: '',
      teacher: '',
      documentUrl: '',
      documentType: 'pdf',
      sourcePageRange: null,
      outlineAssetId: null,
      isCurrent: false,
      isPublished: true,
      publicationStatus: 'published',
    };
  }

  // Authoritative date resolution: prefer scheduledDate
  const scheduledDate =
    raw.scheduledDate !== undefined
      ? raw.scheduledDate
      : raw.scheduled_date !== undefined
      ? raw.scheduled_date
      : null;
  const legacyStudyDate =
    raw.studyDate !== undefined
      ? raw.studyDate
      : raw.study_date !== undefined
      ? raw.study_date
      : raw.date !== undefined
      ? raw.date
      : null;
  const displayDate = scheduledDate
    ? formatStudyDate(scheduledDate)
    : legacyStudyDate
    ? formatStudyDate(legacyStudyDate)
    : '';

  // Memory verse normalization
  const rawMv = raw.memoryVerse || raw.memory_verse;
  let normalizedMv: BibleStudyMemoryVerse = { reference: '', text: '' };
  if (typeof rawMv === 'string') {
    normalizedMv = { reference: rawMv.trim(), text: '' };
  } else if (rawMv && typeof rawMv === 'object') {
    normalizedMv = {
      reference: String(
        raw.memoryVerseRef || raw.memory_verse_ref || rawMv.reference || rawMv.ref || rawMv.verse || ''
      ).trim(),
      text: String(
        raw.memoryVerseText || raw.memory_verse_text || rawMv.text || rawMv.content || rawMv.quote || ''
      ).trim(),
    };
  } else if (raw.memoryVerseRef || raw.memoryVerseText || raw.memory_verse_ref || raw.memory_verse_text) {
    normalizedMv = {
      reference: String(raw.memoryVerseRef || raw.memory_verse_ref || '').trim(),
      text: String(raw.memoryVerseText || raw.memory_verse_text || '').trim(),
    };
  }

  // Scripture references & textRef normalization
  const rawTextRef = String(raw.textRef || raw.text_ref || '').trim();
  const rawKeyScripture = String(raw.keyScripture || raw.key_scripture || raw.key_verse || rawTextRef || '').trim();
  const rawTextScriptures = raw.textScriptures || raw.text_scriptures;
  const normalizedTextScriptures: string[] =
    Array.isArray(rawTextScriptures) && rawTextScriptures.length > 0
      ? rawTextScriptures.map((s: any) => String(s).trim()).filter(Boolean)
      : rawTextRef
      ? [rawTextRef]
      : rawKeyScripture
      ? [rawKeyScripture]
      : [];

  const normalizedScriptureRefs = normalizeScriptureReferences(
    raw.scriptureReferences || raw.scripture_references
  );

  // Nested study guide preservation
  const nestedStudyGuide = normalizeNestedStudyGuide(
    raw.nestedStudyGuide || raw.nested_study_guide
  );

  // Study guide normalization: handles array of strings or array of objects
  const rawStudyGuide = raw.studyGuide || raw.study_guide;
  let normalizedStudyGuide = undefined;
  if (Array.isArray(rawStudyGuide) && rawStudyGuide.length > 0) {
    normalizedStudyGuide = rawStudyGuide.map((sg: any, idx: number) => {
      if (typeof sg === 'string') {
        return {
          id: `sg-${idx + 1}`,
          number: idx + 1,
          question: sg.trim(),
          scriptureRefs: [],
        };
      }
      return {
        id: sg.id || `sg-${idx + 1}`,
        number: sg.number || idx + 1,
        question: sg.question || sg.text || '',
        scriptureRefs: Array.isArray(sg.scriptureRefs || sg.scripture_refs)
          ? sg.scriptureRefs || sg.scripture_refs
          : [],
      };
    });
  }

  // Questions normalization
  const rawQuestions = raw.discussionQuestions || raw.discussion_questions || raw.questions;
  const normalizedQuestions: string[] = Array.isArray(rawQuestions)
    ? rawQuestions.map((q: any) => (typeof q === 'string' ? q.trim() : String(q?.question || q?.text || ''))).filter(Boolean)
    : [];

  // Prayer points normalization
  const rawPrayers = raw.prayerPoints || raw.prayer_points || raw.prayers;
  const normalizedPrayers: string[] = Array.isArray(rawPrayers)
    ? rawPrayers.map((p: any) => (typeof p === 'string' ? p.trim() : String(p?.point || p?.text || ''))).filter(Boolean)
    : [];

  // Aims normalization
  const rawAims = raw.aims || (raw.aim ? [raw.aim] : []);
  const normalizedAims: string[] = Array.isArray(rawAims)
    ? rawAims.map((a: any) => String(a).trim()).filter(Boolean)
    : [];

  // Lesson number
  const parsedLessonNumber = Number(raw.lessonNumber ?? raw.lesson_number ?? raw.lesson ?? 1);

  // Publication status normalization
  const rawPubStatus = raw.publicationStatus || raw.publication_status;
  let publicationStatus: BibleStudyPublicationStatus = 'published';
  if (rawPubStatus) {
    const lower = String(rawPubStatus).toLowerCase();
    if (lower === 'published') publicationStatus = 'published';
    else if (lower === 'archived') publicationStatus = 'archived';
    else publicationStatus = 'draft';
  } else if (raw.isPublished === false) {
    publicationStatus = 'draft';
  }

  const sourcePageRange = normalizePageProvenance(raw.sourcePageRange ?? raw.source_page_range);

  return {
    id: String(raw.id || raw._id || raw.studyId || raw.study_id || '').trim(),
    lessonNumber: Number.isNaN(parsedLessonNumber) || parsedLessonNumber <= 0 ? 1 : parsedLessonNumber,
    title: String(raw.title || raw.topic || raw.name || 'Untitled Lesson').trim(),
    studyHeading: raw.studyHeading ?? raw.study_heading ?? null,
    topic: String(raw.topic || raw.title || '').trim(),
    theme: raw.theme || raw.annualTheme || raw.annual_theme || '',
    annualTheme: raw.annualTheme || raw.annual_theme || raw.theme || '',
    subTheme: String(raw.subTheme || raw.sub_theme || raw.subtheme || '').trim(),
    date: displayDate,
    scheduledDate,
    studyDate: legacyStudyDate,
    keyScripture: rawKeyScripture,
    textRef: rawTextRef || rawKeyScripture,
    textScriptures: normalizedTextScriptures,
    textContent: raw.textContent !== undefined ? raw.textContent : (raw.text_content !== undefined ? raw.text_content : null),
    scriptureReferences: normalizedScriptureRefs,
    summary: String(raw.summary || raw.description || raw.intro || raw.introduction || '').trim(),
    aims: normalizedAims,
    aim: raw.aim || normalizedAims[0] || '',
    introduction: String(raw.introduction || raw.intro || '').trim(),
    sections: Array.isArray(raw.sections)
      ? raw.sections.map((s: any, idx: number) => ({
          id: s.id || `sec-${idx + 1}`,
          title: s.title || '',
          paragraphs: Array.isArray(s.paragraphs) ? s.paragraphs : s.content ? [s.content] : [],
          scriptureRefs: Array.isArray(s.scriptureRefs || s.scripture_refs) ? s.scriptureRefs || s.scripture_refs : [],
        }))
      : [],
    studyGuide: normalizedStudyGuide,
    nestedStudyGuide,
    discussionQuestions: normalizedQuestions,
    conclusion: raw.conclusion || raw.summaryConclusion || '',
    foodForThought: raw.foodForThought ?? raw.food_for_thought ?? null,
    memoryVerse: normalizedMv,
    prayerPoints: normalizedPrayers,
    author: raw.author || '',
    teacher: raw.teacher || '',
    documentUrl: raw.documentUrl || raw.document_url || raw.file_url || raw.pdf_url || '',
    documentType: raw.documentType || raw.document_type || 'pdf',
    sourcePageRange,
    outlineAssetId: raw.outlineAssetId ?? raw.outline_asset_id ?? null,
    isCurrent: Boolean(raw.isCurrent ?? raw.is_current ?? false),
    isPublished: publicationStatus === 'published',
    publicationStatus,
    seriesId: raw.seriesId !== undefined ? raw.seriesId : raw.series_id !== undefined ? raw.series_id : null,
    seriesTitle: raw.seriesTitle !== undefined ? raw.seriesTitle : raw.series_title !== undefined ? raw.series_title : null,
    academicSessionId:
      raw.academicSessionId !== undefined
        ? raw.academicSessionId
        : raw.academic_session_id !== undefined
        ? raw.academic_session_id
        : null,
    publishedBy: raw.publishedBy ?? raw.published_by ?? null,
    publishedAt: raw.publishedAt ?? raw.published_at ?? null,
    createdAt: raw.createdAt ?? raw.created_at ?? undefined,
    updatedAt: raw.updatedAt ?? raw.updated_at ?? undefined,
  };
}

function cleanLessonPayload(lesson: AcceptImportLessonInput | any, idx: number): Record<string, any> {
  const cleanLesson: Record<string, any> = {
    lessonNumber: Number(lesson.lessonNumber) || idx + 1,
    topic: String(lesson.topic || lesson.title || '').trim(),
    theme: String(lesson.theme || '').trim(),
    textRef: String(lesson.textRef || '').trim(),
    memoryVerseRef: String(lesson.memoryVerseRef || lesson.memoryVerse?.reference || '').trim(),
    memoryVerseText: String(lesson.memoryVerseText || lesson.memoryVerse?.text || '').trim(),
    aim: String(lesson.aim || (Array.isArray(lesson.aims) ? lesson.aims[0] : '') || '').trim(),
    introduction: String(lesson.introduction || '').trim(),
    conclusion: String(lesson.conclusion || '').trim(),
  };

  if (lesson.title?.trim()) cleanLesson.title = lesson.title.trim();
  if (lesson.studyHeading !== undefined) cleanLesson.studyHeading = lesson.studyHeading;
  if (lesson.textContent !== undefined && lesson.textContent !== null) {
    cleanLesson.textContent = String(lesson.textContent);
  }
  if (Array.isArray(lesson.aims)) {
    cleanLesson.aims = lesson.aims.map((a: any) => String(a).trim()).filter(Boolean);
  }
  if (Array.isArray(lesson.studyGuide)) {
    cleanLesson.studyGuide = lesson.studyGuide.map((s: any) => String(s).trim()).filter(Boolean);
  }
  if (Array.isArray(lesson.nestedStudyGuide)) {
    cleanLesson.nestedStudyGuide = normalizeNestedStudyGuide(lesson.nestedStudyGuide);
  }
  if (Array.isArray(lesson.discussionQuestions)) {
    cleanLesson.discussionQuestions = lesson.discussionQuestions.map((q: any) => String(q).trim()).filter(Boolean);
  }
  if (Array.isArray(lesson.scriptureReferences)) {
    cleanLesson.scriptureReferences = lesson.scriptureReferences;
  }
  if (Array.isArray(lesson.prayerPoints)) {
    cleanLesson.prayerPoints = lesson.prayerPoints.map((p: any) => String(p).trim()).filter(Boolean);
  }
  if (lesson.foodForThought !== undefined) {
    cleanLesson.foodForThought = lesson.foodForThought;
  }
  if (lesson.sourcePageRange !== undefined) {
    cleanLesson.sourcePageRange = lesson.sourcePageRange;
  }

  return cleanLesson;
}

export const bibleStudyService = {
  /**
   * Fetch Bible study lessons: GET /api/bible-study?page=&limit=&status=
   */
  async getStudies(query?: {
    page?: number;
    limit?: number;
    status?: BibleStudyPublicationStatus;
  }): Promise<BibleStudyItem[]> {
    if (APP_CONFIG.features.useMockServices) {
      if (query?.status) {
        return mockBibleStudies.filter((s) => (s.publicationStatus || 'published') === query.status);
      }
      return mockBibleStudies.filter((s) => s.isPublished);
    }

    const params = new URLSearchParams();
    if (query?.page !== undefined) params.set('page', String(query.page));
    if (query?.limit !== undefined) params.set('limit', String(query.limit));
    if (query?.status) params.set('status', query.status);
    const qs = params.toString();
    const url = qs ? `${API_CONFIG.endpoints.bibleStudy.base}?${qs}` : API_CONFIG.endpoints.bibleStudy.base;

    const res = await apiClient.get<any>(url);
    const rawList = Array.isArray(res.data)
      ? res.data
      : Array.isArray(res.data?.data)
      ? res.data.data
      : res.data?.studies || [];
    return Array.isArray(rawList) ? rawList.map(normalizeBibleStudyItem) : [];
  },

  /**
   * Fetch paginated Bible study lessons with metadata: GET /api/bible-study
   */
  async listLessons(query?: {
    page?: number;
    limit?: number;
    status?: BibleStudyPublicationStatus;
  }): Promise<{ lessons: BibleStudyItem[]; meta: { total: number; page: number; limit: number } }> {
    if (APP_CONFIG.features.useMockServices) {
      const items = await this.getStudies(query);
      return {
        lessons: items,
        meta: { total: items.length, page: query?.page || 1, limit: query?.limit || 50 },
      };
    }

    const params = new URLSearchParams();
    if (query?.page !== undefined) params.set('page', String(query.page));
    if (query?.limit !== undefined) params.set('limit', String(query.limit));
    if (query?.status) params.set('status', query.status);
    const qs = params.toString();
    const url = qs ? `${API_CONFIG.endpoints.bibleStudy.base}?${qs}` : API_CONFIG.endpoints.bibleStudy.base;

    const res = await apiClient.get<any>(url);
    const rawList = Array.isArray(res.data)
      ? res.data
      : Array.isArray(res.data?.data)
      ? res.data.data
      : res.data?.studies || [];
    const lessons = Array.isArray(rawList) ? rawList.map(normalizeBibleStudyItem) : [];
    return {
      lessons,
      meta: {
        total: Number(res.meta?.total ?? lessons.length),
        page: Number(res.meta?.page ?? query?.page ?? 1),
        limit: Number(res.meta?.limit ?? query?.limit ?? 50),
      },
    };
  },

  /**
   * Fetch a specific Bible study by its unique ID: GET /api/bible-study/:id
   */
  async getStudyById(id: string): Promise<BibleStudyItem | null> {
    if (!id?.trim()) return null;
    if (APP_CONFIG.features.useMockServices) {
      return mockBibleStudies.find((s) => s.id === id) || null;
    }
    try {
      const res = await apiClient.get<any>(API_CONFIG.endpoints.bibleStudy.detail(id));
      const raw = res.data?.data || res.data;
      if (raw) {
        return normalizeBibleStudyItem(raw);
      }
      return null;
    } catch (err: any) {
      if (err?.statusCode === 404 || err?.code === 'STUDY_NOT_FOUND') {
        return null;
      }
      throw err;
    }
  },

  /**
   * Fetch today's scheduled and published Bible study lesson:
   * GET /api/bible-study/current
   */
  async getCurrentStudy(): Promise<BibleStudyItem | null> {
    if (APP_CONFIG.features.useMockServices) {
      const now = new Date();
      const y = now.getFullYear();
      const m = String(now.getMonth() + 1).padStart(2, '0');
      const d = String(now.getDate()).padStart(2, '0');
      const todayIso = `${y}-${m}-${d}`;

      const match = mockBibleStudies.find(
        (s) => s.isPublished && (s.scheduledDate === todayIso || (s.isCurrent && now.getDay() === 2))
      );
      return match || null;
    }

    try {
      const res = await apiClient.get<any>(API_CONFIG.endpoints.bibleStudy.current);
      const raw = res.data?.data || res.data;
      if (raw && (raw.id || raw.title || raw.topic)) {
        return normalizeBibleStudyItem(raw);
      }
      return null;
    } catch (err: any) {
      if (
        err?.code === 'NO_CURRENT_STUDY' ||
        err?.statusCode === 404 ||
        err?.response?.status === 404 ||
        err?.status === 404 ||
        err?.message?.includes('No current Bible Study') ||
        err?.message?.includes('NO_CURRENT_STUDY')
      ) {
        return null;
      }
      throw err;
    }
  },

  /**
   * Fetch current/latest active Bible study session:
   * Backward-compatible wrapper around getCurrentStudy.
   */
  async getLatestStudy(): Promise<BibleStudyItem | null> {
    try {
      const current = await this.getCurrentStudy();
      if (current) return current;
      if (APP_CONFIG.features.useMockServices) {
        return mockBibleStudies.find((s) => s.isCurrent) || mockBibleStudies[0] || null;
      }
      return null;
    } catch {
      if (APP_CONFIG.features.useMockServices) {
        return mockBibleStudies.find((s) => s.isCurrent) || mockBibleStudies[0] || null;
      }
      return null;
    }
  },

  /**
   * Upload study outline PDF document for preview & persistent import record creation.
   * Endpoint: POST /api/bible-study/upload-outline
   */
  async uploadOutline(
    file: File,
    options?: { includeRawText?: boolean }
  ): Promise<DocumentPreviewResponse> {
    if (!file) {
      const error: ApiError = {
        statusCode: 400,
        code: 'NO_FILE',
        message: 'Please select a PDF file to upload.',
      };
      throw error;
    }

    if (file.size === 0) {
      const error: ApiError = {
        statusCode: 400,
        code: 'EMPTY_FILE',
        message: 'The selected PDF file is empty (0 bytes).',
      };
      throw error;
    }

    if (file.size > MAX_PDF_UPLOAD_BYTES) {
      const error: ApiError = {
        statusCode: 413,
        code: 'PAYLOAD_TOO_LARGE',
        message: 'PDF file exceeds the 10 MB maximum upload limit.',
      };
      throw error;
    }

    const hasPdfExtension = file.name.toLowerCase().endsWith('.pdf');
    const hasPdfMime = file.type === 'application/pdf';
    if (!hasPdfExtension || !hasPdfMime) {
      const error: ApiError = {
        statusCode: 400,
        code: 'MIME_EXTENSION_MISMATCH',
        message: 'Invalid file format: Please upload a valid PDF document (.pdf, application/pdf).',
      };
      throw error;
    }

    if (APP_CONFIG.features.useMockServices) {
      const mockPreview: DocumentPreviewResponse = {
        document: {
          title: 'The Reign of God: Kingdom Living on Campus',
          documentType: 'Bible Study Manual',
          academicSession: '2026/2027',
          originalFilename: file.name,
          mimeType: file.type,
          sizeBytes: file.size,
          sha256: 'mock-sha256',
          pageCount: 6,
          foreword: null,
          preface: null,
          contents: null,
          introductoryStudy: null,
          mainThemes: ['The Reign of God: Kingdom Living on Campus'],
          subThemes: ['Biblical Foundations of Faithful Discipleship', 'Integrity and Excellence in Academics'],
          signatories: [],
          extractionStatus: 'pending-review',
          warnings: [],
        },
        pagesProcessed: 6,
        pages: [
          { pageNumber: 1, empty: false },
          { pageNumber: 2, empty: false },
          { pageNumber: 3, empty: false },
          { pageNumber: 4, empty: false },
          { pageNumber: 5, empty: false },
          { pageNumber: 6, empty: false },
        ],
        studiesFound: 2,
        studies: [
          {
            id: 'detected-study-01',
            lessonNumberGuess: 1,
            startPage: 1,
            endPage: 3,
            rawBlockText: options?.includeRawText
              ? 'LESSON 1: Universal Concepts of Christian Calling. Text: Genesis 2:18-24...'
              : '',
            extracted: {
              theme: 'The Reign of God: Kingdom Living on Campus',
              subTheme: 'Biblical Foundations of Faithful Discipleship',
              title: 'Universal Concepts of Christian Calling',
              studyHeading: 'Study 1',
              topic: 'Universal Concepts of Christian Calling',
              lessonNumber: 1,
              textRef: 'Genesis 2:18-24',
              textScriptures: ['Genesis 2:18-24', 'Matthew 19:3-9'],
              memoryVerseRef: 'Matthew 19:6',
              memoryVerseText:
                'Wherefore they are no more twain, but one flesh. What therefore God hath joined together, let not man put asunder.',
              aim: 'To understand the divine calling and intentional kingdom walk as students in the university.',
              aims: [
                'To understand the divine calling of discipleship.',
                'To grasp kingdom principles applicable in academic environments.',
              ],
              introduction:
                'In a university environment filled with competing voices, God calls His children to distinct and holy living.',
              studyGuide: ['1. Discuss God\'s calling in Genesis 2:18-24.'],
              nestedStudyGuide: [
                {
                  marker: '1.',
                  text: 'Discuss God\'s calling in Genesis 2:18-24.',
                  level: 0,
                  children: [],
                },
              ],
              discussionQuestions: [
                'What does it mean to walk worthy of our high calling as students?',
                'How can we demonstrate kingdom holiness in our academic pursuits?',
              ],
              conclusion: 'Total obedience to the counsel of God provides enduring peace and victory.',
              prayerPoints: [
                'Father, grant me the courage to stand firm in my calling on campus.',
                'Lord, let my academics radiate your glory and righteousness.',
              ],
              foodForThought: null,
              scriptureReferences: [
                {
                  raw: 'Genesis 2:18-24',
                  recognized: true,
                  bookId: 'genesis',
                  bookName: 'Genesis',
                  chapter: 2,
                  verseStart: 18,
                  verseEnd: 24,
                  confidenceStatus: 'high',
                  confidence: 0.98,
                  translationLabel: 'KJV',
                },
                {
                  raw: 'Matthew 19:3-9',
                  recognized: true,
                  bookId: 'matthew',
                  bookName: 'Matthew',
                  chapter: 19,
                  verseStart: 3,
                  verseEnd: 9,
                  confidenceStatus: 'high',
                  confidence: 0.96,
                  translationLabel: 'KJV',
                },
                {
                  raw: 'Hebr 99:99',
                  recognized: false,
                  bookId: null,
                  bookName: null,
                  chapter: 0,
                  verseStart: 0,
                  verseEnd: null,
                  confidenceStatus: 'unrecognised',
                  confidence: 0,
                  translationLabel: null,
                },
              ],
            },
          },
          {
            id: 'detected-study-02',
            lessonNumberGuess: 2,
            startPage: 4,
            endPage: 6,
            rawBlockText: options?.includeRawText
              ? 'LESSON 2: The Steward of Mind and Time. Text: Colossians 3:23-24...'
              : '',
            extracted: {
              theme: 'The Reign of God: Kingdom Living on Campus',
              subTheme: 'Integrity and Excellence in Academics',
              title: 'The Steward of Mind and Time',
              studyHeading: 'Study 2',
              topic: 'The Steward of Mind and Time',
              lessonNumber: 2,
              textRef: 'Colossians 3:23-24',
              textScriptures: ['Colossians 3:23-24', 'Daniel 1:8-17'],
              memoryVerseRef: 'Colossians 3:23',
              memoryVerseText: 'And whatsoever ye do, do it heartily, as to the Lord, and not unto men.',
              aim: 'To embrace academic diligence and moral excellence as acts of worship to God.',
              aims: [
                'To recognise intellectual capabilities as divine stewardship.',
                'To reject examination malpractices and fraudulent shortcuts.',
              ],
              introduction: 'Academic work is not secular; to the Christian student, studying is sacred stewardship.',
              studyGuide: ['1. How does our study habit reflect reverence for God?'],
              nestedStudyGuide: [
                {
                  marker: '1.',
                  text: 'How does our study habit reflect reverence for God?',
                  level: 0,
                  children: [],
                },
              ],
              discussionQuestions: [
                'How does our study habit reflect our reverence for God?',
                'What boundaries must a believer establish during exam periods?',
              ],
              conclusion: 'God is glorified when Christian students excel with untainted integrity.',
              prayerPoints: [
                'Holy Spirit, endow me with wisdom and understanding like Daniel.',
                'Deliver me from the temptation of academic compromise.',
              ],
              foodForThought: null,
              scriptureReferences: [
                {
                  raw: 'Colossians 3:23-24',
                  recognized: true,
                  bookId: 'colossians',
                  bookName: 'Colossians',
                  chapter: 3,
                  verseStart: 23,
                  verseEnd: 24,
                  confidenceStatus: 'high',
                  confidence: 0.97,
                  translationLabel: 'KJV',
                },
              ],
            },
          },
        ],
        sectionOrder: [
          { sectionType: 'study', id: 'detected-study-01' },
          { sectionType: 'study', id: 'detected-study-02' },
        ],
        persistence: {
          previewOnly: true,
          uploadToNeon: false,
          importRecordSaved: true,
          cloudinarySave: true,
        },
        importId: `mock-import-${Date.now()}`,
        outlineArchive: {
          provider: 'cloudinary',
          publicId: 'mock/outline',
          secureUrl: 'https://res.cloudinary.com/mock/raw/upload/outline.pdf',
          resourceType: 'raw',
          format: 'pdf',
          sizeBytes: file.size,
          sha256: 'mock-sha256',
          originalFilename: file.name,
        },
        rawText: options?.includeRawText ? 'Full mock extracted PDF text' : undefined,
      };
      return mockPreview;
    }

    const formData = new FormData();
    formData.append('file', file);

    let url = API_CONFIG.endpoints.bibleStudy.uploadOutline;
    if (options?.includeRawText) {
      url += '?includeRawText=true';
    }

    const res = await apiClient.post<any>(url, formData, { timeoutMs: PDF_UPLOAD_TIMEOUT_MS });
    const data = res.data?.data || res.data;
    return normalizeDocumentPreviewResponse(data);
  },

  // =========================================================================
  // IMPORT LIFECYCLE ENDPOINTS (Publicity Coordinator)
  // =========================================================================

  /**
   * GET /api/bible-study/imports?status=&page=&limit=
   */
  async listImports(
    query?: ImportListQuery
  ): Promise<{ imports: BibleStudyImport[]; meta: { total: number; page: number; limit: number } }> {
    if (APP_CONFIG.features.useMockServices) {
      const filtered = query?.status
        ? mockImports.filter((imp) => imp.status === query.status)
        : mockImports;
      return {
        imports: [...filtered],
        meta: {
          total: filtered.length,
          page: query?.page || 1,
          limit: query?.limit || 20,
        },
      };
    }

    const params = new URLSearchParams();
    if (query?.status) params.set('status', query.status);
    if (query?.page !== undefined) params.set('page', String(query.page));
    if (query?.limit !== undefined) params.set('limit', String(query.limit));
    const qs = params.toString();
    const url = qs
      ? `${API_CONFIG.endpoints.bibleStudy.imports}?${qs}`
      : API_CONFIG.endpoints.bibleStudy.imports;

    const res = await apiClient.get<any>(url);
    const rawList = Array.isArray(res.data)
      ? res.data
      : Array.isArray(res.data?.data)
      ? res.data.data
      : [];
    const imports = rawList.map(normalizeBibleStudyImport);
    return {
      imports,
      meta: {
        total: Number(res.meta?.total ?? imports.length),
        page: Number(res.meta?.page ?? query?.page ?? 1),
        limit: Number(res.meta?.limit ?? query?.limit ?? 20),
      },
    };
  },

  /**
   * GET /api/bible-study/imports/:id
   */
  async getImportById(id: string): Promise<BibleStudyImport> {
    if (!id?.trim()) {
      throw { statusCode: 400, code: 'VALIDATION_ERROR', message: 'Import ID is required.' } as ApiError;
    }
    if (APP_CONFIG.features.useMockServices) {
      const found = mockImports.find((i) => i.id === id);
      if (!found) {
        throw { statusCode: 404, code: 'IMPORT_NOT_FOUND', message: 'Import record not found.' } as ApiError;
      }
      return found;
    }

    const res = await apiClient.get<any>(API_CONFIG.endpoints.bibleStudy.importDetail(id));
    return normalizeBibleStudyImport(res.data?.data || res.data);
  },

  /**
   * PUT /api/bible-study/imports/:id
   */
  async updateImportReview(
    id: string,
    reviewedPayload: Record<string, unknown>
  ): Promise<BibleStudyImport> {
    if (!id?.trim()) {
      throw { statusCode: 400, code: 'VALIDATION_ERROR', message: 'Import ID is required.' } as ApiError;
    }
    if (APP_CONFIG.features.useMockServices) {
      const found = mockImports.find((i) => i.id === id);
      if (!found) {
        throw { statusCode: 404, code: 'IMPORT_NOT_FOUND', message: 'Import record not found.' } as ApiError;
      }
      if (found.status !== 'pending_review') {
        throw { statusCode: 409, code: 'IMPORT_NOT_EDITABLE', message: 'Only pending_review imports can be edited.' } as ApiError;
      }
      found.reviewedPayload = reviewedPayload;
      found.updatedAt = new Date().toISOString();
      return { ...found };
    }

    const res = await apiClient.put<any>(API_CONFIG.endpoints.bibleStudy.importDetail(id), {
      reviewedPayload,
    });
    return normalizeBibleStudyImport(res.data?.data || res.data);
  },

  /**
   * POST /api/bible-study/imports/:id/reject
   */
  async rejectImport(id: string, reason: string): Promise<BibleStudyImport> {
    const trimmed = (reason || '').trim();
    if (trimmed.length < 3 || trimmed.length > 1000) {
      throw {
        statusCode: 400,
        code: 'VALIDATION_ERROR',
        message: 'Rejection reason must be between 3 and 1000 characters.',
      } as ApiError;
    }

    if (APP_CONFIG.features.useMockServices) {
      const found = mockImports.find((i) => i.id === id);
      if (!found) {
        throw { statusCode: 404, code: 'IMPORT_NOT_FOUND', message: 'Import record not found.' } as ApiError;
      }
      if (found.status !== 'pending_review') {
        throw { statusCode: 409, code: 'IMPORT_NOT_REJECTABLE', message: 'Only pending_review imports can be rejected.' } as ApiError;
      }
      found.status = 'rejected';
      found.rejectionReason = trimmed;
      found.reviewedAt = new Date().toISOString();
      return { ...found };
    }

    const res = await apiClient.post<any>(API_CONFIG.endpoints.bibleStudy.importReject(id), {
      reason: trimmed,
    });
    return normalizeBibleStudyImport(res.data?.data || res.data);
  },

  /**
   * POST /api/bible-study/imports/:id/accept
   */
  async acceptImport(
    id: string,
    payload: AcceptImportRequest
  ): Promise<AcceptImportResponseData> {
    if (!id?.trim()) {
      throw { statusCode: 400, code: 'VALIDATION_ERROR', message: 'Import ID is required.' } as ApiError;
    }
    if (!payload.title?.trim()) {
      throw { statusCode: 400, code: 'VALIDATION_ERROR', message: 'Series title is required.' } as ApiError;
    }
    if (!isDateTuesday(payload.startDate)) {
      throw {
        statusCode: 400,
        code: 'START_DATE_NOT_TUESDAY',
        message: 'Series start date must fall on a Tuesday.',
      } as ApiError;
    }
    if (!Array.isArray(payload.lessons) || payload.lessons.length === 0) {
      throw {
        statusCode: 400,
        code: 'NO_LESSONS_PROVIDED',
        message: 'At least one lesson is required to accept an import.',
      } as ApiError;
    }

    const cleanLessons = payload.lessons.map((l, idx) => cleanLessonPayload(l, idx));
    const numbers = cleanLessons.map((l) => l.lessonNumber);
    const isValidSequence = numbers.every((n, i) => n === i + 1);
    if (!isValidSequence) {
      throw {
        statusCode: 400,
        code: 'INVALID_LESSON_SEQUENCE',
        message: 'Lesson numbers must be a unique sequence beginning at 1.',
      } as ApiError;
    }

    const body: Record<string, any> = {
      title: payload.title.trim(),
      startDate: payload.startDate.trim(),
      lessons: cleanLessons,
    };
    if (payload.theme?.trim()) body.theme = payload.theme.trim();
    if (payload.academicSessionId?.trim()) body.academicSessionId = payload.academicSessionId.trim();

    if (APP_CONFIG.features.useMockServices) {
      const found = mockImports.find((i) => i.id === id);
      if (found?.acceptedSeriesId) {
        return { acceptedSeriesId: found.acceptedSeriesId, duplicate: true };
      }
      const created = await this.createSeries({
        title: body.title,
        theme: body.theme,
        startDate: body.startDate,
        academicSessionId: body.academicSessionId,
        lessons: cleanLessons as AcceptImportLessonInput[],
      });
      if (found) {
        found.status = 'accepted';
        found.acceptedSeriesId = created.series.id;
      }
      return {
        acceptedSeriesId: created.series.id,
        duplicate: false,
        series: created.series,
        lessons: created.lessons,
      };
    }

    const res = await apiClient.post<any>(
      API_CONFIG.endpoints.bibleStudy.importAccept(id),
      body,
      { timeoutMs: 60_000 }
    );
    const data = res.data?.data || res.data;
    return {
      acceptedSeriesId: String(data?.acceptedSeriesId || ''),
      duplicate: Boolean(data?.duplicate),
      series: data?.series ? normalizeBibleStudySeries(data.series) : undefined,
      lessons: Array.isArray(data?.lessons) ? data.lessons : undefined,
    };
  },

  // =========================================================================
  // SERIES MANAGEMENT ENDPOINTS
  // =========================================================================

  /**
   * GET /api/bible-study/series?page=&limit=
   */
  async listSeries(query?: {
    page?: number;
    limit?: number;
  }): Promise<{ series: BibleStudySeries[]; meta: { total: number; page: number; limit: number } }> {
    if (APP_CONFIG.features.useMockServices) {
      return {
        series: [...mockSeriesList],
        meta: {
          total: mockSeriesList.length,
          page: query?.page || 1,
          limit: query?.limit || 20,
        },
      };
    }

    const params = new URLSearchParams();
    if (query?.page !== undefined) params.set('page', String(query.page));
    if (query?.limit !== undefined) params.set('limit', String(query.limit));
    const qs = params.toString();
    const url = qs
      ? `${API_CONFIG.endpoints.bibleStudy.series}?${qs}`
      : API_CONFIG.endpoints.bibleStudy.series;

    const res = await apiClient.get<any>(url);
    const rawList = Array.isArray(res.data)
      ? res.data
      : Array.isArray(res.data?.data)
      ? res.data.data
      : [];
    const series = rawList.map(normalizeBibleStudySeries);
    return {
      series,
      meta: {
        total: Number(res.meta?.total ?? series.length),
        page: Number(res.meta?.page ?? query?.page ?? 1),
        limit: Number(res.meta?.limit ?? query?.limit ?? 20),
      },
    };
  },

  /**
   * POST /api/bible-study/series
   */
  async createSeries(payload: CreateBibleStudySeriesPayload): Promise<BibleStudySeriesResponseData> {
    const resolvedTitle = payload.title?.trim() || payload.theme?.trim() || '';
    if (!resolvedTitle) {
      throw new Error('Series title or theme is required.');
    }
    if (!payload.startDate?.trim()) {
      throw new Error('Start date is required.');
    }
    if (!Array.isArray(payload.lessons) || payload.lessons.length === 0) {
      throw new Error('Series must contain at least one lesson.');
    }

    const cleanLessons = payload.lessons.map((lesson, idx) => cleanLessonPayload(lesson, idx));
    const cleanPayload: Record<string, any> = {
      title: resolvedTitle,
      startDate: payload.startDate.trim(),
      lessons: cleanLessons,
    };
    if (payload.theme?.trim()) {
      cleanPayload.theme = payload.theme.trim();
    }
    if (payload.academicSessionId?.trim()) {
      cleanPayload.academicSessionId = payload.academicSessionId.trim();
    }

    if (APP_CONFIG.features.useMockServices) {
      const [y, m, d] = payload.startDate.split('-').map(Number);
      const baseDate = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
      const seriesId = `series-${Date.now()}`;
      const nowIso = new Date().toISOString();

      const generatedLessons: BibleStudyLesson[] = cleanLessons.map((l, idx) => {
        const lessonDate = new Date(baseDate.getTime() + idx * 7 * 24 * 60 * 60 * 1000);
        const yStr = lessonDate.getUTCFullYear();
        const mStr = String(lessonDate.getUTCMonth() + 1).padStart(2, '0');
        const dStr = String(lessonDate.getUTCDate()).padStart(2, '0');
        const scheduledDate = `${yStr}-${mStr}-${dStr}`;

        const newLessonItem: BibleStudyItem = {
          id: `lesson-${seriesId}-${idx + 1}`,
          lessonNumber: l.lessonNumber,
          title: l.title || l.topic,
          studyHeading: l.studyHeading ?? null,
          topic: l.topic,
          theme: l.theme || payload.theme || resolvedTitle,
          annualTheme: payload.theme || resolvedTitle,
          subTheme: l.theme || payload.theme || resolvedTitle,
          date: formatStudyDate(scheduledDate),
          scheduledDate,
          studyDate: scheduledDate,
          keyScripture: l.textRef || '',
          textRef: l.textRef || '',
          textScriptures: l.textRef ? [l.textRef] : [],
          textContent: l.textContent ?? null,
          scriptureReferences: l.scriptureReferences || [],
          summary: l.introduction ? l.introduction.slice(0, 140) : '',
          aims: l.aims || (l.aim ? [l.aim] : []),
          aim: l.aim || '',
          introduction: l.introduction || '',
          studyGuide: (l.studyGuide || []).map((sg: string, sIdx: number) => ({
            id: `sg-${idx + 1}-${sIdx + 1}`,
            number: sIdx + 1,
            question: sg,
            scriptureRefs: [],
          })),
          nestedStudyGuide: l.nestedStudyGuide || [],
          discussionQuestions: l.discussionQuestions || [],
          conclusion: l.conclusion || '',
          foodForThought: l.foodForThought ?? null,
          memoryVerse: {
            reference: l.memoryVerseRef || '',
            text: l.memoryVerseText || '',
          },
          prayerPoints: l.prayerPoints || [],
          sourcePageRange: l.sourcePageRange ?? null,
          isCurrent: false,
          isPublished: false,
          publicationStatus: 'draft',
          seriesId,
          seriesTitle: resolvedTitle,
        };
        mockBibleStudies.push(newLessonItem);

        return {
          id: newLessonItem.id,
          lessonNumber: l.lessonNumber,
          title: newLessonItem.title,
          studyHeading: l.studyHeading ?? null,
          topic: l.topic,
          theme: l.theme || payload.theme || resolvedTitle,
          studyDate: scheduledDate,
          scheduledDate,
          textRef: l.textRef || '',
          textContent: l.textContent ?? null,
          scriptureReferences: l.scriptureReferences || [],
          memoryVerseRef: l.memoryVerseRef || '',
          memoryVerseText: l.memoryVerseText || '',
          aim: l.aim || '',
          aims: l.aims || (l.aim ? [l.aim] : []),
          introduction: l.introduction || '',
          studyGuide: l.studyGuide || [],
          discussionQuestions: l.discussionQuestions || [],
          nestedStudyGuide: l.nestedStudyGuide || [],
          conclusion: l.conclusion || '',
          prayerPoints: l.prayerPoints || [],
          foodForThought: l.foodForThought ?? null,
          sourcePageRange: l.sourcePageRange ?? null,
          outlineAssetId: null,
          publicationStatus: 'draft',
          seriesId,
          createdBy: null,
          publishedBy: null,
          publishedAt: null,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
      });

      const createdSeries: BibleStudySeries = {
        id: seriesId,
        title: resolvedTitle,
        theme: payload.theme || null,
        startDate: payload.startDate,
        status: 'Draft',
        academicSessionId: payload.academicSessionId || null,
        createdBy: null,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      mockSeriesList.push(createdSeries);

      return {
        series: createdSeries,
        theme: payload.theme || resolvedTitle,
        lessons: generatedLessons,
      };
    }

    const res = await apiClient.post<any>(API_CONFIG.endpoints.bibleStudy.series, cleanPayload);
    const data = res.data?.data || res.data;
    return {
      series: normalizeBibleStudySeries(data?.series || data),
      theme: data?.series?.theme ?? data?.theme ?? payload.theme,
      lessons: Array.isArray(data?.lessons) ? data.lessons : [],
    };
  },

  /**
   * Fetch a specific Bible study series by its ID:
   * GET /api/bible-study/series/:id
   */
  async getSeriesById(id: string): Promise<BibleStudySeriesDetail | null> {
    if (!id?.trim()) return null;
    if (APP_CONFIG.features.useMockServices) {
      const seriesLessons = mockBibleStudies.filter((s) => s.seriesId === id);
      const foundSeries = mockSeriesList.find((s) => s.id === id);
      return {
        id,
        title: foundSeries?.title || seriesLessons[0]?.seriesTitle || 'Curriculum Series',
        theme: foundSeries?.theme || seriesLessons[0]?.theme || null,
        startDate: foundSeries?.startDate || seriesLessons[0]?.scheduledDate || '2026-09-29',
        status: foundSeries?.status || 'Draft',
        academicSessionId: foundSeries?.academicSessionId || seriesLessons[0]?.academicSessionId || null,
        lessons: seriesLessons.map((s) => ({
          id: s.id,
          lessonNumber: s.lessonNumber,
          title: s.title,
          studyHeading: s.studyHeading ?? null,
          topic: s.topic || s.title,
          theme: s.theme || '',
          studyDate: s.studyDate || s.scheduledDate || '',
          scheduledDate: s.scheduledDate ?? null,
          textRef: s.textRef || s.keyScripture || '',
          textContent: s.textContent ?? null,
          scriptureReferences: s.scriptureReferences || [],
          memoryVerseRef: s.memoryVerse?.reference || '',
          memoryVerseText: s.memoryVerse?.text || '',
          aim: s.aim || '',
          aims: s.aims || [],
          introduction: s.introduction || '',
          studyGuide: (s.studyGuide || []).map((q) => q.question),
          discussionQuestions: s.discussionQuestions || [],
          nestedStudyGuide: s.nestedStudyGuide || [],
          conclusion: s.conclusion || '',
          prayerPoints: s.prayerPoints || [],
          foodForThought: s.foodForThought ?? null,
          sourcePageRange: s.sourcePageRange ?? null,
          outlineAssetId: s.outlineAssetId ?? null,
          publicationStatus: s.publicationStatus || 'draft',
          seriesId: s.seriesId ?? id,
          createdBy: null,
          publishedBy: s.publishedBy ?? null,
          publishedAt: s.publishedAt ?? null,
          createdAt: s.createdAt || '',
          updatedAt: s.updatedAt || '',
        })),
      };
    }

    try {
      const res = await apiClient.get<any>(API_CONFIG.endpoints.bibleStudy.seriesDetail(id));
      const data = res.data?.data || res.data;
      if (!data) return null;
      const seriesObj = data.series ? normalizeBibleStudySeries(data.series) : normalizeBibleStudySeries(data);
      const lessons = Array.isArray(data.lessons) ? data.lessons : [];
      return {
        ...seriesObj,
        lessons,
      };
    } catch (err: any) {
      if (err?.statusCode === 404 || err?.code === 'SERIES_NOT_FOUND') {
        return null;
      }
      throw err;
    }
  },

  /**
   * PATCH /api/bible-study/series/:id/archive
   */
  async archiveSeries(id: string): Promise<BibleStudySeries> {
    if (APP_CONFIG.features.useMockServices) {
      const found = mockSeriesList.find((s) => s.id === id);
      if (!found) {
        throw { statusCode: 404, code: 'SERIES_NOT_FOUND', message: 'Series not found.' } as ApiError;
      }
      found.status = 'Archived';
      return { ...found };
    }
    const res = await apiClient.patch<any>(API_CONFIG.endpoints.bibleStudy.seriesArchive(id));
    return normalizeBibleStudySeries(res.data?.data || res.data);
  },

  /**
   * PATCH /api/bible-study/series/:id/restore
   */
  async restoreSeries(id: string): Promise<BibleStudySeries> {
    if (APP_CONFIG.features.useMockServices) {
      const found = mockSeriesList.find((s) => s.id === id);
      if (!found) {
        throw { statusCode: 404, code: 'SERIES_NOT_FOUND', message: 'Series not found.' } as ApiError;
      }
      found.status = 'Active';
      return { ...found };
    }
    const res = await apiClient.patch<any>(API_CONFIG.endpoints.bibleStudy.seriesRestore(id));
    return normalizeBibleStudySeries(res.data?.data || res.data);
  },

  /**
   * PATCH /api/bible-study/series/:id
   */
  async updateSeries(
    id: string,
    input: UpdateBibleStudySeriesRequest
  ): Promise<BibleStudySeries> {
    if (APP_CONFIG.features.useMockServices) {
      const found = mockSeriesList.find((series) => series.id === id);
      if (!found) {
        throw { statusCode: 404, code: 'SERIES_NOT_FOUND', message: 'Series not found.' } as ApiError;
      }
      if (input.title !== undefined) found.title = input.title;
      if (input.theme !== undefined) found.theme = input.theme;
      if (input.academicSessionId !== undefined) found.academicSessionId = input.academicSessionId;
      return { ...found };
    }

    const res = await apiClient.patch<any>(
      API_CONFIG.endpoints.bibleStudy.seriesDetail(id),
      input
    );
    return normalizeBibleStudySeries(res.data?.data || res.data);
  },

  // =========================================================================
  // LESSON MUTATION, PUBLICATION & ORIGINAL PDF ENDPOINTS
  // =========================================================================

  /**
   * Explicitly publish a lesson outline:
   * PATCH /api/bible-study/:id/publish
   */
  async publishStudy(id: string): Promise<BibleStudyItem> {
    if (APP_CONFIG.features.useMockServices) {
      const study = mockBibleStudies.find((s) => s.id === id);
      if (study) {
        study.isPublished = true;
        study.publicationStatus = 'published';
        return study;
      }
      throw new Error(`Study with id ${id} not found.`);
    }

    const res = await apiClient.patch<any>(API_CONFIG.endpoints.bibleStudy.publish(id));
    return normalizeBibleStudyItem(res.data?.data || res.data);
  },

  /**
   * Explicitly unpublish a lesson outline back to draft:
   * PATCH /api/bible-study/:id/unpublish
   */
  async unpublishStudy(id: string): Promise<BibleStudyItem> {
    if (APP_CONFIG.features.useMockServices) {
      const study = mockBibleStudies.find((s) => s.id === id);
      if (study) {
        study.isPublished = false;
        study.publicationStatus = 'draft';
        return study;
      }
      throw new Error(`Study with id ${id} not found.`);
    }

    const res = await apiClient.patch<any>(API_CONFIG.endpoints.bibleStudy.unpublish(id));
    return normalizeBibleStudyItem(res.data?.data || res.data);
  },

  /**
   * Archive an individual lesson outline:
   * PATCH /api/bible-study/:id/archive
   */
  async archiveStudy(id: string): Promise<BibleStudyItem> {
    if (APP_CONFIG.features.useMockServices) {
      const study = mockBibleStudies.find((s) => s.id === id);
      if (study) {
        study.isPublished = false;
        study.publicationStatus = 'archived';
        return study;
      }
      throw new Error(`Study with id ${id} not found.`);
    }

    const res = await apiClient.patch<any>(API_CONFIG.endpoints.bibleStudy.archive(id));
    return normalizeBibleStudyItem(res.data?.data || res.data);
  },

  /**
   * Reschedule an individual lesson:
   * PUT /api/bible-study/:id
   */
  async rescheduleStudy(id: string, scheduledDate: string): Promise<BibleStudyItem> {
    if (!scheduledDate?.trim()) {
      throw new Error('Scheduled date is required.');
    }

    if (APP_CONFIG.features.useMockServices) {
      const study = mockBibleStudies.find((s) => s.id === id);
      if (study) {
        study.scheduledDate = scheduledDate.trim();
        study.studyDate = scheduledDate.trim();
        study.date = formatStudyDate(scheduledDate.trim());
        return study;
      }
      throw new Error(`Study with id ${id} not found.`);
    }

    const res = await apiClient.put<any>(API_CONFIG.endpoints.bibleStudy.detail(id), {
      scheduledDate: scheduledDate.trim(),
    });
    return normalizeBibleStudyItem(res.data?.data || res.data);
  },

  /**
   * Update an existing Bible study lesson's fields and/or schedule:
   * PUT /api/bible-study/:id
   */
  async updateStudy(
    id: string,
    updates: UpdateBibleStudyLessonRequest
  ): Promise<BibleStudyItem> {
    if (!id?.trim()) {
      throw new Error('Study ID is required.');
    }

    const cleanPayload: Record<string, any> = {};
    if (updates.lessonNumber !== undefined && !Number.isNaN(Number(updates.lessonNumber))) {
      cleanPayload.lessonNumber = Number(updates.lessonNumber);
    }
    const topicVal = updates.topic?.trim() || updates.title?.trim();
    if (topicVal) {
      cleanPayload.topic = topicVal;
      cleanPayload.title = updates.title?.trim() || topicVal;
    }
    if (updates.studyHeading !== undefined) cleanPayload.studyHeading = updates.studyHeading;
    if (updates.theme !== undefined) cleanPayload.theme = updates.theme.trim();
    if (updates.subTheme !== undefined) cleanPayload.subTheme = updates.subTheme.trim();
    const refVal = updates.textRef?.trim() ?? updates.keyScripture?.trim();
    if (refVal !== undefined) {
      cleanPayload.textRef = refVal;
      cleanPayload.keyScripture = refVal;
    }
    if (updates.textContent !== undefined) cleanPayload.textContent = updates.textContent;
    if (updates.memoryVerseRef !== undefined) cleanPayload.memoryVerseRef = updates.memoryVerseRef.trim();
    if (updates.memoryVerseText !== undefined) cleanPayload.memoryVerseText = updates.memoryVerseText.trim();
    if (updates.aim !== undefined) cleanPayload.aim = updates.aim.trim();
    if (Array.isArray(updates.aims)) {
      cleanPayload.aims = updates.aims.map((a) => String(a).trim()).filter(Boolean);
    }
    if (updates.introduction !== undefined) cleanPayload.introduction = updates.introduction.trim();
    if (Array.isArray(updates.discussionQuestions)) {
      cleanPayload.discussionQuestions = updates.discussionQuestions.map((q) => q.trim()).filter(Boolean);
    }
    if (Array.isArray(updates.studyGuide)) {
      cleanPayload.studyGuide = updates.studyGuide.map((q) => q.trim()).filter(Boolean);
    }
    if (Array.isArray(updates.nestedStudyGuide)) {
      cleanPayload.nestedStudyGuide = normalizeNestedStudyGuide(updates.nestedStudyGuide);
    }
    if (Array.isArray(updates.scriptureReferences)) {
      cleanPayload.scriptureReferences = updates.scriptureReferences;
    }
    if (updates.conclusion !== undefined) cleanPayload.conclusion = updates.conclusion.trim();
    if (updates.foodForThought !== undefined) cleanPayload.foodForThought = updates.foodForThought;
    if (Array.isArray(updates.prayerPoints)) {
      cleanPayload.prayerPoints = updates.prayerPoints.map((p) => p.trim()).filter(Boolean);
    }
    if (updates.sourcePageRange !== undefined) cleanPayload.sourcePageRange = updates.sourcePageRange;
    if (updates.studyDate?.trim()) cleanPayload.studyDate = updates.studyDate.trim();
    if (updates.scheduledDate?.trim()) cleanPayload.scheduledDate = updates.scheduledDate.trim();

    if (APP_CONFIG.features.useMockServices) {
      const study = mockBibleStudies.find((s) => s.id === id);
      if (!study) {
        throw new Error(`Study with id ${id} not found.`);
      }
      if (cleanPayload.lessonNumber !== undefined) study.lessonNumber = cleanPayload.lessonNumber;
      if (cleanPayload.title) {
        study.title = cleanPayload.title;
        study.topic = cleanPayload.topic;
      }
      if (cleanPayload.studyHeading !== undefined) study.studyHeading = cleanPayload.studyHeading;
      if (cleanPayload.theme !== undefined) {
        study.theme = cleanPayload.theme;
        study.annualTheme = cleanPayload.theme;
      }
      if (cleanPayload.subTheme !== undefined) study.subTheme = cleanPayload.subTheme;
      if (cleanPayload.textRef !== undefined) {
        study.textRef = cleanPayload.textRef;
        study.keyScripture = cleanPayload.textRef;
        study.textScriptures = cleanPayload.textRef ? [cleanPayload.textRef] : [];
      }
      if (cleanPayload.textContent !== undefined) study.textContent = cleanPayload.textContent;
      if (cleanPayload.memoryVerseRef !== undefined || cleanPayload.memoryVerseText !== undefined) {
        study.memoryVerse = {
          reference: cleanPayload.memoryVerseRef ?? study.memoryVerse?.reference ?? '',
          text: cleanPayload.memoryVerseText ?? study.memoryVerse?.text ?? '',
        };
      }
      if (cleanPayload.aim !== undefined) {
        study.aim = cleanPayload.aim;
        study.aims = cleanPayload.aims || (cleanPayload.aim ? [cleanPayload.aim] : []);
      }
      if (cleanPayload.introduction !== undefined) study.introduction = cleanPayload.introduction;
      if (cleanPayload.discussionQuestions) study.discussionQuestions = cleanPayload.discussionQuestions;
      if (cleanPayload.studyGuide) {
        study.studyGuide = cleanPayload.studyGuide.map((q: string, idx: number) => ({
          id: `sg-${idx + 1}`,
          number: idx + 1,
          question: q,
          scriptureRefs: [],
        }));
      }
      if (cleanPayload.nestedStudyGuide) {
        study.nestedStudyGuide = cleanPayload.nestedStudyGuide;
      }
      if (cleanPayload.scriptureReferences) {
        study.scriptureReferences = cleanPayload.scriptureReferences;
      }
      if (cleanPayload.conclusion !== undefined) study.conclusion = cleanPayload.conclusion;
      if (cleanPayload.foodForThought !== undefined) study.foodForThought = cleanPayload.foodForThought;
      if (cleanPayload.prayerPoints) study.prayerPoints = cleanPayload.prayerPoints;
      if (cleanPayload.scheduledDate) {
        study.scheduledDate = cleanPayload.scheduledDate;
        study.studyDate = cleanPayload.scheduledDate;
        study.date = formatStudyDate(cleanPayload.scheduledDate);
      }
      return { ...study };
    }

    const res = await apiClient.put<any>(API_CONFIG.endpoints.bibleStudy.detail(id), cleanPayload);
    return normalizeBibleStudyItem(res.data?.data || res.data);
  },

  /**
   * Create a manual lesson: POST /api/bible-study
   */
  async createLesson(payload: CreateBibleStudyLessonRequest): Promise<BibleStudyItem> {
    if (APP_CONFIG.features.useMockServices) {
      return this.submitStudy(payload as any);
    }
    const res = await apiClient.post<any>(API_CONFIG.endpoints.bibleStudy.base, payload);
    return normalizeBibleStudyItem(res.data?.data || res.data);
  },

  /**
   * Submit an individual reviewed study:
   * POST /api/bible-study
   */
  async submitStudy(studyData: Partial<BibleStudyItem> | ExtractedStudyFields): Promise<BibleStudyItem> {
    if (APP_CONFIG.features.useMockServices) {
      const newStudy: BibleStudyItem = {
        id: `study-${Date.now()}`,
        lessonNumber: Number((studyData as any).lessonNumber) || mockBibleStudies.length + 1,
        title: studyData.title || (studyData as any).topic || 'New Bible Study Lesson',
        studyHeading: (studyData as any).studyHeading ?? null,
        theme: studyData.theme || '',
        annualTheme: studyData.theme || (studyData as any).annualTheme || '',
        subTheme: studyData.subTheme || '',
        date:
          (studyData as any).date ||
          formatStudyDate((studyData as any).studyDate) ||
          new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
        keyScripture: (studyData as any).keyScripture || (studyData as any).textRef || '',
        textRef: (studyData as any).textRef || (studyData as any).keyScripture || '',
        textScriptures: (studyData as any).textScriptures || [],
        summary: (studyData as any).summary || studyData.introduction?.slice(0, 120) || '',
        aims: Array.isArray(studyData.aims) ? studyData.aims : studyData.aim ? [studyData.aim] : [],
        aim: studyData.aim || (Array.isArray(studyData.aims) ? studyData.aims[0] : ''),
        introduction: studyData.introduction || '',
        sections: (studyData.sections || []).map((s, idx) => ({
          id: (s as any).id || `sec-${idx + 1}`,
          title: s.title,
          paragraphs: s.paragraphs || [],
          scriptureRefs: s.scriptureRefs || [],
        })),
        studyGuide: (studyData as any).studyGuide || [],
        nestedStudyGuide: (studyData as any).nestedStudyGuide || [],
        discussionQuestions: studyData.discussionQuestions || [],
        conclusion: studyData.conclusion || '',
        foodForThought: (studyData as any).foodForThought ?? null,
        memoryVerse: {
          reference: (studyData as any).memoryVerse?.reference || (studyData as any).memoryVerseRef || '',
          text: (studyData as any).memoryVerse?.text || (studyData as any).memoryVerseText || '',
        },
        prayerPoints: studyData.prayerPoints || [],
        isCurrent: Boolean((studyData as any).isCurrent),
        isPublished: (studyData as any).isPublished ?? false,
        publicationStatus: (studyData as any).publicationStatus || 'draft',
      };
      mockBibleStudies.unshift(newStudy);
      return newStudy;
    }

    const res = await apiClient.post<any>(API_CONFIG.endpoints.bibleStudy.base, studyData);
    return normalizeBibleStudyItem(res.data?.data || res.data);
  },

  /**
   * Fetch authenticated original-PDF reference for a lesson:
   * GET /api/bible-study/:id/original-pdf
   */
  async getOriginalPdf(id: string): Promise<OriginalPdfInfo | null> {
    if (!id?.trim()) return null;
    if (APP_CONFIG.features.useMockServices) {
      const study = mockBibleStudies.find((s) => s.id === id);
      if (!study || !study.documentUrl) return null;
      return {
        url: study.documentUrl,
        originalFilename: `Lesson_${study.lessonNumber}.pdf`,
        mimeType: 'application/pdf',
        sizeBytes: 0,
        format: 'pdf',
        pageProvenance: study.sourcePageRange ?? null,
      };
    }

    try {
      const res = await apiClient.get<any>(API_CONFIG.endpoints.bibleStudy.originalPdf(id));
      const data = res.data?.data || res.data;
      if (!data?.url) return null;
      return {
        url: String(data.url),
        originalFilename: data.originalFilename ?? null,
        mimeType: String(data.mimeType || 'application/pdf'),
        sizeBytes: Number(data.sizeBytes) || 0,
        format: String(data.format || 'pdf'),
        pageProvenance: normalizePageProvenance(data.pageProvenance),
      };
    } catch (err: any) {
      if (err?.statusCode === 404 || err?.code === 'ORIGINAL_PDF_NOT_FOUND' || err?.code === 'STUDY_NOT_FOUND') {
        return null;
      }
      throw err;
    }
  },

  /**
   * Fetch section terminology aliases:
   * GET /api/bible-study/aliases
   */
  async getAliases(): Promise<SectionAliasItem[]> {
    if (APP_CONFIG.features.useMockServices) {
      return [...mockSectionAliases];
    }
    const res = await apiClient.get<any>(API_CONFIG.endpoints.bibleStudy.aliases);
    const raw = res.data?.data || res.data;
    if (Array.isArray(raw)) {
      return raw.map((item: any) => ({
        alias: item.alias || item.name || '',
        target: item.target || item.section || '',
      }));
    } else if (raw && typeof raw === 'object') {
      return Object.entries(raw).map(([alias, target]) => ({
        alias,
        target: String(target),
      }));
    }
    return [];
  },

  /**
   * Add a new section terminology alias:
   * POST /api/bible-study/aliases
   */
  async addAlias(alias: string, target: string): Promise<SectionAliasItem[]> {
    const trimmedAlias = alias.trim();
    const trimmedTarget = target.trim();
    if (!trimmedAlias || !trimmedTarget) {
      throw new Error('Alias and target section are required.');
    }

    if (APP_CONFIG.features.useMockServices) {
      const existing = mockSectionAliases.find((a) => a.alias.toLowerCase() === trimmedAlias.toLowerCase());
      if (existing) {
        existing.target = trimmedTarget;
      } else {
        mockSectionAliases.push({ alias: trimmedAlias, target: trimmedTarget });
      }
      return [...mockSectionAliases];
    }

    const res = await apiClient.post<any>(API_CONFIG.endpoints.bibleStudy.aliases, {
      alias: trimmedAlias,
      target: trimmedTarget,
    });
    return res.data?.data || res.data || [];
  },

  /**
   * Add a new Bible book alias:
   * POST /api/bible-study/book-aliases
   */
  async addBookAlias(alias: string, bookId: string): Promise<BookAliasItem[]> {
    const trimmedAlias = alias.trim();
    const trimmedBookId = bookId.trim().toLowerCase();
    if (!trimmedAlias || !trimmedBookId) {
      throw new Error('Book alias and bookId are required.');
    }

    if (APP_CONFIG.features.useMockServices) {
      const existing = mockBookAliases.find((a) => a.alias.toLowerCase() === trimmedAlias.toLowerCase());
      if (existing) {
        existing.bookId = trimmedBookId;
      } else {
        mockBookAliases.push({ alias: trimmedAlias, bookId: trimmedBookId });
      }
      return [...mockBookAliases];
    }

    const res = await apiClient.post<any>(API_CONFIG.endpoints.bibleStudy.bookAliases, {
      alias: trimmedAlias,
      bookId: trimmedBookId,
    });
    return res.data?.data || res.data || [];
  },

  /**
   * Fetch attached document / original PDF info for a given study ID.
   */
  async getStudyDocument(
    id: string
  ): Promise<{ documentUrl: string; documentType: 'pdf' | 'html' | 'external'; originalPdf?: OriginalPdfInfo } | null> {
    const pdf = await this.getOriginalPdf(id);
    if (!pdf) return null;
    return {
      documentUrl: pdf.url,
      documentType: 'pdf',
      originalPdf: pdf,
    };
  },

  /**
   * Convenient helper method to fetch document URL and type.
   */
  async getDocumentUrl(id: string): Promise<{ url: string; type: 'pdf' | 'html' | 'external' } | null> {
    const pdf = await this.getOriginalPdf(id);
    if (!pdf) return null;
    return { url: pdf.url, type: 'pdf' };
  },

  /**
   * Extracts and returns all structured Scripture references associated with a study.
   */
  async getStudyReferences(id: string): Promise<BibleReference[]> {
    const study = await this.getStudyById(id);
    if (!study) return [];

    const refs: BibleReference[] = [];

    if (study.keyScripture) {
      const parsed = parseBibleReference(study.keyScripture);
      if (parsed) refs.push(parsed);
    }

    if (study.textScriptures) {
      study.textScriptures.forEach((ts) => {
        const parsed = parseBibleReference(ts);
        if (parsed && !refs.some((r) => r.raw === parsed.raw)) {
          refs.push(parsed);
        }
      });
    }

    if (study.memoryVerse?.reference) {
      const parsed = parseBibleReference(study.memoryVerse.reference);
      if (parsed && !refs.some((r) => r.raw === parsed.raw)) {
        refs.push(parsed);
      }
    }

    if (study.sections) {
      study.sections.forEach((sec) => {
        sec.scriptureRefs?.forEach((sr) => {
          const parsed = parseBibleReference(sr);
          if (parsed && !refs.some((r) => r.raw === parsed.raw)) {
            refs.push(parsed);
          }
        });
      });
    }

    if (study.studyGuide) {
      study.studyGuide.forEach((sg) => {
        sg.scriptureRefs?.forEach((sr) => {
          const parsed = parseBibleReference(sr);
          if (parsed && !refs.some((r) => r.raw === parsed.raw)) {
            refs.push(parsed);
          }
        });
      });
    }

    return refs;
  },
};
