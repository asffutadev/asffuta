/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { LAGOS_TIMEZONE } from './eventDate';

export interface FormatAnnouncementDateOptions {
  includeTime?: boolean;
  fallback?: string;
}

const DATE_ONLY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const ISO_MIDNIGHT_REGEX = /^\d{4}-\d{2}-\d{2}T00:00:00(?:\.0+)?(?:Z|\+00:00)$/i;

/**
 * Formats an announcement timestamp into human-readable Africa/Lagos text
 * without ever exposing raw ISO suffixes (e.g. "T00:00:00.000Z") or "Invalid Date".
 */
export function formatAnnouncementDate(
  dateInput?: string | null,
  options: FormatAnnouncementDateOptions = {}
): string {
  const { includeTime = true, fallback = '' } = options;
  if (!dateInput || typeof dateInput !== 'string') return fallback;

  const trimmed = dateInput.trim();
  if (!trimmed || trimmed === 'null' || trimmed === 'undefined' || trimmed === 'Invalid Date') {
    return fallback;
  }

  // Handle pure YYYY-MM-DD strings without timezone day shift
  const dateOnlyMatch = trimmed.match(DATE_ONLY_REGEX);
  if (dateOnlyMatch) {
    const year = Number(dateOnlyMatch[1]);
    const month = Number(dateOnlyMatch[2]) - 1;
    const day = Number(dateOnlyMatch[3]);
    const utcNoon = new Date(Date.UTC(year, month, day, 12, 0, 0));
    if (Number.isNaN(utcNoon.getTime())) return fallback;

    return new Intl.DateTimeFormat('en-US', {
      timeZone: LAGOS_TIMEZONE,
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(utcNoon);
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    // Reject malformed ISO-like leftovers containing "000Z" / "T00:"
    if (/\dT\d|000Z$/i.test(trimmed)) {
      return fallback;
    }
    return fallback || trimmed;
  }

  const formattedDate = new Intl.DateTimeFormat('en-US', {
    timeZone: LAGOS_TIMEZONE,
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(parsed);

  if (!includeTime || ISO_MIDNIGHT_REGEX.test(trimmed)) {
    return formattedDate;
  }

  const formattedTime = new Intl.DateTimeFormat('en-US', {
    timeZone: LAGOS_TIMEZONE,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(parsed);

  return `${formattedDate} · ${formattedTime}`;
}
