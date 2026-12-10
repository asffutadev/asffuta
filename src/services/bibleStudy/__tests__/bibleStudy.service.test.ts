/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { bibleStudyService, formatStudyDate, normalizeBibleStudyItem } from '../bibleStudy.service';
import { apiClient } from '../../api/client';
import { APP_CONFIG } from '../../../config/app.config';
import { publicMediaService } from '../../media/media.service';
import { bibleService } from '../../bible/bible.service';

describe('bibleStudyService', () => {
  const originalUseMock = APP_CONFIG.features.useMockServices;

  beforeEach(() => {
    vi.restoreAllMocks();
    APP_CONFIG.features.useMockServices = true;
  });

  afterEach(() => {
    APP_CONFIG.features.useMockServices = originalUseMock;
  });

  it('returns list of Bible studies', async () => {
    const studies = await bibleStudyService.getStudies();
    expect(studies.length).toBeGreaterThan(0);
    expect(studies[0]).toHaveProperty('id');
    expect(studies[0]).toHaveProperty('title');
    expect(studies[0]).toHaveProperty('keyScripture');
  });

  it('retrieves study by ID', async () => {
    const study = await bibleStudyService.getStudyById('study-01');
    expect(study).not.toBeNull();
    expect(study?.lessonNumber).toBe(1);
    expect(study?.title).toBeDefined();
  });

  it('retrieves latest study session', async () => {
    const latest = await bibleStudyService.getLatestStudy();
    expect(latest).not.toBeNull();
    expect(latest?.isCurrent).toBe(true);
  });

  it('retrieves document URL for a study guide', async () => {
    const docInfo = await bibleStudyService.getDocumentUrl('study-01');
    expect(docInfo).not.toBeNull();
    expect(docInfo?.url).toBeDefined();
  });

  it('uploads outline and detects multiple studies in mock mode', async () => {
    const file = new File(['%PDF-1.4 mock content'], 'outline.pdf', { type: 'application/pdf' });
    const result = await bibleStudyService.uploadOutline(file, { includeRawText: true });

    expect(result.studiesFound).toBeGreaterThanOrEqual(1);
    expect(result.studies.length).toBe(result.studiesFound);
    expect(result.studies[0].extracted.title).toBeDefined();
    expect(result.studies[0].extracted.theme).toBeDefined();
    expect(result.studies[0].extracted.subTheme).toBeDefined();
  });

  it('rejects invalid non-PDF file formats with user-friendly error', async () => {
    const txtFile = new File(['just plain text'], 'document.txt', { type: 'text/plain' });
    await expect(bibleStudyService.uploadOutline(txtFile)).rejects.toThrow(
      'Invalid file format: Please upload a valid PDF document (.pdf, application/pdf).'
    );
  });

  it('posts multipart FormData to /bible-study/upload-outline in non-mock mode', async () => {
    APP_CONFIG.features.useMockServices = false;
    const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValueOnce({
      success: true,
      data: {
        studiesFound: 2,
        studies: [
          {
            id: 'study-1',
            lessonNumberGuess: 1,
            extracted: {
              theme: 'Kingdom Living',
              subTheme: 'Discipleship',
              title: 'Lesson 1',
              keyScripture: 'Matthew 5:1-12'
            },
            scriptureReferences: [
              { raw: 'Matthew 5:1-12', recognized: true, bookId: 'mat', chapter: 5, verseStart: 1, verseEnd: 12 }
            ]
          }
        ]
      },
      message: 'Extracted'
    });

    const pdfFile = new File(['%PDF-1.4 dummy'], 'test.pdf', { type: 'application/pdf' });
    const result = await bibleStudyService.uploadOutline(pdfFile, { includeRawText: true });

    expect(postSpy).toHaveBeenCalledWith(
      '/bible-study/upload-outline?includeRawText=true',
      expect.any(FormData),
      expect.objectContaining({ timeoutMs: 120000 })
    );
    expect(result.studiesFound).toBe(2);
  });

  it('omits ?includeRawText=true by default when includeRawText is not requested', async () => {
    APP_CONFIG.features.useMockServices = false;
    const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValueOnce({
      success: true,
      data: { studiesFound: 1, studies: [] },
      message: 'Extracted'
    });

    const pdfFile = new File(['%PDF-1.4 dummy'], 'test.pdf', { type: 'application/pdf' });
    await bibleStudyService.uploadOutline(pdfFile);

    expect(postSpy).toHaveBeenCalledWith(
      '/bible-study/upload-outline',
      expect.any(FormData),
      expect.objectContaining({ timeoutMs: 120000 })
    );
  });

  it('properly preserves backend INVALID_FILE error code', async () => {
    APP_CONFIG.features.useMockServices = false;
    const backendError: any = new Error('PDF stream is corrupted');
    backendError.code = 'INVALID_FILE';
    vi.spyOn(apiClient, 'post').mockRejectedValueOnce(backendError);

    const pdfFile = new File(['corrupted'], 'test.pdf', { type: 'application/pdf' });
    await expect(bibleStudyService.uploadOutline(pdfFile)).rejects.toMatchObject({
      code: 'INVALID_FILE'
    });
  });

  it('submits an individual study to POST /api/bible-study in non-mock mode', async () => {
    APP_CONFIG.features.useMockServices = false;
    const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValueOnce({
      success: true,
      data: {
        id: 'study-real-123',
        title: 'Individual Lesson Test',
        theme: 'Kingdom Living',
        subTheme: 'Discipleship',
        lessonNumber: 5
      },
      message: 'Created'
    });

    const studyFields = {
      title: 'Individual Lesson Test',
      theme: 'Kingdom Living',
      subTheme: 'Discipleship',
      lessonNumber: 5
    };

    const created = await bibleStudyService.submitStudy(studyFields);
    expect(postSpy).toHaveBeenCalledWith('/bible-study', studyFields);
    expect(created.id).toBe('study-real-123');
    expect(created.title).toBe('Individual Lesson Test');
  });

  it('submits an individual study to POST /api/bible-study', async () => {
    const studyFields = {
      title: 'Individual Lesson Test',
      theme: 'Faithfulness',
      subTheme: 'Campus Living',
      lessonNumber: 5,
      keyScripture: 'Philippians 4:4-8',
      memoryVerse: { reference: 'Philippians 4:4', text: 'Rejoice in the Lord always.' }
    };

    const created = await bibleStudyService.submitStudy(studyFields);
    expect(created.title).toBe('Individual Lesson Test');
    expect(created.lessonNumber).toBe(5);
  });

  it('updates an existing study via PUT /bible-study/:id in non-mock mode', async () => {
    APP_CONFIG.features.useMockServices = false;
    const putSpy = vi.spyOn(apiClient, 'put').mockResolvedValueOnce({
      success: true,
      data: {
        id: 'study-edit-1',
        lessonNumber: 2,
        title: 'Updated Study Title',
        topic: 'Updated Study Title',
        theme: 'Kingdom Living',
        textRef: 'Romans 12:1-2',
        publicationStatus: 'draft',
      },
      message: 'Updated',
    });

    const updated = await bibleStudyService.updateStudy('study-edit-1', {
      lessonNumber: 2,
      topic: 'Updated Study Title',
      theme: 'Kingdom Living',
      textRef: 'Romans 12:1-2',
    });

    expect(putSpy).toHaveBeenCalledWith('/bible-study/study-edit-1', expect.objectContaining({
      lessonNumber: 2,
      topic: 'Updated Study Title',
      title: 'Updated Study Title',
      theme: 'Kingdom Living',
      textRef: 'Romans 12:1-2',
    }));
    expect(updated.title).toBe('Updated Study Title');
  });

  it('manages section and book aliases', async () => {
    const initialAliases = await bibleStudyService.getAliases();
    expect(initialAliases.length).toBeGreaterThan(0);

    const updated = await bibleStudyService.addAlias('Golden Text', 'Memory Verse');
    expect(updated.some(a => a.alias === 'Golden Text' && a.target === 'Memory Verse')).toBe(true);

    const bookAliases = await bibleStudyService.addBookAlias('Cant', 'sng');
    expect(Array.isArray(bookAliases)).toBe(true);
    expect(bookAliases.some(a => a.alias === 'Cant' && a.bookId === 'sng')).toBe(true);
  });

  describe('Phase 4: Contract and Normalization Robustness', () => {
    it('defensively formats dates without returning Invalid Date, null, or undefined', () => {
      expect(bibleStudyService).toBeDefined();
      expect(formatStudyDate(null)).toBe('');
      expect(formatStudyDate(undefined)).toBe('');
      expect(formatStudyDate('')).toBe('');
      expect(formatStudyDate('Invalid Date')).toBe('');
      expect(formatStudyDate('2026-09-22')).toBe('Tuesday, Sep 22');
    });

    it('normalizes real backend response with textContent: null and preserves nullability', () => {
      const backendPayload = {
        id: 'aa986505-64cf-40f2-88cc-7d3670085dee',
        lessonNumber: 1,
        title: 'Vitest Today Lesson',
        topic: 'Vitest Series Topic 1',
        theme: 'Vitest Test Theme',
        studyDate: '2026-09-22',
        scheduledDate: '2026-09-22',
        textRef: 'John 3:16',
        textContent: null,
        memoryVerseRef: 'John 3:16',
        memoryVerseText: 'For God so loved the world...',
        aim: 'To test the series creation flow end to end.',
        introduction: 'This is a test lesson introduction.',
        studyGuide: ['Test question 1'],
        discussionQuestions: ['Discussion question 1'],
        conclusion: 'This is a test lesson conclusion.',
        prayerPoints: ['Pray for peace'],
        publicationStatus: 'published',
        seriesId: 'f564c232-9731-40cc-a196-43dd24701b7a'
      };

      const normalized = normalizeBibleStudyItem(backendPayload);

      expect(normalized.textContent).toBeNull();
      expect(normalized.textRef).toBe('John 3:16');
      expect(normalized.theme).toBe('Vitest Test Theme');
      expect(normalized.scheduledDate).toBe('2026-09-22');
      expect(normalized.seriesId).toBe('f564c232-9731-40cc-a196-43dd24701b7a');
      expect(normalized.studyGuide).toHaveLength(1);
      expect(normalized.studyGuide?.[0].question).toBe('Test question 1');
      expect(normalized.discussionQuestions).toHaveLength(1);
      expect(normalized.discussionQuestions[0]).toBe('Discussion question 1');
      expect(normalized.aim).toBe('To test the series creation flow end to end.');
      expect(normalized.conclusion).toBe('This is a test lesson conclusion.');
      expect(normalized.prayerPoints).toEqual(['Pray for peace']);
      expect(normalized.memoryVerse.reference).toBe('John 3:16');
      expect(normalized.memoryVerse.text).toBe('For God so loved the world...');
    });

    it('fetches theme image placement via public.bible-study.theme when asset exists', async () => {
      APP_CONFIG.features.useMockServices = false;
      vi.spyOn(apiClient, 'get').mockResolvedValueOnce({
        success: true,
        data: {
          key: 'public.bible-study.theme',
          asset: {
            id: 'asset-theme-1',
            url: 'https://images.unsplash.com/photo-semester-theme.jpg',
            altText: 'Semester Theme Banner'
          }
        }
      });

      const asset = await publicMediaService.getPlacement('public.bible-study.theme');
      expect(asset).not.toBeNull();
      expect(asset?.url).toBe('https://images.unsplash.com/photo-semester-theme.jpg');
      expect(asset?.altText).toBe('Semester Theme Banner');
    });

    it('gracefully handles missing theme asset (null) without breaking', async () => {
      APP_CONFIG.features.useMockServices = false;
      vi.spyOn(apiClient, 'get').mockResolvedValueOnce({
        success: true,
        data: {
          key: 'public.bible-study.theme',
          asset: null
        }
      });

      const asset = await publicMediaService.getPlacement('public.bible-study.theme');
      expect(asset).toBeNull();
    });

    it('fetches current study via GET /api/bible-study/current in non-mock mode', async () => {
      APP_CONFIG.features.useMockServices = false;
      const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValueOnce({
        success: true,
        data: {
          id: 'study-current-today',
          lessonNumber: 3,
          title: 'Walking in the Spirit',
          scheduledDate: '2026-09-22',
          textRef: 'Galatians 5:16-26',
          textContent: null,
          isCurrent: true
        }
      });

      const current = await bibleStudyService.getCurrentStudy();
      expect(getSpy).toHaveBeenCalledWith('/bible-study/current');
      expect(current).not.toBeNull();
      expect(current?.id).toBe('study-current-today');
      expect(current?.lessonNumber).toBe(3);
      expect(current?.textContent).toBeNull();
    });

    it('returns null when backend returns 404 / NO_CURRENT_STUDY without substituting other studies', async () => {
      APP_CONFIG.features.useMockServices = false;
      const notFoundError: any = new Error('No current Bible Study scheduled for today');
      notFoundError.code = 'NO_CURRENT_STUDY';
      notFoundError.status = 404;
      vi.spyOn(apiClient, 'get').mockRejectedValueOnce(notFoundError);

      const current = await bibleStudyService.getCurrentStudy();
      expect(current).toBeNull();
    });

    it('resolves scripture verses dynamically via textRef when textContent is null', async () => {
      const passage = await bibleService.resolveReference('John 3:16', 'kjv');
      expect(passage).not.toBeNull();
      expect(passage?.reference).toBe('John 3:16');
      expect(passage?.verses.length).toBe(1);
      expect(passage?.verses[0].number).toBe(16);
      expect(passage?.verses[0].text).toContain('God');
    });

    it('handles legacy standalone studies with seriesId: null and scheduledDate: null', () => {
      const legacyPayload = {
        id: 'legacy-standalone-study',
        title: 'The Christian Walk',
        topic: 'Christian Living',
        studyDate: '2025-01-14',
        keyScripture: 'Colossians 2:6-7',
        textRef: 'Colossians 2:6-7',
        textContent: 'As ye have therefore received Christ Jesus the Lord, so walk ye in him:',
        seriesId: null,
        scheduledDate: null
      };

      const normalized = normalizeBibleStudyItem(legacyPayload);
      expect(normalized.seriesId).toBeNull();
      expect(normalized.scheduledDate).toBeNull();
      expect(normalized.studyDate).toBe('2025-01-14');
      expect(normalized.date).toBe('Tuesday, Jan 14');
      expect(normalized.textContent).toBe('As ye have therefore received Christ Jesus the Lord, so walk ye in him:');
    });

    it('prefers scheduledDate over studyDate for series lessons', () => {
      const seriesLessonPayload = {
        id: 'series-lesson-date-pref',
        lessonNumber: 2,
        title: 'Series Lesson 2',
        studyDate: '2026-09-15',
        scheduledDate: '2026-09-22',
        seriesId: 'series-123'
      };

      const normalized = normalizeBibleStudyItem(seriesLessonPayload);
      expect(normalized.scheduledDate).toBe('2026-09-22');
      expect(normalized.date).toBe('Tuesday, Sep 22');
    });
  });

  describe('Phase 5: PDF Import Lifecycle, Nested Guides, Confidence Gating & Series Management', () => {
    it('rejects 0-byte, >10MB, and mismatched-MIME PDF files client-side before calling apiClient', async () => {
      APP_CONFIG.features.useMockServices = false;
      const postSpy = vi.spyOn(apiClient, 'post');

      const emptyPdf = new File([], 'empty.pdf', { type: 'application/pdf' });
      await expect(bibleStudyService.uploadOutline(emptyPdf)).rejects.toThrow(/empty/i);

      const badMimePdf = new File(['%PDF-1.4'], 'fake.pdf', { type: 'text/plain' });
      await expect(bibleStudyService.uploadOutline(badMimePdf)).rejects.toThrow(/Invalid file format/i);

      const oversizedPdf = new File([new Uint8Array(10 * 1024 * 1024 + 5)], 'huge.pdf', {
        type: 'application/pdf',
      });
      await expect(bibleStudyService.uploadOutline(oversizedPdf)).rejects.toThrow(/10 MB/i);

      expect(postSpy).not.toHaveBeenCalled();
    });

    it('normalizes full DocumentPreviewResponse including front-matter, sectionOrder, persistence, and outlineArchive', async () => {
      APP_CONFIG.features.useMockServices = false;
      vi.spyOn(apiClient, 'post').mockResolvedValueOnce({
        success: true,
        data: {
          document: {
            title: 'Manual 2025',
            documentType: 'Bible Study Manual',
            academicSession: '2025/2026',
            originalFilename: 'manual.pdf',
            mimeType: 'application/pdf',
            sizeBytes: 204800,
            sha256: 'abc123',
            pageCount: 12,
            foreword: {
              type: 'foreword',
              title: 'Foreword',
              text: 'Welcome note.',
              pageRange: { startPage: 1, endPage: 1 },
              signatory: 'Pastor A',
              signatoryTitle: 'President',
            },
            preface: {
              type: 'preface',
              title: 'Preface',
              text: 'How to use this manual.',
              pageRange: { startPage: 2, endPage: 2 },
              signatory: null,
              signatoryTitle: null,
            },
            contents: 'Study 1 ... p.4',
            introductoryStudy: {
              sectionType: 'introductory-study',
              title: 'Introductory Charge',
              theme: 'Foundations',
              textReferences: ['Psalm 1:1-3'],
              introduction: 'Opening meditation.',
              conclusion: 'Closing charge.',
              memoryVerseRef: 'Psalm 1:2',
              memoryVerseText: 'But his delight is in the law of the LORD.',
              otherFields: { Note: 'Read daily' },
              pageRange: { startPage: 3, endPage: 3 },
              rawText: 'Intro raw',
              warnings: [],
            },
            mainThemes: ['Faithfulness'],
            subThemes: ['Stewardship'],
            signatories: [{ name: 'Pastor A', title: 'President' }],
            extractionStatus: 'pending-review',
            warnings: ['Page 11 scanned lightly'],
          },
          pagesProcessed: 12,
          pages: [{ pageNumber: 12, empty: true }],
          studiesFound: 1,
          studies: [
            {
              id: 'ext-1',
              lessonNumberGuess: 1,
              startPage: 4,
              endPage: 6,
              rawBlockText: 'STUDY 1 RAW',
              extracted: {
                title: 'Stewardship of Time',
                lessonNumber: 1,
                studyHeading: 'STUDY ONE',
                topic: 'Stewardship of Time',
                theme: 'Faithfulness',
                subTheme: 'Stewardship',
                textRef: 'Ephesians 5:15-17',
                textScriptures: ['Ephesians 5:15-17'],
                memoryVerseRef: 'Ephesians 5:16',
                memoryVerseText: 'Redeeming the time, because the days are evil.',
                aim: 'Use time wisely',
                aims: ['Use time wisely', 'Prioritize eternity'],
                introduction: 'Time is a sacred trust.',
                studyGuide: [],
                nestedStudyGuide: [
                  {
                    marker: '1.',
                    text: 'What is stewardship?',
                    level: 0,
                    children: [
                      { marker: 'a.', text: 'Accountability to God', level: 1, children: [] },
                    ],
                  },
                ],
                discussionQuestions: ['How do you plan your week?'],
                conclusion: 'Walk circumspectly.',
                prayerPoints: ['Lord teach us to number our days.'],
                foodForThought: 'Are you redeeming today?',
                scriptureReferences: [
                  {
                    raw: 'Ephesians 5:15-17',
                    recognized: true,
                    bookId: 'eph',
                    bookName: 'Ephesians',
                    chapter: 5,
                    verseStart: 15,
                    verseEnd: 17,
                    confidenceStatus: 'high',
                    confidence: 0.98,
                    translationLabel: 'NIV',
                  },
                ],
              },
            },
          ],
          sectionOrder: [
            { sectionType: 'foreword', id: 'foreword' },
            { sectionType: 'preface', id: 'preface' },
            { sectionType: 'introductory-study', id: 'introductory-study' },
            { sectionType: 'study', id: 'ext-1' },
          ],
          persistence: {
            previewOnly: true,
            uploadToNeon: false,
            importRecordSaved: true,
            cloudinarySave: true,
          },
          importId: 'imp-123',
          outlineArchive: {
            provider: 'cloudinary',
            publicId: 'asf/manual',
            secureUrl: 'https://res.cloudinary.com/asf/raw/upload/manual.pdf',
            resourceType: 'raw',
            format: 'pdf',
            sizeBytes: 204800,
            sha256: 'abc123',
            originalFilename: 'manual.pdf',
          },
        },
        message: 'Preview extracted',
      });

      const file = new File(['%PDF-1.4 ok'], 'manual.pdf', { type: 'application/pdf' });
      const res = await bibleStudyService.uploadOutline(file);

      expect(res.importId).toBe('imp-123');
      expect(res.document.foreword?.title).toBe('Foreword');
      expect(res.document.preface?.title).toBe('Preface');
      expect(res.document.introductoryStudy?.title).toBe('Introductory Charge');
      expect(res.outlineArchive?.secureUrl).toContain('cloudinary.com');
      expect(res.studies[0].extracted.nestedStudyGuide[0].children[0].marker).toBe('a.');
      expect(res.studies[0].extracted.foodForThought).toBe('Are you redeeming today?');
    });

    it('gates ScriptureReference navigability strictly to recognized high and medium confidence', async () => {
      const { isNavigableScriptureReference } = await import('../bibleStudy.service');
      expect(
        isNavigableScriptureReference({
          raw: 'John 3:16',
          recognized: true,
          bookId: 'jhn',
          bookName: 'John',
          chapter: 3,
          verseStart: 16,
          verseEnd: null,
          confidenceStatus: 'high',
          confidence: 0.99,
          translationLabel: 'KJV',
        })
      ).toBe(true);
      expect(
        isNavigableScriptureReference({
          raw: 'Rom 8:1',
          recognized: true,
          bookId: 'rom',
          bookName: 'Romans',
          chapter: 8,
          verseStart: 1,
          verseEnd: null,
          confidenceStatus: 'medium',
          confidence: 0.78,
          translationLabel: null,
        })
      ).toBe(true);
      expect(
        isNavigableScriptureReference({
          raw: 'Jn 3?',
          recognized: true,
          bookId: 'jhn',
          bookName: 'John',
          chapter: 3,
          verseStart: 1,
          verseEnd: null,
          confidenceStatus: 'low',
          confidence: 0.4,
          translationLabel: null,
        })
      ).toBe(false);
      expect(
        isNavigableScriptureReference({
          raw: 'Unknown 1:2',
          recognized: false,
          bookId: null,
          bookName: null,
          chapter: 0,
          verseStart: 0,
          verseEnd: null,
          confidenceStatus: 'unrecognised',
          confidence: 0,
          translationLabel: null,
        })
      ).toBe(false);
    });

    it('handles import queue, draft review save, reject validation, and Tuesday accept idempotency', async () => {
      APP_CONFIG.features.useMockServices = false;

      const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValueOnce({
        success: true,
        data: [
          {
            id: 'imp-1',
            originalFilename: 'syllabus.pdf',
            mimeType: 'application/pdf',
            sizeBytes: 1000,
            sha256: 'hash',
            pageCount: 10,
            extractedPayload: { document: { title: 'Syllabus' }, studies: [], studiesFound: 0 },
            reviewedPayload: null,
            archiveProvider: 'cloudinary',
            archivePublicId: 'pub-1',
            archiveUrl: 'https://cdn/syllabus.pdf',
            archiveFormat: 'pdf',
            archiveBytes: 1000,
            status: 'pending_review',
            createdBy: 'usr-1',
            reviewedBy: null,
            reviewedAt: null,
            acceptedSeriesId: null,
            rejectionReason: null,
            expiresAt: null,
            createdAt: '2026-10-01T10:00:00Z',
            updatedAt: '2026-10-01T10:00:00Z',
          },
        ],
        meta: { total: 1, page: 1, limit: 20 },
      });

      const listRes = await bibleStudyService.listImports({ status: 'pending_review', page: 1, limit: 20 });
      expect(getSpy).toHaveBeenCalledWith('/bible-study/imports?status=pending_review&page=1&limit=20');
      expect(listRes.imports).toHaveLength(1);

      const putSpy = vi.spyOn(apiClient, 'put').mockResolvedValueOnce({
        success: true,
        data: { id: 'imp-1', status: 'pending_review', reviewedPayload: { edited: true } },
      });
      await bibleStudyService.updateImportReview('imp-1', { edited: true });
      expect(putSpy).toHaveBeenCalledWith('/bible-study/imports/imp-1', { reviewedPayload: { edited: true } });

      // Reject validation (< 3 chars blocked)
      await expect(bibleStudyService.rejectImport('imp-1', 'no')).rejects.toThrow(/between 3 and 1000/i);

      const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValueOnce({
        success: true,
        data: { id: 'imp-1', status: 'rejected', rejectionReason: 'Scanned pages unreadable' },
      });
      const rejected = await bibleStudyService.rejectImport('imp-1', 'Scanned pages unreadable');
      expect(postSpy).toHaveBeenCalledWith('/bible-study/imports/imp-1/reject', {
        reason: 'Scanned pages unreadable',
      });
      expect(rejected.status).toBe('rejected');

      // Accept rejects non-Tuesday startDate client-side
      await expect(
        bibleStudyService.acceptImport('imp-1', {
          title: 'Series',
          startDate: '2026-12-09', // Wednesday
          lessons: [
            {
              lessonNumber: 1,
              topic: 'Topic 1',
              theme: 'Theme 1',
              textRef: 'John 1:1',
              memoryVerseRef: '',
              memoryVerseText: '',
              aim: '',
              introduction: '',
              conclusion: '',
            },
          ],
        })
      ).rejects.toThrow(/Tuesday/i);

      // Accept valid Tuesday + idempotent duplicate flag + 60s timeout
      postSpy.mockResolvedValueOnce({
        success: true,
        data: { acceptedSeriesId: 'ser-99', duplicate: true },
      });
      const acceptRes = await bibleStudyService.acceptImport('imp-1', {
        title: 'Series',
        startDate: '2026-12-08', // Tuesday
        lessons: [
          {
            lessonNumber: 1,
            topic: 'Topic 1',
            theme: 'Theme 1',
            textRef: 'John 1:1',
            memoryVerseRef: '',
            memoryVerseText: '',
            aim: '',
            introduction: '',
            conclusion: '',
          },
        ],
      });
      expect(postSpy).toHaveBeenCalledWith(
        '/bible-study/imports/imp-1/accept',
        expect.objectContaining({ title: 'Series', startDate: '2026-12-08' }),
        expect.objectContaining({ timeoutMs: 60000 })
      );
      expect(acceptRes).toEqual({ acceptedSeriesId: 'ser-99', duplicate: true });
    });

    it('manages series archive/restore, lesson publish/unpublish/archive, and original PDF 404 fallback', async () => {
      APP_CONFIG.features.useMockServices = false;
      const patchSpy = vi.spyOn(apiClient, 'patch').mockResolvedValue({
        success: true,
        data: { id: 'item-1', status: 'Archived', publicationStatus: 'published' },
      });

      await bibleStudyService.archiveSeries('ser-1');
      expect(patchSpy).toHaveBeenCalledWith('/bible-study/series/ser-1/archive');

      await bibleStudyService.restoreSeries('ser-1');
      expect(patchSpy).toHaveBeenCalledWith('/bible-study/series/ser-1/restore');

      await bibleStudyService.publishStudy('les-1');
      expect(patchSpy).toHaveBeenCalledWith('/bible-study/les-1/publish');

      await bibleStudyService.unpublishStudy('les-1');
      expect(patchSpy).toHaveBeenCalledWith('/bible-study/les-1/unpublish');

      await bibleStudyService.archiveStudy('les-1');
      expect(patchSpy).toHaveBeenCalledWith('/bible-study/les-1/archive');

      // Original PDF found
      const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValueOnce({
        success: true,
        data: {
          url: 'https://cdn/manual.pdf',
          originalFilename: 'manual.pdf',
          mimeType: 'application/pdf',
          sizeBytes: 54321,
          format: 'pdf',
          pageProvenance: { startPage: 4, endPage: 6 },
        },
      });
      const pdf = await bibleStudyService.getOriginalPdf('les-1');
      expect(getSpy).toHaveBeenCalledWith('/bible-study/les-1/original-pdf');
      expect(pdf?.pageProvenance).toEqual({ startPage: 4, endPage: 6 });

      // Original PDF 404 returns null cleanly
      const notFoundErr: any = new Error('No original PDF attached');
      notFoundErr.status = 404;
      notFoundErr.code = 'ORIGINAL_PDF_NOT_FOUND';
      getSpy.mockRejectedValueOnce(notFoundErr);
      expect(await bibleStudyService.getOriginalPdf('les-2')).toBeNull();
    });
  });
});
