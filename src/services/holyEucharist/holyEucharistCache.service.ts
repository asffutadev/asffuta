/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  HolyEucharistCacheEntry,
  HolyEucharistCacheMetadata,
  PublishedHolyEucharist,
} from '../../types/holyEucharist';

export const HOLY_EUCHARIST_CACHE_NAME = 'asf-futa-liturgy-cache-v2';
const HOLY_EUCHARIST_LATEST_CACHE_URL = '/__pwa-cache/holy-eucharist-published-latest.json';

function buildVersionCacheUrl(slug: string, versionNumber: number): string {
  return `/__pwa-cache/holy-eucharist/${encodeURIComponent(slug)}/v${versionNumber}.json`;
}

export function buildHolyEucharistCacheKey(slug: string, versionNumber: number): string {
  return `${slug}:v${versionNumber}`;
}

let memoryCacheEntry: HolyEucharistCacheEntry | null = null;

function hasCacheStorage(): boolean {
  return typeof window !== 'undefined' && 'caches' in window && Boolean(window.caches);
}

function isValidCacheEntry(parsed: unknown): parsed is HolyEucharistCacheEntry {
  if (!parsed || typeof parsed !== 'object') return false;
  const candidate = parsed as Partial<HolyEucharistCacheEntry>;
  return (
    typeof candidate.cacheKey === 'string' &&
    typeof candidate.slug === 'string' &&
    typeof candidate.versionNumber === 'number' &&
    Boolean(candidate.published?.content?.sections)
  );
}

export const holyEucharistCacheService = {
  async getCachedEntry(): Promise<HolyEucharistCacheEntry | null> {
    if (memoryCacheEntry) {
      return memoryCacheEntry;
    }

    if (!hasCacheStorage()) {
      return null;
    }

    try {
      const cache = await window.caches.open(HOLY_EUCHARIST_CACHE_NAME);
      const response = await cache.match(HOLY_EUCHARIST_LATEST_CACHE_URL);
      if (!response) return null;
      const parsed = (await response.json()) as unknown;
      if (!isValidCacheEntry(parsed)) return null;
      memoryCacheEntry = parsed;
      return parsed;
    } catch {
      return memoryCacheEntry;
    }
  },

  /**
   * Returns cached published Holy Eucharist ONLY when slug and published version number match.
   * Never caches admin drafts and never authorizes module visibility or 48-hour expiry.
   */
  async getCachedPublishedByVersion(
    slug: string,
    versionNumber: number
  ): Promise<PublishedHolyEucharist | null> {
    const targetKey = buildHolyEucharistCacheKey(slug, versionNumber);
    if (memoryCacheEntry && memoryCacheEntry.cacheKey === targetKey) {
      return memoryCacheEntry.published;
    }

    if (!hasCacheStorage()) {
      return null;
    }

    try {
      const cache = await window.caches.open(HOLY_EUCHARIST_CACHE_NAME);
      const response = await cache.match(buildVersionCacheUrl(slug, versionNumber));
      if (!response) return null;
      const parsed = (await response.json()) as unknown;
      if (!isValidCacheEntry(parsed) || parsed.cacheKey !== targetKey) return null;
      memoryCacheEntry = parsed;
      return parsed.published;
    } catch {
      return null;
    }
  },

  async setCachedPublished(published: PublishedHolyEucharist): Promise<HolyEucharistCacheEntry> {
    const slug = published.document?.slug || 'anglican-holy-communion';
    const versionNumber = Number(published.version?.number ?? 1);
    const cacheKey = buildHolyEucharistCacheKey(slug, versionNumber);

    const entry: HolyEucharistCacheEntry = {
      cacheKey,
      slug,
      versionNumber,
      cachedAt: new Date().toISOString(),
      published,
    };
    memoryCacheEntry = entry;

    if (hasCacheStorage()) {
      try {
        const cache = await window.caches.open(HOLY_EUCHARIST_CACHE_NAME);
        const serialized = JSON.stringify(entry);
        const headers = {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-cache',
        };

        const requests = await cache.keys();
        const obsoleteDeletions = requests.map(async (req) => {
          try {
            const urlObj = new URL(req.url, window.location.origin);
            const path = urlObj.pathname;
            const match = path.match(/^\/__pwa-cache\/holy-eucharist\/([^/]+)\/v(\d+)\.json$/);
            if (match) {
              const cachedSlug = decodeURIComponent(match[1]);
              const cachedVersion = Number(match[2]);
              if (cachedSlug === slug && cachedVersion !== versionNumber) {
                await cache.delete(req);
              }
            }
          } catch {
            // ignore malformed URLs
          }
        });

        await Promise.all([
          ...obsoleteDeletions,
          cache.put(
            buildVersionCacheUrl(slug, versionNumber),
            new Response(serialized, { headers })
          ),
          cache.put(
            HOLY_EUCHARIST_LATEST_CACHE_URL,
            new Response(serialized, { headers })
          ),
        ]);
      } catch {
        // Memory cache still satisfies current session cleanly
      }
    }

    return entry;
  },

  async getMetadata(): Promise<HolyEucharistCacheMetadata> {
    const entry = await this.getCachedEntry();
    if (!entry) {
      return {
        cacheKey: null,
        slug: null,
        versionNumber: null,
        cachedAt: null,
        storageBackend: hasCacheStorage() ? 'cache-api' : 'memory',
      };
    }
    return {
      cacheKey: entry.cacheKey,
      slug: entry.slug,
      versionNumber: entry.versionNumber,
      cachedAt: entry.cachedAt,
      storageBackend: hasCacheStorage() ? 'cache-api' : 'memory',
    };
  },

  /**
   * Explicitly resets cache (intended only for test cleanup or manual reset).
   * Note: Disabling or 48h expiration deliberately never clears cached content.
   */
  async clearCache(): Promise<void> {
    const prev = memoryCacheEntry;
    memoryCacheEntry = null;
    if (hasCacheStorage()) {
      try {
        const cache = await window.caches.open(HOLY_EUCHARIST_CACHE_NAME);
        await cache.delete(HOLY_EUCHARIST_LATEST_CACHE_URL);
        if (prev) {
          await cache.delete(buildVersionCacheUrl(prev.slug, prev.versionNumber));
        }
      } catch {
        // ignore
      }
    }
  },
};
