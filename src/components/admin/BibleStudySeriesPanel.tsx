/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  Archive,
  Calendar,
  Check,
  Edit3,
  Eye,
  FolderKanban,
  Loader2,
  Plus,
  RefreshCw,
  RotateCcw,
  X,
} from 'lucide-react';
import { AcademicSession } from '../../types/academicSession';
import {
  BibleStudySeries,
  BibleStudySeriesDetail,
  UpdateBibleStudySeriesRequest,
} from '../../types';
import { formatStudyDate } from '../../services/bibleStudy/bibleStudy.service';

interface BibleStudySeriesPanelProps {
  academicSessions: AcademicSession[];
  seriesList: BibleStudySeries[];
  meta: { total: number; page: number; limit: number };
  isLoading: boolean;
  mutatingSeriesId: string | null;
  selectedSeriesDetail: BibleStudySeriesDetail | null;
  loadingDetailId: string | null;
  onRefresh: () => void;
  onPageChange: (page: number) => void;
  onInspectSeries: (seriesId: string) => Promise<void>;
  onCloseDetail: () => void;
  onArchiveSeries: (seriesId: string) => Promise<void>;
  onRestoreSeries: (seriesId: string) => Promise<void>;
  onUpdateSeries: (seriesId: string, input: UpdateBibleStudySeriesRequest) => Promise<void>;
  onOpenManualSeriesModal: () => void;
  onOpenLessonPreview: (lessonId: string) => void;
}

const SERIES_STATUS_BADGE: Record<string, string> = {
  Draft: 'bg-amber-50 text-amber-900 border-amber-200',
  Active: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Completed: 'bg-blue-50 text-blue-800 border-blue-200',
  Archived: 'bg-zinc-100 text-zinc-700 border-zinc-300',
};

export const BibleStudySeriesPanel: React.FC<BibleStudySeriesPanelProps> = ({
  academicSessions,
  seriesList,
  meta,
  isLoading,
  mutatingSeriesId,
  selectedSeriesDetail,
  loadingDetailId,
  onRefresh,
  onPageChange,
  onInspectSeries,
  onCloseDetail,
  onArchiveSeries,
  onRestoreSeries,
  onUpdateSeries,
  onOpenManualSeriesModal,
  onOpenLessonPreview,
}) => {
  const totalPages = Math.max(1, Math.ceil((meta.total || 0) / (meta.limit || 20)));
  const [isEditingSeries, setIsEditingSeries] = React.useState(false);
  const [editTitle, setEditTitle] = React.useState('');
  const [editTheme, setEditTheme] = React.useState('');
  const [editAcademicSessionId, setEditAcademicSessionId] = React.useState('');
  const [editError, setEditError] = React.useState<string | null>(null);

  React.useEffect(() => {
    setIsEditingSeries(false);
    setEditError(null);
  }, [selectedSeriesDetail?.id]);

  const startEditingSeries = () => {
    if (!selectedSeriesDetail) return;
    setEditTitle(selectedSeriesDetail.title);
    setEditTheme(selectedSeriesDetail.theme || '');
    setEditAcademicSessionId(selectedSeriesDetail.academicSessionId || '');
    setEditError(null);
    setIsEditingSeries(true);
  };

  const saveSeries = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedSeriesDetail || editTitle.trim().length < 2) {
      setEditError('Series title must contain at least two characters.');
      return;
    }
    setEditError(null);
    try {
      await onUpdateSeries(selectedSeriesDetail.id, {
        title: editTitle.trim(),
        theme: editTheme.trim() || null,
        academicSessionId: editAcademicSessionId || null,
      });
      setIsEditingSeries(false);
    } catch (error: any) {
      setEditError(error?.message || 'Failed to update series.');
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-[#E4E4E7] p-5 sm:p-6 shadow-sm space-y-4" id="bs-series-panel">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E4E4E7] pb-3">
        <div>
          <h2 className="font-serif font-bold text-base text-[#18181B]">
            Curriculum Series Management
          </h2>
          <p className="text-xs text-[#52525B]">
            Inspect Tuesday-scheduled series, view contained lessons, or archive and restore series.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E4E4E7] bg-white hover:bg-[#FAF8F5] text-xs font-bold text-[#18181B] cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={onOpenManualSeriesModal}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#5B0617] hover:bg-[#7A1F2B] text-white text-xs font-bold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Series</span>
          </button>
        </div>
      </div>

      {/* Selected Series Detail Drawer/Card */}
      {selectedSeriesDetail && (
        <div
          className="p-4 rounded-xl bg-[#FAF8F5] border-2 border-[#5B0617]/20 space-y-3"
          id="bs-series-detail-card"
        >
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#E4E4E7] pb-2.5">
            <div>
              <div className="flex items-center gap-2">
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
                    SERIES_STATUS_BADGE[selectedSeriesDetail.status] || SERIES_STATUS_BADGE.Draft
                  }`}
                >
                  {selectedSeriesDetail.status}
                </span>
                <span className="text-xs text-[#52525B] font-semibold">
                  Starts {formatStudyDate(selectedSeriesDetail.startDate) || selectedSeriesDetail.startDate}
                </span>
              </div>
              {!isEditingSeries && (
                <h3 className="font-serif font-bold text-base text-[#18181B] mt-1">
                  {selectedSeriesDetail.title}
                </h3>
              )}
              {!isEditingSeries && selectedSeriesDetail.theme && (
                <p className="text-xs text-[#52525B]">Theme: {selectedSeriesDetail.theme}</p>
              )}
            </div>

            <div className="flex items-center gap-3">
              {!isEditingSeries && (
                <button
                  type="button"
                  onClick={startEditingSeries}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#5B0617] hover:underline cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Edit series
                </button>
              )}
              <button
                type="button"
                onClick={onCloseDetail}
                className="text-xs font-bold text-[#5B0617] hover:underline cursor-pointer"
              >
                Close Detail
              </button>
            </div>
          </div>

          {isEditingSeries && (
            <form
              onSubmit={saveSeries}
              className="grid grid-cols-1 md:grid-cols-3 gap-3 p-3 rounded-xl bg-white border border-[#E4E4E7]"
              aria-label="Edit Bible Study series"
            >
              <label className="text-xs font-semibold text-[#18181B]">
                Series title
                <input
                  value={editTitle}
                  onChange={(event) => setEditTitle(event.target.value)}
                  maxLength={255}
                  required
                  className="mt-1 w-full p-2 rounded-lg border border-[#E4E4E7] text-xs font-normal"
                />
              </label>
              <label className="text-xs font-semibold text-[#18181B]">
                Theme
                <input
                  value={editTheme}
                  onChange={(event) => setEditTheme(event.target.value)}
                  maxLength={255}
                  className="mt-1 w-full p-2 rounded-lg border border-[#E4E4E7] text-xs font-normal"
                />
              </label>
              <label className="text-xs font-semibold text-[#18181B]">
                Academic session
                <select
                  value={editAcademicSessionId}
                  onChange={(event) => setEditAcademicSessionId(event.target.value)}
                  className="mt-1 w-full p-2 rounded-lg border border-[#E4E4E7] bg-white text-xs font-normal"
                >
                  <option value="">No academic session</option>
                  {selectedSeriesDetail.academicSessionId &&
                    !academicSessions.some((session) => session.id === selectedSeriesDetail.academicSessionId) && (
                      <option value={selectedSeriesDetail.academicSessionId}>
                        {selectedSeriesDetail.academicSessionId}
                      </option>
                    )}
                  {academicSessions.map((session) => (
                    <option key={session.id} value={session.id}>
                      {session.name || session.id}
                    </option>
                  ))}
                </select>
              </label>
              {editError && (
                <p role="alert" className="md:col-span-3 text-xs text-rose-700">{editError}</p>
              )}
              <div className="md:col-span-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsEditingSeries(false);
                    setEditError(null);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E4E4E7] text-xs font-bold text-[#52525B]"
                >
                  <X className="w-3.5 h-3.5" />
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={mutatingSeriesId === selectedSeriesDetail.id}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#5B0617] text-white text-xs font-bold disabled:opacity-50"
                >
                  <Check className="w-3.5 h-3.5" />
                  {mutatingSeriesId === selectedSeriesDetail.id ? 'Saving...' : 'Save series'}
                </button>
              </div>
            </form>
          )}

          <div className="space-y-2">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#52525B]">
              Lessons in Series ({selectedSeriesDetail.lessons.length})
            </h4>
            {selectedSeriesDetail.lessons.length === 0 ? (
              <p className="text-xs text-[#71717A] italic">No lessons attached to this series.</p>
            ) : (
              <div className="space-y-2">
                {selectedSeriesDetail.lessons.map((lesson) => (
                  <div
                    key={lesson.id}
                    className="p-3 rounded-lg bg-white border border-[#E4E4E7] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <span className="font-bold text-[#5B0617]">Lesson {lesson.lessonNumber}: </span>
                      <span className="font-semibold text-[#18181B]">{lesson.title || lesson.topic}</span>
                      <span className="text-[#71717A] ml-2">
                        ({lesson.publicationStatus}) •{' '}
                        {formatStudyDate(lesson.scheduledDate || lesson.studyDate) || 'Unscheduled'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenLessonPreview(lesson.id)}
                      className="text-xs font-bold text-[#5B0617] hover:underline self-start sm:self-auto cursor-pointer"
                    >
                      Open Lesson
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="py-10 flex items-center justify-center gap-2 text-xs text-[#52525B]">
          <Loader2 className="w-4 h-4 animate-spin text-[#5B0617]" />
          <span>Loading curriculum series...</span>
        </div>
      ) : seriesList.length === 0 ? (
        <div className="py-10 text-center text-xs text-[#71717A]" id="bs-series-empty">
          No curriculum series created yet. Accept a PDF import or create a series manually.
        </div>
      ) : (
        <div className="space-y-3">
          {seriesList.map((series) => {
            const isArchived = String(series.status).toLowerCase() === 'archived';
            const isMutating = mutatingSeriesId === series.id;
            const isLoadingDetail = loadingDetailId === series.id;

            return (
              <div
                key={series.id}
                className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                data-testid={`series-row-${series.id}`}
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${
                        SERIES_STATUS_BADGE[series.status] || SERIES_STATUS_BADGE.Draft
                      }`}
                    >
                      {series.status}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#52525B]">
                      <Calendar className="w-3 h-3" />
                      <span>Starts {formatStudyDate(series.startDate) || series.startDate}</span>
                    </span>
                    {series.academicSessionId && (
                      <span className="text-[11px] text-[#71717A]">
                        • Session {series.academicSessionId}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <FolderKanban className="w-4 h-4 text-[#5B0617] shrink-0" />
                    <h3 className="font-serif font-bold text-sm text-[#18181B] truncate">
                      {series.title}
                    </h3>
                  </div>

                  {series.theme && series.theme !== series.title && (
                    <p className="text-xs text-[#52525B]">Theme: {series.theme}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={isLoadingDetail}
                    onClick={() => onInspectSeries(series.id)}
                    id={`bs-inspect-series-btn-${series.id}`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-[#E4E4E7] hover:border-[#5B0617] text-xs font-semibold text-[#18181B] cursor-pointer disabled:opacity-50"
                  >
                    {isLoadingDetail ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Eye className="w-3.5 h-3.5" />
                    )}
                    <span>View Lessons</span>
                  </button>

                  {isArchived ? (
                    <button
                      type="button"
                      disabled={isMutating}
                      onClick={() => onRestoreSeries(series.id)}
                      id={`bs-restore-series-btn-${series.id}`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{isMutating ? 'Restoring...' : 'Restore'}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isMutating}
                      onClick={() => onArchiveSeries(series.id)}
                      id={`bs-archive-series-btn-${series.id}`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-rose-200 hover:bg-rose-50 text-rose-700 text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      <Archive className="w-3.5 h-3.5" />
                      <span>{isMutating ? 'Archiving...' : 'Archive'}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}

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
