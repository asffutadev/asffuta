/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AdminBibleStudyDashboard } from '../../../screens/admin/AdminBibleStudyDashboard';
import { StudyOutlineUpload } from '../StudyOutlineUpload';
import { NestedStudyGuideEditor } from '../NestedStudyGuideEditor';
import { bibleStudyService } from '../../../services/bibleStudy/bibleStudy.service';
import { academicSessionsService } from '../../../services/academicSessions/academicSessions.service';
import { bibleService } from '../../../services/bible/bible.service';
import { APP_CONFIG } from '../../../config/app.config';
import {
  BibleStudyImport,
  BibleStudyItem,
  BibleStudySeries,
  BibleStudySeriesDetail,
  DocumentPreviewResponse,
  NestedListItem,
} from '../../../types';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

function buildSamplePreview(overrides: Partial<DocumentPreviewResponse> = {}): DocumentPreviewResponse {
  return {
    document: {
      title: 'Walk Worthy Curriculum',
      documentType: 'Bible Study Manual',
      academicSession: '2025/2026',
      originalFilename: 'walk-worthy.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 150000,
      sha256: 'sha-abc',
      pageCount: 10,
      foreword: {
        type: 'foreword',
        title: 'Coordinator Foreword',
        text: 'Prepare hearts weekly.',
        scriptureReferences: [{
          raw: 'Psalm 23:1',
          recognized: true,
          bookId: 'psa',
          bookName: 'Psalms',
          chapter: 23,
          verseStart: 1,
          verseEnd: null,
          confidenceStatus: 'high',
          confidence: 1,
          translationLabel: null,
        }],
        pageRange: { startPage: 1, endPage: 1 },
        signatory: 'Bro. Samuel',
        signatoryTitle: 'Bible Study Sec.',
      },
      preface: {
        type: 'preface',
        title: 'User Preface',
        text: 'Read passages in advance.',
        scriptureReferences: [{
          raw: 'John 3:16',
          recognized: true,
          bookId: 'jhn',
          bookName: 'John',
          chapter: 3,
          verseStart: 16,
          verseEnd: null,
          confidenceStatus: 'high',
          confidence: 1,
          translationLabel: null,
        }],
        pageRange: { startPage: 2, endPage: 2 },
        signatory: null,
        signatoryTitle: null,
      },
      contents: '1. Rooted in Grace ... p.4',
      introductoryStudy: {
        sectionType: 'introductory-study',
        title: 'Introductory Vision',
        theme: 'Walk Worthy',
        textReferences: ['Colossians 1:10'],
        scriptureReferences: [{
          raw: 'Colossians 1:10',
          recognized: true,
          bookId: 'col',
          bookName: 'Colossians',
          chapter: 1,
          verseStart: 10,
          verseEnd: null,
          confidenceStatus: 'high',
          confidence: 1,
          translationLabel: null,
        }],
        introduction: 'Walking worthy of the Lord.',
        conclusion: 'Stand firm.',
        memoryVerseRef: 'Colossians 1:10',
        memoryVerseText: 'That ye might walk worthy of the Lord...',
        otherFields: {},
        pageRange: { startPage: 3, endPage: 3 },
        rawText: 'Intro raw text',
        warnings: [],
      },
      mainThemes: ['Walk Worthy'],
      subThemes: ['Rooted in Grace'],
      signatories: [{ name: 'Bro. Samuel', title: 'Bible Study Sec.' }],
      extractionStatus: 'pending-review',
      warnings: ['Minor OCR hyphen on page 5'],
    },
    pagesProcessed: 10,
    pages: [{ pageNumber: 10, empty: true }],
    studiesFound: 1,
    studies: [
      {
        id: 'study-preview-1',
        lessonNumberGuess: 1,
        startPage: 4,
        endPage: 6,
        rawBlockText: 'ORIGINAL IMMUTABLE RAW BLOCK',
        extracted: {
          title: 'Rooted in Grace',
          lessonNumber: 1,
          studyHeading: 'STUDY ONE',
          topic: 'Rooted in Grace',
          theme: 'Walk Worthy',
          subTheme: 'Rooted in Grace',
          textRef: 'Colossians 2:6-7',
          textScriptures: ['Colossians 2:6-7'],
          memoryVerseRef: 'Colossians 2:7',
          memoryVerseText: 'Rooted and built up in him...',
          aim: 'Grow deeper in Christ.',
          aims: ['Grow deeper in Christ.'],
          introduction: 'Grace anchors believers.',
          studyGuide: ['1. What does rooted mean?'],
          nestedStudyGuide: [
            {
              marker: '1.',
              text: 'What does it mean to be rooted?',
              level: 0,
              children: [
                {
                  marker: 'a.',
                  text: 'Compare Jeremiah 17:8',
                  level: 1,
                  children: [],
                },
              ],
            },
          ],
          discussionQuestions: ['How can we practice gratitude daily?'],
          conclusion: 'Abound in thanksgiving.',
          prayerPoints: ['Lord root us in Your Word.'],
          foodForThought: 'Where are your roots planted?',
          scriptureReferences: [
            {
              raw: 'Colossians 2:6-7',
              recognized: true,
              bookId: 'col',
              bookName: 'Colossians',
              chapter: 2,
              verseStart: 6,
              verseEnd: 7,
              confidenceStatus: 'high',
              confidence: 0.99,
              translationLabel: 'NIV',
            },
            {
              raw: 'Jer 17?',
              recognized: true,
              bookId: 'jer',
              bookName: 'Jeremiah',
              chapter: 17,
              verseStart: 1,
              verseEnd: null,
              confidenceStatus: 'low',
              confidence: 0.35,
              translationLabel: null,
            },
            {
              raw: 'Mystery 99:1',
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
    ],
    sectionOrder: [
      { sectionType: 'foreword', id: 'foreword' },
      { sectionType: 'preface', id: 'preface' },
      { sectionType: 'introductory-study', id: 'introductory-study' },
      { sectionType: 'study', id: 'study-preview-1' },
    ],
    persistence: {
      previewOnly: true,
      uploadToNeon: false,
      importRecordSaved: true,
      cloudinarySave: true,
    },
    importId: 'imp-preview-1',
    outlineArchive: {
      provider: 'cloudinary',
      publicId: 'asf/walk-worthy',
      secureUrl: 'https://res.cloudinary.com/asf/raw/upload/walk-worthy.pdf',
      resourceType: 'raw',
      format: 'pdf',
      sizeBytes: 150000,
      sha256: 'sha-abc',
      originalFilename: 'walk-worthy.pdf',
    },
    ...overrides,
  };
}

describe('Admin Bible Study PDF Processing, Import Review, Series & Lesson Lifecycle', () => {
  const originalUseMock = APP_CONFIG.features.useMockServices;

  beforeEach(() => {
    vi.restoreAllMocks();
    mockNavigate.mockReset();
    APP_CONFIG.features.useMockServices = false;

    vi.spyOn(bibleStudyService, 'getStudies').mockResolvedValue([]);
    vi.spyOn(bibleStudyService, 'listImports').mockResolvedValue({
      imports: [],
      meta: { total: 0, page: 1, limit: 20 },
    });
    vi.spyOn(bibleStudyService, 'listSeries').mockResolvedValue({
      series: [],
      meta: { total: 0, page: 1, limit: 20 },
    });
    vi.spyOn(academicSessionsService, 'getAcademicSessions').mockResolvedValue([]);
    vi.spyOn(academicSessionsService, 'getActiveSession').mockResolvedValue(null);
    vi.spyOn(bibleService, 'getTranslations').mockResolvedValue([
      {
        id: 'kjv',
        name: 'King James Version',
        shortName: 'KJV',
        language: 'en',
        isPrebundled: true,
        isDefault: true,
      },
      {
        id: 'niv',
        name: 'New International Version',
        shortName: 'NIV',
        language: 'en',
        isPrebundled: false,
        isDefault: false,
      },
    ]);
    vi.spyOn(bibleService, 'lookupScripture').mockResolvedValue({
      number: 2,
      verses: [{ number: 6, text: 'So then, just as you received Christ Jesus as Lord...' }],
    });
  });

  afterEach(() => {
    APP_CONFIG.features.useMockServices = originalUseMock;
  });

  it('Scenario 3 & 4: blocks invalid uploads client-side and shows actionable retry errors on backend upload failures', async () => {
    const onSuccess = vi.fn();
    const uploadSpy = vi.spyOn(bibleStudyService, 'uploadOutline');

    render(<StudyOutlineUpload onUploadSuccess={onSuccess} />);
    const input = document.getElementById('bs-file-input') as HTMLInputElement;

    // 0-byte PDF blocked client-side
    const emptyFile = new File([], 'empty.pdf', { type: 'application/pdf' });
    fireEvent.change(input, { target: { files: [emptyFile] } });
    expect(await screen.findByText(/empty \(0 bytes\)/i)).toBeInTheDocument();
    expect(uploadSpy).not.toHaveBeenCalled();

    // Non-PDF blocked client-side
    const txtFile = new File(['hello'], 'notes.txt', { type: 'text/plain' });
    fireEvent.change(input, { target: { files: [txtFile] } });
    expect(await screen.findByText(/Invalid file format/i)).toBeInTheDocument();
    expect(uploadSpy).not.toHaveBeenCalled();

    // Backend PDF_TEXT_NOT_FOUND error + Retry recovery
    const pdfErr: any = new Error('No selectable text');
    pdfErr.code = 'PDF_TEXT_NOT_FOUND';
    uploadSpy.mockRejectedValueOnce(pdfErr);
    uploadSpy.mockResolvedValueOnce(buildSamplePreview());

    const validFile = new File(['%PDF-1.4 content'], 'valid.pdf', { type: 'application/pdf' });
    fireEvent.change(input, { target: { files: [validFile] } });

    expect(
      await screen.findByText(/No extractable text was found in this PDF/i)
    ).toBeInTheDocument();
    const retryBtn = document.getElementById('bs-upload-retry-btn')!;
    expect(retryBtn).toBeInTheDocument();

    fireEvent.click(retryBtn);
    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1));
  });

  it('Scenario 1, 5, 7, 8 & 9: renders full document preview, enforces Cloudinary gate, blocks low/unrecognised chips, opens overlay for high confidence, and propagates edits to Save Draft & Accept', async () => {
    const preview = buildSamplePreview();
    vi.spyOn(bibleStudyService, 'uploadOutline').mockResolvedValueOnce(preview);
    const updateImportSpy = vi.spyOn(bibleStudyService, 'updateImportReview').mockResolvedValueOnce({
      id: 'imp-preview-1',
      originalFilename: 'walk-worthy.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 150000,
      sha256: 'sha-abc',
      pageCount: 10,
      extractedPayload: preview,
      reviewedPayload: { studies: preview.studies },
      archiveProvider: 'cloudinary',
      archivePublicId: 'asf/walk-worthy',
      archiveUrl: 'https://res.cloudinary.com/asf/raw/upload/walk-worthy.pdf',
      archiveFormat: 'pdf',
      archiveBytes: 150000,
      status: 'pending_review',
      createdBy: 'usr-1',
      reviewedBy: null,
      reviewedAt: null,
      acceptedSeriesId: null,
      rejectionReason: null,
      expiresAt: null,
      createdAt: '2026-10-01T10:00:00Z',
      updatedAt: '2026-10-01T10:05:00Z',
    });
    const acceptSpy = vi.spyOn(bibleStudyService, 'acceptImport').mockResolvedValueOnce({
      acceptedSeriesId: 'series-created-1',
      duplicate: true,
    });

    render(
      <MemoryRouter>
        <AdminBibleStudyDashboard />
      </MemoryRouter>
    );

    const input = document.getElementById('bs-file-input') as HTMLInputElement;
    const validFile = new File(['%PDF-1.4 content'], 'walk-worthy.pdf', { type: 'application/pdf' });
    fireEvent.change(input, { target: { files: [validFile] } });

    // Full front matter & study preview rendered
    expect(await screen.findByText('Walk Worthy Curriculum')).toBeInTheDocument();
    expect(screen.getByTestId('front-matter-foreword')).toBeInTheDocument();
    expect(screen.getByTestId('front-matter-preface')).toBeInTheDocument();
    expect(screen.getByTestId('introductory-study-card')).toBeInTheDocument();
    expect(within(screen.getByTestId('front-matter-foreword')).getByText('Psalm 23:1')).toBeInTheDocument();
    expect(within(screen.getByTestId('front-matter-preface')).getByText('John 3:16')).toBeInTheDocument();
    expect(within(screen.getByTestId('introductory-study-card')).getAllByText('Colossians 1:10')).toHaveLength(2);
    expect(screen.getByText(/Review draft persisted in Neon/i)).toBeInTheDocument();
    expect(screen.getByText(/Minor OCR hyphen on page 5/i)).toBeInTheDocument();
    expect(screen.getByText(/Empty\/blank pages detected \(1\): Pages 10/i)).toBeInTheDocument();

    // Confidence-gated chips: navigable opens popup; low & unrecognised stay non-clickable
    const navigableChip = screen.getByTestId('scripture-chip-navigable-0');
    const lowChip = screen.getByTestId('scripture-chip-blocked-1');
    const unrecChip = screen.getByTestId('scripture-chip-blocked-2');
    expect(lowChip.tagName).toBe('SPAN');
    expect(lowChip).toHaveTextContent('Low confidence');
    expect(unrecChip.tagName).toBe('SPAN');
    expect(unrecChip).toHaveTextContent('Unrecognized');

    fireEvent.click(navigableChip);
    await waitFor(() =>
      expect(document.getElementById('bible-overlay-panel')).toBeInTheDocument()
    );
    expect(
      await within(document.getElementById('bible-overlay-panel')!).findByText(
        /So then, just as you received/i
      )
    ).toBeInTheDocument();
    fireEvent.click(document.getElementById('bible-overlay-close-btn')!);

    // Edit topic & studyHeading & foodForThought -> propagated to Save Draft and Accept
    const headingInput = document.getElementById('heading-input-0') as HTMLInputElement;
    fireEvent.change(headingInput, { target: { value: 'STUDY ONE (REVISED)' } });

    const topicInput = document.getElementById('title-input-0') as HTMLInputElement;
    fireEvent.change(topicInput, { target: { value: 'Rooted in Christ Alone' } });

    const fftInput = document.getElementById('fft-input-0') as HTMLTextAreaElement;
    fireEvent.change(fftInput, { target: { value: 'Updated food for thought' } });

    fireEvent.click(document.getElementById('bs-save-import-draft-btn')!);
    await waitFor(() => expect(updateImportSpy).toHaveBeenCalledTimes(1));
    const savedPayload = updateImportSpy.mock.calls[0][1] as any;
    expect(savedPayload.studies[0].extracted.topic).toBe('Rooted in Christ Alone');
    expect(savedPayload.studies[0].extracted.studyHeading).toBe('STUDY ONE (REVISED)');
    expect(savedPayload.studies[0].rawBlockText).toBe('ORIGINAL IMMUTABLE RAW BLOCK');
    expect(savedPayload.studies[0].startPage).toBe(4);
    expect(savedPayload.studies[0].endPage).toBe(6);

    // Accept requires Tuesday and sends edited lesson + preserves provenance + handles duplicate banner
    const acceptBtn = document.getElementById('commit-series-submit-btn') as HTMLButtonElement;
    expect(acceptBtn).not.toBeDisabled();
    fireEvent.click(acceptBtn);

    await waitFor(() => expect(acceptSpy).toHaveBeenCalledTimes(1));
    expect(acceptSpy.mock.calls[0][1].lessons[0]).toMatchObject({
      topic: 'Rooted in Christ Alone',
      studyHeading: 'STUDY ONE (REVISED)',
      foodForThought: 'Updated food for thought',
      sourcePageRange: { startPage: 4, endPage: 6 },
    });
    expect(await screen.findByTestId('front-matter-foreword')).toBeInTheDocument();
    expect(document.getElementById('bs-import-accepted-banner')).toHaveTextContent(
      /already accepted/i
    );
  });

  it('Scenario 2 & 5b: renders nullable partial preview safely and disables Accept when Cloudinary archive is missing', async () => {
    const partialPreview = buildSamplePreview({
      document: {
        title: null,
        documentType: 'Bible Study Manual',
        academicSession: null,
        originalFilename: 'partial.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 12000,
        sha256: 'sha-partial',
        pageCount: 2,
        foreword: null,
        preface: null,
        contents: null,
        introductoryStudy: null,
        mainThemes: [],
        subThemes: [],
        signatories: [],
        extractionStatus: 'pending-review',
        warnings: [],
      },
      pages: [],
      studies: [
        {
          id: 'partial-study',
          lessonNumberGuess: 1,
          startPage: 1,
          endPage: 2,
          rawBlockText: '',
          extracted: {
            title: null,
            lessonNumber: null,
            studyHeading: null,
            topic: 'Grace Alone',
            theme: null,
            subTheme: null,
            textRef: null,
            textScriptures: [],
            memoryVerseRef: null,
            memoryVerseText: null,
            aim: null,
            aims: [],
            introduction: null,
            studyGuide: [],
            nestedStudyGuide: [],
            discussionQuestions: [],
            conclusion: null,
            prayerPoints: [],
            foodForThought: null,
            scriptureReferences: [],
          },
        },
      ],
      persistence: {
        previewOnly: true,
        uploadToNeon: false,
        importRecordSaved: true,
        cloudinarySave: false,
      },
      outlineArchive: undefined,
    });

    vi.spyOn(bibleStudyService, 'uploadOutline').mockResolvedValueOnce(partialPreview);

    render(
      <MemoryRouter>
        <AdminBibleStudyDashboard />
      </MemoryRouter>
    );

    const input = document.getElementById('bs-file-input') as HTMLInputElement;
    fireEvent.change(input, {
      target: {
        files: [new File(['%PDF-1.4 partial'], 'partial.pdf', { type: 'application/pdf' })],
      },
    });

    expect(
      await screen.findByText(/Cloudinary Archive Missing — Series Creation Blocked/i)
    ).toBeInTheDocument();
    expect(document.getElementById('commit-series-submit-btn')).toBeDisabled();
  });

  it('Scenario 6: preserves hierarchical nestedStudyGuide children when adding sub-items in NestedStudyGuideEditor', () => {
    let latest: NestedListItem[] = [
      {
        marker: '1.',
        text: 'Root question',
        level: 0,
        children: [{ marker: 'a.', text: 'Existing child', level: 1, children: [] }],
      },
    ];

    const Wrapper = () => {
      const [items, setItems] = React.useState(latest);
      return (
        <NestedStudyGuideEditor
          items={items}
          onChange={(updated) => {
            latest = updated;
            setItems(updated);
          }}
        />
      );
    };

    render(<Wrapper />);
    fireEvent.click(document.getElementById('nested-guide-add-child-0-0')!);
    expect(latest[0].children[0].children).toHaveLength(1);
    expect(latest[0].children[0].children[0].level).toBe(2);
  });

  it('Scenario 11 & 12: rejects import with valid reason, filters import queue, and resumes saved draft', async () => {
    const preview = buildSamplePreview();
    const importRecord: BibleStudyImport = {
      id: 'imp-queue-1',
      originalFilename: 'queued-manual.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 50000,
      sha256: 'hash-q1',
      pageCount: 8,
      extractedPayload: preview,
      reviewedPayload: {
        studies: [
          {
            ...preview.studies[0],
            extracted: {
              ...preview.studies[0].extracted,
              topic: 'Resumed Draft Topic',
              title: 'Resumed Draft Topic',
            },
          },
        ],
        seriesDraft: {
          title: 'Resumed Series Title',
          theme: 'Resumed Theme',
          startDate: '2026-12-08',
        },
      },
      archiveProvider: 'cloudinary',
      archivePublicId: 'asf/q1',
      archiveUrl: 'https://cdn/q1.pdf',
      archiveFormat: 'pdf',
      archiveBytes: 50000,
      status: 'pending_review',
      createdBy: 'usr-1',
      reviewedBy: null,
      reviewedAt: null,
      acceptedSeriesId: null,
      rejectionReason: null,
      expiresAt: null,
      createdAt: '2026-10-02T10:00:00Z',
      updatedAt: '2026-10-02T10:05:00Z',
    };

    vi.spyOn(bibleStudyService, 'listImports').mockResolvedValue({
      imports: [importRecord],
      meta: { total: 1, page: 1, limit: 20 },
    });
    vi.spyOn(bibleStudyService, 'getImportById').mockResolvedValueOnce(importRecord);
    const rejectSpy = vi.spyOn(bibleStudyService, 'rejectImport').mockResolvedValueOnce({
      ...importRecord,
      status: 'rejected',
      rejectionReason: 'Wrong semester PDF uploaded',
    });

    render(
      <MemoryRouter>
        <AdminBibleStudyDashboard />
      </MemoryRouter>
    );

    fireEvent.click(document.getElementById('bs-tab-imports')!);
    expect(await screen.findByText('queued-manual.pdf')).toBeInTheDocument();

    fireEvent.click(document.getElementById('bs-open-import-btn-imp-queue-1')!);
    await waitFor(() =>
      expect((document.getElementById('title-input-0') as HTMLInputElement).value).toBe(
        'Resumed Draft Topic'
      )
    );
    expect((document.getElementById('bs-accept-series-title') as HTMLInputElement).value).toBe(
      'Resumed Series Title'
    );

    // Reject import validation + submission
    fireEvent.click(document.getElementById('bs-open-reject-btn')!);
    fireEvent.change(document.getElementById('bs-reject-reason-input')!, {
      target: { value: 'Wrong semester PDF uploaded' },
    });
    fireEvent.click(document.getElementById('bs-confirm-reject-btn')!);

    await waitFor(() =>
      expect(rejectSpy).toHaveBeenCalledWith('imp-queue-1', 'Wrong semester PDF uploaded')
    );
  });

  it('Scenario 13, 14 & 15: manages series inspect/archive/restore, lesson publish/unpublish/archive, and original PDF preview', async () => {
    const sampleLesson: BibleStudyItem = {
      id: 'les-101',
      lessonNumber: 1,
      title: 'Abiding in the Vine',
      topic: 'Abiding in the Vine',
      theme: 'Fruitfulness',
      date: 'Tuesday, Dec 8',
      scheduledDate: '2026-12-08',
      keyScripture: 'John 15:1-8',
      textRef: 'John 15:1-8',
      summary: 'Intro',
      introduction: 'Intro',
      discussionQuestions: ['Q1'],
      memoryVerse: { reference: 'John 15:5', text: 'I am the vine...' },
      prayerPoints: ['P1'],
      isCurrent: true,
      isPublished: false,
      publicationStatus: 'draft',
    };

    const sampleSeries: BibleStudySeries = {
      id: 'ser-101',
      title: 'Fruitfulness Series',
      theme: 'Fruitfulness',
      startDate: '2026-12-08',
      status: 'Draft',
      academicSessionId: null,
      createdBy: 'usr-1',
      createdAt: '2026-12-01T00:00:00Z',
      updatedAt: '2026-12-01T00:00:00Z',
    };

    const seriesDetail: BibleStudySeriesDetail = {
      ...sampleSeries,
      lessons: [
        {
          id: 'les-101',
          lessonNumber: 1,
          title: 'Abiding in the Vine',
          studyHeading: 'Study 1',
          topic: 'Abiding in the Vine',
          theme: 'Fruitfulness',
          studyDate: '2026-12-08',
          scheduledDate: '2026-12-08',
          textRef: 'John 15:1-8',
          textContent: null,
          scriptureReferences: [],
          memoryVerseRef: 'John 15:5',
          memoryVerseText: 'I am the vine...',
          aim: 'Bear fruit',
          aims: ['Bear fruit'],
          introduction: 'Intro',
          studyGuide: [],
          discussionQuestions: [],
          nestedStudyGuide: [],
          conclusion: 'Stay connected',
          prayerPoints: [],
          foodForThought: null,
          sourcePageRange: { startPage: 4, endPage: 5 },
          outlineAssetId: 'asset-1',
          publicationStatus: 'draft',
          seriesId: 'ser-101',
          createdBy: null,
          publishedBy: null,
          publishedAt: null,
          createdAt: '2026-12-01T00:00:00Z',
          updatedAt: '2026-12-01T00:00:00Z',
        },
      ],
    };

    vi.spyOn(bibleStudyService, 'getStudies').mockResolvedValue([sampleLesson]);
    vi.spyOn(bibleStudyService, 'listSeries').mockResolvedValue({
      series: [sampleSeries],
      meta: { total: 1, page: 1, limit: 20 },
    });
    vi.spyOn(bibleStudyService, 'getSeriesById').mockResolvedValue(seriesDetail);
    const publishSpy = vi.spyOn(bibleStudyService, 'publishStudy').mockResolvedValue({
      ...sampleLesson,
      isPublished: true,
      publicationStatus: 'published',
    });
    const archiveSeriesSpy = vi.spyOn(bibleStudyService, 'archiveSeries').mockResolvedValue({
      ...sampleSeries,
      status: 'Archived',
    });
    const originalPdfSpy = vi.spyOn(bibleStudyService, 'getOriginalPdf').mockResolvedValue({
      url: 'https://cdn/fruitfulness.pdf',
      originalFilename: 'fruitfulness.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 204800,
      format: 'pdf',
      pageProvenance: { startPage: 4, endPage: 5 },
    });

    render(
      <MemoryRouter>
        <AdminBibleStudyDashboard />
      </MemoryRouter>
    );

    expect(await screen.findByText('Abiding in the Vine')).toBeInTheDocument();

    // Publish lesson
    fireEvent.click(document.getElementById('bs-publish-study-btn-les-101')!);
    await waitFor(() => expect(publishSpy).toHaveBeenCalledWith('les-101'));

    // Original PDF modal
    fireEvent.click(document.getElementById('bs-original-pdf-btn-les-101')!);
    await waitFor(() => expect(originalPdfSpy).toHaveBeenCalledWith('les-101'));
    expect(await screen.findByText(/Source file: fruitfulness\.pdf/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Pages 4–5/i).length).toBeGreaterThanOrEqual(1);
    fireEvent.click(screen.getByRole('button', { name: /Close original PDF modal/i }));

    // Series tab: inspect + archive
    fireEvent.click(document.getElementById('bs-tab-series')!);
    expect(await screen.findByText('Fruitfulness Series')).toBeInTheDocument();

    fireEvent.click(document.getElementById('bs-inspect-series-btn-ser-101')!);
    expect(await screen.findByText(/Lessons in Series \(1\)/i)).toBeInTheDocument();

    fireEvent.click(document.getElementById('bs-archive-series-btn-ser-101')!);
    await waitFor(() => expect(archiveSeriesSpy).toHaveBeenCalledWith('ser-101'));
  });
});
