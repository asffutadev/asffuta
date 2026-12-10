/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, Outlet } from 'react-router-dom';
import {
  holyEucharistService,
  resetHolyEucharistServiceForTest,
} from '../../services/holyEucharist/holyEucharist.service';
import { holyEucharistCacheService } from '../../services/holyEucharist/holyEucharistCache.service';
import {
  HolyEucharistActivationState,
  HolyEucharistContent,
  HolyEucharistVersionDetail,
  HolyEucharistVersionSummary,
  PublishedHolyEucharist,
} from '../../types/holyEucharist';
import HolyEucharistReader from '../HolyEucharistReader';
import { AdminHolyEucharist } from '../admin/AdminHolyEucharist';
import Header from '../../components/Header';

function jsonResponse(body: unknown, status: number = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function buildSampleContent(): HolyEucharistContent {
  return {
    schemaVersion: 1,
    sections: [
      {
        id: 'sec-2',
        title: 'THE LITURGY OF THE WORD',
        kind: 'main_order',
        order: 1,
        sourcePageRange: { startPage: 6, endPage: 10 },
        seasonTags: [],
        nodes: [
          {
            id: 'node-collect-rubric',
            type: 'rubric',
            text: '(The President says the Collect)',
            order: 1,
            sourcePageRange: { startPage: 6, endPage: 6 },
            seasonTags: [],
            needsReview: false,
            reviewNotes: [],
          },
          {
            id: 'node-collect-head',
            type: 'heading',
            text: 'Then follows the Collect for the Day',
            order: 0,
            sourcePageRange: { startPage: 6, endPage: 6 },
            seasonTags: [],
            needsReview: false,
            reviewNotes: [],
          },
        ],
      },
      {
        id: 'sec-1',
        title: 'THE PREPARATION',
        kind: 'main_order',
        order: 0,
        sourcePageRange: { startPage: 2, endPage: 5 },
        seasonTags: [],
        nodes: [
          {
            id: 'node-prep-heading',
            type: 'heading',
            text: 'COLLECT FOR PURITY',
            order: 0,
            sourcePageRange: { startPage: 2, endPage: 2 },
            seasonTags: [],
            needsReview: false,
            reviewNotes: [],
          },
          {
            id: 'node-rubric-1',
            type: 'rubric',
            text: 'A Hymn may be sung',
            order: 1,
            sourcePageRange: { startPage: 2, endPage: 2 },
            seasonTags: [],
            needsReview: false,
            reviewNotes: [],
          },
          {
            id: 'node-pres-1',
            type: 'speaker_line',
            speaker: 'President',
            text: 'The Lord be with you',
            order: 2,
            sourcePageRange: { startPage: 2, endPage: 2 },
            seasonTags: [],
            needsReview: false,
            reviewNotes: [],
          },
          {
            id: 'node-all-1',
            type: 'speaker_line',
            speaker: 'All',
            text: 'And also with you',
            order: 3,
            sourcePageRange: { startPage: 2, endPage: 2 },
            seasonTags: [],
            needsReview: false,
            reviewNotes: [],
          },
          {
            id: 'node-alt-group-1',
            type: 'alternative_group',
            label: 'Opening Sentences',
            order: 4,
            sourcePageRange: { startPage: 3, endPage: 4 },
            seasonTags: [],
            needsReview: false,
            reviewNotes: [],
            branches: [
              {
                id: 'branch-alt-advent',
                label: 'Advent / Lent',
                order: 1,
                enabled: true,
                primary: false,
                nodes: [
                  {
                    id: 'node-advent-text',
                    type: 'text',
                    text: 'Bless the Lord who forgives our sins,',
                    order: 0,
                    sourcePageRange: { startPage: 3, endPage: 3 },
                    seasonTags: ['advent', 'lent'],
                    needsReview: false,
                    reviewNotes: [],
                  },
                ],
              },
              {
                id: 'branch-primary',
                label: 'General Opening Sentence',
                order: 0,
                enabled: true,
                primary: true,
                nodes: [
                  {
                    id: 'node-primary-text',
                    type: 'text',
                    text: 'I will bless the Lord at all times.',
                    order: 0,
                    sourcePageRange: { startPage: 3, endPage: 3 },
                    seasonTags: [],
                    needsReview: false,
                    reviewNotes: [],
                  },
                ],
              },
              {
                id: 'branch-disabled',
                label: 'Disabled Seasonal Form',
                order: 2,
                enabled: false,
                primary: false,
                nodes: [
                  {
                    id: 'node-disabled-text',
                    type: 'text',
                    text: 'Disabled branch text must stay hidden from members.',
                    order: 0,
                    sourcePageRange: { startPage: 4, endPage: 4 },
                    seasonTags: ['christmas'],
                    needsReview: false,
                    reviewNotes: [],
                  },
                ],
              },
            ],
          },
          {
            id: 'node-unresolved-marker',
            type: 'alternative_marker',
            text: 'OR ungrouped alternative line',
            order: 5,
            sourcePageRange: { startPage: 5, endPage: 5 },
            seasonTags: [],
            needsReview: true,
            reviewNotes: ['Group into an alternative_group before approval.'],
          },
        ],
      },
    ],
  };
}

function buildVersionDetail(
  overrides: Partial<HolyEucharistVersionDetail> = {}
): HolyEucharistVersionDetail {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    document: {
      id: '22222222-2222-4222-8222-222222222222',
      slug: 'anglican-holy-communion',
      title: 'The Order for Holy Communion or the Eucharist',
    },
    version: 1,
    status: 'draft',
    pageCount: 29,
    sha256: 'a'.repeat(64),
    originalPdf: {
      id: '33333333-3333-4333-8333-333333333333',
      filename: 'anglican-holy-communion.pdf',
      mimeType: 'application/pdf',
      bytes: 123456,
      resourceType: 'raw',
      format: 'pdf',
      provider: 'cloudinary',
      publicId: 'holy-eucharist/anglican-holy-communion',
      url: 'https://res.cloudinary.com/example/raw/upload/anglican-holy-communion.pdf',
    },
    createdBy: '44444444-4444-4444-8444-444444444444',
    approvedBy: null,
    approvedAt: null,
    publishedAt: null,
    createdAt: '2026-12-10T08:00:00.000Z',
    updatedAt: '2026-12-10T08:05:00.000Z',
    content: buildSampleContent(),
    extractionWarnings: ['Review unresolved OR markers before approval.'],
    ...overrides,
  };
}

function toSummary(detail: HolyEucharistVersionDetail): HolyEucharistVersionSummary {
  const { content: _c, extractionWarnings: _w, ...rest } = detail;
  return {
    ...rest,
    originalPdf: {
      id: detail.originalPdf.id,
      filename: detail.originalPdf.filename,
      mimeType: detail.originalPdf.mimeType,
      bytes: detail.originalPdf.bytes,
      resourceType: detail.originalPdf.resourceType,
      format: detail.originalPdf.format,
    },
  };
}

describe('Holy Eucharist Backend Integration Contract', () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetHolyEucharistServiceForTest();
    vi.restoreAllMocks();
    Element.prototype.scrollIntoView = vi.fn();
    window.scrollTo = vi.fn();
    window.scrollBy = vi.fn();
  });

  it('hides navigation when unavailable and renders dedicated unavailable state on direct /holy-eucharist access', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/holy-eucharist/availability')) {
        return jsonResponse({
          success: true,
          message: 'Holy Eucharist availability retrieved',
          data: {
            available: false,
            enabledAt: null,
            expiresAt: null,
            disabledAt: null,
          } satisfies HolyEucharistActivationState,
        });
      }
      return jsonResponse({ success: false, error: { code: 'NOT_FOUND', message: 'Not found', details: null } }, 404);
    });

    render(
      <MemoryRouter initialEntries={['/holy-eucharist']}>
        <Header onMenuClick={() => {}} unreadCount={0} />
        <Routes>
          <Route path="/holy-eucharist" element={<HolyEucharistReader />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('holy-eucharist-unavailable')).toBeInTheDocument();
    });

    expect(screen.queryByText('Holy Eucharist')).not.toBeInTheDocument();
    expect(screen.queryByText('COLLECT FOR PURITY')).not.toBeInTheDocument();
    // Should never call GET /holy-eucharist content when /availability returned false
    expect(fetchMock.mock.calls.some(([u]) => String(u).endsWith('/api/holy-eucharist'))).toBe(false);
  });

  it('shows navigation when active, renders ascending-order backend content, rubrics, and More options alternatives', async () => {
    const published: PublishedHolyEucharist = {
      document: {
        slug: 'anglican-holy-communion',
        title: 'THE ORDER FOR HOLY COMMUNION OR THE EUCHARIST',
      },
      version: {
        number: 2,
        publishedAt: '2026-12-10T08:00:00.000Z',
      },
      activation: {
        enabledAt: '2026-12-10T08:00:00.000Z',
        expiresAt: '2099-12-12T08:00:00.000Z',
      },
      content: buildSampleContent(),
    };

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      expect(init?.credentials).toBe('include');
      const url = String(input);
      if (url.endsWith('/holy-eucharist/availability')) {
        return jsonResponse({
          success: true,
          message: 'Holy Eucharist availability retrieved',
          data: {
            available: true,
            enabledAt: published.activation.enabledAt,
            expiresAt: published.activation.expiresAt,
            disabledAt: null,
          },
        });
      }
      if (url.endsWith('/holy-eucharist')) {
        return jsonResponse({
          success: true,
          message: 'Holy Eucharist content retrieved',
          data: published,
        });
      }
      return jsonResponse({ success: false, error: { code: 'NOT_FOUND', message: 'Not found', details: null } }, 404);
    });

    render(
      <MemoryRouter initialEntries={['/holy-eucharist']}>
        <Header onMenuClick={() => {}} unreadCount={0} />
        <Routes>
          <Route path="/holy-eucharist" element={<HolyEucharistReader />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('COLLECT FOR PURITY')).toBeInTheDocument();
    });

    // Header nav item appears when active
    expect(screen.getByText('Holy Eucharist')).toBeInTheDocument();

    // Ascending order: sec-1 (order 0) appears before sec-2 (order 1)
    const prepSection = document.getElementById('eucharist-section-sec-1')!;
    const wordSection = document.getElementById('eucharist-section-sec-2')!;
    expect(
      prepSection.compareDocumentPosition(wordSection) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();

    // Rubric muted grey italic
    const rubricEl = screen.getByText('A Hymn may be sung');
    expect(rubricEl).toHaveClass('italic', 'text-[#6B6661]');

    // Speaker lines
    expect(screen.getByText('President')).toBeInTheDocument();
    expect(screen.getByText('The Lord be with you')).toBeInTheDocument();
    expect(screen.getByText('All')).toBeInTheDocument();
    expect(screen.getByText('And also with you')).toBeInTheDocument();

    // Unresolved alternative_marker never renders as ordinary mandatory reading text
    expect(screen.queryByText('OR ungrouped alternative line')).not.toBeInTheDocument();

    // Alternative group shows enabled primary branch first and hides disabled branches
    expect(screen.getByText('I will bless the Lord at all times.')).toBeInTheDocument();
    expect(screen.queryByText('Bless the Lord who forgives our sins,')).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId('more-options-btn-node-alt-group-1'));
    expect(screen.queryByTestId('select-alt-branch-disabled')).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId('select-alt-branch-alt-advent'));
    expect(screen.getByText('Bless the Lord who forgives our sins,')).toBeInTheDocument();

    // Versioned cache stores published edition by slug & version number
    const meta = await holyEucharistCacheService.getMetadata();
    expect(meta.slug).toBe('anglican-holy-communion');
    expect(meta.versionNumber).toBe(2);
  });

  it('handles 503 HOLY_EUCHARIST_UNAVAILABLE as unavailable state without falling back to cached or mock text', async () => {
    // Pre-populate cache with a previous published edition
    await holyEucharistCacheService.setCachedPublished({
      document: { slug: 'anglican-holy-communion', title: 'Cached Title' },
      version: { number: 1, publishedAt: '2026-12-01T08:00:00.000Z' },
      activation: {
        enabledAt: '2026-12-01T08:00:00.000Z',
        expiresAt: '2026-12-03T08:00:00.000Z',
      },
      content: buildSampleContent(),
    });

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/holy-eucharist/availability')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: {
            available: true,
            enabledAt: '2026-12-10T08:00:00.000Z',
            expiresAt: '2099-12-12T08:00:00.000Z',
            disabledAt: null,
          },
        });
      }
      if (url.endsWith('/holy-eucharist')) {
        return jsonResponse(
          {
            success: false,
            error: {
              code: 'HOLY_EUCHARIST_UNAVAILABLE',
              message: 'Holy Eucharist is currently unavailable',
              details: null,
            },
          },
          503
        );
      }
      return jsonResponse({}, 404);
    });

    render(
      <MemoryRouter initialEntries={['/holy-eucharist']}>
        <HolyEucharistReader />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('holy-eucharist-unavailable')).toBeInTheDocument();
    });

    // Cached text is NOT exposed when server returns 503, and cache itself stays preserved
    expect(screen.queryByText('COLLECT FOR PURITY')).not.toBeInTheDocument();
    const cacheMeta = await holyEucharistCacheService.getMetadata();
    expect(cacheMeta.versionNumber).toBe(1);
  });

  it('supports Publicity Coordinator upload, draft save, 409 review preservation, separate approve/publish, and 48h activation', async () => {
    let activationState: HolyEucharistActivationState = {
      available: false,
      enabledAt: null,
      expiresAt: null,
      disabledAt: null,
    };

    const initialDraft = buildVersionDetail();
    let versionsStore: HolyEucharistVersionDetail[] = [initialDraft];
    let savedPutPayload: unknown = null;

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      const method = (init?.method || 'GET').toUpperCase();

      if (url.endsWith('/holy-eucharist/availability') || (url.endsWith('/holy-eucharist/admin/activation') && method === 'GET')) {
        return jsonResponse({ success: true, message: 'OK', data: activationState });
      }

      if (url.endsWith('/holy-eucharist/admin/activation') && method === 'PUT') {
        const body = JSON.parse(String(init?.body || '{}'));
        if (body.enabled && !versionsStore.some((v) => v.status === 'published')) {
          return jsonResponse(
            {
              success: false,
              error: {
                code: 'HOLY_EUCHARIST_NOT_PUBLISHED',
                message: 'No published version available',
                details: null,
              },
            },
            409
          );
        }
        activationState = body.enabled
          ? {
              available: true,
              enabledAt: '2026-12-10T09:00:00.000Z',
              expiresAt: '2099-12-12T09:00:00.000Z',
              disabledAt: null,
            }
          : {
              available: false,
              enabledAt: activationState.enabledAt,
              expiresAt: activationState.expiresAt,
              disabledAt: '2026-12-10T10:00:00.000Z',
            };
        return jsonResponse({ success: true, message: 'OK', data: activationState });
      }

      if (url.includes('/holy-eucharist/admin/versions?') && method === 'GET') {
        return jsonResponse({
          success: true,
          message: 'Versions retrieved',
          data: versionsStore.map(toSummary),
          meta: { total: versionsStore.length, page: 1, limit: 20 },
        });
      }

      if (url.endsWith('/holy-eucharist/admin/versions') && method === 'POST') {
        // Must send FormData without manual Content-Type header
        expect(init?.body).toBeInstanceOf(FormData);
        const headers = init?.headers as Record<string, string>;
        expect(headers['Content-Type']).toBeUndefined();

        const uploaded = buildVersionDetail({
          id: '99999999-9999-4999-8999-999999999999',
          version: 2,
          status: 'draft',
          originalPdf: {
            ...initialDraft.originalPdf,
            filename: 'new-eucharist-upload.pdf',
          },
          extractionWarnings: ['Check Prayer of Consecration line break on p. 14.'],
        });
        versionsStore = [uploaded, ...versionsStore];
        return jsonResponse(
          {
            success: true,
            message: 'Imported',
            data: {
              version: uploaded,
              extractionWarnings: uploaded.extractionWarnings,
            },
          },
          201
        );
      }

      if (url.endsWith('/approve') && method === 'POST') {
        const id = url.split('/').slice(-2)[0];
        const target = versionsStore.find((v) => v.id === id)!;
        const hasMarker = target.content.sections.some((s) =>
          s.nodes.some((n) => n.type === 'alternative_marker' || n.needsReview)
        );
        if (hasMarker) {
          return jsonResponse(
            {
              success: false,
              error: {
                code: 'HOLY_EUCHARIST_REVIEW_REQUIRED',
                message: 'Resolve review items first',
                details: {
                  issues: ['Section THE PREPARATION contains an unresolved alternative_marker.'],
                },
              },
            },
            409
          );
        }
        const approved: HolyEucharistVersionDetail = {
          ...target,
          status: 'approved',
          approvedAt: '2026-12-10T09:10:00.000Z',
        };
        versionsStore = versionsStore.map((v) => (v.id === id ? approved : v));
        return jsonResponse({ success: true, message: 'Approved', data: approved });
      }

      if (url.endsWith('/publish') && method === 'POST') {
        const id = url.split('/').slice(-2)[0];
        versionsStore = versionsStore.map((v) => {
          if (v.id === id) {
            return { ...v, status: 'published', publishedAt: '2026-12-10T09:15:00.000Z' };
          }
          if (v.status === 'published') {
            return { ...v, status: 'archived' };
          }
          return v;
        });
        const pub = versionsStore.find((v) => v.id === id)!;
        return jsonResponse({ success: true, message: 'Published', data: pub });
      }

      if (url.includes('/holy-eucharist/admin/versions/') && method === 'PUT') {
        const id = url.split('/').pop()!;
        savedPutPayload = JSON.parse(String(init?.body || '{}'));
        const body = savedPutPayload as { content: HolyEucharistContent };
        versionsStore = versionsStore.map((v) =>
          v.id === id ? { ...v, content: body.content } : v
        );
        return jsonResponse({
          success: true,
          message: 'Updated',
          data: versionsStore.find((v) => v.id === id)!,
        });
      }

      if (url.includes('/holy-eucharist/admin/versions/') && method === 'GET') {
        const id = url.split('/').pop()!;
        const detail = versionsStore.find((v) => v.id === id);
        return jsonResponse({ success: true, message: 'OK', data: detail });
      }

      return jsonResponse({}, 404);
    });

    render(
      <MemoryRouter initialEntries={['/admin/holy-eucharist']}>
        <Routes>
          <Route element={<Outlet context={{ hasPermission: () => true }} />}>
            <Route path="/admin/holy-eucharist" element={<AdminHolyEucharist />} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Disabled (Hidden from Members)')).toBeInTheDocument();
      expect(screen.getAllByText(/anglican-holy-communion\.pdf/i).length).toBeGreaterThanOrEqual(1);
    });

    // Reader Preview works while member activation is off
    fireEvent.click(screen.getByRole('tab', { name: /Reader Preview/i }));
    expect(screen.getByText(/Coordinator Preview Mode/i)).toBeInTheDocument();
    expect(screen.getByTestId('preview-alt-marker-node-unresolved-marker')).toBeInTheDocument();

    // Upload a new PDF -> creates Draft v2 and shows extractionWarnings without auto-enabling
    fireEvent.click(screen.getByRole('tab', { name: /Manage Content/i }));
    const fileInput = document.getElementById('eucharist-pdf-file-input') as HTMLInputElement;
    const pdfFile = new File(['%PDF-1.4 sample'], 'new-eucharist-upload.pdf', {
      type: 'application/pdf',
    });

    await act(async () => {
      fireEvent.change(fileInput, { target: { files: [pdfFile] } });
    });

    await waitFor(() => {
      expect(screen.getByText('Check Prayer of Consecration line break on p. 14.')).toBeInTheDocument();
    });
    expect(screen.getByText('Disabled (Hidden from Members)')).toBeInTheDocument();

    // Attempt approval while unresolved marker exists -> 409 preserves draft & shows details.issues
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Approve Draft/i }));
    });

    await waitFor(() => {
      expect(
        screen.getByText('Section THE PREPARATION contains an unresolved alternative_marker.')
      ).toBeInTheDocument();
    });

    // Convert unresolved OR marker to alternative_group, save draft, then approve & publish separately
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Convert to Alternative Group/i }));
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Save Draft/i }));
    });

    await waitFor(() => {
      expect(savedPutPayload).not.toBeNull();
    });

    // Verify strict schema payload keys sent in PUT
    const putContent = (savedPutPayload as { content: HolyEucharistContent }).content;
    expect(putContent.schemaVersion).toBe(1);
    expect(putContent.sections[0]).toHaveProperty('sourcePageRange');
    expect(putContent.sections[0]).toHaveProperty('seasonTags');
    expect(putContent.sections[0].nodes[0]).toHaveProperty('needsReview');
    expect(putContent.sections[0].nodes[0]).toHaveProperty('reviewNotes');

    // Separate Approve step
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Approve Draft/i }));
    });
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Publish Version/i })).toBeInTheDocument();
    });
    // Still disabled for members until Publish + Activate
    expect(screen.getByText('Disabled (Hidden from Members)')).toBeInTheDocument();

    // Separate Publish step
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Publish Version/i }));
    });
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Create Revision/i })).toBeInTheDocument();
    });

    // Now Enable for 48 Hours succeeds
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Enable for 48 Hours/i }));
    });
    await waitFor(() => {
      expect(screen.getByText('Active for Members')).toBeInTheDocument();
    });
  });

  it('displays access restriction cleanly when backend returns 403 OFFICE_REQUIRED', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/holy-eucharist/availability')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: { available: false, enabledAt: null, expiresAt: null, disabledAt: null },
        });
      }
      return jsonResponse(
        {
          success: false,
          error: {
            code: 'OFFICE_REQUIRED',
            message: 'Publicity coordinator office is required.',
            details: null,
          },
        },
        403
      );
    });

    render(
      <MemoryRouter initialEntries={['/admin/holy-eucharist']}>
        <Routes>
          <Route element={<Outlet context={{ hasPermission: () => false }} />}>
            <Route path="/admin/holy-eucharist" element={<AdminHolyEucharist />} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Publicity Coordinator Authorization Required')).toBeInTheDocument();
    });
  });

  it('removes obsolete versioned cache entries when caching a new published version', async () => {
    const mockCache = {
      match: vi.fn(),
      put: vi.fn().mockResolvedValue(undefined),
      delete: vi.fn().mockResolvedValue(true),
      keys: vi.fn().mockResolvedValue([
        { url: 'http://localhost:3000/__pwa-cache/holy-eucharist/anglican-holy-communion/v1.json' },
      ]),
    };
    (window.caches.open as any) = vi.fn().mockResolvedValue(mockCache);

    await holyEucharistCacheService.setCachedPublished({
      document: { slug: 'anglican-holy-communion', title: 'Title v2' },
      version: { number: 2, publishedAt: '2026-12-10T10:00:00.000Z' },
      activation: { enabledAt: null, expiresAt: null },
      content: buildSampleContent(),
    });

    expect(mockCache.delete).toHaveBeenCalled();
  });

  it('maintains active open reader session and displays notice when activation expires while reading', async () => {
    const published: PublishedHolyEucharist = {
      document: { slug: 'anglican-holy-communion', title: 'Liturgy' },
      version: { number: 1, publishedAt: '2026-12-10T08:00:00.000Z' },
      activation: { enabledAt: '2026-12-10T08:00:00.000Z', expiresAt: '2026-12-10T09:00:00.000Z' },
      content: buildSampleContent(),
    };

    let isAvailable = true;
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/holy-eucharist/availability')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: { available: isAvailable, enabledAt: '2026-12-10T08:00:00.000Z', expiresAt: '2026-12-10T09:00:00.000Z', disabledAt: null },
        });
      }
      if (url.endsWith('/holy-eucharist')) {
        return jsonResponse({ success: true, message: 'OK', data: published });
      }
      return jsonResponse({}, 404);
    });

    render(
      <MemoryRouter initialEntries={['/holy-eucharist']}>
        <HolyEucharistReader />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('COLLECT FOR PURITY')).toBeInTheDocument();
    });

    isAvailable = false;
    await act(async () => {
      await holyEucharistService.syncAvailabilityFromBackend(true);
    });

    await waitFor(() => {
      expect(screen.getByText('COLLECT FOR PURITY')).toBeInTheDocument();
      expect(document.getElementById('holy-eucharist-expired-notice')).toBeInTheDocument();
    });
  });
});
