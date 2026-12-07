/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  User,
  ChevronRight,
  AlertTriangle,
  Info,
  Paperclip,
  CheckCircle2,
  Check,
} from 'lucide-react';
import { Announcement } from '../types';
import { formatAnnouncementDate } from '../utils/announcementDate';

interface AnnouncementCardProps {
  key?: string;
  announcement: Announcement;
  onMarkAsRead?: (id: string) => void;
}

export default function AnnouncementCard({ announcement, onMarkAsRead }: AnnouncementCardProps) {
  const navigate = useNavigate();

  const handleCardClick = () => {
    if (onMarkAsRead && !announcement.isRead) {
      onMarkAsRead(announcement.id);
    }
    navigate(`/announcements/${announcement.id}`);
  };

  const handleMarkReadClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (onMarkAsRead && !announcement.isRead) {
      onMarkAsRead(announcement.id);
    }
  };

  // Category tag styling
  const getBadgeStyle = () => {
    if (announcement.priority === 'Urgent') {
      return 'announcement-badge-urgent';
    }
    if (announcement.priority === 'Important') {
      return 'announcement-badge-important';
    }
    return 'announcement-badge-normal';
  };

  const formattedDate = formatAnnouncementDate(
    announcement.publishedAt || announcement.createdAt,
    { includeTime: true, fallback: 'Recently' }
  );

  return (
    <article
      onClick={handleCardClick}
      className={`announcement-card group ${
        !announcement.isRead ? 'border-[var(--color-primary)]/45' : ''
      }`}
      id={`announcement-card-${announcement.id}`}
    >
      {/* Top Header: Category Tag & Read Action / Status */}
      <div className="announcement-card-header gap-2">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className={`announcement-badge ${getBadgeStyle()} rounded-md`}>
            {announcement.priority === 'Urgent' && <AlertTriangle className="w-3 h-3 shrink-0" />}
            {announcement.priority === 'Important' && <Info className="w-3 h-3 shrink-0" />}
            <span>{announcement.category}</span>
          </span>
          {announcement.attachmentName && (
            <span className="inline-flex items-center gap-1 text-[11px] text-[var(--color-text-secondary)] bg-[var(--color-background)] px-2 py-0.5 rounded-md border border-[var(--color-border)]">
              <Paperclip className="w-3 h-3 shrink-0" />
              <span>Attachment</span>
            </span>
          )}
        </div>

        {/* Read / Mark as Read Control */}
        <div className="flex items-center gap-2 shrink-0">
          {!announcement.isRead ? (
            <>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                Unread
              </span>
              {onMarkAsRead && (
                <button
                  type="button"
                  id={`mark-read-btn-${announcement.id}`}
                  onClick={handleMarkReadClick}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] text-[11px] font-semibold text-[var(--color-text-primary)] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  <Check className="w-3 h-3 shrink-0" />
                  <span>Mark as read</span>
                </button>
              )}
            </>
          ) : (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--color-text-secondary)] whitespace-nowrap">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Read</span>
            </span>
          )}
        </div>
      </div>

      {/* Title */}
      <h3 className="announcement-card-title group-hover:text-[var(--color-primary)] transition-colors">
        {announcement.title}
      </h3>

      {/* Excerpt */}
      <p className="announcement-card-excerpt line-clamp-2">
        {announcement.excerpt}
      </p>

      {/* Meta Footer */}
      <div className="announcement-card-meta gap-2">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 min-w-0">
          <span className="flex items-center gap-1.5 truncate max-w-[180px] sm:max-w-none">
            <User className="w-3.5 h-3.5 shrink-0 text-[var(--color-text-light)]" />
            <span className="truncate">{announcement.author || 'Publicity Committee'}</span>
          </span>
          <span className="text-[var(--color-border)]">•</span>
          <span className="flex items-center gap-1 shrink-0 tabular-nums">
            <Calendar className="w-3.5 h-3.5 shrink-0 text-[var(--color-text-light)]" />
            <span>{formattedDate}</span>
          </span>
        </div>

        <span className="flex items-center text-xs font-semibold text-[var(--color-primary)] group-hover:translate-x-0.5 transition-transform shrink-0 whitespace-nowrap">
          <span>Open</span>
          <ChevronRight className="w-4 h-4 ml-0.5" />
        </span>
      </div>
    </article>
  );
}
