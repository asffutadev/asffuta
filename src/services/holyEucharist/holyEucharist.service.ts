/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { API_CONFIG } from '../../config/api.config';
import { apiClient } from '../api/client';
import { ApiError } from '../api/types';
import {
  HolyEucharistActivationState,
  HolyEucharistContent,
  HolyEucharistStatusSnapshot,
  HolyEucharistUploadResponseData,
  HolyEucharistVersionDetail,
  HolyEucharistVersionListResult,
  HolyEucharistVersionSummary,
  PublishedHolyEucharist,
  sanitizeHolyEucharistContentForUpdate,
} from '../../types/holyEucharist';
import { holyEucharistCacheService } from './holyEucharistCache.service';

export const HOLY_EUCHARIST_DURATION_HOURS = 48 as const;
export const HOLY_EUCHARIST_DURATION_MS = HOLY_EUCHARIST_DURATION_HOURS * 60 * 60 * 1000;

const HOLY_EUCHARIST_EVENT_NAME = 'asf:holy-eucharist-updated';
const AVAILABILITY_SYNC_MIN_INTERVAL_MS = 2000;
const AVAILABILITY_POLL_INTERVAL_MS = 30000;

const DEFAULT_ACTIVATION_STATE: HolyEucharistActivationState = {
  available: false,
  enabledAt: null,
  expiresAt: null,
  disabledAt: null,
};

function createInitialSnapshot(): HolyEucharistStatusSnapshot {
  return {
    status: 'Disabled',
    isAvailable: false,
    state: { ...DEFAULT_ACTIVATION_STATE },
    remainingMs: 0,
    formattedRemaining: '00h 00m',
    hasChecked: false,
    isLoading: false,
    errorCode: null,
    errorMessage: null,
  };
}

let latestStatusSnapshot: HolyEucharistStatusSnapshot = createInitialSnapshot();
let lastAvailabilitySyncAt = 0;
let inFlightAvailabilityPromise: Promise<HolyEucharistStatusSnapshot> | null = null;

function emitUpdateEvent(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(HOLY_EUCHARIST_EVENT_NAME));
}

export function formatRemainingDuration(remainingMs: number): string {
  if (remainingMs <= 0) return '00h 00m';
  const totalMinutes = Math.ceil(remainingMs / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, '0')}h ${String(minutes).padStart(2, '0')}m`;
}

export function evaluateActivationState(
  state: HolyEucharistActivationState,
  nowMs: number = Date.now(),
  meta?: {
    hasChecked?: boolean;
    isLoading?: boolean;
    errorCode?: string | null;
    errorMessage?: string | null;
  }
): HolyEucharistStatusSnapshot {
  const expiresMs = state.expiresAt ? new Date(state.expiresAt).getTime() : NaN;
  const hasValidExpiry = !Number.isNaN(expiresMs);

  const hasChecked = meta?.hasChecked ?? true;
  const isLoading = meta?.isLoading ?? false;
  const errorCode = meta?.errorCode ?? null;
  const errorMessage = meta?.errorMessage ?? null;

  if (!state.available) {
    if (state.expiresAt && !state.disabledAt && hasValidExpiry && expiresMs <= nowMs) {
      return {
        status: 'Expired',
        isAvailable: false,
        state,
        remainingMs: 0,
        formattedRemaining: '00h 00m',
        hasChecked,
        isLoading,
        errorCode,
        errorMessage,
      };
    }
    return {
      status: 'Disabled',
      isAvailable: false,
      state,
      remainingMs: 0,
      formattedRemaining: '00h 00m',
      hasChecked,
      isLoading,
      errorCode,
      errorMessage,
    };
  }

  if (state.expiresAt && (!hasValidExpiry || expiresMs <= nowMs)) {
    return {
      status: 'Expired',
      isAvailable: false,
      state,
      remainingMs: 0,
      formattedRemaining: '00h 00m',
      hasChecked,
      isLoading,
      errorCode,
      errorMessage,
    };
  }

  const remainingMs = hasValidExpiry ? Math.max(0, expiresMs - nowMs) : 0;
  return {
    status: 'Active',
    isAvailable: true,
    state,
    remainingMs,
    formattedRemaining: hasValidExpiry ? formatRemainingDuration(remainingMs) : 'Active',
    hasChecked,
    isLoading,
    errorCode,
    errorMessage,
  };
}

export function isApiError(err: unknown): err is ApiError {
  return Boolean(
    err &&
      typeof err === 'object' &&
      'statusCode' in err &&
      'code' in err &&
      'message' in err
  );
}

export function extractHolyEucharistReviewIssues(err: unknown): string[] {
  if (!isApiError(err) || !err.details || typeof err.details !== 'object') {
    return [];
  }
  const details = err.details as Record<string, unknown>;
  const rawIssues = details.issues;
  if (!Array.isArray(rawIssues)) return [];

  return rawIssues
    .map((issue) => {
      if (typeof issue === 'string') return issue;
      if (issue && typeof issue === 'object') {
        const record = issue as Record<string, unknown>;
        const msg =
          typeof record.message === 'string'
            ? record.message
            : typeof record.reason === 'string'
            ? record.reason
            : typeof record.detail === 'string'
            ? record.detail
            : null;
        const path =
          typeof record.path === 'string'
            ? record.path
            : typeof record.sectionTitle === 'string'
            ? record.sectionTitle
            : typeof record.nodeId === 'string'
            ? record.nodeId
            : null;
        if (msg && path) return `${path}: ${msg}`;
        if (msg) return msg;
        return JSON.stringify(issue);
      }
      return String(issue ?? '');
    })
    .filter((item) => item.trim().length > 0);
}

export function getHolyEucharistErrorMessage(err: unknown): string {
  if (isApiError(err)) {
    switch (err.code) {
      case 'NO_SESSION':
      case 'INVALID_SESSION':
      case 'UNAUTHENTICATED':
        return 'Your session is missing or has expired. Please sign in again to continue.';
      case 'OFFICE_REQUIRED':
      case 'PERMISSION_DENIED':
        return 'Access restricted: only the Publicity Coordinator office can manage Holy Eucharist versions and availability.';
      case 'HOLY_EUCHARIST_VERSION_NOT_FOUND':
        return 'The selected Holy Eucharist version could not be found on the server.';
      case 'HOLY_EUCHARIST_VERSION_NOT_EDITABLE':
        return 'Only draft versions can be edited. Create a new revision from this version to make changes.';
      case 'HOLY_EUCHARIST_VERSION_NOT_APPROVABLE':
        return 'Only draft versions can be approved. Save or revise a draft first.';
      case 'HOLY_EUCHARIST_VERSION_NOT_PUBLISHABLE':
        return 'Only approved versions can be published. Approve the draft before publishing.';
      case 'HOLY_EUCHARIST_REVIEW_REQUIRED':
        return err.message || 'Review required before approval: resolve all flagged items and alternative markers.';
      case 'HOLY_EUCHARIST_NOT_PUBLISHED':
        return 'Publish an approved Holy Eucharist version before enabling member access.';
      case 'HOLY_EUCHARIST_UNAVAILABLE':
        return 'Holy Eucharist is currently disabled, expired, or not yet published for members.';
      case 'NO_FILE':
      case 'EMPTY_FILE':
        return 'Please select a non-empty PDF file to upload.';
      case 'MIME_EXTENSION_MISMATCH':
      case 'INVALID_PDF':
      case 'INVALID_FILE':
        return err.message || 'The uploaded file is not a valid PDF document (.pdf, max 10 MiB / 100 pages).';
      case 'FILE_TOO_LARGE':
        return err.message || 'The uploaded PDF exceeds the maximum allowed size of 10 MiB.';
      case 'PAGE_LIMIT_EXCEEDED':
        return err.message || 'The uploaded PDF exceeds the maximum allowed 100-page limit.';
      case 'PDF_EXTRACTION_FAILED':
        return err.message || 'The server could not extract text from this PDF.';
      case 'VALIDATION_ERROR':
      case 'INVALID_ID_FORMAT':
        return err.message || 'The Holy Eucharist content failed server schema validation.';
      case 'REQUEST_TIMEOUT':
      case 'NETWORK_ERROR':
        return 'Unable to reach the fellowship server. Check your connection and try again.';
      default:
        return err.message || 'An unexpected error occurred while communicating with the server.';
    }
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return 'An unexpected error occurred. Please try again.';
}

export function resetHolyEucharistServiceForTest(): void {
  latestStatusSnapshot = createInitialSnapshot();
  lastAvailabilitySyncAt = 0;
  inFlightAvailabilityPromise = null;
  void holyEucharistCacheService.clearCache();
  emitUpdateEvent();
}

export const holyEucharistService = {
  getStatusSnapshot(nowMs: number = Date.now()): HolyEucharistStatusSnapshot {
    if (!latestStatusSnapshot.hasChecked) {
      return latestStatusSnapshot;
    }
    return evaluateActivationState(latestStatusSnapshot.state, nowMs, {
      hasChecked: latestStatusSnapshot.hasChecked,
      isLoading: latestStatusSnapshot.isLoading,
      errorCode: latestStatusSnapshot.errorCode,
      errorMessage: latestStatusSnapshot.errorMessage,
    });
  },

  isCurrentlyAvailable(nowMs: number = Date.now()): boolean {
    return this.getStatusSnapshot(nowMs).isAvailable;
  },

  async syncAvailabilityFromBackend(
    force: boolean = false
  ): Promise<HolyEucharistStatusSnapshot> {
    const now = Date.now();
    if (!force && inFlightAvailabilityPromise) {
      return inFlightAvailabilityPromise;
    }
    if (
      !force &&
      latestStatusSnapshot.hasChecked &&
      now - lastAvailabilitySyncAt < AVAILABILITY_SYNC_MIN_INTERVAL_MS
    ) {
      return this.getStatusSnapshot(now);
    }

    latestStatusSnapshot = {
      ...latestStatusSnapshot,
      isLoading: !latestStatusSnapshot.hasChecked,
    };

    const request = (async () => {
      try {
        const res = await apiClient.get<HolyEucharistActivationState>(
          API_CONFIG.endpoints.holyEucharist.availability
        );
        const state: HolyEucharistActivationState = {
          available: Boolean(res.data?.available),
          enabledAt: res.data?.enabledAt ?? null,
          expiresAt: res.data?.expiresAt ?? null,
          disabledAt: res.data?.disabledAt ?? null,
        };
        lastAvailabilitySyncAt = Date.now();
        latestStatusSnapshot = evaluateActivationState(state, lastAvailabilitySyncAt, {
          hasChecked: true,
          isLoading: false,
          errorCode: null,
          errorMessage: null,
        });
        emitUpdateEvent();
        return latestStatusSnapshot;
      } catch (err) {
        const code = isApiError(err) ? err.code : 'NETWORK_ERROR';
        const message = getHolyEucharistErrorMessage(err);
        lastAvailabilitySyncAt = Date.now();
        latestStatusSnapshot = evaluateActivationState(
          { ...DEFAULT_ACTIVATION_STATE },
          lastAvailabilitySyncAt,
          {
            hasChecked: true,
            isLoading: false,
            errorCode: code,
            errorMessage: message,
          }
        );
        emitUpdateEvent();
        return latestStatusSnapshot;
      } finally {
        if (inFlightAvailabilityPromise === request) {
          inFlightAvailabilityPromise = null;
        }
      }
    })();

    inFlightAvailabilityPromise = request;
    return request;
  },

  /**
   * Authoritative member loader for GET /api/holy-eucharist.
   * - Never falls back to hardcoded liturgical content or local expiry inference.
   * - Updates versioned PWA cache keyed by (slug, version.number) on 200 success.
   * - On 503 HOLY_EUCHARIST_UNAVAILABLE, marks unavailable without deleting cached content.
   * - Allows cached read ONLY during transient offline NETWORK_ERROR if server availability
   *   is actively confirmed for the matching activation window.
   */
  async fetchPublishedForMember(): Promise<PublishedHolyEucharist> {
    try {
      const res = await apiClient.get<PublishedHolyEucharist>(
        API_CONFIG.endpoints.holyEucharist.base
      );
      const published = res.data;

      if (published.activation) {
        latestStatusSnapshot = evaluateActivationState(
          {
            available: true,
            enabledAt: published.activation.enabledAt ?? null,
            expiresAt: published.activation.expiresAt ?? null,
            disabledAt: null,
          },
          Date.now(),
          { hasChecked: true, isLoading: false, errorCode: null, errorMessage: null }
        );
        lastAvailabilitySyncAt = Date.now();
      }

      await holyEucharistCacheService.setCachedPublished(published);
      emitUpdateEvent();
      return published;
    } catch (err) {
      if (isApiError(err) && err.code === 'HOLY_EUCHARIST_UNAVAILABLE') {
        latestStatusSnapshot = evaluateActivationState(
          {
            available: false,
            enabledAt: latestStatusSnapshot.state.enabledAt,
            expiresAt: latestStatusSnapshot.state.expiresAt,
            disabledAt: latestStatusSnapshot.state.disabledAt,
          },
          Date.now(),
          {
            hasChecked: true,
            isLoading: false,
            errorCode: err.code,
            errorMessage: getHolyEucharistErrorMessage(err),
          }
        );
        emitUpdateEvent();
        throw err;
      }

      if (isApiError(err) && (err.statusCode === 401 || err.statusCode === 403)) {
        throw err;
      }

      // Only if backend already confirmed availability for the current window and the
      // device is transiently offline (NETWORK_ERROR), allow reading matching cached edition.
      if (
        isApiError(err) &&
        err.code === 'NETWORK_ERROR' &&
        latestStatusSnapshot.hasChecked &&
        latestStatusSnapshot.isAvailable
      ) {
        const cachedEntry = await holyEucharistCacheService.getCachedEntry();
        if (
          cachedEntry &&
          cachedEntry.published.activation?.enabledAt === latestStatusSnapshot.state.enabledAt &&
          cachedEntry.published.activation?.expiresAt === latestStatusSnapshot.state.expiresAt
        ) {
          return cachedEntry.published;
        }
      }

      throw err;
    }
  },

  // ---------------------------------------------------------------------------
  // Admin / Publicity Coordinator Endpoints
  // ---------------------------------------------------------------------------

  async fetchVersions(page: number = 1, limit: number = 20): Promise<HolyEucharistVersionListResult> {
    const res = await apiClient.get<HolyEucharistVersionSummary[]>(
      `${API_CONFIG.endpoints.holyEucharist.adminVersions}?page=${page}&limit=${limit}`
    );
    const versions = Array.isArray(res.data) ? res.data : [];
    return {
      versions,
      meta: {
        total: Number(res.meta?.total ?? versions.length),
        page: Number(res.meta?.page ?? page),
        limit: Number(res.meta?.limit ?? limit),
      },
    };
  },

  async fetchVersionDetail(versionId: string): Promise<HolyEucharistVersionDetail> {
    const res = await apiClient.get<HolyEucharistVersionDetail>(
      API_CONFIG.endpoints.holyEucharist.adminVersionDetail(versionId)
    );
    return res.data;
  },

  async uploadPdfVersion(file: File): Promise<HolyEucharistUploadResponseData> {
    const form = new FormData();
    form.append('file', file);
    const res = await apiClient.post<HolyEucharistUploadResponseData>(
      API_CONFIG.endpoints.holyEucharist.adminVersions,
      form,
      { timeoutMs: 60000 }
    );
    const version = res.data.version;
    const extractionWarnings = Array.isArray(res.data.extractionWarnings)
      ? res.data.extractionWarnings
      : Array.isArray(version?.extractionWarnings)
      ? version.extractionWarnings
      : [];
    emitUpdateEvent();
    return {
      version,
      extractionWarnings,
    };
  },

  async reviseVersion(versionId: string): Promise<HolyEucharistVersionDetail> {
    const res = await apiClient.post<HolyEucharistVersionDetail>(
      API_CONFIG.endpoints.holyEucharist.adminVersionRevise(versionId)
    );
    emitUpdateEvent();
    return res.data;
  },

  async updateVersionContent(
    versionId: string,
    content: HolyEucharistContent
  ): Promise<HolyEucharistVersionDetail> {
    const sanitized = sanitizeHolyEucharistContentForUpdate(content);
    const res = await apiClient.put<HolyEucharistVersionDetail>(
      API_CONFIG.endpoints.holyEucharist.adminVersionDetail(versionId),
      { content: sanitized }
    );
    emitUpdateEvent();
    return res.data;
  },

  async approveVersion(versionId: string): Promise<HolyEucharistVersionDetail> {
    const res = await apiClient.post<HolyEucharistVersionDetail>(
      API_CONFIG.endpoints.holyEucharist.adminVersionApprove(versionId)
    );
    emitUpdateEvent();
    return res.data;
  },

  async publishVersion(versionId: string): Promise<HolyEucharistVersionDetail> {
    const res = await apiClient.post<HolyEucharistVersionDetail>(
      API_CONFIG.endpoints.holyEucharist.adminVersionPublish(versionId)
    );
    emitUpdateEvent();
    return res.data;
  },

  async fetchAdminActivation(): Promise<HolyEucharistStatusSnapshot> {
    const res = await apiClient.get<HolyEucharistActivationState>(
      API_CONFIG.endpoints.holyEucharist.adminActivation
    );
    const state: HolyEucharistActivationState = {
      available: Boolean(res.data?.available),
      enabledAt: res.data?.enabledAt ?? null,
      expiresAt: res.data?.expiresAt ?? null,
      disabledAt: res.data?.disabledAt ?? null,
    };
    lastAvailabilitySyncAt = Date.now();
    latestStatusSnapshot = evaluateActivationState(state, lastAvailabilitySyncAt, {
      hasChecked: true,
      isLoading: false,
      errorCode: null,
      errorMessage: null,
    });
    emitUpdateEvent();
    return latestStatusSnapshot;
  },

  async setAdminActivation(enabled: boolean): Promise<HolyEucharistStatusSnapshot> {
    const res = await apiClient.put<HolyEucharistActivationState>(
      API_CONFIG.endpoints.holyEucharist.adminActivation,
      { enabled }
    );
    const state: HolyEucharistActivationState = {
      available: Boolean(res.data?.available),
      enabledAt: res.data?.enabledAt ?? null,
      expiresAt: res.data?.expiresAt ?? null,
      disabledAt: res.data?.disabledAt ?? null,
    };
    lastAvailabilitySyncAt = Date.now();
    latestStatusSnapshot = evaluateActivationState(state, lastAvailabilitySyncAt, {
      hasChecked: true,
      isLoading: false,
      errorCode: null,
      errorMessage: null,
    });
    emitUpdateEvent();
    return latestStatusSnapshot;
  },

  subscribe(listener: () => void): () => void {
    if (typeof window === 'undefined') return () => {};
    const handleCustom = () => listener();
    window.addEventListener(HOLY_EUCHARIST_EVENT_NAME, handleCustom);
    return () => {
      window.removeEventListener(HOLY_EUCHARIST_EVENT_NAME, handleCustom);
    };
  },
};

export function useHolyEucharistStatus(): HolyEucharistStatusSnapshot {
  const [snapshot, setSnapshot] = useState<HolyEucharistStatusSnapshot>(() =>
    holyEucharistService.getStatusSnapshot()
  );

  useEffect(() => {
    let active = true;

    const refreshLocal = () => {
      if (!active) return;
      const next = holyEucharistService.getStatusSnapshot();
      setSnapshot(next);

      // If client clock crossed server expiresAt while browser remained open,
      // immediately reconcile with backend so server authority enforces expiry.
      if (
        next.hasChecked &&
        next.state.available &&
        next.state.expiresAt &&
        new Date(next.state.expiresAt).getTime() <= Date.now()
      ) {
        void holyEucharistService.syncAvailabilityFromBackend(true);
      }
    };

    const syncBackend = (force = false) => {
      void holyEucharistService.syncAvailabilityFromBackend(force).then((next) => {
        if (active) setSnapshot(next);
      });
    };

    syncBackend(false);

    const unsubscribe = holyEucharistService.subscribe(refreshLocal);
    const intervalId = window.setInterval(() => {
      syncBackend(true);
    }, AVAILABILITY_POLL_INTERVAL_MS);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncBackend(true);
      }
    };
    const handleFocus = () => {
      syncBackend(false);
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleFocus);

    return () => {
      active = false;
      unsubscribe();
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleFocus);
    };
  }, []);

  return snapshot;
}

export interface UsePublishedHolyEucharistResult {
  data: PublishedHolyEucharist | null;
  isLoading: boolean;
  isUnavailable: boolean;
  errorCode: string | null;
  errorMessage: string | null;
  reload: () => Promise<void>;
}

export function usePublishedHolyEucharist(
  enabled: boolean = true
): UsePublishedHolyEucharistResult {
  const [data, setData] = useState<PublishedHolyEucharist | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(enabled);
  const [isUnavailable, setIsUnavailable] = useState<boolean>(false);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!enabled) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setErrorCode(null);
    setErrorMessage(null);
    setIsUnavailable(false);

    try {
      const published = await holyEucharistService.fetchPublishedForMember();
      setData(published);
      setIsUnavailable(false);
    } catch (err) {
      const code = isApiError(err) ? err.code : 'UNKNOWN_ERROR';
      if (code === 'HOLY_EUCHARIST_UNAVAILABLE') {
        setIsUnavailable(true);
        setData(null);
      }
      setErrorCode(code);
      setErrorMessage(getHolyEucharistErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    void load();
  }, [load]);

  return {
    data,
    isLoading,
    isUnavailable,
    errorCode,
    errorMessage,
    reload: load,
  };
}
