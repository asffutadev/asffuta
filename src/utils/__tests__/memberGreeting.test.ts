/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  formatMemberGreetingName,
  normalizeMemberFullName,
  resolvePrimaryFirstName,
  splitMemberName,
} from '../memberGreeting';

describe('memberGreeting utility', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('returns Fellowship Member when user or name is missing or blank', () => {
    expect(formatMemberGreetingName(null)).toBe('Fellowship Member');
    expect(formatMemberGreetingName({ id: '1', name: '   ' })).toBe('Fellowship Member');
  });

  it('splits single-token, multi-word, and whitespace-padded names using the whitespace rule', () => {
    expect(splitMemberName('Temiloluwa Afolabi')).toEqual({
      firstName: 'Temiloluwa',
      lastName: 'Afolabi',
    });
    expect(splitMemberName('Ada Grace Okafor')).toEqual({
      firstName: 'Ada',
      lastName: 'Grace Okafor',
    });
    expect(splitMemberName('Ada')).toEqual({
      firstName: 'Ada',
      lastName: '',
    });
    expect(splitMemberName('  Ada   Grace  Okafor  ')).toEqual({
      firstName: 'Ada',
      lastName: 'Grace Okafor',
    });
    expect(normalizeMemberFullName('  Ada   Grace  Okafor  ')).toBe('Ada Grace Okafor');
  });

  it('derives greeting strictly from first token of `name` (never capitalization heuristics or stale firstName)', () => {
    expect(
      resolvePrimaryFirstName({
        id: '1',
        name: '  AFOLABI   Temiloluwa  ',
        firstName: 'StaleFirst',
        lastName: 'StaleLast',
      })
    ).toBe('AFOLABI');

    expect(
      formatMemberGreetingName({
        id: '2',
        name: 'Temiloluwa Afolabi',
        firstName: 'Different',
        gender: 'Male',
      })
    ).toBe('Bro. Temiloluwa');

    expect(
      formatMemberGreetingName({
        id: '3',
        name: '  Ada   Grace  Okafor  ',
        gender: 'Female',
      })
    ).toBe('Sis. Ada');
  });

  it('falls back to legacy firstName only when `name` is missing/blank during rollout', () => {
    expect(resolvePrimaryFirstName({ id: '4', name: '', firstName: '  Temiloluwa  ' })).toBe('Temiloluwa');
    expect(formatMemberGreetingName({ id: '5', firstName: 'Temiloluwa', gender: null })).toBe('Temiloluwa');
  });

  it('omits Bro./Sis. honorific when gender is missing or unknown', () => {
    expect(formatMemberGreetingName({ id: '6', name: 'Ada', gender: null })).toBe('Ada');
    expect(formatMemberGreetingName({ id: '7', name: 'Temiloluwa Afolabi' })).toBe('Temiloluwa');
    expect(formatMemberGreetingName({ id: '8', name: 'Temiloluwa Afolabi', gender: undefined })).toBe('Temiloluwa');
  });
});
