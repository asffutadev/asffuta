/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import BibleStudyReader from '../BibleStudyReader';
import BibleStudyHome from '../BibleStudyHome';
import BibleStudyArchive from '../BibleStudyArchive';
import { bibleStudyService } from '../../services/bibleStudy/bibleStudy.service';
import { bibleService } from '../../services/bible/bible.service';
import { publicMediaService } from '../../services/media/media.service';
import { authService } from '../../services/auth/auth.service';
import { APP_CONFIG } from '../../config/app.config';
import { BibleStudyItem, UserProfile } from '../../types';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

function buildPublishedStudy(overrides: Partial<BibleStudyItem> = {}): BibleStudyItem {
  return {
    id: 'study-pub-1',
    lessonNumber: 1,
    studyHeading: 'STUDY 1',
    title: 'Rooted in Truth',
    topic: 'Rooted in Truth',
    theme: 'Triumphant Living',
    subTheme: 'Foundations',
    date: 'Tuesday, Dec 8',
    scheduledDate: '2026-12-08',
    keyScripture: 'John 8:31-32',
    textRef: 'John 8:31-32',
    textContent: null,
    summary: 'Knowing the truth sets free.',
    aim: 'Abide in Christ’s word.',
    aims: ['Abide in Christ’s word.', 'Walk in freedom.'],
    introduction: 'Truth is anchored in Jesus.',
    nestedStudyGuide: [
      {
        marker: '1.',
        text: 'What marks true discipleship?',
        level: 0,
        children: [
          {
            marker: 'a.',
            text: 'Continuing in His word (John 8:31)',
            level: 1,
            children: [],
          },
        ],
      },
    ],
    discussionQuestions: ['How do you study Scripture daily?'],
    foodForThought: 'Are you remaining in His Word today?',
    conclusion: 'Truth transforms every area of life.',
    memoryVerse: {
      reference: 'John 8:32',
      text: 'And ye shall know the truth, and the truth shall make you free.',
    },
    prayerPoints: ['Lord, anchor my heart in truth.'],
    scriptureReferences: [
      {
        raw: 'John 8:31-32',
        recognized: true,
        bookId: 'jhn',
        bookName: 'John',
        chapter: 8,
        verseStart: 31,
        verseEnd: 32,
        confidenceStatus: 'high',
        confidence: 0.99,
        translationLabel: 'NIV',
      },
      {
        raw: 'Ambiguous 4:2',
        recognized: true,
        bookId: 'jhn',
        bookName: 'John',
        chapter: 4,
        verseStart: 2,
        verseEnd: null,
        confidenceStatus: 'low',
        confidence: 0.41,
        translationLabel: null,
      },
      {
        raw: 'Unrec 99:1',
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
    sourcePageRange: { startPage: 5, endPage: 7 },
    isCurrent: true,
    isPublished: true,
    publicationStatus: 'published',
    ...overrides,
  };
}

describe('Member Bible Study Reader, Confidence Gating, Dynamic Translations & Publication Visibility', () => {
  const originalUseMock = APP_CONFIG.features.useMockServices;

  beforeEach(() => {
    vi.restoreAllMocks();
    mockNavigate.mockReset();
    localStorage.clear();
    APP_CONFIG.features.useMockServices = false;

    vi.spyOn(publicMediaService, 'getPlacement').mockResolvedValue(null);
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
    vi.spyOn(bibleService, 'resolveReference').mockResolvedValue({
      reference: 'John 8:31-32',
      bookId: 'jhn',
      bookName: 'John',
      chapter: 8,
      versionId: 'kjv',
      verses: [{ number: 31, text: 'If ye continue in my word, then are ye my disciples indeed.' }],
    });
    vi.spyOn(bibleService, 'lookupScripture').mockResolvedValue({
      number: 8,
      verses: [{ number: 31, text: 'If you hold to my teaching, you are really my disciples.' }],
    });
  });

  afterEach(() => {
    APP_CONFIG.features.useMockServices = originalUseMock;
  });

  it('Scenario 6, 7, 8 & 15: renders recursive nestedStudyGuide, opens in-screen Bible overlay with dynamic translation for high-confidence refs, blocks low/unrecognised refs, and loads Original PDF tab', async () => {
    const study = buildPublishedStudy();
    vi.spyOn(bibleStudyService, 'getStudyById').mockResolvedValueOnce(study);
    vi.spyOn(bibleStudyService, 'getOriginalPdf').mockResolvedValueOnce({
      url: 'https://cdn/manual.pdf',
      originalFilename: 'manual.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 120000,
      format: 'pdf',
      pageProvenance: { startPage: 5, endPage: 7 },
    });

    render(
      <MemoryRouter initialEntries={['/bible-study/read/study-pub-1']}>
        <Routes>
          <Route
            path="/bible-study/read/:studyId"
            element={
              <BibleStudyReader
                bookmarkedStudyIds={[]}
                onToggleBookmark={vi.fn()}
                activeVersionId="kjv"
              />
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText('Rooted in Truth')).toBeInTheDocument();
    expect(screen.getByText('STUDY 1')).toBeInTheDocument();
    expect(screen.getByText(/Manual Pages 5–7/i)).toBeInTheDocument();
    expect(screen.getByText(/What marks true discipleship\?/i)).toBeInTheDocument();
    expect(screen.getByText(/Continuing in His word/i)).toBeInTheDocument();
    expect(screen.getByText(/Are you remaining in His Word today\?/i)).toBeInTheDocument();

    // High confidence reference opens in-screen overlay without navigating away to /bible
    const lookupSpy = vi.spyOn(bibleService, 'lookupScripture');
    const highBtn = screen.getByRole('button', { name: /John 8:31-32/i });
    fireEvent.click(highBtn);

    expect(await screen.findByText(/If you hold to my teaching/i)).toBeInTheDocument();
    expect(document.getElementById('bible-overlay-panel')).toBeInTheDocument();
    expect(mockNavigate).not.toHaveBeenCalledWith(expect.stringContaining('/bible'));
    expect(lookupSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        bookId: 'jhn',
        chapter: 8,
        verseStart: 31,
        verseEnd: 32,
        translationId: 'NIV',
      })
    );

    fireEvent.click(document.getElementById('bible-overlay-close-btn')!);

    // Low confidence and unrecognised references remain non-clickable spans and never trigger lookup
    const callsBeforeBlocked = lookupSpy.mock.calls.length;
    const lowBadge = screen.getByText('Ambiguous 4:2').closest('span[data-confidence-status="low"]')!;
    expect(lowBadge).toHaveTextContent('Low Confidence');
    fireEvent.click(lowBadge);

    const unrecBadge = screen
      .getByText('Unrec 99:1')
      .closest('span[data-confidence-status="unrecognised"]')!;
    expect(unrecBadge).toHaveTextContent('Needs Check');
    fireEvent.click(unrecBadge);

    expect(lookupSpy.mock.calls.length).toBe(callsBeforeBlocked);

    // Switch to PDF Manual tab
    fireEvent.click(document.getElementById('tab-study-document')!);
    expect(await screen.findByText(/Source file: manual\.pdf/i)).toBeInTheDocument();
  });

  it('Scenario 16a: hides unpublished draft lessons from member readers and unverified ?preview=admin, allowing only verified coordinators', async () => {
    const draftStudy = buildPublishedStudy({
      id: 'study-draft-1',
      isPublished: false,
      publicationStatus: 'draft',
    });

    vi.spyOn(bibleStudyService, 'getStudyById').mockResolvedValue(draftStudy);
    vi.spyOn(bibleStudyService, 'getOriginalPdf').mockResolvedValue(null);

    // 1. Member route without ?preview=admin -> Not Found
    const { unmount: unmountMember } = render(
      <MemoryRouter initialEntries={['/bible-study/read/study-draft-1']}>
        <Routes>
          <Route
            path="/bible-study/read/:studyId"
            element={
              <BibleStudyReader
                bookmarkedStudyIds={[]}
                onToggleBookmark={vi.fn()}
                activeVersionId="kjv"
              />
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText('Bible Study Outline Not Found')).toBeInTheDocument();
    unmountMember();

    // 2. Non-coordinator (Member) trying ?preview=admin manually -> Still Not Found
    vi.spyOn(authService, 'getMe').mockResolvedValueOnce({
      id: 'u-member',
      name: 'Plain Member',
      email: 'member@futa.edu.ng',
      role: 'Member',
      roles: ['Member'],
      department: 'Computer Science',
      academicLevel: '200 Level',
      membershipStatus: 'Active Student',
    } as UserProfile);

    const { unmount: unmountUnauth } = render(
      <MemoryRouter initialEntries={['/bible-study/read/study-draft-1?preview=admin']}>
        <Routes>
          <Route
            path="/bible-study/read/:studyId"
            element={
              <BibleStudyReader
                bookmarkedStudyIds={[]}
                onToggleBookmark={vi.fn()}
                activeVersionId="kjv"
              />
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText('Bible Study Outline Not Found')).toBeInTheDocument();
    unmountUnauth();

    // 3. Verified coordinator with ?preview=admin -> Visible with preview banner
    vi.spyOn(authService, 'getMe').mockResolvedValueOnce({
      id: 'u-pub',
      name: 'Publicity Lead',
      email: 'pub@futa.edu.ng',
      role: 'Publicity Coordinator',
      roles: ['Publicity Coordinator'],
      department: 'Computer Science',
      academicLevel: '400 Level',
      membershipStatus: 'Active Student',
    } as UserProfile);

    render(
      <MemoryRouter initialEntries={['/bible-study/read/study-draft-1?preview=admin']}>
        <Routes>
          <Route
            path="/bible-study/read/:studyId"
            element={
              <BibleStudyReader
                bookmarkedStudyIds={[]}
                onToggleBookmark={vi.fn()}
                activeVersionId="kjv"
              />
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText('Rooted in Truth')).toBeInTheDocument();
    expect(screen.getByText(/Coordinator Draft Preview/i)).toBeInTheDocument();
  });

  it('Scenario 16b: BibleStudyHome and BibleStudyArchive filter out unpublished studies and handle NO_CURRENT_STUDY and nullable search fields safely', async () => {
    const draftLesson = buildPublishedStudy({
      id: 'draft-hidden',
      title: 'Secret Draft Study',
      isPublished: false,
      publicationStatus: 'draft',
    });
    const pubLesson = buildPublishedStudy({
      id: 'pub-visible',
      title: 'Published Public Study',
      topic: undefined,
      theme: undefined,
      subTheme: undefined,
      keyScripture: '',
      textRef: undefined,
      summary: '',
      introduction: '',
      isPublished: true,
      publicationStatus: 'published',
    });

    vi.spyOn(bibleStudyService, 'getCurrentStudy').mockResolvedValueOnce(null);
    vi.spyOn(bibleStudyService, 'getStudies').mockResolvedValue([draftLesson, pubLesson]);
    vi.spyOn(bibleStudyService, 'listSeries').mockResolvedValue({
      series: [],
      meta: { total: 0, page: 1, limit: 5 },
    });

    const { unmount } = render(
      <MemoryRouter>
        <BibleStudyHome bookmarkedStudyIds={[]} />
      </MemoryRouter>
    );

    expect(await screen.findByText('Published Public Study')).toBeInTheDocument();
    expect(screen.queryByText('Secret Draft Study')).not.toBeInTheDocument();
    unmount();

    render(
      <MemoryRouter>
        <BibleStudyArchive bookmarkedStudyIds={[]} />
      </MemoryRouter>
    );

    expect(await screen.findByText('Published Public Study')).toBeInTheDocument();
    expect(screen.queryByText('Secret Draft Study')).not.toBeInTheDocument();

    // Nullable search guard does not throw
    const searchInput = document.getElementById('archive-search-input') as HTMLInputElement;
    fireEvent.change(searchInput, { target: { value: 'Published' } });
    expect(screen.getByText('Published Public Study')).toBeInTheDocument();
  });
});
