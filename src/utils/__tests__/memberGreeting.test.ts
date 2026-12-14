/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  formatMemberGreetingName,
  resolvePrimaryFirstName,
  setStoredPreferredGreetingName,
} from '../memberGreeting';

describe('memberGreeting utility', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('returns Fellowship Member when user or name is missing', () => {
    expect(formatMemberGreetingName(null)).toBe('Fellowship Member');
    expect(formatMemberGreetingName({ id: '1', name: '   ' })).toBe('Fellowship Member');
  });

  it('formats standard Firstname Lastname with authoritative gender honorifics', () => {
    expect(
      formatMemberGreetingName({ id: '1', name: 'Temiloluwa Afolabi', gender: 'Male' })
    ).toBe('Bro. Temiloluwa');
    expect(
      formatMemberGreetingName({ id: '2', name: 'Grace Adebayo', gender: 'Female' })
    ).toBe('Sis. Grace');
  });

  it('never guesses gender from name when gender and honorific are absent', () => {
    expect(formatMemberGreetingName({ id: '3', name: 'Grace Adebayo', gender: null })).toBe(
      'Grace'
    );
    expect(formatMemberGreetingName({ id: '4', name: 'David Adebayo' })).toBe('David');
  });

  it('prefers explicit preferredName or structured firstName over surname-first full name', () => {
    expect(
      formatMemberGreetingName({
        id: '5',
        name: 'Afolabi Temiloluwa',
        firstName: 'Temiloluwa',
        lastName: 'Afolabi',
        gender: 'Male',
      })
    ).toBe('Bro. Temiloluwa');

    expect(
      formatMemberGreetingName({
        id: '6',
        name: 'Afolabi Temiloluwa',
        preferredName: 'Temi',
        gender: 'Male',
      })
    ).toBe('Bro. Temi');
  });

  it('handles Surname, Firstname and ALL-CAPS SURNAME Firstname formats', () => {
    expect(
      resolvePrimaryFirstName({ id: '7', name: 'Afolabi, Temiloluwa John' })
    ).toBe('Temiloluwa');
    expect(
      formatMemberGreetingName({
        id: '8',
        name: 'AFOLABI Temiloluwa',
        gender: 'Male',
      })
    ).toBe('Bro. Temiloluwa');
    expect(
      formatMemberGreetingName({
        id: '9',
        name: 'Afolabi Temiloluwa',
        lastName: 'Afolabi',
        gender: 'Female',
      })
    ).toBe('Sis. Temiloluwa');
  });

  it('prevents duplicate honorific prefixes when name already includes Bro. or Sis.', () => {
    expect(
      formatMemberGreetingName({
        id: '10',
        name: 'Bro. Segun Fafiolu (Alumni)',
        gender: 'Male',
      })
    ).toBe('Bro. Segun');
    expect(
      formatMemberGreetingName({
        id: '11',
        name: 'Bro. Segun Fafiolu',
        gender: null,
      })
    ).toBe('Bro. Segun');
    expect(
      formatMemberGreetingName({
        id: '12',
        name: 'Dr. Deborah Adeleke',
        gender: 'Female',
      })
    ).toBe('Sis. Deborah');
  });

  it('respects stored preferred greeting name when user id matches', () => {
    setStoredPreferredGreetingName('usr-pref', 'Temiloluwa');
    expect(
      formatMemberGreetingName({
        id: 'usr-pref',
        name: 'Afolabi Temiloluwa',
        gender: 'Male',
      })
    ).toBe('Bro. Temiloluwa');
  });
});
