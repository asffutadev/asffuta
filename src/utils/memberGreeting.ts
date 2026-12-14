/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { UserProfile } from '../types';

const PREFERRED_GREETING_PREFIX = 'asf_preferred_greeting_name_';

const HONORIFIC_REGEX =
  /^(?:bro\.?|brother|sis\.?|sister|mr\.?|mrs\.?|miss|ms\.?|dr\.?|engr\.?|prof\.?|rev\.?|ven\.?|pastor|pst\.?)\s+/i;

const EXPLICIT_FELLOWSHIP_PREFIX_REGEX = /^(bro\.?|brother|sis\.?|sister)\s+/i;

export function getStoredPreferredGreetingName(userId?: string): string | undefined {
  if (!userId || typeof window === 'undefined') return undefined;
  try {
    const val = window.localStorage.getItem(`${PREFERRED_GREETING_PREFIX}${userId}`);
    return val && val.trim() ? val.trim() : undefined;
  } catch {
    return undefined;
  }
}

export function setStoredPreferredGreetingName(userId: string | undefined, preferredName: string): void {
  if (!userId || typeof window === 'undefined') return;
  try {
    const clean = preferredName.trim();
    if (clean) {
      window.localStorage.setItem(`${PREFERRED_GREETING_PREFIX}${userId}`, clean);
    } else {
      window.localStorage.removeItem(`${PREFERRED_GREETING_PREFIX}${userId}`);
    }
  } catch {
    // ignore storage errors
  }
}

function stripLeadingHonorifics(raw: string): string {
  let current = raw.trim();
  while (HONORIFIC_REGEX.test(current)) {
    current = current.replace(HONORIFIC_REGEX, '').trim();
  }
  return current;
}

function stripTrailingParenthetical(raw: string): string {
  return raw.replace(/\s*\([^)]*\)\s*$/g, '').trim();
}

function isLikelyUppercaseSurname(token: string): boolean {
  const letters = token.replace(/[^A-Za-z]/g, '');
  return letters.length >= 2 && letters === letters.toUpperCase();
}

function hasLowercaseLetters(token: string): boolean {
  return /[a-z]/.test(token);
}

function extractFirstToken(value: string): string {
  const cleaned = stripLeadingHonorifics(stripTrailingParenthetical(value)).replace(/,+$/, '').trim();
  if (!cleaned) return '';
  return cleaned.split(/\s+/)[0] || '';
}

/**
 * Resolves the member's primary first name safely from structured profile fields
 * when available, and applies deterministic cleanup for single-string full names:
 * - Prefers explicit `preferredName` (or local override), then `firstName`
 * - Strips leading honorifics (`Bro.`, `Sis.`, `Mr.`, `Dr.`, etc.)
 * - Supports `"Surname, Firstname"` comma-separated format
 * - Supports `"SURNAME Firstname"` uppercase-surname format
 */
export function resolvePrimaryFirstName(user: Partial<UserProfile> | null | undefined): string {
  if (!user) return '';

  const storedPreferred = user.id ? getStoredPreferredGreetingName(user.id) : undefined;
  const preferredCandidate = user.preferredName?.trim() || storedPreferred;
  if (preferredCandidate) {
    const token = extractFirstToken(preferredCandidate);
    if (token) return token;
  }

  if (user.firstName && user.firstName.trim()) {
    const token = extractFirstToken(user.firstName);
    if (token) return token;
  }

  const rawName = user.name?.trim();
  if (!rawName) return '';

  const withoutParens = stripTrailingParenthetical(rawName);
  const withoutHonorifics = stripLeadingHonorifics(withoutParens);
  if (!withoutHonorifics) return '';

  // Handle "Surname, Firstname [Middle]" format
  if (withoutHonorifics.includes(',')) {
    const afterComma = withoutHonorifics.split(',').slice(1).join(' ').trim();
    if (afterComma) {
      const token = extractFirstToken(afterComma);
      if (token) return token;
    }
  }

  const tokens = withoutHonorifics
    .split(/\s+/)
    .map((t) => t.replace(/^,+|,+$/g, '').trim())
    .filter(Boolean);

  if (tokens.length === 0) return '';

  if (tokens.length >= 2) {
    // If authoritative lastName is present and matches token 0, pick token 1
    if (
      user.lastName &&
      user.lastName.trim() &&
      tokens[0].toLowerCase() === user.lastName.trim().toLowerCase()
    ) {
      return tokens[1];
    }

    // Handle "SURNAME Firstname" (e.g. "AFOLABI Temiloluwa")
    if (isLikelyUppercaseSurname(tokens[0]) && hasLowercaseLetters(tokens[1])) {
      return tokens[1];
    }
  }

  return tokens[0];
}

function normalizeHonorificPrefix(rawPrefix?: string | null): string | null {
  if (!rawPrefix || !rawPrefix.trim()) return null;
  const trimmed = rawPrefix.trim();
  if (/^(bro\.?|brother)$/i.test(trimmed)) return 'Bro.';
  if (/^(sis\.?|sister)$/i.test(trimmed)) return 'Sis.';
  return trimmed;
}

/**
 * Formats the dashboard greeting name cleanly with fellowship honorifics
 * (`Bro. [First Name]` / `Sis. [First Name]`) using only authoritative gender
 * or explicit honorific metadata—never guessing gender from a member's name.
 */
export function formatMemberGreetingName(user: Partial<UserProfile> | null | undefined): string {
  const firstName = resolvePrimaryFirstName(user);
  if (!firstName) {
    return 'Fellowship Member';
  }

  const explicitHonorific = normalizeHonorificPrefix(user?.honorific);
  if (explicitHonorific) {
    return `${explicitHonorific} ${firstName}`;
  }

  if (user?.gender === 'Male') {
    return `Bro. ${firstName}`;
  }

  if (user?.gender === 'Female') {
    return `Sis. ${firstName}`;
  }

  // Preserve explicit fellowship title if already supplied at the start of raw name
  const match = user?.name?.trim().match(EXPLICIT_FELLOWSHIP_PREFIX_REGEX);
  if (match) {
    const preserved = normalizeHonorificPrefix(match[1]);
    if (preserved) {
      return `${preserved} ${firstName}`;
    }
  }

  return firstName;
}
