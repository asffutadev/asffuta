/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type HolyEucharistVersionStatus = 'draft' | 'approved' | 'published' | 'archived';

export type HolyEucharistSeason = 'advent' | 'lent' | 'christmas' | 'easter' | 'pentecost';

export type HolyEucharistSectionKind = 'main_order' | 'seasonal' | 'other';

export type ISODateTime = string;

export interface HolyEucharistPageRange {
  startPage: number;
  endPage: number;
}

export interface HolyEucharistNodeBase {
  id: string;
  order: number;
  sourcePageRange: HolyEucharistPageRange | null;
  seasonTags: HolyEucharistSeason[];
  needsReview: boolean;
  reviewNotes: string[];
}

export interface HolyEucharistHeadingNode extends HolyEucharistNodeBase {
  type: 'heading';
  text: string;
}

export interface HolyEucharistTextNode extends HolyEucharistNodeBase {
  type: 'text';
  text: string;
}

export interface HolyEucharistSpeakerNode extends HolyEucharistNodeBase {
  type: 'speaker_line';
  speaker: string;
  text: string;
}

export interface HolyEucharistRubricNode extends HolyEucharistNodeBase {
  type: 'rubric';
  text: string;
}

export interface HolyEucharistAlternativeMarkerNode extends HolyEucharistNodeBase {
  type: 'alternative_marker';
  text: string;
}

export interface HolyEucharistAlternativeBranch {
  id: string;
  label: string;
  order: number;
  enabled: boolean;
  primary: boolean;
  nodes: HolyEucharistNode[];
}

export interface HolyEucharistAlternativeGroupNode extends HolyEucharistNodeBase {
  type: 'alternative_group';
  label: string;
  branches: HolyEucharistAlternativeBranch[];
}

export type HolyEucharistNode =
  | HolyEucharistHeadingNode
  | HolyEucharistTextNode
  | HolyEucharistSpeakerNode
  | HolyEucharistRubricNode
  | HolyEucharistAlternativeMarkerNode
  | HolyEucharistAlternativeGroupNode;

export interface HolyEucharistSection {
  id: string;
  title: string;
  kind: HolyEucharistSectionKind;
  order: number;
  sourcePageRange: HolyEucharistPageRange | null;
  seasonTags: HolyEucharistSeason[];
  nodes: HolyEucharistNode[];
}

export interface HolyEucharistContent {
  schemaVersion: 1;
  sections: HolyEucharistSection[];
}

export interface HolyEucharistOriginalPdf {
  id: string;
  filename: string | null;
  mimeType: string;
  bytes: number;
  resourceType: string;
  format: string;
}

export interface HolyEucharistVersionSummary {
  id: string;
  document: {
    id: string;
    slug: string;
    title: string;
  };
  version: number;
  status: HolyEucharistVersionStatus;
  pageCount: number;
  sha256: string;
  originalPdf: HolyEucharistOriginalPdf;
  createdBy: string;
  approvedBy: string | null;
  approvedAt: ISODateTime | null;
  publishedAt: ISODateTime | null;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface HolyEucharistVersionDetail extends HolyEucharistVersionSummary {
  originalPdf: HolyEucharistOriginalPdf & {
    provider: string;
    publicId: string;
    url: string;
  };
  content: HolyEucharistContent;
  extractionWarnings: string[];
}

export interface HolyEucharistActivationState {
  available: boolean;
  enabledAt: ISODateTime | null;
  expiresAt: ISODateTime | null;
  disabledAt: ISODateTime | null;
}

export interface PublishedHolyEucharist {
  document: {
    slug: string;
    title: string;
  };
  version: {
    number: number;
    publishedAt: ISODateTime | null;
  };
  activation: {
    enabledAt: ISODateTime | null;
    expiresAt: ISODateTime | null;
  };
  content: HolyEucharistContent;
}

export interface HolyEucharistUploadResponseData {
  version: HolyEucharistVersionDetail;
  extractionWarnings: string[];
}

export interface HolyEucharistVersionListMeta {
  total: number;
  page: number;
  limit: number;
}

export interface HolyEucharistVersionListResult {
  versions: HolyEucharistVersionSummary[];
  meta: HolyEucharistVersionListMeta;
}

export type HolyEucharistAvailabilityStatus = 'Active' | 'Disabled' | 'Expired';

export interface HolyEucharistStatusSnapshot {
  status: HolyEucharistAvailabilityStatus;
  isAvailable: boolean;
  state: HolyEucharistActivationState;
  remainingMs: number;
  formattedRemaining: string;
  hasChecked: boolean;
  isLoading: boolean;
  errorCode?: string | null;
  errorMessage?: string | null;
}

export interface HolyEucharistCacheEntry {
  cacheKey: string;
  slug: string;
  versionNumber: number;
  cachedAt: ISODateTime;
  published: PublishedHolyEucharist;
}

export interface HolyEucharistCacheMetadata {
  cacheKey: string | null;
  slug: string | null;
  versionNumber: number | null;
  cachedAt: ISODateTime | null;
  storageBackend: 'cache-api' | 'memory' | 'none';
}

export const HOLY_EUCHARIST_SEASONS: readonly HolyEucharistSeason[] = [
  'advent',
  'lent',
  'christmas',
  'easter',
  'pentecost',
] as const;

export function generateHolyEucharistUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (ch) => {
    const rand = Math.floor(Math.random() * 16);
    const val = ch === 'x' ? rand : (rand & 0x3) | 0x8;
    return val.toString(16);
  });
}

function sanitizePageRange(range: HolyEucharistPageRange | null | undefined): HolyEucharistPageRange | null {
  if (!range || typeof range !== 'object') return null;
  const startPage = Number(range.startPage);
  const endPage = Number(range.endPage);
  if (!Number.isFinite(startPage) || !Number.isFinite(endPage)) return null;
  return {
    startPage: Math.max(1, Math.trunc(startPage)),
    endPage: Math.max(Math.max(1, Math.trunc(startPage)), Math.trunc(endPage)),
  };
}

function sanitizeSeasonTags(tags: unknown): HolyEucharistSeason[] {
  if (!Array.isArray(tags)) return [];
  const valid = new Set<HolyEucharistSeason>(HOLY_EUCHARIST_SEASONS);
  const deduped: HolyEucharistSeason[] = [];
  for (const tag of tags) {
    if (typeof tag === 'string' && valid.has(tag as HolyEucharistSeason) && !deduped.includes(tag as HolyEucharistSeason)) {
      deduped.push(tag as HolyEucharistSeason);
    }
  }
  return deduped;
}

function sanitizeReviewNotes(notes: unknown): string[] {
  if (!Array.isArray(notes)) return [];
  return notes
    .map((n) => (typeof n === 'string' ? n : String(n ?? '')))
    .filter((n) => n.trim().length > 0);
}

function sanitizeNode(node: HolyEucharistNode, index: number): HolyEucharistNode {
  const base: HolyEucharistNodeBase = {
    id: typeof node.id === 'string' && node.id.trim() ? node.id.trim() : generateHolyEucharistUuid(),
    order: index,
    sourcePageRange: sanitizePageRange(node.sourcePageRange),
    seasonTags: sanitizeSeasonTags(node.seasonTags),
    needsReview: Boolean(node.needsReview),
    reviewNotes: sanitizeReviewNotes(node.reviewNotes),
  };

  switch (node.type) {
    case 'heading':
      return { ...base, type: 'heading', text: String(node.text ?? '') };
    case 'text':
      return { ...base, type: 'text', text: String(node.text ?? '') };
    case 'speaker_line':
      return {
        ...base,
        type: 'speaker_line',
        speaker: String(node.speaker ?? ''),
        text: String(node.text ?? ''),
      };
    case 'rubric':
      return { ...base, type: 'rubric', text: String(node.text ?? '') };
    case 'alternative_marker':
      return { ...base, type: 'alternative_marker', text: String(node.text ?? '') };
    case 'alternative_group': {
      const branches = Array.isArray(node.branches) ? sortByOrder(node.branches) : [];
      return {
        ...base,
        type: 'alternative_group',
        label: String(node.label ?? ''),
        branches: branches.map((branch, bIdx) => ({
          id:
            typeof branch.id === 'string' && branch.id.trim()
              ? branch.id.trim()
              : generateHolyEucharistUuid(),
          label: String(branch.label ?? ''),
          order: bIdx,
          enabled: Boolean(branch.enabled),
          primary: Boolean(branch.primary),
          nodes: Array.isArray(branch.nodes)
            ? sortByOrder(branch.nodes).map((child, cIdx) => sanitizeNode(child, cIdx))
            : [],
        })),
      };
    }
  }
}

/**
 * Strips any non-contract properties and guarantees all required schemaVersion: 1 fields
 * before sending `{ content }` to PUT /api/holy-eucharist/admin/versions/:id.
 */
export function sanitizeHolyEucharistContentForUpdate(
  content: HolyEucharistContent
): HolyEucharistContent {
  const sections = Array.isArray(content.sections) ? sortByOrder(content.sections) : [];
  return {
    schemaVersion: 1,
    sections: sections.map((section, sIdx) => ({
      id:
        typeof section.id === 'string' && section.id.trim()
          ? section.id.trim()
          : generateHolyEucharistUuid(),
      title: String(section.title ?? ''),
      kind:
        section.kind === 'main_order' || section.kind === 'seasonal' || section.kind === 'other'
          ? section.kind
          : 'main_order',
      order: sIdx,
      sourcePageRange: sanitizePageRange(section.sourcePageRange),
      seasonTags: sanitizeSeasonTags(section.seasonTags),
      nodes: Array.isArray(section.nodes)
        ? sortByOrder(section.nodes).map((node, nIdx) => sanitizeNode(node, nIdx))
        : [],
    })),
  };
}

export function sortByOrder<T extends { order: number }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => a.order - b.order);
}
