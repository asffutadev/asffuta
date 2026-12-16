/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  Sparkles,
  Image as ImageIcon,
  Upload,
  Trash2,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Loader2,
  FolderOpen,
  ShieldAlert,
  Save,
  X,
  Plus,
} from 'lucide-react';
import {
  ALLOWED_MEDIA_MIME_TYPES,
  MAX_MEDIA_UPLOAD_BYTES,
  AdminMediaItem,
  adminMediaService,
  publicMediaService,
} from '../../services/media/media.service';
import { bibleStudyService } from '../../services/bibleStudy/bibleStudy.service';
import { BibleStudySeries } from '../../types';
import { AcademicSession } from '../../types/academicSession';
import { MediaAsset } from '../../types/media';

export const BIBLE_STUDY_THEME_PLACEMENT_KEY = 'public.bible-study.theme';

interface SemesterThemePanelProps {
  seriesList: BibleStudySeries[];
  academicSessions: AcademicSession[];
  isLoadingSeries: boolean;
  canEditThemeText: boolean;
  canManageThemeBanner: boolean;
  canViewMediaLibrary: boolean;
  onSeriesUpdated: () => Promise<void>;
  onOpenCreateSeries: () => void;
  onNotify?: (message: string) => void;
}

export const SemesterThemePanel: React.FC<SemesterThemePanelProps> = ({
  seriesList,
  academicSessions,
  isLoadingSeries,
  canEditThemeText,
  canManageThemeBanner,
  canViewMediaLibrary,
  onSeriesUpdated,
  onOpenCreateSeries,
  onNotify,
}) => {
  // Series / Theme content state
  const [selectedSeriesId, setSelectedSeriesId] = useState<string>('');
  const [themeInput, setThemeInput] = useState('');
  const [titleInput, setTitleInput] = useState('');
  const [sessionInput, setSessionInput] = useState('');
  const [isSavingTheme, setIsSavingTheme] = useState(false);
  const [themeSaveError, setThemeSaveError] = useState<string | null>(null);
  const [themeSaveSuccess, setThemeSaveSuccess] = useState<string | null>(null);

  // Media placement state for public.bible-study.theme
  const [currentBanner, setCurrentBanner] = useState<MediaAsset | null>(null);
  const [isLoadingBanner, setIsLoadingBanner] = useState(true);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [assetTitle, setAssetTitle] = useState('');
  const [assetAltText, setAssetAltText] = useState('');
  const [isUploadingBanner, setIsUploadingBanner] = useState(false);
  const [isRemovingBanner, setIsRemovingBanner] = useState(false);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [bannerSuccess, setBannerSuccess] = useState<string | null>(null);

  // Existing media vault selector
  const [showVaultPicker, setShowVaultPicker] = useState(false);
  const [vaultAssets, setVaultAssets] = useState<AdminMediaItem[]>([]);
  const [isLoadingVault, setIsLoadingVault] = useState(false);
  const [assigningAssetId, setAssigningAssetId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeSeries = useMemo(() => {
    if (!seriesList.length) return null;
    if (selectedSeriesId) {
      const explicit = seriesList.find((s) => s.id === selectedSeriesId);
      if (explicit) return explicit;
    }
    return (
      seriesList.find((s) => String(s.status).toLowerCase() === 'active') || seriesList[0]
    );
  }, [seriesList, selectedSeriesId]);

  useEffect(() => {
    if (!activeSeries) {
      setThemeInput('');
      setTitleInput('');
      setSessionInput('');
      return;
    }
    setSelectedSeriesId(activeSeries.id);
    setThemeInput(activeSeries.theme || '');
    setTitleInput(activeSeries.title || '');
    setSessionInput(activeSeries.academicSessionId || '');
  }, [activeSeries]);

  const loadCurrentBanner = useCallback(async () => {
    setIsLoadingBanner(true);
    try {
      const asset = await publicMediaService.getPlacement(BIBLE_STUDY_THEME_PLACEMENT_KEY);
      setCurrentBanner(asset);
    } catch {
      setCurrentBanner(null);
    } finally {
      setIsLoadingBanner(false);
    }
  }, []);

  useEffect(() => {
    loadCurrentBanner();
  }, [loadCurrentBanner]);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const clearSelectedFile = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setPreviewUrl(null);
    setAssetTitle('');
    setAssetAltText('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setBannerError(null);
    setBannerSuccess(null);

    if (!file) {
      clearSelectedFile();
      return;
    }

    if (!ALLOWED_MEDIA_MIME_TYPES.includes(file.type as any)) {
      setBannerError('Please select a valid JPEG, PNG, or WEBP image.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    if (file.size > MAX_MEDIA_UPLOAD_BYTES) {
      setBannerError('Image file exceeds the 5MB upload limit.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    const objUrl = URL.createObjectURL(file);
    setSelectedFile(file);
    setPreviewUrl(objUrl);
    setAssetTitle(file.name.replace(/\.[^/.]+$/, ''));
    setAssetAltText(themeInput.trim() || 'Bible Study Semester Theme Banner');
  };

  const handleSaveThemeContent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSeries) return;
    if (!canEditThemeText) {
      setThemeSaveError('You do not have permission to edit Bible Study series themes.');
      return;
    }
    if (!titleInput.trim()) {
      setThemeSaveError('Series title is required.');
      return;
    }

    setThemeSaveError(null);
    setThemeSaveSuccess(null);
    setIsSavingTheme(true);

    try {
      const updated = await bibleStudyService.updateSeries(activeSeries.id, {
        title: titleInput.trim(),
        theme: themeInput.trim() || null,
        academicSessionId: sessionInput.trim() || null,
      });
      await onSeriesUpdated();
      const msg = `Saved semester theme for "${updated.title}".`;
      setThemeSaveSuccess(msg);
      onNotify?.(msg);
    } catch (err: any) {
      setThemeSaveError(
        err?.message || 'Unable to save semester theme changes.'
      );
    } finally {
      setIsSavingTheme(false);
    }
  };

  const handleUploadAndAssignBanner = async () => {
    if (!selectedFile) return;
    if (!canManageThemeBanner) {
      setBannerError('You do not have media permission to upload or assign theme banners.');
      return;
    }

    setBannerError(null);
    setBannerSuccess(null);
    setIsUploadingBanner(true);

    try {
      const uploaded = await adminMediaService.uploadMediaAsset(selectedFile, {
        title: assetTitle.trim() || selectedFile.name,
        altText: assetAltText.trim() || themeInput.trim() || 'Bible Study Semester Theme Banner',
      });

      const assigned = await adminMediaService.assignPlacement(BIBLE_STUDY_THEME_PLACEMENT_KEY, {
        assetId: uploaded.id,
      });

      setCurrentBanner(
        assigned || {
          id: uploaded.id,
          url: uploaded.url,
          width: uploaded.width,
          height: uploaded.height,
          altText: uploaded.altText ?? null,
          format: uploaded.format,
        }
      );
      clearSelectedFile();
      const msg = 'Semester theme banner uploaded and assigned.';
      setBannerSuccess(msg);
      onNotify?.(msg);
    } catch (err: any) {
      setBannerError(err?.message || 'Failed to upload and assign theme banner.');
    } finally {
      setIsUploadingBanner(false);
    }
  };

  const handleOpenVaultPicker = async () => {
    if (!canViewMediaLibrary || !canManageThemeBanner) return;
    const nextOpen = !showVaultPicker;
    setShowVaultPicker(nextOpen);
    if (!nextOpen) return;

    setIsLoadingVault(true);
    setBannerError(null);
    try {
      const assets = await adminMediaService.getMediaAssets();
      setVaultAssets(assets);
    } catch (err: any) {
      setBannerError(err?.message || 'Unable to load Media Vault assets.');
    } finally {
      setIsLoadingVault(false);
    }
  };

  const handleAssignExistingAsset = async (item: AdminMediaItem) => {
    if (!canManageThemeBanner) return;
    setBannerError(null);
    setBannerSuccess(null);
    setAssigningAssetId(item.id);
    try {
      const assigned = await adminMediaService.assignPlacement(BIBLE_STUDY_THEME_PLACEMENT_KEY, {
        assetId: item.id,
      });
      setCurrentBanner(
        assigned || {
          id: item.id,
          url: item.url,
          width: item.width,
          height: item.height,
          altText: item.altText ?? null,
          format: item.format,
        }
      );
      setShowVaultPicker(false);
      const msg = `Assigned "${item.title}" as the Bible Study semester theme banner.`;
      setBannerSuccess(msg);
      onNotify?.(msg);
    } catch (err: any) {
      setBannerError(err?.message || 'Failed to assign existing asset to theme banner.');
    } finally {
      setAssigningAssetId(null);
    }
  };

  const handleRemoveBanner = async () => {
    if (!canManageThemeBanner) return;
    setBannerError(null);
    setBannerSuccess(null);
    setIsRemovingBanner(true);
    try {
      await adminMediaService.removePlacement(BIBLE_STUDY_THEME_PLACEMENT_KEY);
      setCurrentBanner(null);
      const msg = 'Removed Bible Study theme banner assignment.';
      setBannerSuccess(msg);
      onNotify?.(msg);
    } catch (err: any) {
      setBannerError(err?.message || 'Failed to remove theme banner placement.');
    } finally {
      setIsRemovingBanner(false);
    }
  };

  const matchedSessionLabel = useMemo(() => {
    if (!activeSeries?.academicSessionId) return 'Not linked to an academic session';
    const found = academicSessions.find((s) => s.id === activeSeries.academicSessionId);
    return found?.name || activeSeries.academicSessionId;
  }, [activeSeries, academicSessions]);

  return (
    <section
      className="bg-white rounded-2xl border border-[#E4E4E7] p-5 sm:p-6 shadow-sm space-y-5"
      id="bs-semester-theme-panel"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E4E4E7] pb-3.5">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#5B0617]" />
            <h2 className="font-serif font-bold text-base text-[#18181B]">
              Semester Theme &amp; Visual Banner
            </h2>
          </div>
          <p className="text-xs text-[#52525B]">
            Configure the active Bible Study semester theme and manage the hero placement{' '}
            <code className="px-1.5 py-0.5 rounded bg-[#FAF8F5] border border-[#E4E4E7] text-[11px] font-mono text-[#5B0617]">
              {BIBLE_STUDY_THEME_PLACEMENT_KEY}
            </code>
            .
          </p>
        </div>

        <button
          type="button"
          onClick={loadCurrentBanner}
          disabled={isLoadingBanner}
          id="bs-theme-refresh-btn"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E4E4E7] bg-white hover:bg-[#FAF8F5] text-xs font-bold text-[#18181B] cursor-pointer disabled:opacity-50 self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoadingBanner ? 'animate-spin' : ''}`} />
          <span>Refresh Banner</span>
        </button>
      </div>

      {/* Two-Column Responsive Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT: Semester Theme Metadata & Session Binding */}
        <div className="lg:col-span-6 space-y-4">
          <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#5B0617]">
                Current Semester Theme
              </span>
              {activeSeries && (
                <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase border bg-white text-[#18181B] border-[#E4E4E7]">
                  {activeSeries.status}
                </span>
              )}
            </div>

            {isLoadingSeries ? (
              <div className="py-3 flex items-center gap-2 text-xs text-[#52525B]">
                <Loader2 className="w-4 h-4 animate-spin text-[#5B0617]" />
                <span>Loading curriculum series...</span>
              </div>
            ) : !activeSeries ? (
              <div className="py-2 space-y-2" id="bs-theme-empty-series">
                <p className="text-xs font-semibold text-[#18181B]">
                  No Bible Study Series Configured Yet
                </p>
                <p className="text-xs text-[#52525B] leading-relaxed">
                  Create a curriculum series manually or accept a PDF import to set an official semester theme.
                </p>
                {canEditThemeText && (
                  <button
                    type="button"
                    onClick={onOpenCreateSeries}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#5B0617] hover:bg-[#7A1F2B] text-white text-xs font-bold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Create Study Series</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-1">
                <p className="font-serif font-bold text-base text-[#18181B]" id="bs-current-theme-display">
                  {activeSeries.theme || 'No semester theme title set'}
                </p>
                <p className="text-xs text-[#52525B]" id="bs-current-series-summary">
                  {`Series: ${activeSeries.title} • Session: ${matchedSessionLabel}`}
                </p>
              </div>
            )}
          </div>

          {activeSeries && (
            <form onSubmit={handleSaveThemeContent} className="space-y-3" id="bs-theme-edit-form">
              {!canEditThemeText && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    Read-only view: editing the semester theme requires Bible Study edit permissions.
                  </span>
                </div>
              )}

              {seriesList.length > 1 && (
                <div>
                  <label
                    htmlFor="bs-theme-series-select"
                    className="block text-[11px] font-bold uppercase tracking-wider text-[#52525B] mb-1"
                  >
                    Target Curriculum Series
                  </label>
                  <select
                    id="bs-theme-series-select"
                    value={activeSeries.id}
                    onChange={(e) => {
                      setSelectedSeriesId(e.target.value);
                      setThemeSaveError(null);
                      setThemeSaveSuccess(null);
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7] bg-white text-xs font-semibold text-[#18181B]"
                  >
                    {seriesList.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title} ({s.status})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label
                  htmlFor="bs-semester-theme-input"
                  className="block text-[11px] font-bold uppercase tracking-wider text-[#52525B] mb-1"
                >
                  Semester Theme Title
                </label>
                <input
                  id="bs-semester-theme-input"
                  type="text"
                  value={themeInput}
                  disabled={!canEditThemeText || isSavingTheme}
                  onChange={(e) => setThemeInput(e.target.value)}
                  placeholder="e.g. Triumphant Living in Christ"
                  className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7] bg-white text-xs text-[#18181B] focus:outline-none focus:border-[#5B0617] disabled:bg-zinc-50 disabled:text-zinc-500"
                />
              </div>

              <div>
                <label
                  htmlFor="bs-series-title-input"
                  className="block text-[11px] font-bold uppercase tracking-wider text-[#52525B] mb-1"
                >
                  Series Title
                </label>
                <input
                  id="bs-series-title-input"
                  type="text"
                  required
                  value={titleInput}
                  disabled={!canEditThemeText || isSavingTheme}
                  onChange={(e) => setTitleInput(e.target.value)}
                  placeholder="e.g. First Semester Curriculum"
                  className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7] bg-white text-xs text-[#18181B] focus:outline-none focus:border-[#5B0617] disabled:bg-zinc-50 disabled:text-zinc-500"
                />
              </div>

              <div>
                <label
                  htmlFor="bs-theme-session-select"
                  className="block text-[11px] font-bold uppercase tracking-wider text-[#52525B] mb-1"
                >
                  Academic Session Association
                </label>
                <select
                  id="bs-theme-session-select"
                  value={sessionInput}
                  disabled={!canEditThemeText || isSavingTheme}
                  onChange={(e) => setSessionInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7] bg-white text-xs font-semibold text-[#18181B] disabled:bg-zinc-50 disabled:text-zinc-500"
                >
                  <option value="">No specific session selected</option>
                  {academicSessions.map((session) => (
                    <option key={session.id} value={session.id}>
                      {session.name || session.id} {session.isActive ? '(Active)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <p className="text-[11px] text-[#71717A] leading-relaxed">
                Series records store theme title, series title, and academic session association (subtitles/descriptions are not part of the current series schema).
              </p>

              {themeSaveError && (
                <div
                  className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2"
                  role="alert"
                  id="bs-theme-save-error"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{themeSaveError}</span>
                </div>
              )}

              {themeSaveSuccess && (
                <div
                  className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-start gap-2"
                  id="bs-theme-save-success"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{themeSaveSuccess}</span>
                </div>
              )}

              {canEditThemeText && (
                <button
                  type="submit"
                  disabled={isSavingTheme}
                  id="bs-save-theme-btn"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5B0617] hover:bg-[#7A1F2B] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  {isSavingTheme ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5" />
                  )}
                  <span>{isSavingTheme ? 'Saving Theme...' : 'Save Semester Theme'}</span>
                </button>
              )}
            </form>
          )}
        </div>

        {/* RIGHT: Theme Visual Banner Placement (public.bible-study.theme) */}
        <div className="lg:col-span-6 space-y-4">
          <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#5B0617]">
                Theme Banner Image
              </span>
              {currentBanner?.url && (
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                  Assigned
                </span>
              )}
            </div>

            {isLoadingBanner ? (
              <div className="h-36 rounded-xl border border-dashed border-[#E4E4E7] bg-white flex flex-col items-center justify-center gap-2 text-xs text-[#52525B]">
                <Loader2 className="w-5 h-5 animate-spin text-[#5B0617]" />
                <span>Checking current placement...</span>
              </div>
            ) : currentBanner?.url ? (
              <div className="space-y-2.5" id="bs-current-banner-card">
                <div className="relative rounded-xl overflow-hidden border border-[#E4E4E7] bg-[#5B0617] h-40">
                  <img
                    src={currentBanner.url}
                    alt={currentBanner.altText || themeInput || 'Bible Study Theme Banner'}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#52525B]">
                  <span className="truncate max-w-[260px]">
                    {currentBanner.altText || 'Active Semester Theme Banner'}
                    {currentBanner.width && currentBanner.height
                      ? ` (${currentBanner.width} × ${currentBanner.height}px)`
                      : ''}
                  </span>
                  {canManageThemeBanner && (
                    <button
                      type="button"
                      onClick={handleRemoveBanner}
                      disabled={isRemovingBanner || isUploadingBanner}
                      id="bs-remove-banner-btn"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-rose-200 hover:bg-rose-50 text-rose-700 text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      {isRemovingBanner ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="w-3.5 h-3.5" />
                      )}
                      <span>{isRemovingBanner ? 'Removing...' : 'Remove Banner'}</span>
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div
                className="h-36 rounded-xl border border-dashed border-[#E4E4E7] bg-white flex flex-col items-center justify-center text-center p-4 space-y-1.5"
                id="bs-empty-banner-state"
              >
                <ImageIcon className="w-7 h-7 text-[#A1A1AA]" />
                <p className="text-xs font-bold text-[#18181B]">No Theme Banner Assigned</p>
                <p className="text-[11px] text-[#52525B] max-w-xs">
                  Upload a JPEG, PNG, or WEBP image or select an asset from the Media Vault to decorate the member Bible Study header.
                </p>
              </div>
            )}
          </div>

          {!canManageThemeBanner ? (
            <div
              className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2"
              id="bs-banner-permission-notice"
            >
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Your current office permissions can view the theme banner, while uploading, replacing, or removing media placements requires Publicity Coordinator or President media permissions.
              </span>
            </div>
          ) : (
            <div className="space-y-3" id="bs-banner-controls">
              <div className="flex flex-wrap items-center gap-2">
                <label
                  htmlFor="bs-theme-banner-file-input"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#5B0617]/30 hover:bg-[#5B0617]/5 text-[#5B0617] text-xs font-bold cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{currentBanner?.url ? 'Choose Replacement Image' : 'Select Banner Image'}</span>
                </label>
                <input
                  ref={fileInputRef}
                  id="bs-theme-banner-file-input"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileSelected}
                  className="hidden"
                />

                {canViewMediaLibrary && (
                  <button
                    type="button"
                    onClick={handleOpenVaultPicker}
                    id="bs-open-vault-picker-btn"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#E4E4E7] hover:border-[#5B0617] text-[#18181B] text-xs font-bold cursor-pointer"
                  >
                    <FolderOpen className="w-3.5 h-3.5 text-[#5B0617]" />
                    <span>{showVaultPicker ? 'Hide Media Vault' : 'Select from Media Vault'}</span>
                  </button>
                )}
              </div>

              {/* Client-side preview before upload */}
              {selectedFile && previewUrl && (
                <div
                  className="p-4 rounded-xl bg-[#FAF8F5] border border-[#5B0617]/25 space-y-3"
                  id="bs-banner-upload-preview"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#18181B]">
                      Selected Image Preview ({selectedFile.name})
                    </span>
                    <button
                      type="button"
                      onClick={clearSelectedFile}
                      disabled={isUploadingBanner}
                      aria-label="Cancel selected image"
                      className="text-xs font-bold text-[#52525B] hover:text-[#18181B] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Clear</span>
                    </button>
                  </div>

                  <div className="rounded-xl overflow-hidden border border-[#E4E4E7] bg-white h-36">
                    <img
                      src={previewUrl}
                      alt={assetAltText || 'Selected banner preview'}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label
                        htmlFor="bs-banner-title-input"
                        className="block text-[10px] font-bold uppercase text-[#52525B] mb-1"
                      >
                        Asset Title
                      </label>
                      <input
                        id="bs-banner-title-input"
                        type="text"
                        value={assetTitle}
                        disabled={isUploadingBanner}
                        onChange={(e) => setAssetTitle(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[#E4E4E7] bg-white text-xs text-[#18181B]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="bs-banner-alt-input"
                        className="block text-[10px] font-bold uppercase text-[#52525B] mb-1"
                      >
                        Alt Text (Accessibility)
                      </label>
                      <input
                        id="bs-banner-alt-input"
                        type="text"
                        value={assetAltText}
                        disabled={isUploadingBanner}
                        onChange={(e) => setAssetAltText(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[#E4E4E7] bg-white text-xs text-[#18181B]"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleUploadAndAssignBanner}
                    disabled={isUploadingBanner}
                    id="bs-upload-assign-banner-btn"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5B0617] hover:bg-[#7A1F2B] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    {isUploadingBanner ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {isUploadingBanner
                        ? 'Uploading & Assigning...'
                        : currentBanner?.url
                        ? 'Upload & Replace Banner'
                        : 'Upload & Assign Banner'}
                    </span>
                  </button>
                </div>
              )}

              {/* Media Vault Picker */}
              {showVaultPicker && (
                <div
                  className="p-3.5 rounded-xl bg-white border border-[#E4E4E7] space-y-2.5"
                  id="bs-vault-picker-panel"
                >
                  <div className="flex items-center justify-between text-xs font-bold text-[#18181B]">
                    <span>Media Vault Assets</span>
                    {isLoadingVault && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#5B0617]" />}
                  </div>
                  {!isLoadingVault && vaultAssets.length === 0 ? (
                    <p className="text-xs text-[#71717A] py-2">
                      No uploaded images found in the Media Vault yet. Upload a new banner image above.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto">
                      {vaultAssets.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          disabled={assigningAssetId === item.id}
                          onClick={() => handleAssignExistingAsset(item)}
                          id={`bs-vault-assign-${item.id}`}
                          className="flex items-center gap-2.5 p-2 rounded-lg border border-[#E4E4E7] hover:border-[#5B0617] text-left bg-[#FAF8F5] cursor-pointer disabled:opacity-50"
                        >
                          <img
                            src={item.url}
                            alt={item.altText || item.title}
                            className="w-11 h-11 rounded object-cover shrink-0 bg-white border border-[#E4E4E7]"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-[#18181B] truncate">{item.title}</p>
                            <p className="text-[10px] text-[#52525B]">
                              {assigningAssetId === item.id ? 'Assigning...' : 'Click to assign'}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {bannerError && (
            <div
              className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2"
              role="alert"
              id="bs-banner-error"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{bannerError}</span>
            </div>
          )}

          {bannerSuccess && (
            <div
              className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-start gap-2"
              id="bs-banner-success"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{bannerSuccess}</span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
