/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { apiClient } from '../api/client';
import { APP_CONFIG } from '../../config/app.config';
import { MediaAsset, MediaPlacement } from '../../types/media';

export interface AdminMediaItem {
  id: string;
  url: string;
  title: string;
  format?: string;
  mimeType?: string;
  bytes?: number;
  width?: number;
  height?: number;
  altText?: string | null;
  createdAt?: string;
  uploadedBy?: string;
}

export const ALLOWED_MEDIA_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const MAX_MEDIA_UPLOAD_BYTES = 5 * 1024 * 1024; // 5MB backend limit
export const MEDIA_PLACEMENT_UPDATED_EVENT = 'asf:media-placement-updated';

function emitMediaPlacementUpdated(key: string): void {
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new CustomEvent(MEDIA_PLACEMENT_UPDATED_EVENT, { detail: { key } }));
  }
}

function formatMediaTitleFromUrl(url: string): string {
  if (!url) return 'Media Asset';
  try {
    const pathname = new URL(url, 'https://placeholder.local').pathname;
    const filename = pathname.split('/').pop() || 'Media Asset';
    return decodeURIComponent(filename);
  } catch {
    return 'Media Asset';
  }
}

export function normalizeAdminMediaItem(rawInput: any): AdminMediaItem {
  const raw = rawInput?.asset || rawInput?.data || rawInput || {};
  const url = String(raw.url || raw.publicUrl || raw.public_url || raw.secureUrl || raw.secure_url || '');
  const altText = raw.altText ?? raw.alt_text ?? null;
  const rawTitle = raw.title || raw.filename || raw.fileName || raw.originalName || raw.original_name || altText;

  return {
    id: String(raw.id || raw.assetId || raw.asset_id || url || `media-${Date.now()}`),
    url,
    title: rawTitle
      ? String(rawTitle)
      : String(raw.originalFilename || raw.original_filename || formatMediaTitleFromUrl(url)),
    format: raw.format || undefined,
    mimeType: raw.mimeType || raw.mime_type || undefined,
    bytes: typeof raw.bytes === 'number'
      ? raw.bytes
      : typeof raw.fileSizeBytes === 'number'
      ? raw.fileSizeBytes
      : typeof raw.file_size_bytes === 'number'
      ? raw.file_size_bytes
      : undefined,
    width: typeof raw.width === 'number' ? raw.width : undefined,
    height: typeof raw.height === 'number' ? raw.height : undefined,
    altText,
    createdAt: raw.createdAt || raw.created_at || undefined,
    uploadedBy: raw.uploadedByName || raw.uploaded_by_name || raw.uploadedBy || raw.uploaded_by || undefined,
  };
}

export class PublicMediaService {
  /**
   * Fetch a single media placement by key.
   * GET /api/media/placements/:key
   */
  async getPlacement(key: string): Promise<MediaAsset | null> {
    if (!key) return null;
    try {
      const response = await apiClient.get<MediaPlacement | { key: string; asset: MediaAsset | null } | MediaAsset>(
        `/media/placements/${encodeURIComponent(key)}`
      );

      if (response && response.success && response.data) {
        const data = response.data as any;
        if ('asset' in data) {
          return data.asset || null;
        }
        if ('url' in data) {
          return data as MediaAsset;
        }
      }
      return null;
    } catch (error) {
      console.warn(`[PublicMediaService] Failed to fetch placement "${key}":`, error);
      return null;
    }
  }

  /**
   * Fetch multiple media placements by keys.
   * GET /api/media/placements?keys=key1,key2,...
   */
  async getPlacements(keys: string[]): Promise<Record<string, MediaAsset | null>> {
    const result: Record<string, MediaAsset | null> = {};
    keys.forEach((k) => {
      result[k] = null;
    });

    if (!keys || keys.length === 0) return result;

    try {
      const queryKeys = keys.join(',');
      const response = await apiClient.get<any>(
        `/media/placements?keys=${encodeURIComponent(queryKeys)}`
      );

      if (response && response.success && response.data) {
        const data = response.data;
        if (Array.isArray(data)) {
          data.forEach((item: any) => {
            if (item && item.key) {
              result[item.key] = item.asset || null;
            }
          });
        } else if (typeof data === 'object') {
          Object.keys(data).forEach((k) => {
            const val = data[k];
            if (!val) {
              result[k] = null;
            } else if (typeof val === 'object' && 'asset' in val) {
              result[k] = val.asset || null;
            } else if (typeof val === 'object' && 'url' in val) {
              result[k] = val as MediaAsset;
            }
          });
        }
      }
    } catch (error) {
      console.warn(`[PublicMediaService] Failed to fetch placements [${keys.join(', ')}]:`, error);
    }

    return result;
  }
}

export class AdminMediaService {
  /**
   * List media assets from database.
   * GET /api/media/assets
   */
  async getMediaAssets(): Promise<AdminMediaItem[]> {
    if (APP_CONFIG.features.useMockServices) {
      return [];
    }

    const response = await apiClient.get<any>('/media/assets');
    const rawData = response?.data;
    const list = Array.isArray(rawData)
      ? rawData
      : Array.isArray(rawData?.assets)
      ? rawData.assets
      : Array.isArray(rawData?.items)
      ? rawData.items
      : Array.isArray(rawData?.data)
      ? rawData.data
      : [];

    return list.map(normalizeAdminMediaItem).filter((item: AdminMediaItem) => Boolean(item.url));
  }

  /**
   * Upload a new media asset to the backend vault.
   * POST /api/media/assets (multipart/form-data)
   */
  async uploadMediaAsset(
    file: File,
    metadata?: { title?: string; altText?: string }
  ): Promise<AdminMediaItem> {
    if (!ALLOWED_MEDIA_MIME_TYPES.includes(file.type as any)) {
      throw new Error('Only JPEG, PNG, and WEBP image files are supported.');
    }
    if (file.size > MAX_MEDIA_UPLOAD_BYTES) {
      throw new Error('File size exceeds the 5MB upload limit.');
    }

    if (APP_CONFIG.features.useMockServices) {
      return {
        id: `media-local-${Date.now()}`,
        url: URL.createObjectURL(file),
        title: metadata?.title?.trim() || file.name,
        mimeType: file.type,
        bytes: file.size,
        altText: metadata?.altText?.trim() || null,
        createdAt: new Date().toISOString(),
      };
    }

    const formData = new FormData();
    formData.append('file', file);
    const altText = metadata?.altText?.trim() || metadata?.title?.trim();
    if (altText) formData.append('altText', altText);
    formData.append('category', 'General');

    const response = await apiClient.post<any>('/media/assets', formData);
    return normalizeAdminMediaItem(response?.data);
  }

  /**
   * Delete a media asset by ID if supported by the backend.
   * DELETE /api/media/assets/:id
   */
  async deleteMediaAsset(id: string): Promise<void> {
    if (APP_CONFIG.features.useMockServices) {
      return;
    }
    await apiClient.delete(`/media/assets/${encodeURIComponent(id)}`);
  }

  async getPlacement(key: string): Promise<MediaPlacement> {
    if (APP_CONFIG.features.useMockServices) {
      return { key, asset: null };
    }
    const response = await apiClient.get<any>(`/media/placements/${encodeURIComponent(key)}`);
    const raw = response?.data?.data || response?.data;
    if (raw && typeof raw === 'object' && 'asset' in raw) {
      return { key: raw.key || key, asset: raw.asset ?? null };
    }
    if (raw && typeof raw === 'object' && 'url' in raw) {
      return { key, asset: raw as MediaAsset };
    }
    return { key, asset: null };
  }

  async assignPlacement(
    key: string,
    assetIdOrPayload: string | { assetId: string }
  ): Promise<MediaAsset | null> {
    const assetId =
      typeof assetIdOrPayload === 'string'
        ? assetIdOrPayload
        : assetIdOrPayload?.assetId;
    if (!key?.trim() || !assetId?.trim()) {
      throw {
        statusCode: 400,
        code: 'VALIDATION_ERROR',
        message: 'Placement key and assetId are required.',
      };
    }
    if (APP_CONFIG.features.useMockServices) {
      emitMediaPlacementUpdated(key);
      return { id: assetId, url: '' };
    }
    const response = await apiClient.put<any>(
      `/media/placements/${encodeURIComponent(key)}`,
      { assetId }
    );
    const data = response?.data?.data || response?.data;
    const asset: MediaAsset | null =
      data && typeof data === 'object' && 'asset' in data
        ? data.asset ?? null
        : data && typeof data === 'object' && 'url' in data
        ? (data as MediaAsset)
        : null;
    emitMediaPlacementUpdated(key);
    return asset;
  }

  async removePlacement(key: string): Promise<void> {
    if (!key?.trim()) return;
    if (APP_CONFIG.features.useMockServices) {
      emitMediaPlacementUpdated(key);
      return;
    }
    try {
      await apiClient.delete(`/media/placements/${encodeURIComponent(key)}`);
      emitMediaPlacementUpdated(key);
    } catch (err: any) {
      if (err?.statusCode === 404 || err?.statusCode === 405) {
        throw {
          statusCode: err.statusCode,
          code: 'PLACEMENT_ENDPOINT_UNAVAILABLE',
          message: 'Media placement removal is not supported on this server.',
        };
      }
      throw err;
    }
  }

  async clearPlacement(key: string): Promise<void> {
    return this.removePlacement(key);
  }
}

export const publicMediaService = new PublicMediaService();
export const adminMediaService = new AdminMediaService();
