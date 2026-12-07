/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { eventsService, normalizeEvent } from '../events/events.service';
import { APP_CONFIG } from '../../config/app.config';
import { apiClient } from '../api/client';

describe('Events Service', () => {
  const originalUseMock = APP_CONFIG.features.useMockServices;

  beforeEach(() => {
    APP_CONFIG.features.useMockServices = true;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    APP_CONFIG.features.useMockServices = originalUseMock;
  });

  it('should fetch upcoming events in mock mode', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-01T12:00:00.000Z'));
    const events = await eventsService.getUpcomingEvents();
    expect(Array.isArray(events)).toBe(true);
    expect(events.length).toBeGreaterThan(0);
    events.forEach(ev => {
      expect(ev.location).toBeDefined();
      expect(ev.startTime).toBeDefined();
    });
  });

  it('should fetch past events in mock mode', async () => {
    const pastEvents = await eventsService.getPastEvents();
    expect(Array.isArray(pastEvents)).toBe(true);
  });

  it('should fetch featured event or return null gracefully', async () => {
    const featured = await eventsService.getFeaturedEvent();
    if (featured) {
      expect(featured.id).toBeDefined();
      expect(featured.title).toBeDefined();
      expect(featured.location).toBeDefined();
    }
  });

  it('should fetch public upcoming events from the public contract', async () => {
    APP_CONFIG.features.useMockServices = false;
    const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValue({
      success: true,
      data: {
        events: [{
          id: 'public-event-1',
          title: 'Public Gathering',
          startTime: '2026-12-13T08:00:00.000Z',
          location: 'ASF Glory Tabernacle',
          status: 'Published',
        }, {
          id: 'public-event-2',
          title: 'Location Pending',
          startTime: '2026-12-14T08:00:00.000Z',
          location: null,
          status: 'Published',
        }],
      },
    } as any);

    const events = await eventsService.getPublicUpcomingEvents();

    expect(getSpy).toHaveBeenCalledWith('/public/events?filter=upcoming&page=1&limit=20');
    expect(events).toHaveLength(2);
    expect(events[0].title).toBe('Public Gathering');
    expect(events[1].location).toBe('');
    expect(events[1].startTime).toBe('2026-12-14T08:00:00.000Z');
  });

  it('should preserve an explicit empty public upcoming-event response', async () => {
    APP_CONFIG.features.useMockServices = false;
    vi.spyOn(apiClient, 'get').mockResolvedValue({
      success: true,
      data: { events: [] },
    } as any);

    await expect(eventsService.getPublicUpcomingEvents()).resolves.toEqual([]);
  });

  it('should reject malformed public event responses and records', async () => {
    APP_CONFIG.features.useMockServices = false;
    const getSpy = vi.spyOn(apiClient, 'get');

    getSpy.mockResolvedValueOnce({
      success: true,
      data: { events: {} },
    } as any);
    await expect(eventsService.getPublicUpcomingEvents()).rejects.toThrow(
      'Public events endpoint returned an invalid response'
    );

    getSpy.mockResolvedValueOnce({
      success: true,
      data: { events: [{ title: 'Missing required identifier', startTime: '2026-12-14T08:00:00.000Z' }] },
    } as any);
    await expect(eventsService.getPublicUpcomingEvents()).rejects.toThrow(
      'Public events endpoint returned an invalid event'
    );
  });

  it('should propagate public-event network failures', async () => {
    APP_CONFIG.features.useMockServices = false;
    const networkError = {
      statusCode: 500,
      code: 'NETWORK_ERROR',
      message: 'Network request failed',
    };
    vi.spyOn(apiClient, 'get').mockRejectedValue(networkError);

    await expect(eventsService.getPublicUpcomingEvents()).rejects.toBe(networkError);
  });

  it('should fetch public featured event or return null on no featured event', async () => {
    APP_CONFIG.features.useMockServices = false;
    const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValue({
      success: true,
      data: null,
    } as any);

    await expect(eventsService.getPublicFeaturedEvent()).resolves.toBeNull();
    expect(getSpy).toHaveBeenCalledWith('/public/events/featured');
  });

  it('should reject malformed public featured-event responses', async () => {
    APP_CONFIG.features.useMockServices = false;
    vi.spyOn(apiClient, 'get').mockResolvedValue({
      success: true,
      data: { title: 'Missing required fields' },
    } as any);

    await expect(eventsService.getPublicFeaturedEvent()).rejects.toThrow(
      'Public events endpoint returned an invalid event'
    );
  });

  it('should filter events by category', async () => {
    const worshipEvents = await eventsService.getEvents({ category: 'Worship' });
    worshipEvents.forEach(evt => {
      expect(evt.category).toBe('Worship');
    });
  });

  it('should filter events by search query', async () => {
    const results = await eventsService.getEvents({ searchQuery: 'worship' });
    expect(results.length).toBeGreaterThan(0);
    results.forEach(evt => {
      const match = 
        evt.title.toLowerCase().includes('worship') ||
        (evt.description && evt.description.toLowerCase().includes('worship')) ||
        evt.category.toLowerCase().includes('worship') ||
        (evt.location && evt.location.toLowerCase().includes('worship')) ||
        (evt.theme && evt.theme.toLowerCase().includes('worship'));
      expect(match).toBe(true);
    });
  });

  it('should retrieve event by ID or return null if not found', async () => {
    const existing = await eventsService.getEventById('evt-01');
    expect(existing).not.toBeNull();
    expect(existing?.id).toBe('evt-01');

    const nonExistent = await eventsService.getEventById('non-existent-id-999');
    expect(nonExistent).toBeNull();
  });

  it('should fetch calendar semester schedule items', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-01T12:00:00.000Z'));
    const schedule = await eventsService.getSemesterSchedule();
    expect(Array.isArray(schedule)).toBe(true);
    expect(schedule.length).toBeGreaterThan(0);
  });

  it('should support cancellation of an event', async () => {
    const cancelled = await eventsService.cancelEvent('evt-02');
    expect(cancelled.status).toBe('Cancelled');
  });

  it('normalizes confirmed guestMinister and programType fields directly', () => {
    const normalized = normalizeEvent({
      id: 'prog-1',
      title: 'Word & Spirit Summit',
      programType: 'Special Program',
      guestMinister: 'Pastor Adeyemi',
      location: 'Main Sanctuary',
      startTime: '2026-12-01T16:00:00Z',
    });

    expect(normalized.programType).toBe('Special Program');
    expect(normalized.category).toBe('Special Program');
    expect(normalized.guestMinister).toBe('Pastor Adeyemi');
    expect(normalized.speaker).toBe('Pastor Adeyemi');
  });

  it('maps legacy backend category and speaker fields into programType and guestMinister without inventing unconfirmed aliases', () => {
    const normalized = normalizeEvent({
      id: 'prog-2',
      title: 'Midweek Bible Study',
      category: 'Bible Study',
      speaker: 'Bro. Samuel',
      location: 'Auditorium',
      startTime: '2026-12-03T17:00:00Z',
    }) as any;

    expect(normalized.programType).toBe('Bible Study');
    expect(normalized.guestMinister).toBe('Bro. Samuel');
    expect(normalized.guest).toBeUndefined();
    expect(normalized.ministerName).toBeUndefined();
    expect(normalized.type).toBeUndefined();
  });

  it('accepts programType and guestMinister in createEvent/updateEvent and maps to internal /events payload', async () => {
    APP_CONFIG.features.useMockServices = false;
    const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: {
        id: 'evt-created',
        title: 'Freshers Welcome',
        category: 'Outreach',
        speaker: 'Evang. Ojo',
        location: 'Main Hall',
        startTime: '2026-12-10T10:00:00Z',
      },
    } as any);

    const created = await eventsService.createEvent({
      title: 'Freshers Welcome',
      programType: 'Outreach',
      guestMinister: 'Evang. Ojo',
      location: 'Main Hall',
      startTime: '2026-12-10T10:00:00Z',
    });

    expect(postSpy).toHaveBeenCalledWith(
      '/events',
      expect.objectContaining({
        category: 'Outreach',
        speaker: 'Evang. Ojo',
      })
    );
    expect(created.programType).toBe('Outreach');
    expect(created.guestMinister).toBe('Evang. Ojo');
  });
});
