/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { UserProfile } from '../types';

export function normalizeMemberFullName(name: unknown): string {
  if (typeof name !== 'string') return '';
  return name.trim().replace(/\s+/g, ' ');
}

export function splitMemberName(name: string): { firstName: string; lastName: string } {
  const [firstName = '', ...remainingName] = normalizeMemberFullName(name)
    .split(' ')
    .filter(Boolean);

  return {
    firstName,
    lastName: remainingName.join(' '),
  };
}

export function resolvePrimaryFirstName(
  user: Partial<UserProfile> | null | undefined
): string {
  if (!user) return '';

  const normalizedName = normalizeMemberFullName(user.name);
  if (normalizedName) {
    return splitMemberName(normalizedName).firstName;
  }

  // Legacy rollout fallback only when `name` is absent or blank.
  if (typeof user.firstName === 'string') {
    const legacyFirst = normalizeMemberFullName(user.firstName);
    if (legacyFirst) {
      return splitMemberName(legacyFirst).firstName;
    }
  }

  return '';
}

export function formatMemberGreetingName(
  user: Partial<UserProfile> | null | undefined
): string {
  const firstName = resolvePrimaryFirstName(user);
  if (!firstName) return 'Fellowship Member';

  if (user?.gender === 'Male') return `Bro. ${firstName}`;
  if (user?.gender === 'Female') return `Sis. ${firstName}`;
  return firstName;
}
