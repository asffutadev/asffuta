/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  CheckCircle2,
  Clock,
  Cloud,
  ExternalLink,
  FileText,
  FolderOpen,
  Loader2,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { BibleStudyImport, BibleStudyImportStatus } from '../../types';

interface BibleStudyImportsPanelProps {
  imports: BibleStudyImport[];
  meta: { total: number; page: number; limit: number };
  statusFilter: BibleStudyImportStatus | '';
  onStatusFilterChange: (status: BibleStudyImportStatus | '') => void;
  onPageChange: (page: number) => void;
  onRefresh: () => void;
  onOpenImport: (importId: string) => Promise<void>;
  loadingImportId: string | null;
  isLoading: boolean;
}

const STATUS_BADGE: Record<BibleStudyImportStatus, string> = {
  processing: 'bg-blue-50 text-blue-800 border-blue-200',
  pending_review: 'bg-amber-50 text-amber-900 border-amber-200',
  accepted: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  rejected: 'bg-rose-50 text-rose-800 border-rose-200',
  expired: 'bg-zinc-100 text-zinc-700 border-zinc-300',
};

function formatDateTime(iso: string): string {
  if (!iso) return '—';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export const BibleStudyImportsPanel: React.FC<BibleStudyImportsPanelProps> = ({
  imports,
  meta,
  statusFilter,
  onStatusFilterChange,
  onPageChange,
  onRefresh,
  onOpenImport,
  loadingImportId,
  isLoading,
}) => {
  const totalPages = Math.max(1, Math.ceil((meta.total || 0) / (meta.limit || 20)));

  return (
    <div className="bg-white rounded-2xl border border-[#E4E4E7] p-5 sm:p-6 shadow-sm space-y-4" id="bs-imports-panel">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E4E4E7] pb-3">
        <div>
          <h2 className="font-serif font-bold text-base text-[#18181B]">
            PDF Import History &amp; Review Queue
          </h2>
          <p className="text-xs text-[#52525B]">
            Resume pending manual reviews, inspect accepted imports, or verify rejection history.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value as BibleStudyImportStatus | '')}
            aria-label="Filter imports by status"
            id="bs-imports-status-filter"
            className="px-3 py-1.5 rounded-xl border border-[#E4E4E7] bg-white text-xs font-semibold text-[#18181B] focus:outline-none focus:border-[#5B0617]"
          >
            <option value="">All Statuses</option>
            <option value="pending_review">Pending Review</option>
            <option value="processing">Processing</option>
            <option value="accepted">Accepted</option>
            <option value="rejected">Rejected</option>
            <option value="expired">Expired</option>
          </select>

          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E4E4E7] bg-white hover:bg-[#FAF8F5] text-xs font-bold text-[#18181B] cursor-pointer disabled:opacity-50"
            id="bs-refresh-imports-btn"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="py-10 flex items-center justify-center gap-2 text-xs text-[#52525B]">
          <Loader2 className="w-4 h-4 animate-spin text-[#5B0617]" />
          <span>Loading import records...</span>
        </div>
      ) : imports.length === 0 ? (
        <div className="py-10 text-center text-xs text-[#71717A]" id="bs-imports-empty">
          No PDF import records match this filter yet.
        </div>
      ) : (
        <div className="space-y-3">
          {imports.map((imp) => {
            const studyCount = imp.extractedPayload?.studies?.length ?? imp.extractedPayload?.studiesFound ?? 0;
            const hasArchive = Boolean(imp.archiveUrl);
            const isOpening = loadingImportId === imp.id;

            return (
              <div
                key={imp.id}
                className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                data-testid={`import-row-${imp.id}`}
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${
                        STATUS_BADGE[imp.status] || STATUS_BADGE.pending_review
                      }`}
                    >
                      {imp.status === 'accepted' && <CheckCircle2 className="w-3 h-3" />}
                      {imp.status === 'rejected' && <XCircle className="w-3 h-3" />}
                      {(imp.status === 'pending_review' || imp.status === 'processing') && (
                        <Clock className="w-3 h-3" />
                      )}
                      <span>{imp.status.replace('_', ' ')}</span>
                    </span>

                    <span className="text-[11px] text-[#52525B] font-semibold">
                      {imp.pageCount} pages • {studyCount} studies
                    </span>

                    {hasArchive ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                        <Cloud className="w-3 h-3" />
                        <span>Archived</span>
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded">
                        No Archive
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-[#5B0617] shrink-0" />
                    <p className="font-serif font-bold text-sm text-[#18181B] truncate">
                      {imp.originalFilename}
                    </p>
                  </div>

                  <p className="text-[11px] text-[#71717A]">
                    Uploaded: {formatDateTime(imp.createdAt)}
                    {imp.reviewedPayload ? ' • Draft edits saved' : ''}
                    {imp.rejectionReason ? ` • Rejection: ${imp.rejectionReason}` : ''}
                    {imp.acceptedSeriesId ? ` • Series: ${imp.acceptedSeriesId}` : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {imp.archiveUrl && (
                    <a
                      href={imp.archiveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-[#E4E4E7] text-xs font-semibold text-[#18181B] hover:border-[#5B0617]"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>PDF</span>
                    </a>
                  )}

                  <button
                    type="button"
                    disabled={isOpening}
                    onClick={() => onOpenImport(imp.id)}
                    id={`bs-open-import-btn-${imp.id}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#5B0617] hover:bg-[#7A1F2B] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    {isOpening ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <FolderOpen className="w-3.5 h-3.5" />
                    )}
                    <span>{imp.status === 'pending_review' ? 'Resume Review' : 'Inspect Import'}</span>
                  </button>
                </div>
              </div>
            );
          })}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-2 border-t border-[#E4E4E7] text-xs">
              <span className="text-[#52525B]">
                Page {meta.page} of {totalPages} ({meta.total} total)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={meta.page <= 1}
                  onClick={() => onPageChange(meta.page - 1)}
                  className="px-3 py-1 rounded-lg border border-[#E4E4E7] bg-white font-semibold disabled:opacity-40 cursor-pointer"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={meta.page >= totalPages}
                  onClick={() => onPageChange(meta.page + 1)}
                  className="px-3 py-1 rounded-lg border border-[#E4E4E7] bg-white font-semibold disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
