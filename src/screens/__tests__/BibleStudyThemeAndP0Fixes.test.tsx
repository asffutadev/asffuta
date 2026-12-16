/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import BibleStudyHome from '../BibleStudyHome';
import BibleStudyArchive from '../BibleStudyArchive';
import BookmarksPage from '../BookmarksPage';
import Home from '../Home';
import { AdminBibleStudyDashboard } from '../admin/AdminBibleStudyDashboard';
import { AdminMediaLibrary } from '../admin/AdminMediaLibrary';
import {
  SemesterThemePanel,
  BIBLE_STUDY_THEME_PLACEMENT_KEY,
} from '../../components/admin/SemesterThemePanel';
import { academicSessionsService } from '../../services/academicSessions/academicSessions.service';
import {
  bibleStudyService,
  isPublishedBibleStudy,
} from '../../services/bibleStudy/bibleStudy.service';
import {
  adminMediaService,
  publicMediaService,
  MEDIA_PLACEMENT_UPDATED_EVENT,
} from '../../services/media/media.service';
import { hymnsService } from '../../services/hymns/hymns.service';
import { eventsService } from '../../services/events/events.service';
import { announcementsService } from '../../services/announcements/announcements.service';
import { apiClient } from '../../services/api/client';
import { APP_CONFIG } from '../../config/app.config';
import { computeEffectivePermissions } from '../../data/adminData';
import { BibleStudyItem, BibleStudySeries, UserProfile } from '../../types';
import { AcademicSession } from '../../types/academicSession';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

function buildSeries(overrides: Partial<BibleStudySeries> = {}): BibleStudySeries {
  return {
    id: 'series-1',
    title: 'First Semester Curriculum',
    theme: 'Triumphant Living',
    startDate: '2026-10-06',
    status: 'Active',
    academicSessionId: 'sess-2025',
    createdBy: 'admin-1',
    createdAt: '2026-10-01T00:00:00Z',
    updatedAt: '2026-10-01T00:00:00Z',
    ...overrides,
  };
}

function buildSessions(): AcademicSession[] {
  return [
    { id: 'sess-2025', name: '2025/2026 Session', isActive: true } as AcademicSession,
    { id: 'sess-2026', name: '2026/2027 Session', isActive: false } as AcademicSession,
  ];
}

function buildStudy(overrides: Partial<BibleStudyItem> = {}): BibleStudyItem {
  return {
    id: 'study-1',
    lessonNumber: 1,
    studyHeading: 'STUDY 1',
    title: 'Rooted in Christ',
    topic: 'Rooted in Christ',
    theme: 'Triumphant Living',
    subTheme: 'Walk in Truth',
    date: 'Tuesday, Oct 6',
    scheduledDate: '2026-10-06',
    keyScripture: 'Colossians 2:6-7',
    textRef: 'Colossians 2:6-7',
    introduction: 'Walking faithfully with Christ.',
    discussionQuestions: [],
    memoryVerse: {
      reference: 'Colossians 2:6',
      text: 'As ye have therefore received Christ Jesus the Lord, so walk ye in him.',
    },
    prayerPoints: ['Lord, help us stay rooted in Christ.'],
    summary: 'Deepening our walk in Christ.',
    isCurrent: true,
    isPublished: true,
    publicationStatus: 'published',
    ...overrides,
  };
}

function getLocalTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

describe('Semester Theme Management & Bible Study P0 Member Finalization', () => {
  const originalUseMock = APP_CONFIG.features.useMockServices;
  const originalCreateObjectUrl = URL.createObjectURL;
  const originalRevokeObjectUrl = URL.revokeObjectURL;

  beforeEach(() => {
    vi.restoreAllMocks();
    mockNavigate.mockReset();
    localStorage.clear();
    APP_CONFIG.features.useMockServices = false;

    URL.createObjectURL = vi.fn(() => 'blob:mock-preview-url');
    URL.revokeObjectURL = vi.fn();

    vi.spyOn(publicMediaService, 'getPlacement').mockResolvedValue(null);
    vi.spyOn(adminMediaService, 'getMediaAssets').mockResolvedValue([]);
  });

  afterEach(() => {
    APP_CONFIG.features.useMockServices = originalUseMock;
    URL.createObjectURL = originalCreateObjectUrl;
    URL.revokeObjectURL = originalRevokeObjectUrl;
  });

  it('Test 1: Coordinator edits semester theme title, series title, and session via PATCH /api/bible-study/series/:id', async () => {
    const updateSpy = vi
      .spyOn(bibleStudyService, 'updateSeries')
      .mockResolvedValue(
        buildSeries({
          title: 'Second Semester Curriculum',
          theme: 'Walk in the Light',
          academicSessionId: 'sess-2026',
        })
      );
    const onSeriesUpdated = vi.fn().mockResolvedValue(undefined);
    const onNotify = vi.fn();

    render(
      <SemesterThemePanel
        seriesList={[buildSeries()]}
        academicSessions={buildSessions()}
        isLoadingSeries={false}
        canEditThemeText={true}
        canManageThemeBanner={true}
        canViewMediaLibrary={true}
        onSeriesUpdated={onSeriesUpdated}
        onOpenCreateSeries={vi.fn()}
        onNotify={onNotify}
      />
    );

    expect(screen.getByText('Triumphant Living')).toBeInTheDocument();

    fireEvent.change(document.getElementById('bs-semester-theme-input')!, {
      target: { value: 'Walk in the Light' },
    });
    fireEvent.change(document.getElementById('bs-series-title-input')!, {
      target: { value: 'Second Semester Curriculum' },
    });
    fireEvent.change(document.getElementById('bs-theme-session-select')!, {
      target: { value: 'sess-2026' },
    });

    fireEvent.click(document.getElementById('bs-save-theme-btn')!);

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith('series-1', {
        title: 'Second Semester Curriculum',
        theme: 'Walk in the Light',
        academicSessionId: 'sess-2026',
      });
    });

    expect(
      await screen.findByText(/Saved semester theme for "Second Semester Curriculum"/i)
    ).toBeInTheDocument();
    expect(onSeriesUpdated).toHaveBeenCalled();
    expect(onNotify).toHaveBeenCalled();
  });

  it('Test 2: Surfaces honest error when live backend lacks PATCH /api/bible-study/series/:id (404/405)', async () => {
    vi.spyOn(apiClient, 'patch').mockRejectedValueOnce({
      statusCode: 404,
      code: 'NOT_FOUND',
      message: 'Cannot PATCH /api/bible-study/series/series-1',
    });

    render(
      <SemesterThemePanel
        seriesList={[buildSeries()]}
        academicSessions={buildSessions()}
        isLoadingSeries={false}
        canEditThemeText={true}
        canManageThemeBanner={true}
        canViewMediaLibrary={true}
        onSeriesUpdated={vi.fn().mockResolvedValue(undefined)}
        onOpenCreateSeries={vi.fn()}
      />
    );

    fireEvent.change(document.getElementById('bs-semester-theme-input')!, {
      target: { value: 'New Honest Error Theme' },
    });
    fireEvent.click(document.getElementById('bs-save-theme-btn')!);

    const errorEl = await screen.findByRole('alert');
    expect(errorEl).toHaveTextContent(/PATCH \/api\/bible-study\/series\/series-1/i);
    expect(screen.queryByText(/Saved semester theme for/i)).not.toBeInTheDocument();
  });

  it('Test 3: Coordinator previews, uploads, assigns, and removes theme image placement public.bible-study.theme', async () => {
    vi.spyOn(adminMediaService, 'uploadMediaAsset').mockResolvedValue({
      id: 'asset-theme-99',
      title: 'Walk in the Light Banner',
      url: 'https://cdn.asf.org/theme-banner-99.png',
      altText: 'Walk in the Light Banner',
      mimeType: 'image/png',
      createdAt: '2026-10-01T10:00:00Z',
    });
    const assignSpy = vi.spyOn(adminMediaService, 'assignPlacement').mockResolvedValue({
      id: 'asset-theme-99',
      url: 'https://cdn.asf.org/theme-banner-99.png',
      altText: 'Walk in the Light Banner',
    });
    const removeSpy = vi.spyOn(adminMediaService, 'removePlacement').mockResolvedValue(undefined);

    render(
      <SemesterThemePanel
        seriesList={[buildSeries()]}
        academicSessions={buildSessions()}
        isLoadingSeries={false}
        canEditThemeText={true}
        canManageThemeBanner={true}
        canViewMediaLibrary={true}
        onSeriesUpdated={vi.fn().mockResolvedValue(undefined)}
        onOpenCreateSeries={vi.fn()}
      />
    );

    expect(await screen.findByText(/No Theme Banner Assigned/i)).toBeInTheDocument();

    const file = new File(['mock-png'], 'theme-banner.png', { type: 'image/png' });
    const fileInput = document.getElementById('bs-theme-banner-file-input') as HTMLInputElement;
    fireEvent.change(fileInput, { target: { files: [file] } });

    expect(await screen.findByText(/Selected Image Preview/i)).toBeInTheDocument();

    fireEvent.click(document.getElementById('bs-upload-assign-banner-btn')!);

    await waitFor(() => {
      expect(assignSpy).toHaveBeenCalledWith(BIBLE_STUDY_THEME_PLACEMENT_KEY, {
        assetId: 'asset-theme-99',
      });
    });

    expect(await screen.findByText('Assigned')).toBeInTheDocument();
    expect(document.getElementById('bs-current-banner-card')).toBeInTheDocument();

    fireEvent.click(document.getElementById('bs-remove-banner-btn')!);

    await waitFor(() => {
      expect(removeSpy).toHaveBeenCalledWith(BIBLE_STUDY_THEME_PLACEMENT_KEY);
    });

    expect(await screen.findByText(/No Theme Banner Assigned/i)).toBeInTheDocument();
  });

  it('Test 4: Member BibleStudyHome displays assigned public.bible-study.theme banner and updates on placement event', async () => {
    const getPlacementSpy = vi
      .spyOn(publicMediaService, 'getPlacement')
      .mockResolvedValueOnce({
        id: 'asset-banner-1',
        url: 'https://cdn.asf.org/light-banner.jpg',
        altText: 'Walk in the Light Banner',
      })
      .mockResolvedValueOnce(null);

    const linkedStudy = buildStudy({ seriesId: 'series-1' });
    vi.spyOn(bibleStudyService, 'getCurrentStudy').mockResolvedValue(linkedStudy);
    vi.spyOn(bibleStudyService, 'getStudies').mockResolvedValue([linkedStudy]);
    vi.spyOn(bibleStudyService, 'getSeriesById').mockResolvedValue({
      ...buildSeries({ theme: 'Walk in the Light' }),
      lessons: [],
    });

    render(
      <MemoryRouter>
        <BibleStudyHome bookmarkedStudyIds={[]} />
      </MemoryRouter>
    );

    const img = await screen.findByAltText('Walk in the Light Banner');
    expect(img).toHaveAttribute('src', 'https://cdn.asf.org/light-banner.jpg');
    expect(await screen.findByText('Walk in the Light')).toBeInTheDocument();

    window.dispatchEvent(
      new CustomEvent(MEDIA_PLACEMENT_UPDATED_EVENT, {
        detail: { key: BIBLE_STUDY_THEME_PLACEMENT_KEY },
      })
    );

    await waitFor(() => {
      expect(getPlacementSpy).toHaveBeenCalledTimes(2);
    });
  });

  it('Test 5: Enforces permission scoping for Publicity Coordinator vs Bible Study Coordinator vs Librarian', async () => {
    const pubPerms = computeEffectivePermissions('Publicity Coordinator');
    const bsPerms = computeEffectivePermissions('Bible Study Coordinator');
    const libPerms = computeEffectivePermissions('Librarian');

    expect(pubPerms['bibleStudy.edit'] && pubPerms['media.edit']).toBe(true);
    expect(bsPerms['bibleStudy.edit']).toBe(true);
    expect(bsPerms['media.edit'] || bsPerms['media.upload']).toBe(false);
    expect(libPerms['bibleStudy.edit'] || libPerms['media.edit']).toBe(false);

    render(
      <SemesterThemePanel
        seriesList={[buildSeries()]}
        academicSessions={buildSessions()}
        isLoadingSeries={false}
        canEditThemeText={Boolean(bsPerms['bibleStudy.edit'])}
        canManageThemeBanner={Boolean(bsPerms['media.edit'] || bsPerms['media.upload'])}
        canViewMediaLibrary={Boolean(bsPerms['media.view'])}
        onSeriesUpdated={vi.fn().mockResolvedValue(undefined)}
        onOpenCreateSeries={vi.fn()}
      />
    );

    expect(document.getElementById('bs-save-theme-btn')).toBeInTheDocument();
    expect(document.getElementById('bs-banner-permission-notice')).toBeInTheDocument();
    expect(document.getElementById('bs-banner-controls')).not.toBeInTheDocument();
  });

  it('Test 6: BibleStudyHome P0 fixes (breadcrumb -> /home, no hardcoded sidebar cards, balanced layout, honest offline copy, studiesError Retry)', async () => {
    vi.spyOn(bibleStudyService, 'getCurrentStudy').mockResolvedValue(null);
    const getStudiesSpy = vi
      .spyOn(bibleStudyService, 'getStudies')
      .mockRejectedValueOnce(new Error('Network unavailable'))
      .mockResolvedValueOnce([buildStudy()]);
    vi.spyOn(bibleStudyService, 'listSeries').mockResolvedValue({
      series: [buildSeries()],
      meta: { total: 1, page: 1, limit: 5 },
    });

    render(
      <MemoryRouter>
        <BibleStudyHome isOfflineSimulated={true} bookmarkedStudyIds={[]} />
      </MemoryRouter>
    );

    fireEvent.click(document.getElementById('bible-study-breadcrumb-home')!);
    expect(mockNavigate).toHaveBeenCalledWith('/home');

    expect(document.getElementById('about-series-card')).not.toBeInTheDocument();
    expect(document.getElementById('fellowship-schedule-card')).not.toBeInTheDocument();
    expect(document.getElementById('bible-study-main-grid')?.className).not.toContain('lg:grid-cols-12');

    const offlineAlert = document.getElementById('study-offline-alert')!;
    expect(offlineAlert).toHaveTextContent(/are not cached offline/i);
    expect(offlineAlert).not.toHaveTextContent(/cached local study outlines/i);

    const retryBtn = await screen.findByRole('button', { name: /Retry/i });
    fireEvent.click(retryBtn);

    expect(await screen.findByText('Rooted in Christ')).toBeInTheDocument();
    expect(getStudiesSpy).toHaveBeenCalledTimes(2);
  });

  it('Test 7: BibleStudyHome uses date-aware Today / Upcoming / Current labels', async () => {
    vi.spyOn(bibleStudyService, 'listSeries').mockResolvedValue({
      series: [],
      meta: { total: 0, page: 1, limit: 5 },
    });

    const todayStudy = buildStudy({ id: 's-today', scheduledDate: getLocalTodayIso() });
    vi.spyOn(bibleStudyService, 'getCurrentStudy').mockResolvedValueOnce(todayStudy);
    vi.spyOn(bibleStudyService, 'getStudies').mockResolvedValueOnce([todayStudy]);

    const { unmount: u1 } = render(
      <MemoryRouter>
        <BibleStudyHome bookmarkedStudyIds={[]} />
      </MemoryRouter>
    );
    expect(await screen.findByText("Today's Bible Study")).toBeInTheDocument();
    expect(screen.getByText("Go to Today's Study")).toBeInTheDocument();
    u1();

    const futureStudy = buildStudy({ id: 's-future', scheduledDate: '2099-12-22' });
    vi.spyOn(bibleStudyService, 'getCurrentStudy').mockResolvedValueOnce(futureStudy);
    vi.spyOn(bibleStudyService, 'getStudies').mockResolvedValueOnce([futureStudy]);

    const { unmount: u2 } = render(
      <MemoryRouter>
        <BibleStudyHome bookmarkedStudyIds={[]} />
      </MemoryRouter>
    );
    expect(await screen.findByText('Upcoming Bible Study')).toBeInTheDocument();
    expect(screen.getByText('Open Upcoming Study')).toBeInTheDocument();
    u2();

    const pastStudy = buildStudy({ id: 's-past', scheduledDate: '2024-01-09' });
    vi.spyOn(bibleStudyService, 'getCurrentStudy').mockResolvedValueOnce(pastStudy);
    vi.spyOn(bibleStudyService, 'getStudies').mockResolvedValueOnce([pastStudy]);

    render(
      <MemoryRouter>
        <BibleStudyHome bookmarkedStudyIds={[]} />
      </MemoryRouter>
    );
    expect(await screen.findByText('Current Bible Study')).toBeInTheDocument();
    expect(screen.getByText('Open Current Study')).toBeInTheDocument();
  });

  it('Test 8: BibleStudyArchive displays error state with Retry recovery and filters out unpublished studies', async () => {
    const getStudiesSpy = vi
      .spyOn(bibleStudyService, 'getStudies')
      .mockRejectedValueOnce(new Error('Archive API down'))
      .mockResolvedValueOnce([
        buildStudy({ id: 'pub-1', title: 'Visible Published Outline', publicationStatus: 'published', isPublished: true }),
        buildStudy({ id: 'draft-1', title: 'Hidden Draft Outline', publicationStatus: 'draft', isPublished: false }),
      ]);

    render(
      <MemoryRouter>
        <BibleStudyArchive bookmarkedStudyIds={[]} />
      </MemoryRouter>
    );

    expect(await screen.findByText(/Unable to Load Study Archive/i)).toBeInTheDocument();
    fireEvent.click(document.getElementById('archive-retry-btn')!);

    expect(await screen.findByText('Visible Published Outline')).toBeInTheDocument();
    expect(screen.queryByText('Hidden Draft Outline')).not.toBeInTheDocument();
    expect(getStudiesSpy).toHaveBeenCalledTimes(2);
  });

  it('Test 9: BookmarksPage removes dummy placeholders, loads real bookmarks, and Home hides unpublished latestStudy', async () => {
    const { unmount } = render(
      <MemoryRouter>
        <BookmarksPage bookmarkedStudyIds={[]} bookmarkedHymnIds={[]} />
      </MemoryRouter>
    );

    expect(await screen.findByText('No Bookmarks Saved Yet')).toBeInTheDocument();
    expect(screen.queryByText('The Sermon on the Mount')).not.toBeInTheDocument();
    expect(screen.queryByText('Psalm 23')).not.toBeInTheDocument();
    expect(screen.queryByText(/Amazing Grace/i)).not.toBeInTheDocument();
    expect(document.getElementById('bookmarks-local-storage-notice')).toBeInTheDocument();
    unmount();

    localStorage.setItem('asf_bible_bookmarks', JSON.stringify(['john_3']));
    vi.spyOn(bibleStudyService, 'getStudies').mockResolvedValue([
      buildStudy({ id: 'study-real-1', title: 'Real Saved Study', publicationStatus: 'published', isPublished: true }),
      buildStudy({ id: 'study-draft-x', title: 'Hidden Draft Bookmark', publicationStatus: 'draft', isPublished: false }),
    ]);
    vi.spyOn(bibleStudyService, 'getStudyById').mockResolvedValue(null);
    vi.spyOn(hymnsService, 'getHymns').mockResolvedValue([
      {
        id: 'sop-1',
        number: 1,
        title: 'Come, Thou Long Expected Jesus',
        category: 'Advent',
        lyrics: ['Verse 1'],
      } as any,
    ]);

    const { unmount: unmountPopulated } = render(
      <MemoryRouter>
        <BookmarksPage
          bookmarkedStudyIds={['study-real-1', 'study-draft-x']}
          bookmarkedHymnIds={['sop-1']}
        />
      </MemoryRouter>
    );

    expect(await screen.findByText('Real Saved Study')).toBeInTheDocument();
    expect(screen.getByText('John 3')).toBeInTheDocument();
    expect(screen.getByText(/SOP 1: Come, Thou Long Expected Jesus/i)).toBeInTheDocument();
    expect(screen.queryByText('Hidden Draft Bookmark')).not.toBeInTheDocument();
    unmountPopulated();

    expect(isPublishedBibleStudy({ isPublished: false, publicationStatus: 'draft' })).toBe(false);
    vi.spyOn(bibleStudyService, 'getLatestStudy').mockResolvedValue(
      buildStudy({ id: 'unpub-home', title: 'Secret Unpublished Home Study', isPublished: false, publicationStatus: 'draft' })
    );
    vi.spyOn(eventsService, 'getEvents').mockResolvedValue([]);
    vi.spyOn(announcementsService, 'getAnnouncements').mockResolvedValue([]);

    render(
      <MemoryRouter>
        <Home
          currentUser={
            {
              id: 'm1',
              name: 'Member Test',
              email: 'm@futa.edu.ng',
              role: 'Member',
              roles: ['Member'],
              department: 'CSC',
              academicLevel: '300 Level',
              membershipStatus: 'Active Student',
            } as UserProfile
          }
        />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(bibleStudyService.getLatestStudy).toHaveBeenCalled();
    });
    expect(screen.queryByText('Secret Unpublished Home Study')).not.toBeInTheDocument();
  });

  it('Test 10: mediaService placement contracts and bibleStudyService.updateSeries contract in live mode', async () => {
    const putSpy = vi.spyOn(apiClient, 'put').mockResolvedValueOnce({
      success: true,
      data: {
        key: BIBLE_STUDY_THEME_PLACEMENT_KEY,
        asset: { id: 'a1', url: 'https://cdn.asf.org/a1.png', altText: 'Banner' },
      },
    } as any);

    const assigned = await adminMediaService.assignPlacement(BIBLE_STUDY_THEME_PLACEMENT_KEY, {
      assetId: 'a1',
    });
    expect(putSpy).toHaveBeenCalledWith(
      `/media/placements/${encodeURIComponent(BIBLE_STUDY_THEME_PLACEMENT_KEY)}`,
      { assetId: 'a1' }
    );
    expect(assigned?.url).toBe('https://cdn.asf.org/a1.png');

    const deleteSpy = vi.spyOn(apiClient, 'delete').mockRejectedValueOnce({
      statusCode: 405,
      code: 'METHOD_NOT_ALLOWED',
      message: 'Method Not Allowed',
    });

    await expect(
      adminMediaService.removePlacement(BIBLE_STUDY_THEME_PLACEMENT_KEY)
    ).rejects.toMatchObject({
      code: 'PLACEMENT_ENDPOINT_UNAVAILABLE',
    });
    expect(deleteSpy).toHaveBeenCalledWith(
      `/media/placements/${encodeURIComponent(BIBLE_STUDY_THEME_PLACEMENT_KEY)}`
    );

    const patchSpy = vi.spyOn(apiClient, 'patch').mockResolvedValueOnce({
      success: true,
      data: buildSeries({ theme: 'Grounded in Grace' }),
    } as any);

    const updatedSeries = await bibleStudyService.updateSeries('series-1', {
      theme: 'Grounded in Grace',
    });
    expect(patchSpy).toHaveBeenCalledWith('/bible-study/series/series-1', {
      theme: 'Grounded in Grace',
    });
    expect(updatedSeries.theme).toBe('Grounded in Grace');
  });

  it('Test 11: Semester Theme banner management lives inside AdminBibleStudyDashboard and not in AdminMediaLibrary', async () => {
    vi.spyOn(bibleStudyService, 'getStudies').mockResolvedValue([]);
    vi.spyOn(bibleStudyService, 'listImports').mockResolvedValue({
      imports: [],
      meta: { total: 0, page: 1, limit: 20 },
    });
    vi.spyOn(bibleStudyService, 'listSeries').mockResolvedValue({
      series: [buildSeries()],
      meta: { total: 1, page: 1, limit: 20 },
    });
    vi.spyOn(academicSessionsService, 'getAcademicSessions').mockResolvedValue(buildSessions());
    vi.spyOn(academicSessionsService, 'getActiveSession').mockResolvedValue(buildSessions()[0]);

    const { unmount } = render(
      <MemoryRouter>
        <AdminBibleStudyDashboard />
      </MemoryRouter>
    );

    expect(await screen.findByText(/Semester Theme & Visual Banner/i)).toBeInTheDocument();
    expect(document.getElementById('bs-semester-theme-panel')).toBeInTheDocument();
    expect(document.getElementById('bs-theme-banner-file-input')).toBeInTheDocument();
    unmount();

    vi.spyOn(adminMediaService, 'getMediaAssets').mockResolvedValue([
      {
        id: 'asset-1',
        title: 'Sunday Graphics',
        url: 'https://cdn.asf.org/sunday.jpg',
        createdAt: '2026-10-01T00:00:00Z',
      },
    ]);

    render(
      <MemoryRouter>
        <AdminMediaLibrary />
      </MemoryRouter>
    );

    expect(await screen.findByText('Sunday Graphics')).toBeInTheDocument();
    expect(screen.queryByText(/Bible Study theme image/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Use as Bible Study theme/i })).not.toBeInTheDocument();
  });
});
