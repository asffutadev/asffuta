/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  Megaphone,
  Search,
  WifiOff,
  X,
  CheckCheck,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { Announcement } from '../types';
import { announcementsService } from '../services/announcements/announcements.service';
import AnnouncementCard from '../components/AnnouncementCard';
import AnnouncementEmpty from '../components/AnnouncementEmpty';
import { useDevState } from '../dev/simulations/devState';
import { LoadingState } from '../components/common/LoadingState';
import { FestiveCornerGarland, FestiveWreath } from '../components/festive';

interface AnnouncementHomeProps {
  isOfflineSimulated: boolean;
  onToggleOffline: () => void;
  readAnnouncementIds: string[];
  onMarkAsRead: (id: string) => void;
  onMarkAllAsRead?: (ids: string[]) => void;
}

export default function AnnouncementHome({
  isOfflineSimulated: propOffline,
  onToggleOffline,
  readAnnouncementIds,
  onMarkAsRead,
  onMarkAllAsRead,
}: AnnouncementHomeProps) {
  const devState = useDevState();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [showUnreadOnly, setShowUnreadOnly] = useState(false);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const isOffline = propOffline || devState.isOfflineSimulated;
  const isEmptyState = devState.isEmptyStateSimulated;

  // Categories list
  const categories: Array<{ id: string; label: string }> = [
    { id: 'All', label: 'All Notices' },
    { id: 'Urgent', label: 'Urgent & Important' },
    { id: 'Service', label: 'Services' },
    { id: 'Bible Study', label: 'Bible Study' },
    { id: 'Program', label: 'Programs' },
    { id: 'Administrative', label: 'Administrative' },
    { id: 'Fellowship', label: 'Fellowship' }
  ];

  // Fetch announcements
  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);
    setLoadError(null);

    announcementsService.getAnnouncements({
      category: selectedCategory === 'Urgent' ? 'All' : selectedCategory,
      searchQuery: searchQuery,
      isOfflineSimulated: isOffline
    })
      .then((data) => {
        if (!isMounted) return;
        if (isEmptyState) {
          setAnnouncements([]);
        } else {
          setAnnouncements(Array.isArray(data) ? data : []);
        }
      })
      .catch((err) => {
        console.warn('[AnnouncementHome] Error loading announcements:', err);
        if (!isMounted) return;
        setAnnouncements([]);
        setLoadError(err?.message || 'Unable to load announcements from the server.');
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [selectedCategory, searchQuery, isOffline, isEmptyState, reloadTick]);

  // Overlay backend + persisted read status and category/unread filters
  const baseAnnouncements: Announcement[] = useMemo(() => {
    let list = announcements.map((item) => ({
      ...item,
      isRead: Boolean(item.isRead) || readAnnouncementIds.includes(item.id),
    }));

    if (selectedCategory === 'Urgent') {
      list = list.filter((item) => item.priority === 'Urgent' || item.isUrgent);
    }

    return list;
  }, [announcements, readAnnouncementIds, selectedCategory]);

  const unreadIds = useMemo(
    () => baseAnnouncements.filter((a) => !a.isRead).map((a) => a.id),
    [baseAnnouncements]
  );

  const unreadCount = unreadIds.length;

  useEffect(() => {
    if (showUnreadOnly && unreadCount === 0) {
      setShowUnreadOnly(false);
    }
  }, [showUnreadOnly, unreadCount]);

  const announcementList: Announcement[] = useMemo(() => {
    if (showUnreadOnly) {
      return baseAnnouncements.filter((a) => !a.isRead);
    }
    return baseAnnouncements;
  }, [baseAnnouncements, showUnreadOnly]);

  const handleMarkAllRead = () => {
    if (unreadIds.length === 0) return;
    if (onMarkAllAsRead) {
      onMarkAllAsRead(unreadIds);
    } else {
      unreadIds.forEach((id) => onMarkAsRead(id));
    }
    setShowUnreadOnly(false);
  };

  const hasActiveFilter = Boolean(
    searchQuery.trim() || selectedCategory !== 'All' || showUnreadOnly
  );

  return (
    <div className="announcements-page select-none" id="announcements-home-screen">
      
      {/* Offline Status Warning Callout when Simulated Offline */}
      {isOffline && (
        <div className="bg-amber-50 border border-amber-200 text-amber-900 p-3.5 rounded-xl mb-4 text-xs flex items-center justify-between gap-2 shadow-2xs">
          <div className="flex items-center gap-2">
            <WifiOff className="w-4 h-4 text-amber-700 shrink-0" />
            <span>
              <strong>Offline Mode Active:</strong> Network unavailable — reconnect to load notices.
            </span>
          </div>
          <button
            type="button"
            onClick={onToggleOffline}
            className="text-xs font-bold underline hover:text-amber-950 shrink-0 cursor-pointer"
          >
            Go Online
          </button>
        </div>
      )}

      {/* Channel Header */}
      <div className="announcement-header relative overflow-hidden bg-[var(--color-surface)] border border-[var(--color-border)] p-5 sm:pr-20 rounded-2xl shadow-2xs">
        <FestiveCornerGarland
          variant="light"
          position="top-right"
          className="absolute top-0.5 right-0.5 w-16 h-12 opacity-85"
        />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3 pr-14 sm:pr-0">
            <div className="bg-[var(--color-primary-tint)] p-3 rounded-2xl text-[var(--color-primary)] border border-amber-200/50 shrink-0">
              <Megaphone className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold font-serif text-[var(--color-text-primary)]">
                  Fellowship Notices
                </h1>
                <FestiveWreath tone="light" className="w-5 h-5 shrink-0" />
              </div>
              <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
                Publicity &amp; Media Committee • Anglican Students&apos; Fellowship FUTA
              </p>
            </div>
          </div>

          {/* Interactive Unread Filter & Mark All As Read Controls */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              id="announcements-unread-filter-btn"
              aria-pressed={showUnreadOnly}
              disabled={unreadCount === 0}
              onClick={() => setShowUnreadOnly((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors ${
                unreadCount === 0
                  ? 'bg-[var(--color-background)] border-[var(--color-border)] text-[var(--color-text-light)] cursor-default opacity-75'
                  : showUnreadOnly
                  ? 'bg-[var(--color-primary)] border-[var(--color-primary)] text-white cursor-pointer'
                  : 'bg-[var(--color-primary-tint)] border-[var(--color-primary)]/25 text-[var(--color-primary)] hover:border-[var(--color-primary)] cursor-pointer'
              }`}
            >
              <span className="tabular-nums">{unreadCount} Unread</span>
            </button>

            <button
              type="button"
              id="announcements-mark-all-read-btn"
              disabled={unreadCount === 0}
              onClick={handleMarkAllRead}
              className={`inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors ${
                unreadCount === 0
                  ? 'bg-[var(--color-background)] border-[var(--color-border)] text-[var(--color-text-light)] cursor-not-allowed opacity-60'
                  : 'bg-[var(--color-surface)] border-[var(--color-border)] text-[var(--color-text-primary)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] cursor-pointer'
              }`}
            >
              <CheckCheck className="w-3.5 h-3.5 shrink-0" />
              <span>Mark all as read</span>
            </button>
          </div>
        </div>
      </div>

      {/* Search and Category Filters Bar */}
      <div className="my-5 space-y-3">
        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--color-text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search announcements, tags, speakers..."
            className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)] text-xs sm:text-sm text-[var(--color-text-primary)] placeholder-[var(--color-text-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20 transition-all shadow-2xs"
            id="announcement-search-input"
          />
          {searchQuery && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar -mx-1 px-1">
          {categories.map((cat) => (
            <button
              type="button"
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                selectedCategory === cat.id
                  ? 'bg-[var(--color-primary)] text-white shadow-2xs'
                  : 'bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-background)]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Announcements Stream */}
      {isLoading ? (
        <LoadingState message="Loading fellowship announcements..." />
      ) : loadError ? (
        <div
          role="alert"
          id="announcements-load-error"
          className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-center space-y-3"
        >
          <AlertCircle className="w-8 h-8 text-rose-600 mx-auto" />
          <div className="space-y-1">
            <h2 className="text-base font-bold font-serif text-rose-950">
              Unable to Load Announcements
            </h2>
            <p className="text-xs text-rose-800 max-w-md mx-auto">
              {loadError}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setReloadTick((n) => n + 1)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--color-primary)] text-white text-xs font-semibold hover:opacity-95 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
        </div>
      ) : announcementList.length === 0 ? (
        <AnnouncementEmpty
          hasActiveFilter={hasActiveFilter}
          onResetFilter={() => {
            setSearchQuery('');
            setSelectedCategory('All');
            setShowUnreadOnly(false);
          }}
        />
      ) : (
        <div className="space-y-4" id="announcements-feed-container">
          {announcementList.map((announcement) => (
            <AnnouncementCard
              key={announcement.id}
              announcement={announcement}
              onMarkAsRead={onMarkAsRead}
            />
          ))}
        </div>
      )}

    </div>
  );
}
