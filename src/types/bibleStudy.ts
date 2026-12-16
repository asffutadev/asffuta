/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BibleReference } from './bible';

export interface ApiSuccess<T> {
  success: true;
  data: T;
  message: string;
  meta?: { total?: number; page?: number; limit?: number };
}

export interface PageProvenance {
  startPage: number;
  endPage: number;
}

export interface FrontMatterSection {
  type: 'foreword' | 'preface';
  title: string;
  text: string;
  scriptureReferences?: ScriptureReference[];
  pageRange: PageProvenance;
  signatory: string | null;
  signatoryTitle: string | null;
}

export interface IntroductoryStudy {
  sectionType: 'introductory-study';
  title: string;
  theme: string | null;
  textReferences: string[];
  scriptureReferences?: ScriptureReference[];
  introduction: string | null;
  conclusion: string | null;
  memoryVerseRef: string | null;
  memoryVerseText: string | null;
  otherFields: Record<string, string>;
  pageRange: PageProvenance;
  rawText: string;
  warnings: string[];
}

export interface NestedListItem {
  marker: string | null;
  text: string;
  level: number;
  children: NestedListItem[];
}

export type ScriptureConfidenceStatus = 'high' | 'medium' | 'low' | 'unrecognised';

export interface ScriptureReference {
  raw: string;
  recognized: boolean;
  bookId: string | null;
  bookName: string | null;
  chapter: number;
  verseStart: number;
  verseEnd: number | null;
  confidenceStatus: ScriptureConfidenceStatus;
  confidence: number;
  translationLabel: string | null;
}

export interface ExtractedStudyContent {
  title: string | null;
  lessonNumber: number | null;
  studyHeading: string | null;
  topic: string | null;
  theme: string | null;
  subTheme: string | null;
  textRef: string | null;
  textScriptures: string[];
  memoryVerseRef: string | null;
  memoryVerseText: string | null;
  aim: string | null;
  aims: string[];
  introduction: string | null;
  studyGuide: string[];
  nestedStudyGuide: NestedListItem[];
  discussionQuestions: string[];
  conclusion: string | null;
  prayerPoints: string[];
  foodForThought: string | null;
  scriptureReferences: ScriptureReference[];
  textContent?: string | null;
}

export interface ExtractedStudy {
  id?: string;
  lessonNumberGuess: number | null;
  startPage: number;
  endPage: number;
  rawBlockText: string;
  extracted: ExtractedStudyContent;
}

export interface OutlineArchiveReference {
  provider: 'cloudinary';
  publicId: string;
  secureUrl: string;
  resourceType: 'raw';
  format: string;
  sizeBytes: number;
  sha256: string;
  originalFilename: string;
}

export type DocumentSectionOrderItem =
  | { sectionType: 'foreword'; id: 'foreword' }
  | { sectionType: 'preface'; id: 'preface' }
  | { sectionType: 'introductory-study'; id: 'introductory-study' }
  | { sectionType: 'study'; id: string };

export interface DocumentPreviewDocument {
  title: string | null;
  documentType: 'Bible Study Manual';
  academicSession: string | null;
  originalFilename: string;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
  pageCount: number;
  foreword: FrontMatterSection | null;
  preface: FrontMatterSection | null;
  contents: string | null;
  introductoryStudy: IntroductoryStudy | null;
  mainThemes: string[];
  subThemes: string[];
  signatories: Array<{ name: string; title: string | null }>;
  extractionStatus: 'pending-review';
  warnings: string[];
}

export interface DocumentPreviewPersistence {
  previewOnly: true;
  uploadToNeon: false;
  importRecordSaved: true;
  cloudinarySave: boolean;
}

export interface DocumentPreviewResponse {
  document: DocumentPreviewDocument;
  pagesProcessed: number;
  pages: Array<{ pageNumber: number; empty: boolean }>;
  studiesFound: number;
  studies: ExtractedStudy[];
  sectionOrder: DocumentSectionOrderItem[];
  persistence: DocumentPreviewPersistence;
  importId: string;
  outlineArchive?: OutlineArchiveReference;
  rawText?: string;
}

export type BibleStudyImportStatus =
  | 'processing'
  | 'pending_review'
  | 'accepted'
  | 'rejected'
  | 'expired';

export interface BibleStudyImport {
  id: string;
  originalFilename: string;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
  pageCount: number;
  extractedPayload: Omit<DocumentPreviewResponse, 'importId'>;
  reviewedPayload: Record<string, unknown> | null;
  archiveProvider: string | null;
  archivePublicId: string | null;
  archiveUrl: string | null;
  archiveFormat: string | null;
  archiveBytes: number | null;
  status: BibleStudyImportStatus;
  createdBy: string;
  reviewedBy: string | null;
  reviewedAt: string | null;
  acceptedSeriesId: string | null;
  rejectionReason: string | null;
  expiresAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ImportListQuery {
  status?: BibleStudyImportStatus;
  page?: number;
  limit?: number;
}

export interface UpdateImportRequest {
  reviewedPayload: Record<string, unknown>;
}

export interface RejectImportRequest {
  reason: string;
}

export interface AcceptImportLessonInput {
  lessonNumber: number;
  title?: string;
  topic: string;
  theme: string;
  textRef: string;
  textContent?: string;
  memoryVerseRef: string;
  memoryVerseText: string;
  aim: string;
  aims?: string[];
  introduction: string;
  studyGuide?: string[];
  nestedStudyGuide?: NestedListItem[];
  discussionQuestions?: string[];
  scriptureReferences?: ScriptureReference[];
  conclusion: string;
  prayerPoints?: string[];
  studyHeading?: string | null;
  foodForThought?: string | null;
  sourcePageRange?: PageProvenance | null;
}

export interface AcceptImportRequest {
  title: string;
  theme?: string;
  startDate: string;
  academicSessionId?: string;
  lessons: AcceptImportLessonInput[];
}

export type BibleStudySeriesStatus = 'Draft' | 'Active' | 'Completed' | 'Archived';

export interface BibleStudySeries {
  id: string;
  title: string;
  theme: string | null;
  startDate: string;
  status: BibleStudySeriesStatus;
  academicSessionId: string | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateBibleStudySeriesRequest {
  title?: string;
  theme?: string | null;
  academicSessionId?: string | null;
}

export type BibleStudyPublicationStatus = 'draft' | 'published' | 'archived';

export interface BibleStudyLesson {
  id: string;
  lessonNumber: number;
  title: string;
  studyHeading: string | null;
  topic: string;
  theme: string;
  studyDate: string;
  scheduledDate: string | null;
  textRef: string;
  textContent: string | null;
  scriptureReferences: ScriptureReference[];
  memoryVerseRef: string;
  memoryVerseText: string;
  aim: string;
  aims: string[];
  introduction: string;
  studyGuide: string[];
  discussionQuestions: string[];
  nestedStudyGuide: NestedListItem[];
  conclusion: string;
  prayerPoints: string[];
  foodForThought: string | null;
  sourcePageRange: PageProvenance | null;
  outlineAssetId: string | null;
  publicationStatus: BibleStudyPublicationStatus;
  seriesId: string | null;
  createdBy: string | null;
  publishedBy: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateBibleStudyLessonRequest {
  lessonNumber: number;
  title: string;
  studyHeading?: string | null;
  topic: string;
  theme: string;
  studyDate: string;
  textRef: string;
  scriptureReferences?: ScriptureReference[];
  textContent?: string;
  memoryVerseRef: string;
  memoryVerseText: string;
  aim: string;
  aims?: string[];
  introduction: string;
  studyGuide?: string[];
  discussionQuestions?: string[];
  nestedStudyGuide?: NestedListItem[];
  conclusion: string;
  prayerPoints?: string[];
  foodForThought?: string | null;
  outlineAssetId?: string | null;
  sourcePageRange?: PageProvenance | null;
}

export type UpdateBibleStudyLessonRequest = Partial<CreateBibleStudyLessonRequest> & {
  scheduledDate?: string;
  subTheme?: string;
  keyScripture?: string | null;
};

export interface AcceptImportResponseData {
  acceptedSeriesId: string;
  duplicate: boolean;
  series?: BibleStudySeries;
  lessons?: BibleStudyLesson[];
}

export interface OriginalPdfInfo {
  url: string;
  originalFilename: string | null;
  mimeType: string;
  sizeBytes: number;
  format: string;
  pageProvenance: PageProvenance | null;
}

export interface BiblePopupRequest {
  bookId: string;
  chapter: number;
  verseStart: number;
  verseEnd: number | null;
  translationId: string;
}

// ============================================================================
// UI / Application View Models & Legacy-Compatible Interfaces
// ============================================================================

export interface StudyQuestionItem {
  id: string;
  number: number;
  question: string;
  scriptureRefs?: string[];
  structuredRefs?: BibleReference[];
}

export interface BibleStudySection {
  id: string;
  title: string;
  paragraphs: string[];
  scriptureRefs?: string[];
  structuredRefs?: BibleReference[];
  questions?: string[];
}

export interface BibleStudyMemoryVerse {
  reference: string;
  text: string;
  structuredRef?: BibleReference;
}

export interface BibleStudyItem {
  id: string;
  lessonNumber: number;
  title: string;
  studyHeading?: string | null;
  topic?: string;
  theme?: string;
  annualTheme?: string;
  subTheme?: string;
  date: string;
  scheduledDate?: string | null;
  studyDate?: string | null;
  keyScripture: string;
  textRef?: string;
  textScriptures?: string[];
  textContent?: string | null;
  references?: BibleReference[];
  scriptureReferences?: ScriptureReference[];
  summary: string;
  aims?: string[];
  aim?: string;
  introduction: string;
  sections?: BibleStudySection[];
  studyGuide?: StudyQuestionItem[];
  nestedStudyGuide?: NestedListItem[];
  discussionQuestions: string[];
  conclusion?: string;
  foodForThought?: string | null;
  memoryVerse: BibleStudyMemoryVerse;
  prayerPoints: string[];
  author?: string;
  teacher?: string;
  documentUrl?: string;
  documentType?: 'pdf' | 'html' | 'external';
  sourcePageRange?: PageProvenance | null;
  outlineAssetId?: string | null;
  metadata?: Record<string, any>;
  isCurrent: boolean;
  isPublished: boolean;
  publicationStatus?: BibleStudyPublicationStatus;
  seriesId?: string | null;
  seriesTitle?: string | null;
  academicSessionId?: string | null;
  publishedBy?: string | null;
  publishedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export type BibleStudySeriesLessonPayload = AcceptImportLessonInput & {
  memoryVerse?: {
    text: string;
    reference: string;
  };
  memoryVerseRef?: string;
  memoryVerseText?: string;
};

export interface CreateBibleStudySeriesPayload {
  title: string;
  theme?: string;
  startDate: string; // YYYY-MM-DD (must be a Tuesday)
  academicSessionId?: string;
  lessons: AcceptImportLessonInput[];
}

export interface BibleStudySeriesLessonResponse {
  id: string;
  lessonNumber: number;
  title: string;
  topic?: string;
  scheduledDate: string;
  publicationStatus: BibleStudyPublicationStatus;
}

export interface BibleStudySeriesResponseData {
  series: BibleStudySeries;
  theme?: string;
  lessons: BibleStudyLesson[];
}

export interface BibleStudySeriesDetail {
  id: string;
  title: string;
  theme?: string | null;
  startDate: string;
  status: BibleStudySeriesStatus | string;
  academicSessionId?: string | null;
  createdBy?: string | null;
  createdAt?: string;
  updatedAt?: string;
  lessons: BibleStudyLesson[];
}

export interface DetectedScriptureReference {
  raw: string;
  recognized: boolean;
  bookId: string | null;
  bookName?: string | null;
  book?: string;
  chapter?: number;
  verseStart?: number;
  verseEnd?: number | null;
  confidenceStatus?: ScriptureConfidenceStatus;
  confidence?: number;
  translationLabel?: string | null;
  translationId?: string;
}

export interface ExtractedStudyFields {
  theme?: string | null;
  subTheme?: string | null;
  title?: string | null;
  studyHeading?: string | null;
  topic?: string | null;
  lessonNumber?: number | string | null;
  date?: string;
  keyScripture?: string | null;
  textRef?: string | null;
  textScriptures?: string[];
  textContent?: string | null;
  memoryVerseRef?: string | null;
  memoryVerseText?: string | null;
  memoryVerse?: {
    reference?: string;
    text?: string;
  };
  aims?: string[];
  aim?: string | null;
  introduction?: string | null;
  sections?: Array<{
    title: string;
    paragraphs: string[];
    scriptureRefs?: string[];
  }>;
  studyGuide?: Array<string | {
    number?: number;
    question?: string;
    heading?: string;
    scriptureRefs?: string[];
    paragraphs?: string[];
  }>;
  nestedStudyGuide?: NestedListItem[];
  discussionQuestions?: string[];
  conclusion?: string | null;
  prayerPoints?: string[];
  foodForThought?: string | null;
  scriptureReferences?: ScriptureReference[];
  [key: string]: any;
}

export interface DetectedStudyItem {
  id?: string;
  lessonNumberGuess?: number | null;
  startPage?: number;
  endPage?: number;
  extracted: ExtractedStudyFields;
  rawBlockText?: string;
  scriptureReferences: DetectedScriptureReference[];
}

export type UploadOutlineResponse = DocumentPreviewResponse;

export interface SectionAliasItem {
  alias: string;
  target: string;
}

export interface BookAliasItem {
  alias: string;
  bookId: string;
}
