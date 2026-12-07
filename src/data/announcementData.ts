/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Announcement } from '../types';

/**
 * Fallback/mock announcements collection is intentionally empty so member feeds
 * are driven strictly by real database records rather than dummy placeholder notices.
 */
export const mockAnnouncements: Announcement[] = [];

export function searchAnnouncements(
  query: string,
  categoryFilter: string = 'All',
  source: Announcement[] = mockAnnouncements
): Announcement[] {
  let results = source;

  // Apply category filter
  if (categoryFilter !== 'All') {
    if (categoryFilter === 'Urgent') {
      results = results.filter(a => a.priority === 'Urgent' || a.isUrgent);
    } else {
      results = results.filter(a => a.category === categoryFilter);
    }
  }

  // Apply query text search
  const term = query.trim().toLowerCase();
  if (!term) return results;

  return results.filter(a =>
    a.title.toLowerCase().includes(term) ||
    a.excerpt.toLowerCase().includes(term) ||
    a.content.toLowerCase().includes(term) ||
    a.author.toLowerCase().includes(term) ||
    a.category.toLowerCase().includes(term)
  );
}
