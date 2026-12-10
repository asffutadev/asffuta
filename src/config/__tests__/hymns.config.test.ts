/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import { 
  buildHymnRoute, 
  parseHymnReference, 
  HYMN_CONFIG, 
  HYMN_API_ENDPOINTS, 
  HYMN_ROUTES 
} from '../hymns.config';

describe('Hymn Config & Route Builders', () => {
  it('builds standard hymn reader routes from numbers and IDs', () => {
    expect(buildHymnRoute(1)).toBe('/hymns/read/sop-1');
    expect(buildHymnRoute('1')).toBe('/hymns/read/sop-1');
    expect(buildHymnRoute('sop-1')).toBe('/hymns/read/sop-1');
    expect(buildHymnRoute('SOP 3')).toBe('/hymns/read/sop-3');
    expect(buildHymnRoute('custom-hymn-id')).toBe('/hymns/read/custom-hymn-id');
  });

  it('parses hymn references from various text formats', () => {
    expect(parseHymnReference('SOP 1')).toEqual({ id: 'sop-1', number: 1 });
    expect(parseHymnReference('Hymn 3')).toEqual({ id: 'sop-3', number: 3 });
    expect(parseHymnReference('sop-3')).toEqual({ id: 'sop-3', number: 3 });
    expect(parseHymnReference('1')).toEqual({ id: 'sop-1', number: 1 });
    expect(parseHymnReference('#3')).toEqual({ id: 'sop-3', number: 3 });
    expect(parseHymnReference('non-numeric')).toBeNull();
  });

  it('provides complete and valid API endpoints', () => {
    expect(HYMN_API_ENDPOINTS.LIST).toBe('/api/hymns');
    expect(HYMN_API_ENDPOINTS.DETAIL('sop-1')).toBe('/api/hymns/sop-1');
    expect(HYMN_API_ENDPOINTS.BY_NUMBER(1)).toBe('/api/hymns/number/1');
    expect(HYMN_API_ENDPOINTS.CATEGORIES).toBe('/api/hymns/categories');
    expect(HYMN_API_ENDPOINTS.TODAY).toBe('/api/hymns/today');
    expect(HYMN_API_ENDPOINTS.SEARCH('grace')).toBe('/api/hymns/search?q=grace');
  });

  it('contains expected configuration constants', () => {
    expect(HYMN_CONFIG.shortName).toBe('SOP Hymn Book');
    expect(HYMN_CONFIG.prebundledHymnNumbers).toContain(1);
    expect(HYMN_CONFIG.prebundledHymnNumbers).toContain(5);
    expect(HYMN_ROUTES.HOME).toBe('/hymns');
  });
});
