/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import AnnouncementHome from '../AnnouncementHome';
import AnnouncementDetail from '../AnnouncementDetail';
import { announcementsService } from '../../services/announcements/announcements.service';
import { mockAnnouncements } from '../../data/announcementData';
import { APP_CONFIG } from '../../config/app.config';
import { apiClient } from '../../services/api/client';
import { Announcement } from '../../types';

function StatefulAnnouncementHarness({
  initialReadIds = [],
}: {
  initialReadIds?: string[];
}) {
  const [readIds, setReadIds] = useState<string[]>(initialReadIds);

  return (
    <Routes>
      <Route
        path="/announcements"
        element={
          <AnnouncementHome
            isOfflineSimulated={false}
            onToggleOffline={vi.fn()}
            readAnnouncementIds={readIds}
            onMarkAsRead={(id) =>
              setReadIds((prev) => (prev.includes(id) ? prev : [...prev, id]))
            }
            onMarkAllAsRead={(ids) =>
              setReadIds((prev) => Array.from(new Set([...prev, ...ids])))
            }
          />
        }
      />
      <Route
        path="/announcements/:announcementId"
        element={<div data-testid="detail-route">Navigated to Detail</div>}
      />
    </Routes>
  );
}

describe('Fellowship Notices (Announcements) Remediation', () => {
  const originalUseMock = APP_CONFIG.features.useMockServices;

  beforeEach(() => {
    APP_CONFIG.features.useMockServices = false;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    APP_CONFIG.features.useMockServices = originalUseMock;
  });

  it('ships empty mockAnnouncements and renders clean database empty state with no Official badge or unfiltered reset button', async () => {
    expect(mockAnnouncements).toEqual([]);
    vi.spyOn(announcementsService, 'getAnnouncements').mockResolvedValue([]);

    render(
      <MemoryRouter initialEntries={['/announcements']}>
        <StatefulAnnouncementHarness />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('No announcements yet.')).toBeInTheDocument();
    });

    expect(
      screen.getByText('Fellowship notices from the database will appear here once published.')
    ).toBeInTheDocument();
    expect(screen.queryByText('Official')).not.toBeInTheDocument();
    expect(screen.queryByText('View All Categories')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /0 Unread/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Mark all as read/i })).toBeDisabled();

    // Filtering shows the reset button
    fireEvent.change(screen.getByPlaceholderText(/Search announcements/i), {
      target: { value: 'nonexistent' },
    });
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /View All Categories/i })).toBeInTheDocument();
    });
  });

  it('filters out automated Vitest dummy records in live mode and normalizes dates & backend read state cleanly', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: [
        {
          id: 'vitest-seed-1',
          title: 'Vitest Integration Test Announcement',
          message: 'Automated test payload',
          publishedAt: '2026-12-06T00:00:00.000Z',
          status: 'Published',
        },
        {
          id: 'ann-real-1',
          title: 'Sunday Thanksgiving Service',
          message: 'Join us for Sunday thanksgiving service at the auditorium.',
          category: 'Service',
          published_at: '2026-12-06T00:00:00.000Z',
          authorName: 'Publicity Desk',
          is_read: false,
          status: 'Published',
        },
        {
          id: 'ann-real-2',
          title: 'Midweek Prayer Meeting',
          message: 'Prayer meeting holds at 5:00 PM.',
          category: 'Fellowship',
          publishedAt: '2026-12-07T14:30:00.000Z',
          isRead: true,
          status: 'Published',
        },
      ],
    } as any);

    const items = await announcementsService.getAnnouncements();
    expect(items).toHaveLength(2);
    expect(items.some((a) => /vitest/i.test(a.title))).toBe(false);
    expect(items[0].publishedAt).toBe('2026-12-06T00:00:00.000Z');
    expect(items[0].isRead).toBe(false);
    expect(items[1].isRead).toBe(true);

    // Offline in live mode must not return dummy data
    const offlineItems = await announcementsService.getAnnouncements({
      isOfflineSimulated: true,
    });
    expect(offlineItems).toEqual([]);
  });

  it('formats announcement dates cleanly without 0000z/000Z leaks and supports Unread filter, per-card Mark as read, and Mark all as read', async () => {
    const liveNotices: Announcement[] = [
      {
        id: 'notice-1',
        title: 'Workers Retreat Registration',
        excerpt: 'Register before Friday evening.',
        content: 'Register before Friday evening.',
        category: 'Administrative',
        publishedAt: '2026-12-06T00:00:00.000Z',
        author: 'General Secretary',
        isRead: false,
      },
      {
        id: 'notice-2',
        title: 'Evangelism Outreach',
        excerpt: 'Meet at the fellowship gate by 4 PM.',
        content: 'Meet at the fellowship gate by 4 PM.',
        category: 'Fellowship',
        publishedAt: '2026-12-07T14:30:00.000Z',
        author: 'Evangelism Unit',
        isRead: false,
      },
      {
        id: 'notice-3',
        title: 'Choir Rehearsal',
        excerpt: 'Rehearsal starts 5 PM prompt.',
        content: 'Rehearsal starts 5 PM prompt.',
        category: 'Service',
        publishedAt: '2026-12-05',
        author: 'Choir Coordinator',
        isRead: true,
      },
    ];

    vi.spyOn(announcementsService, 'getAnnouncements').mockResolvedValue(liveNotices);

    render(
      <MemoryRouter initialEntries={['/announcements']}>
        <StatefulAnnouncementHarness />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Workers Retreat Registration')).toBeInTheDocument();
    });

    // Ensure no raw ISO strings or 000Z/0000z leaks
    expect(screen.queryByText(/000Z/i)).not.toBeInTheDocument();
    expect(screen.getByText('Dec 6, 2026')).toBeInTheDocument();
    expect(screen.getByText('Dec 7, 2026 · 3:30 PM')).toBeInTheDocument();
    expect(screen.getByText('Dec 5, 2026')).toBeInTheDocument();

    // True unread count (2 unread out of 3)
    const unreadBtn = screen.getByRole('button', { name: /2 Unread/i });
    expect(unreadBtn).toBeEnabled();

    // Toggle Unread filter -> hides Choir Rehearsal
    fireEvent.click(unreadBtn);
    expect(unreadBtn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByText('Choir Rehearsal')).not.toBeInTheDocument();
    expect(screen.getByText('Workers Retreat Registration')).toBeInTheDocument();

    // Click per-card Mark as read without navigating to detail page
    const cardMarkReadBtn = document.getElementById('mark-read-btn-notice-1')!;
    fireEvent.click(cardMarkReadBtn);
    expect(screen.queryByTestId('detail-route')).not.toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /1 Unread/i })).toBeInTheDocument();
    });

    // Click Mark all as read -> clears remaining unread count and shows full feed again
    const markAllBtn = screen.getByRole('button', { name: /Mark all as read/i });
    fireEvent.click(markAllBtn);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /0 Unread/i })).toBeDisabled();
      expect(screen.getByRole('button', { name: /Mark all as read/i })).toBeDisabled();
    });
    expect(screen.getByText('Choir Rehearsal')).toBeInTheDocument();
  });

  it('renders AnnouncementDetail without the green Verified Official Notice badge and formats date cleanly', async () => {
    vi.spyOn(announcementsService, 'getAnnouncementById').mockResolvedValue({
      id: 'notice-detail-1',
      title: 'Semester Prayer Chain',
      excerpt: 'Join the 24-hour prayer chain.',
      content: 'Join the 24-hour prayer chain across all halls.',
      category: 'Fellowship',
      publishedAt: '2026-12-06T00:00:00.000Z',
      author: 'Prayer Coordinator',
    });

    render(
      <MemoryRouter initialEntries={['/announcements/notice-detail-1']}>
        <Routes>
          <Route
            path="/announcements/:announcementId"
            element={
              <AnnouncementDetail isOfflineSimulated={false} onMarkAsRead={vi.fn()} />
            }
          />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Semester Prayer Chain')).toBeInTheDocument();
    });

    expect(screen.getByText('Dec 6, 2026')).toBeInTheDocument();
    expect(screen.queryByText(/000Z/i)).not.toBeInTheDocument();
    expect(screen.queryByText('Verified Official Notice')).not.toBeInTheDocument();
  });
});
