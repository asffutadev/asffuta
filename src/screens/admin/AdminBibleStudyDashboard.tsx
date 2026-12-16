/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { AdminContextType } from './AdminLayout';
import {
  Archive,
  BookOpen,
  Plus,
  CheckCircle2,
  ExternalLink,
  Settings,
  AlertCircle,
  Loader2,
  Trash2,
  ArrowLeft,
  Edit3,
  X,
  FileText,
  Layers,
  Inbox,
  Send,
} from 'lucide-react';
import {
  bibleStudyService,
  flattenNestedStudyGuide,
  isDateTuesday,
  getUpcomingTuesday,
  formatStudyDate,
  normalizeDocumentPreviewResponse,
} from '../../services/bibleStudy/bibleStudy.service';
import { academicSessionsService } from '../../services/academicSessions/academicSessions.service';
import {
  BibleStudyImport,
  BibleStudyImportStatus,
  BibleStudyItem,
  BibleStudyPublicationStatus,
  BibleStudySeries,
  BibleStudySeriesDetail,
  UploadOutlineResponse,
  ExtractedStudy,
  ExtractedStudyFields,
  DetectedScriptureReference,
  BibleStudySeriesLessonPayload,
  NestedListItem,
  OriginalPdfInfo,
  ScriptureReference,
  UpdateBibleStudySeriesRequest,
} from '../../types';
import { AcademicSession } from '../../types/academicSession';
import { StudyOutlineUpload } from '../../components/admin/StudyOutlineUpload';
import { StudyAliasManager } from '../../components/admin/StudyAliasManager';
import {
  DocumentPreviewPanel,
  buildAcceptLessonsFromStudies,
} from '../../components/admin/DocumentPreviewPanel';
import { BibleStudyImportsPanel } from '../../components/admin/BibleStudyImportsPanel';
import { BibleStudySeriesPanel } from '../../components/admin/BibleStudySeriesPanel';
import { NestedStudyGuideEditor } from '../../components/admin/NestedStudyGuideEditor';
import { SemesterThemePanel } from '../../components/admin/SemesterThemePanel';
import { StudyDocumentViewer } from '../../components/bibleStudy/StudyDocumentViewer';
import BibleReferenceOverlay, {
  OverlayReferenceInput,
} from '../../components/BibleReferenceOverlay';

type WorkspaceTab = 'lessons' | 'series' | 'imports';

export const AdminBibleStudyDashboard: React.FC = () => {
  const navigate = useNavigate();
  const outletContext = useOutletContext<AdminContextType | null>();
  const activeRole = outletContext?.activeRole || 'Publicity Coordinator';
  const hasPermission = outletContext?.hasPermission ?? (() => true);
  const canEditThemeText = Boolean(hasPermission('bibleStudy.edit'));
  const canManageThemeBanner = Boolean(
    hasPermission('media.edit') || hasPermission('media.upload')
  );
  const canViewMediaLibrary = Boolean(hasPermission('media.view'));

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('lessons');
  const [showAliasManager, setShowAliasManager] = useState(false);

  // Academic sessions for series assignment
  const [academicSessions, setAcademicSessions] = useState<AcademicSession[]>([]);

  // Lessons state
  const [studies, setStudies] = useState<BibleStudyItem[]>([]);
  const [lessonStatusFilter, setLessonStatusFilter] = useState<BibleStudyPublicationStatus | ''>('');
  const [isLoading, setIsLoading] = useState(true);
  const [mutatingLessonId, setMutatingLessonId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<{
    statusCode?: number;
    code?: string;
    message: string;
    isAuthError?: boolean;
    isForbidden?: boolean;
  } | null>(null);

  // Import queue state
  const [imports, setImports] = useState<BibleStudyImport[]>([]);
  const [importsMeta, setImportsMeta] = useState({ total: 0, page: 1, limit: 20 });
  const [importStatusFilter, setImportStatusFilter] = useState<BibleStudyImportStatus | ''>('');
  const [isLoadingImports, setIsLoadingImports] = useState(false);
  const [loadingImportId, setLoadingImportId] = useState<string | null>(null);

  // Series state
  const [seriesList, setSeriesList] = useState<BibleStudySeries[]>([]);
  const [seriesMeta, setSeriesMeta] = useState({ total: 0, page: 1, limit: 20 });
  const [isLoadingSeries, setIsLoadingSeries] = useState(false);
  const [mutatingSeriesId, setMutatingSeriesId] = useState<string | null>(null);
  const [selectedSeriesDetail, setSelectedSeriesDetail] = useState<BibleStudySeriesDetail | null>(null);
  const [loadingSeriesDetailId, setLoadingSeriesDetailId] = useState<string | null>(null);

  // Active Document Preview / Import Review state
  const [activePreview, setActivePreview] = useState<UploadOutlineResponse | null>(null);
  const [activeImportRecord, setActiveImportRecord] = useState<BibleStudyImport | null>(null);
  const [editedStudies, setEditedStudies] = useState<ExtractedStudy[]>([]);
  const [seriesTitle, setSeriesTitle] = useState('');
  const [seriesTheme, setSeriesTheme] = useState('');
  const [seriesStartDate, setSeriesStartDate] = useState(getUpcomingTuesday());
  const [seriesAcademicSessionId, setSeriesAcademicSessionId] = useState('');
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [isRejectingImport, setIsRejectingImport] = useState(false);
  const [isAcceptingImport, setIsAcceptingImport] = useState(false);
  const [acceptResultBanner, setAcceptResultBanner] = useState<{
    acceptedSeriesId: string;
    duplicate: boolean;
  } | null>(null);
  const [importActionError, setImportActionError] = useState<string | null>(null);

  // Manual Series Creation Modal State
  const [showNewSeriesModal, setShowNewSeriesModal] = useState(false);
  const [manualSeriesTitle, setManualSeriesTitle] = useState('');
  const [manualTheme, setManualTheme] = useState('');
  const [manualStartDate, setManualStartDate] = useState(getUpcomingTuesday());
  const [manualSessionId, setManualSessionId] = useState('');
  const [manualLessons, setManualLessons] = useState<BibleStudySeriesLessonPayload[]>([
    {
      lessonNumber: 1,
      topic: '',
      theme: '',
      textRef: '',
      aim: '',
      introduction: '',
      studyGuide: [''],
      conclusion: '',
      memoryVerseRef: '',
      memoryVerseText: '',
      memoryVerse: { text: '', reference: '' },
      prayerPoints: [''],
    },
  ]);
  const [isCreatingManualSeries, setIsCreatingManualSeries] = useState(false);
  const [manualSeriesError, setManualSeriesError] = useState<string | null>(null);

  // Manual Standalone Lesson Modal State (POST /api/bible-study)
  const [showNewLessonModal, setShowNewLessonModal] = useState(false);
  const [newLessonForm, setNewLessonForm] = useState({
    lessonNumber: 1,
    studyHeading: '',
    topic: '',
    theme: '',
    studyDate: getUpcomingTuesday(),
    textRef: '',
    textContent: '',
    memoryVerseRef: '',
    memoryVerseText: '',
    aim: '',
    introduction: '',
    discussionQuestionsText: '',
    conclusion: '',
    prayerPointsText: '',
    foodForThought: '',
  });
  const [newLessonNestedGuide, setNewLessonNestedGuide] = useState<NestedListItem[]>([]);
  const [isCreatingLesson, setIsCreatingLesson] = useState(false);
  const [newLessonError, setNewLessonError] = useState<string | null>(null);

  // Reschedule Modal State
  const [reschedulingStudy, setReschedulingStudy] = useState<BibleStudyItem | null>(null);
  const [newRescheduleDate, setNewRescheduleDate] = useState(getUpcomingTuesday());
  const [isRescheduling, setIsRescheduling] = useState(false);
  const [rescheduleError, setRescheduleError] = useState<string | null>(null);

  // Edit Existing Study Modal State
  const [editingStudy, setEditingStudy] = useState<BibleStudyItem | null>(null);
  const [editForm, setEditForm] = useState<{
    lessonNumber: number;
    studyHeading: string;
    topic: string;
    theme: string;
    textRef: string;
    textContent: string;
    memoryVerseRef: string;
    memoryVerseText: string;
    aim: string;
    aimsText: string;
    introduction: string;
    questionsText: string;
    conclusion: string;
    foodForThought: string;
    prayerPointsText: string;
    scheduledDate: string;
  }>({
    lessonNumber: 1,
    studyHeading: '',
    topic: '',
    theme: '',
    textRef: '',
    textContent: '',
    memoryVerseRef: '',
    memoryVerseText: '',
    aim: '',
    aimsText: '',
    introduction: '',
    questionsText: '',
    conclusion: '',
    foodForThought: '',
    prayerPointsText: '',
    scheduledDate: '',
  });
  const [editNestedGuide, setEditNestedGuide] = useState<NestedListItem[]>([]);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Original PDF Viewer Modal State
  const [pdfModalLesson, setPdfModalLesson] = useState<BibleStudyItem | null>(null);
  const [pdfModalInfo, setPdfModalInfo] = useState<OriginalPdfInfo | null>(null);
  const [isLoadingOriginalPdf, setIsLoadingOriginalPdf] = useState(false);
  const [originalPdfError, setOriginalPdfError] = useState<string | null>(null);

  // Scripture overlay viewer state
  const [activeOverlayRef, setActiveOverlayRef] = useState<string | null>(null);
  const [activeOverlayObj, setActiveOverlayObj] = useState<OverlayReferenceInput | null>(null);

  const [toastMsg, setToastMsg] = useState('');

  const triggerToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 4000);
  };

  const isUnauthenticatedError = (err: any): boolean =>
    err?.statusCode === 401 || err?.code === 'NO_SESSION' || err?.code === 'UNAUTHENTICATED';

  const isForbiddenError = (err: any): boolean =>
    err?.statusCode === 403 || err?.code === 'OFFICE_REQUIRED' || err?.code === 'PERMISSION_DENIED';

  const loadOutlines = useCallback(async (statusOverride?: BibleStudyPublicationStatus | '') => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const filterToUse = statusOverride !== undefined ? statusOverride : lessonStatusFilter;
      const data = await bibleStudyService.getStudies(
        filterToUse ? { status: filterToUse } : undefined
      );
      setStudies(data);
    } catch (err: any) {
      if (isUnauthenticatedError(err)) {
        setLoadError({
          statusCode: 401,
          code: err?.code || 'NO_SESSION',
          isAuthError: true,
          message:
            'Your administrative session is not active (401 NO_SESSION). Please sign in again to load and manage Bible studies.',
        });
      } else if (isForbiddenError(err)) {
        setLoadError({
          statusCode: 403,
          code: err?.code || 'OFFICE_REQUIRED',
          isForbidden: true,
          message:
            'Access restricted (403): Publicity Coordinator office access is required to view or manage Bible study drafts and imports.',
        });
      } else {
        console.warn('Failed to load Bible studies:', err);
        setLoadError({
          statusCode: err?.statusCode,
          code: err?.code,
          message: err?.message || 'Unable to load Bible studies from the server. Please try again.',
        });
      }
    } finally {
      setIsLoading(false);
    }
  }, [lessonStatusFilter]);

  const loadImports = useCallback(
    async (page: number = 1, statusOverride?: BibleStudyImportStatus | '') => {
      setIsLoadingImports(true);
      try {
        const statusToUse = statusOverride !== undefined ? statusOverride : importStatusFilter;
        const result = await bibleStudyService.listImports({
          page,
          limit: 20,
          ...(statusToUse ? { status: statusToUse } : {}),
        });
        setImports(result.imports);
        setImportsMeta(result.meta);
      } catch (err: any) {
        if (isUnauthenticatedError(err)) {
          setLoadError((prev) =>
            prev || {
              statusCode: 401,
              code: err?.code || 'NO_SESSION',
              isAuthError: true,
              message:
                'Your administrative session is not active (401 NO_SESSION). Please sign in again to load and manage Bible studies.',
            }
          );
        } else if (!isForbiddenError(err)) {
          console.warn('Failed to load imports queue:', err);
        }
      } finally {
        setIsLoadingImports(false);
      }
    },
    [importStatusFilter]
  );

  const loadSeries = useCallback(async (page: number = 1) => {
    setIsLoadingSeries(true);
    try {
      const result = await bibleStudyService.listSeries({ page, limit: 20 });
      setSeriesList(result.series);
      setSeriesMeta(result.meta);
    } catch (err: any) {
      if (isUnauthenticatedError(err)) {
        setLoadError((prev) =>
          prev || {
            statusCode: 401,
            code: err?.code || 'NO_SESSION',
            isAuthError: true,
            message:
              'Your administrative session is not active (401 NO_SESSION). Please sign in again to load and manage Bible studies.',
          }
        );
      } else if (!isForbiddenError(err)) {
        console.warn('Failed to load Bible study series:', err);
      }
    } finally {
      setIsLoadingSeries(false);
    }
  }, []);

  const loadAcademicSessions = useCallback(async () => {
    try {
      const [sessions, active] = await Promise.all([
        academicSessionsService.getAcademicSessions(),
        academicSessionsService.getActiveSession().catch(() => null),
      ]);
      setAcademicSessions(sessions);
      if (active?.id) {
        setSeriesAcademicSessionId((prev) => prev || active.id);
        setManualSessionId((prev) => prev || active.id);
      }
    } catch {
      // Optional academic session lookup
    }
  }, []);

  useEffect(() => {
    loadOutlines();
    loadImports(1);
    loadSeries(1);
    loadAcademicSessions();
  }, []);

  const hydratePreviewForReview = (
    preview: UploadOutlineResponse,
    importRecord: BibleStudyImport | null = null
  ) => {
    setActivePreview(preview);
    setActiveImportRecord(importRecord);
    setImportActionError(null);
    setAcceptResultBanner(
      importRecord?.acceptedSeriesId
        ? { acceptedSeriesId: importRecord.acceptedSeriesId, duplicate: false }
        : null
    );

    const draft = (importRecord?.reviewedPayload || {}) as Record<string, any>;
    const sourceStudies =
      Array.isArray(draft.studies) && draft.studies.length > 0
        ? (draft.studies as ExtractedStudy[])
        : preview.studies;
    setEditedStudies(sourceStudies);

    const seriesDraft = draft.seriesDraft || {};
    const firstTheme =
      preview.document.mainThemes[0] ||
      sourceStudies.find((s) => s.extracted.theme || s.extracted.subTheme)?.extracted.theme ||
      '';
    setSeriesTitle(
      seriesDraft.title || preview.document.title || firstTheme || preview.document.originalFilename || ''
    );
    setSeriesTheme(seriesDraft.theme || firstTheme || '');
    setSeriesStartDate(seriesDraft.startDate || getUpcomingTuesday());
    if (seriesDraft.academicSessionId !== undefined) {
      setSeriesAcademicSessionId(seriesDraft.academicSessionId || '');
    }
  };

  const handleUploadSuccess = (response: UploadOutlineResponse) => {
    hydratePreviewForReview(response, null);
    loadImports(1);
    triggerToast(
      `Processed "${response.document.title || response.document.originalFilename}": ${response.studiesFound} ${
        response.studiesFound === 1 ? 'study' : 'studies'
      } ready for review.`
    );
  };

  const handleOpenImport = async (importId: string) => {
    setLoadingImportId(importId);
    setImportActionError(null);
    try {
      const record = await bibleStudyService.getImportById(importId);
      const preview = normalizeDocumentPreviewResponse({
        ...record.extractedPayload,
        importId: record.id,
        outlineArchive: record.archiveUrl
          ? {
              provider: (record.archiveProvider as 'cloudinary') || 'cloudinary',
              publicId: record.archivePublicId || '',
              secureUrl: record.archiveUrl,
              resourceType: 'raw',
              format: record.archiveFormat || 'pdf',
              sizeBytes: record.archiveBytes ?? record.sizeBytes,
              sha256: record.sha256,
              originalFilename: record.originalFilename,
            }
          : undefined,
        persistence: {
          previewOnly: true,
          uploadToNeon: false,
          importRecordSaved: true,
          cloudinarySave: Boolean(record.archiveUrl),
        },
      });
      hydratePreviewForReview(preview, record);
      triggerToast(`Loaded import "${record.originalFilename}" (${record.status.replace('_', ' ')}).`);
    } catch (err: any) {
      triggerToast(err?.message || 'Failed to load import details.');
    } finally {
      setLoadingImportId(null);
    }
  };

  const handleStudyFieldsChange = (index: number, updatedFields: ExtractedStudyFields) => {
    setEditedStudies((prev) =>
      prev.map((study, idx) => {
        if (idx !== index) return study;
        const normalizedStudyGuide = Array.isArray(updatedFields.studyGuide)
          ? updatedFields.studyGuide.map((item) =>
              typeof item === 'string' ? item : item.question || item.heading || ''
            )
          : study.extracted.studyGuide;
        return {
          ...study,
          extracted: {
            ...study.extracted,
            title: updatedFields.title !== undefined ? updatedFields.title : study.extracted.title,
            studyHeading:
              updatedFields.studyHeading !== undefined
                ? updatedFields.studyHeading
                : study.extracted.studyHeading,
            topic: updatedFields.topic !== undefined ? updatedFields.topic : study.extracted.topic,
            theme: updatedFields.theme !== undefined ? updatedFields.theme : study.extracted.theme,
            subTheme:
              updatedFields.subTheme !== undefined
                ? updatedFields.subTheme
                : study.extracted.subTheme,
            textRef:
              updatedFields.textRef !== undefined ? updatedFields.textRef : study.extracted.textRef,
            textScriptures: Array.isArray(updatedFields.textScriptures)
              ? updatedFields.textScriptures
              : study.extracted.textScriptures,
            textContent:
              updatedFields.textContent !== undefined
                ? updatedFields.textContent
                : study.extracted.textContent,
            memoryVerseRef:
              updatedFields.memoryVerseRef !== undefined
                ? updatedFields.memoryVerseRef
                : study.extracted.memoryVerseRef,
            memoryVerseText:
              updatedFields.memoryVerseText !== undefined
                ? updatedFields.memoryVerseText
                : study.extracted.memoryVerseText,
            aim: updatedFields.aim !== undefined ? updatedFields.aim : study.extracted.aim,
            aims: Array.isArray(updatedFields.aims)
              ? updatedFields.aims
              : study.extracted.aims,
            introduction:
              updatedFields.introduction !== undefined
                ? updatedFields.introduction
                : study.extracted.introduction,
            studyGuide: normalizedStudyGuide,
            nestedStudyGuide: Array.isArray(updatedFields.nestedStudyGuide)
              ? updatedFields.nestedStudyGuide
              : study.extracted.nestedStudyGuide,
            discussionQuestions: Array.isArray(updatedFields.discussionQuestions)
              ? updatedFields.discussionQuestions
              : study.extracted.discussionQuestions,
            conclusion:
              updatedFields.conclusion !== undefined
                ? updatedFields.conclusion
                : study.extracted.conclusion,
            prayerPoints: Array.isArray(updatedFields.prayerPoints)
              ? updatedFields.prayerPoints
              : study.extracted.prayerPoints,
            foodForThought:
              updatedFields.foodForThought !== undefined
                ? updatedFields.foodForThought
                : study.extracted.foodForThought,
            scriptureReferences: Array.isArray(updatedFields.scriptureReferences)
              ? updatedFields.scriptureReferences
              : study.extracted.scriptureReferences,
            lessonNumber:
              updatedFields.lessonNumber !== undefined && updatedFields.lessonNumber !== null
                ? Number(updatedFields.lessonNumber)
                : study.extracted.lessonNumber,
          },
        };
      })
    );
  };

  const buildReviewedPayloadSnapshot = () => {
    if (!activePreview) return {};
    const { importId: _omit, ...previewWithoutId } = activePreview;
    return {
      ...previewWithoutId,
      studies: editedStudies,
      seriesDraft: {
        title: seriesTitle,
        theme: seriesTheme,
        startDate: seriesStartDate,
        academicSessionId: seriesAcademicSessionId || null,
      },
    };
  };

  const handleSaveImportDraft = async () => {
    if (!activePreview?.importId) {
      setImportActionError('No persistent importId is available for this preview.');
      return;
    }
    setImportActionError(null);
    setIsSavingDraft(true);
    try {
      const updatedImport = await bibleStudyService.updateImportReview(
        activePreview.importId,
        buildReviewedPayloadSnapshot()
      );
      setActiveImportRecord(updatedImport);
      await loadImports(importsMeta.page);
      triggerToast('Saved import review draft to backend.');
    } catch (err: any) {
      setImportActionError(err?.message || 'Failed to save import review draft.');
    } finally {
      setIsSavingDraft(false);
    }
  };

  const handleRejectImport = async (reason: string) => {
    if (!activePreview?.importId) {
      setImportActionError('No importId is available to reject.');
      return;
    }
    setImportActionError(null);
    setIsRejectingImport(true);
    try {
      const rejected = await bibleStudyService.rejectImport(activePreview.importId, reason);
      setActiveImportRecord(rejected);
      await loadImports(importsMeta.page);
      triggerToast(`Import "${rejected.originalFilename}" marked as rejected.`);
    } catch (err: any) {
      setImportActionError(err?.message || 'Failed to reject import.');
    } finally {
      setIsRejectingImport(false);
    }
  };

  const handleAcceptImport = async () => {
    if (!activePreview?.importId) {
      setImportActionError('No importId is available for acceptance.');
      return;
    }
    setImportActionError(null);

    const hasCloudinary =
      Boolean(activePreview.outlineArchive?.secureUrl) ||
      Boolean(activeImportRecord?.archiveUrl) ||
      activePreview.persistence?.cloudinarySave === true;

    if (!hasCloudinary) {
      setImportActionError(
        'Cannot accept this import without a valid Cloudinary PDF archive.'
      );
      return;
    }

    if (!seriesTitle.trim()) {
      setImportActionError('Series title is required.');
      return;
    }

    if (!isDateTuesday(seriesStartDate)) {
      setImportActionError('Series start date must fall on a Tuesday.');
      return;
    }

    const lessonsInput = buildAcceptLessonsFromStudies(editedStudies, seriesTheme || seriesTitle);
    if (lessonsInput.length === 0) {
      setImportActionError('At least one lesson is required to create a series.');
      return;
    }

    setIsAcceptingImport(true);
    try {
      const result = await bibleStudyService.acceptImport(activePreview.importId, {
        title: seriesTitle.trim(),
        theme: seriesTheme.trim() || undefined,
        startDate: seriesStartDate,
        academicSessionId: seriesAcademicSessionId || undefined,
        lessons: lessonsInput,
      });

      setAcceptResultBanner({
        acceptedSeriesId: result.acceptedSeriesId,
        duplicate: result.duplicate,
      });
      if (activeImportRecord) {
        setActiveImportRecord({
          ...activeImportRecord,
          status: 'accepted',
          acceptedSeriesId: result.acceptedSeriesId,
        });
      }
      await Promise.all([loadOutlines(), loadSeries(1), loadImports(importsMeta.page)]);
      triggerToast(
        result.duplicate
          ? 'Import was already accepted — returned existing series ID.'
          : 'Import accepted! Draft series and Tuesday-scheduled lessons created.'
      );
    } catch (err: any) {
      setImportActionError(err?.message || 'Failed to accept import.');
    } finally {
      setIsAcceptingImport(false);
    }
  };

  // Manual Series handlers
  const handleManualAddLesson = () => {
    setManualLessons((prev) => [
      ...prev,
      {
        lessonNumber: prev.length + 1,
        topic: '',
        theme: '',
        textRef: '',
        aim: '',
        introduction: '',
        studyGuide: [''],
        conclusion: '',
        memoryVerseRef: '',
        memoryVerseText: '',
        memoryVerse: { text: '', reference: '' },
        prayerPoints: [''],
      },
    ]);
  };

  const handleManualRemoveLesson = (idx: number) => {
    if (manualLessons.length <= 1) return;
    setManualLessons((prev) =>
      prev.filter((_, i) => i !== idx).map((l, i) => ({ ...l, lessonNumber: i + 1 }))
    );
  };

  const handleManualLessonChange = (
    idx: number,
    field: keyof BibleStudySeriesLessonPayload,
    value: any
  ) => {
    setManualLessons((prev) => {
      const copy = [...prev];
      copy[idx] = { ...copy[idx], [field]: value };
      return copy;
    });
  };

  const handleCreateManualSeries = async (e: React.FormEvent) => {
    e.preventDefault();
    setManualSeriesError(null);

    const resolvedTitle = manualSeriesTitle.trim() || manualTheme.trim();
    if (!resolvedTitle) {
      setManualSeriesError('Series title or theme is required.');
      return;
    }

    if (!isDateTuesday(manualStartDate)) {
      setManualSeriesError('Series start date must fall on a Tuesday.');
      return;
    }

    for (let i = 0; i < manualLessons.length; i++) {
      if (!manualLessons[i].topic.trim()) {
        setManualSeriesError(`Lesson ${i + 1} requires a topic title.`);
        return;
      }
      if (!manualLessons[i].textRef.trim()) {
        setManualSeriesError(`Lesson ${i + 1} requires a scripture reference.`);
        return;
      }
    }

    setIsCreatingManualSeries(true);
    try {
      const response = await bibleStudyService.createSeries({
        title: resolvedTitle,
        theme: manualTheme.trim() || undefined,
        startDate: manualStartDate,
        academicSessionId: manualSessionId || undefined,
        lessons: manualLessons.map((l, idx) => ({
          lessonNumber: idx + 1,
          title: l.topic.trim(),
          topic: l.topic.trim(),
          theme: l.theme?.trim() || manualTheme.trim() || resolvedTitle,
          textRef: l.textRef.trim(),
          memoryVerseRef: l.memoryVerseRef || l.memoryVerse?.reference || '',
          memoryVerseText: l.memoryVerseText || l.memoryVerse?.text || '',
          aim: l.aim || '',
          introduction: l.introduction || '',
          studyGuide: l.studyGuide || [],
          discussionQuestions: l.discussionQuestions || [],
          conclusion: l.conclusion || '',
          prayerPoints: l.prayerPoints || [],
        })),
      });

      const returnedTitle = response.series?.title || response.theme || resolvedTitle;
      triggerToast(
        `Series "${returnedTitle}" created with ${response.lessons.length} scheduled lessons!`
      );
      setShowNewSeriesModal(false);
      setManualSeriesTitle('');
      setManualTheme('');
      setManualStartDate(getUpcomingTuesday());
      setManualLessons([
        {
          lessonNumber: 1,
          topic: '',
          theme: '',
          textRef: '',
          aim: '',
          introduction: '',
          studyGuide: [''],
          conclusion: '',
          memoryVerseRef: '',
          memoryVerseText: '',
          memoryVerse: { text: '', reference: '' },
          prayerPoints: [''],
        },
      ]);
      await Promise.all([loadOutlines(), loadSeries(1)]);
    } catch (err: any) {
      setManualSeriesError(err?.message || 'Failed to create Bible Study series.');
    } finally {
      setIsCreatingManualSeries(false);
    }
  };

  // Manual Standalone Lesson create (POST /api/bible-study)
  const handleCreateManualLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewLessonError(null);

    if (!newLessonForm.topic.trim()) {
      setNewLessonError('Lesson topic is required.');
      return;
    }
    if (!newLessonForm.textRef.trim()) {
      setNewLessonError('Text reference (textRef) is required.');
      return;
    }
    if (!isDateTuesday(newLessonForm.studyDate)) {
      setNewLessonError('Study date must fall on a Tuesday.');
      return;
    }

    const discussionQuestions = newLessonForm.discussionQuestionsText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const prayerPoints = newLessonForm.prayerPointsText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    setIsCreatingLesson(true);
    try {
      const created = await bibleStudyService.createLesson({
        lessonNumber: Number(newLessonForm.lessonNumber) || 1,
        title: newLessonForm.topic.trim(),
        studyHeading: newLessonForm.studyHeading.trim() || null,
        topic: newLessonForm.topic.trim(),
        theme: newLessonForm.theme.trim() || 'Fellowship Bible Study',
        studyDate: newLessonForm.studyDate,
        textRef: newLessonForm.textRef.trim(),
        textContent: newLessonForm.textContent.trim() || undefined,
        memoryVerseRef: newLessonForm.memoryVerseRef.trim(),
        memoryVerseText: newLessonForm.memoryVerseText.trim(),
        aim: newLessonForm.aim.trim(),
        aims: newLessonForm.aim.trim() ? [newLessonForm.aim.trim()] : [],
        introduction: newLessonForm.introduction.trim(),
        nestedStudyGuide: newLessonNestedGuide,
        studyGuide:
          newLessonNestedGuide.length > 0
            ? flattenNestedStudyGuide(newLessonNestedGuide)
            : discussionQuestions,
        discussionQuestions,
        conclusion: newLessonForm.conclusion.trim(),
        prayerPoints,
        foodForThought: newLessonForm.foodForThought.trim() || null,
      });

      triggerToast(`Created draft lesson "${created.title}".`);
      setShowNewLessonModal(false);
      setNewLessonNestedGuide([]);
      await loadOutlines();
    } catch (err: any) {
      setNewLessonError(err?.message || 'Failed to create Bible study lesson.');
    } finally {
      setIsCreatingLesson(false);
    }
  };

  // Lesson status transitions
  const handlePublishStudy = async (studyId: string, title: string) => {
    setMutatingLessonId(studyId);
    try {
      const updated = await bibleStudyService.publishStudy(studyId);
      setStudies((prev) =>
        prev.map((s) =>
          s.id === studyId ? { ...s, ...updated, publicationStatus: 'published', isPublished: true } : s
        )
      );
      triggerToast(`Published lesson: "${title}"`);
    } catch (err: any) {
      triggerToast(err?.message || 'Failed to publish lesson.');
    } finally {
      setMutatingLessonId(null);
    }
  };

  const handleUnpublishStudy = async (studyId: string, title: string) => {
    setMutatingLessonId(studyId);
    try {
      const updated = await bibleStudyService.unpublishStudy(studyId);
      setStudies((prev) =>
        prev.map((s) =>
          s.id === studyId ? { ...s, ...updated, publicationStatus: 'draft', isPublished: false } : s
        )
      );
      triggerToast(`Moved lesson back to draft: "${title}"`);
    } catch (err: any) {
      triggerToast(err?.message || 'Failed to unpublish lesson.');
    } finally {
      setMutatingLessonId(null);
    }
  };

  const handleArchiveStudy = async (studyId: string, title: string) => {
    setMutatingLessonId(studyId);
    try {
      const updated = await bibleStudyService.archiveStudy(studyId);
      setStudies((prev) =>
        prev.map((s) =>
          s.id === studyId ? { ...s, ...updated, publicationStatus: 'archived', isPublished: false } : s
        )
      );
      triggerToast(`Archived lesson: "${title}"`);
    } catch (err: any) {
      triggerToast(err?.message || 'Failed to archive lesson.');
    } finally {
      setMutatingLessonId(null);
    }
  };

  // Series detail / archive / restore
  const handleInspectSeries = async (seriesId: string) => {
    setLoadingSeriesDetailId(seriesId);
    try {
      const detail = await bibleStudyService.getSeriesById(seriesId);
      setSelectedSeriesDetail(detail);
      setActiveTab('series');
    } catch (err: any) {
      triggerToast(err?.message || 'Failed to load series details.');
    } finally {
      setLoadingSeriesDetailId(null);
    }
  };

  const handleArchiveSeries = async (seriesId: string) => {
    setMutatingSeriesId(seriesId);
    try {
      const updated = await bibleStudyService.archiveSeries(seriesId);
      setSeriesList((prev) => prev.map((s) => (s.id === seriesId ? { ...s, ...updated } : s)));
      if (selectedSeriesDetail?.id === seriesId) {
        setSelectedSeriesDetail({ ...selectedSeriesDetail, status: updated.status });
      }
      triggerToast(`Series "${updated.title}" archived.`);
    } catch (err: any) {
      triggerToast(err?.message || 'Failed to archive series.');
    } finally {
      setMutatingSeriesId(null);
    }
  };

  const handleRestoreSeries = async (seriesId: string) => {
    setMutatingSeriesId(seriesId);
    try {
      const updated = await bibleStudyService.restoreSeries(seriesId);
      setSeriesList((prev) => prev.map((s) => (s.id === seriesId ? { ...s, ...updated } : s)));
      if (selectedSeriesDetail?.id === seriesId) {
        setSelectedSeriesDetail({ ...selectedSeriesDetail, status: updated.status });
      }
      triggerToast(`Series "${updated.title}" restored.`);
    } catch (err: any) {
      triggerToast(err?.message || 'Failed to restore series.');
    } finally {
      setMutatingSeriesId(null);
    }
  };

  const handleUpdateSeries = async (
    seriesId: string,
    input: UpdateBibleStudySeriesRequest
  ) => {
    setMutatingSeriesId(seriesId);
    try {
      const updated = await bibleStudyService.updateSeries(seriesId, input);
      setSeriesList((prev) => prev.map((series) => (series.id === seriesId ? { ...series, ...updated } : series)));
      setSelectedSeriesDetail((prev) => (prev?.id === seriesId ? { ...prev, ...updated } : prev));
      triggerToast(`Series "${updated.title}" updated.`);
    } catch (err: any) {
      triggerToast(err?.message || 'Failed to update series.');
      throw err;
    } finally {
      setMutatingSeriesId(null);
    }
  };

  // Original PDF modal
  const handleViewOriginalPdf = async (study: BibleStudyItem) => {
    setPdfModalLesson(study);
    setPdfModalInfo(null);
    setOriginalPdfError(null);
    setIsLoadingOriginalPdf(true);
    try {
      const info = await bibleStudyService.getOriginalPdf(study.id);
      if (!info) {
        setOriginalPdfError('No original PDF archive is attached to this lesson.');
      } else {
        setPdfModalInfo(info);
      }
    } catch (err: any) {
      setOriginalPdfError(err?.message || 'Failed to load original PDF for this lesson.');
    } finally {
      setIsLoadingOriginalPdf(false);
    }
  };

  // Reschedule modal
  const handleRescheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reschedulingStudy) return;
    setRescheduleError(null);

    if (!isDateTuesday(newRescheduleDate)) {
      setRescheduleError('Scheduled date must fall on a Tuesday.');
      return;
    }

    setIsRescheduling(true);
    try {
      await bibleStudyService.rescheduleStudy(reschedulingStudy.id, newRescheduleDate);
      setStudies((prev) =>
        prev.map((s) =>
          s.id === reschedulingStudy.id
            ? {
                ...s,
                scheduledDate: newRescheduleDate,
                date: formatStudyDate(newRescheduleDate),
              }
            : s
        )
      );
      triggerToast(`Rescheduled lesson to ${formatStudyDate(newRescheduleDate)}`);
      setReschedulingStudy(null);
    } catch (err: any) {
      setRescheduleError(err?.message || 'Failed to reschedule lesson.');
    } finally {
      setIsRescheduling(false);
    }
  };

  // Edit Lesson modal
  const openEditStudyModal = async (study: BibleStudyItem) => {
    setEditError(null);
    let source = study;
    try {
      const full = await bibleStudyService.getStudyById(study.id);
      if (full) source = full;
    } catch {
      // Fallback to list item
    }

    const questionsList =
      source.discussionQuestions && source.discussionQuestions.length > 0
        ? source.discussionQuestions
        : (source.studyGuide || []).map((q) => q.question).filter(Boolean);

    setEditingStudy(source);
    setEditNestedGuide(Array.isArray(source.nestedStudyGuide) ? source.nestedStudyGuide : []);
    setEditForm({
      lessonNumber: source.lessonNumber || 1,
      studyHeading: source.studyHeading || '',
      topic: source.title || source.topic || '',
      theme: source.theme || source.annualTheme || source.subTheme || '',
      textRef: source.textRef || source.keyScripture || '',
      textContent: source.textContent || '',
      memoryVerseRef: source.memoryVerse?.reference || '',
      memoryVerseText: source.memoryVerse?.text || '',
      aim: source.aim || source.aims?.[0] || '',
      aimsText: (source.aims || (source.aim ? [source.aim] : [])).join('\n'),
      introduction: source.introduction || '',
      questionsText: questionsList.join('\n'),
      conclusion: source.conclusion || '',
      foodForThought: source.foodForThought || '',
      prayerPointsText: (source.prayerPoints || []).join('\n'),
      scheduledDate: source.scheduledDate || '',
    });
  };

  const handleEditStudySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudy) return;
    setEditError(null);

    if (!editForm.topic.trim()) {
      setEditError('Lesson topic/title is required.');
      return;
    }
    if (!editForm.textRef.trim()) {
      setEditError('Key scripture reference is required.');
      return;
    }
    if (editForm.scheduledDate.trim() && !isDateTuesday(editForm.scheduledDate.trim())) {
      setEditError('Scheduled date must fall on a Tuesday.');
      return;
    }

    const parsedQuestions = editForm.questionsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    const parsedPrayers = editForm.prayerPointsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    const parsedAims = editForm.aimsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    setIsSavingEdit(true);
    try {
      const updated = await bibleStudyService.updateStudy(editingStudy.id, {
        lessonNumber: Number(editForm.lessonNumber) || 1,
        studyHeading: editForm.studyHeading.trim() || null,
        topic: editForm.topic.trim(),
        title: editForm.topic.trim(),
        theme: editForm.theme.trim(),
        textRef: editForm.textRef.trim(),
        textContent: editForm.textContent.trim() || undefined,
        memoryVerseRef: editForm.memoryVerseRef.trim(),
        memoryVerseText: editForm.memoryVerseText.trim(),
        aim: editForm.aim.trim() || parsedAims[0] || '',
        aims: parsedAims.length > 0 ? parsedAims : editForm.aim.trim() ? [editForm.aim.trim()] : [],
        introduction: editForm.introduction.trim(),
        nestedStudyGuide: editNestedGuide,
        studyGuide:
          editNestedGuide.length > 0 ? flattenNestedStudyGuide(editNestedGuide) : parsedQuestions,
        discussionQuestions: parsedQuestions,
        conclusion: editForm.conclusion.trim(),
        foodForThought: editForm.foodForThought.trim() || null,
        prayerPoints: parsedPrayers,
        ...(editForm.scheduledDate.trim() ? { scheduledDate: editForm.scheduledDate.trim() } : {}),
      });
      setStudies((prev) =>
        prev.map((s) => (s.id === editingStudy.id ? { ...s, ...updated } : s))
      );
      triggerToast(`Updated Lesson ${updated.lessonNumber}: "${updated.title || updated.topic}"`);
      setEditingStudy(null);
      await loadOutlines();
    } catch (err: any) {
      setEditError(err?.message || 'Failed to update Bible study lesson.');
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleOpenPassage = (ref: DetectedScriptureReference | ScriptureReference) => {
    setActiveOverlayRef(ref.raw);
    setActiveOverlayObj(ref);
  };

  const publishedCount = studies.filter((s) => s.publicationStatus === 'published' || s.isPublished).length;
  const draftCount = studies.filter((s) => s.publicationStatus === 'draft' || !s.isPublished).length;

  return (
    <div className="space-y-6 sm:space-y-8" id="bible-study-coordinator-workspace">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-5 right-5 bg-[#5B0617] text-white px-4 py-2.5 rounded-xl shadow-lg border border-[#7A1F2B] text-xs font-bold z-50 flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Header Banner */}
      <section className="bg-white rounded-2xl border border-[#E4E4E7] p-5 sm:p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <button
              type="button"
              onClick={() => navigate('/admin/dashboard')}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#5B0617] hover:underline mr-1 cursor-pointer"
              id="bs-back-to-dashboard-btn"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Dashboard</span>
            </button>
            <span className="px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-widest bg-[#5B0617] text-white rounded">
              BIBLE STUDY WORKSPACE
            </span>
            <span className="text-xs text-[#52525B] font-medium">
              • {activeRole === 'Publicity Coordinator' ? 'Publicity & Curriculum Desk' : 'Curriculum & Outlines Desk'}
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-serif font-bold text-[#18181B] tracking-tight">
            Bible Study Outlines &amp; Curriculum
          </h1>
          <p className="text-xs sm:text-sm text-[#52525B] mt-1 max-w-2xl">
            Upload syllabus PDFs, review persistent imports, manage Tuesday curriculum series, and publish weekly Bible studies.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowAliasManager(!showAliasManager)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-[#18181B] text-xs font-bold transition-all cursor-pointer"
            id="bs-toggle-aliases-btn"
          >
            <Settings className="w-4 h-4 text-[#52525B]" />
            <span>Parser Aliases</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setNewLessonError(null);
              setShowNewLessonModal(true);
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#5B0617]/30 bg-white hover:bg-[#5B0617]/5 text-[#5B0617] text-xs font-bold transition-all cursor-pointer"
            id="bs-create-lesson-btn"
          >
            <Plus className="w-4 h-4" />
            <span>New Lesson</span>
          </button>

          <button
            type="button"
            onClick={() => setShowNewSeriesModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#5B0617] hover:bg-[#7A1F2B] text-white text-xs font-bold transition-all shadow-sm shrink-0 cursor-pointer"
            id="bs-create-series-btn"
          >
            <Plus className="w-4 h-4" />
            <span>New Study Series</span>
          </button>
        </div>
      </section>

      {/* Honest Session / Authorization / Fetch Error Banner */}
      {loadError && (
        <div
          role="alert"
          id="bs-load-error-banner"
          className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
            loadError.isAuthError || loadError.isForbidden
              ? 'bg-rose-50 border-rose-200 text-rose-900'
              : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-[#5B0617] shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="font-bold text-sm">
                {loadError.isAuthError
                  ? 'Authentication Required (HTTP 401)'
                  : loadError.isForbidden
                  ? 'Access Restricted (HTTP 403)'
                  : 'Unable to Load Bible Studies'}
              </p>
              <p>{loadError.message}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {loadError.isAuthError && (
              <button
                type="button"
                onClick={() => navigate('/sign-in')}
                className="px-3.5 py-2 rounded-xl bg-[#5B0617] hover:bg-[#7A1F2B] text-white font-bold cursor-pointer"
                id="bs-auth-signin-btn"
              >
                Sign In
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                loadOutlines();
                loadImports(1);
                loadSeries(1);
              }}
              className="px-3.5 py-2 rounded-xl bg-white border border-[#E4E4E7] hover:border-[#5B0617] text-[#18181B] font-bold cursor-pointer"
              id="bs-load-retry-btn"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Optional Aliases Manager Accordion */}
      {showAliasManager && <StudyAliasManager />}

      {/* Semester Theme & Banner Placement Panel */}
      <SemesterThemePanel
        seriesList={seriesList}
        academicSessions={academicSessions}
        isLoadingSeries={isLoadingSeries}
        canEditThemeText={canEditThemeText}
        canManageThemeBanner={canManageThemeBanner}
        canViewMediaLibrary={canViewMediaLibrary}
        onSeriesUpdated={async () => {
          await loadSeries(seriesMeta.page);
        }}
        onOpenCreateSeries={() => setShowNewSeriesModal(true)}
        onNotify={triggerToast}
      />

      {/* PDF Multi-Study Upload Component */}
      <StudyOutlineUpload onUploadSuccess={handleUploadSuccess} />

      {/* Active Document Preview & Import Lifecycle Panel */}
      {activePreview && (
        <DocumentPreviewPanel
          preview={activePreview}
          importStatus={activeImportRecord?.status || 'pending_review'}
          archiveUrl={activeImportRecord?.archiveUrl}
          rejectionReason={activeImportRecord?.rejectionReason}
          acceptedSeriesId={activeImportRecord?.acceptedSeriesId}
          editedStudies={editedStudies}
          onStudyFieldsChange={handleStudyFieldsChange}
          seriesTitle={seriesTitle}
          onSeriesTitleChange={setSeriesTitle}
          seriesTheme={seriesTheme}
          onSeriesThemeChange={setSeriesTheme}
          seriesStartDate={seriesStartDate}
          onSeriesStartDateChange={setSeriesStartDate}
          academicSessionId={seriesAcademicSessionId}
          onAcademicSessionIdChange={setSeriesAcademicSessionId}
          academicSessions={academicSessions}
          onSaveDraft={handleSaveImportDraft}
          isSavingDraft={isSavingDraft}
          onRejectImport={handleRejectImport}
          isRejecting={isRejectingImport}
          onAcceptImport={handleAcceptImport}
          isAccepting={isAcceptingImport}
          acceptResultBanner={acceptResultBanner}
          actionError={importActionError}
          onDismiss={() => {
            setActivePreview(null);
            setActiveImportRecord(null);
            setEditedStudies([]);
            setAcceptResultBanner(null);
            setImportActionError(null);
          }}
          onOpenPassage={handleOpenPassage}
          onViewAcceptedSeries={handleInspectSeries}
        />
      )}

      {/* Scripture Reference Viewer Overlay */}
      {activeOverlayRef && (
        <BibleReferenceOverlay
          reference={activeOverlayRef}
          referenceObj={activeOverlayObj || undefined}
          isOpen={Boolean(activeOverlayRef)}
          onClose={() => {
            setActiveOverlayRef(null);
            setActiveOverlayObj(null);
          }}
          initialVersionId={
            (activeOverlayObj && 'translationLabel' in activeOverlayObj && activeOverlayObj.translationLabel) ||
            (activeOverlayObj && 'translationId' in activeOverlayObj && activeOverlayObj.translationId) ||
            'KJV'
          }
        />
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-white p-4 rounded-xl border border-[#E4E4E7] shadow-xs">
          <span className="text-[10px] font-bold uppercase text-[#52525B] block mb-1">
            Total Study Lessons
          </span>
          <div className="text-2xl font-bold text-[#18181B]">
            {isLoading ? '...' : studies.length}
          </div>
          <span className="text-[11px] text-emerald-700 font-medium">
            {publishedCount} published • {draftCount} draft/archived
          </span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-[#E4E4E7] shadow-xs">
          <span className="text-[10px] font-bold uppercase text-[#52525B] block mb-1">
            Curriculum Series
          </span>
          <div className="text-2xl font-bold text-blue-900">
            {isLoadingSeries ? '...' : seriesMeta.total || seriesList.length}
          </div>
          <span className="text-[11px] text-[#52525B] font-medium">
            Tuesday-scheduled series
          </span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-[#E4E4E7] shadow-xs">
          <span className="text-[10px] font-bold uppercase text-[#52525B] block mb-1">
            PDF Imports
          </span>
          <div className="text-2xl font-bold text-[#5B0617]">
            {isLoadingImports ? '...' : importsMeta.total || imports.length}
          </div>
          <span className="text-[11px] text-[#52525B] font-medium">
            Persistent review records
          </span>
        </div>
      </div>

      {/* Workspace Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E4E7] pb-2">
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Bible Study management views">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'lessons'}
            onClick={() => setActiveTab('lessons')}
            id="bs-tab-lessons"
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'lessons'
                ? 'bg-[#5B0617] text-white shadow-xs'
                : 'bg-white border border-[#E4E4E7] text-[#52525B] hover:text-[#18181B]'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Lessons ({studies.length})</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'series'}
            onClick={() => setActiveTab('series')}
            id="bs-tab-series"
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'series'
                ? 'bg-[#5B0617] text-white shadow-xs'
                : 'bg-white border border-[#E4E4E7] text-[#52525B] hover:text-[#18181B]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Series ({seriesList.length})</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'imports'}
            onClick={() => setActiveTab('imports')}
            id="bs-tab-imports"
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'imports'
                ? 'bg-[#5B0617] text-white shadow-xs'
                : 'bg-white border border-[#E4E4E7] text-[#52525B] hover:text-[#18181B]'
            }`}
          >
            <Inbox className="w-3.5 h-3.5" />
            <span>Import Queue ({imports.length})</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => navigate('/bible-study')}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5B0617] hover:underline cursor-pointer"
        >
          <span>Open Member Bible Study</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* TAB 1: LESSONS LIBRARY */}
      {activeTab === 'lessons' && (
        <div className="bg-white rounded-2xl border border-[#E4E4E7] p-5 sm:p-6 shadow-sm space-y-4" id="bs-lessons-panel">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E4E4E7] pb-3">
            <div>
              <h2 className="font-serif font-bold text-base text-[#18181B]">
                Active &amp; Published Study Outlines
              </h2>
              <p className="text-xs text-[#52525B]">
                Manage draft, published, and archived Bible study lessons, schedules, and original PDFs.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={lessonStatusFilter}
                onChange={(e) => {
                  const val = e.target.value as BibleStudyPublicationStatus | '';
                  setLessonStatusFilter(val);
                  loadOutlines(val);
                }}
                aria-label="Filter lessons by publication status"
                id="bs-lessons-status-filter"
                className="px-3 py-1.5 rounded-xl border border-[#E4E4E7] bg-white text-xs font-semibold text-[#18181B]"
              >
                <option value="">All Statuses</option>
                <option value="draft">Draft Only</option>
                <option value="published">Published Only</option>
                <option value="archived">Archived Only</option>
              </select>

              <button
                type="button"
                onClick={() => setShowNewSeriesModal(true)}
                className="text-xs font-bold text-[#5B0617] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create Series</span>
              </button>
            </div>
          </div>

          {isLoading ? (
            <div className="py-8 text-center text-xs text-[#52525B]">Loading study curriculum...</div>
          ) : studies.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#71717A]">
              No study outlines match this filter yet. Upload a syllabus PDF, accept an import, or create a lesson above.
            </div>
          ) : (
            <div className="space-y-3">
              {studies.map((item) => {
                const pubStatus = item.publicationStatus || (item.isPublished ? 'published' : 'draft');
                const isDraft = pubStatus === 'draft';
                const isPublished = pubStatus === 'published';
                const isArchived = pubStatus === 'archived';
                const isMutating = mutatingLessonId === item.id;
                const formattedDate = item.scheduledDate
                  ? formatStudyDate(item.scheduledDate)
                  : item.date;

                return (
                  <div
                    key={item.id}
                    className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] flex flex-col lg:flex-row lg:items-center justify-between gap-3 hover:border-[#5B0617]/30 transition-all"
                    data-testid={`lesson-row-${item.id}`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-emerald-100 text-emerald-900 border border-emerald-200">
                          {item.subTheme || item.theme || 'Curriculum'}
                        </span>

                        <span
                          className={`px-2 py-0.5 text-[10px] font-bold rounded uppercase tracking-wider border ${
                            isPublished
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : isArchived
                              ? 'bg-zinc-100 text-zinc-700 border-zinc-300'
                              : 'bg-amber-100 text-amber-900 border-amber-200'
                          }`}
                        >
                          {pubStatus}
                        </span>

                        <span className="text-xs text-[#52525B] font-semibold">
                          Lesson {item.lessonNumber}
                          {formattedDate ? ` • ${formattedDate}` : ''}
                        </span>

                        {item.sourcePageRange && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-white border border-[#E4E4E7] text-[#5B0617]">
                            Pages {item.sourcePageRange.startPage}–{item.sourcePageRange.endPage}
                          </span>
                        )}
                      </div>

                      <h3 className="font-serif font-bold text-sm text-[#18181B]">
                        {item.studyHeading ? `${item.studyHeading}: ` : ''}
                        {item.title || item.topic}
                      </h3>

                      <p className="text-xs text-[#52525B]">
                        Scripture:{' '}
                        <strong className="text-[#5B0617]">
                          {item.textRef || item.keyScripture || '—'}
                        </strong>
                        {item.memoryVerse?.reference && (
                          <span> • Memory Verse: {item.memoryVerse.reference}</span>
                        )}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {isDraft && (
                        <button
                          type="button"
                          onClick={() =>
                            handlePublishStudy(item.id, item.title || item.topic || 'Lesson')
                          }
                          disabled={isMutating}
                          id={`bs-publish-study-btn-${item.id}`}
                          className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                        >
                          {isMutating ? 'Updating...' : 'Publish'}
                        </button>
                      )}

                      {isPublished && (
                        <button
                          type="button"
                          onClick={() =>
                            handleUnpublishStudy(item.id, item.title || item.topic || 'Lesson')
                          }
                          disabled={isMutating}
                          id={`bs-unpublish-study-btn-${item.id}`}
                          className="px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-300 hover:bg-amber-100 text-amber-900 text-xs font-bold cursor-pointer disabled:opacity-50"
                        >
                          {isMutating ? 'Updating...' : 'Unpublish'}
                        </button>
                      )}

                      {!isArchived && (
                        <button
                          type="button"
                          onClick={() =>
                            handleArchiveStudy(item.id, item.title || item.topic || 'Lesson')
                          }
                          disabled={isMutating}
                          id={`bs-archive-study-btn-${item.id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-rose-200 hover:bg-rose-50 text-rose-700 text-xs font-semibold cursor-pointer disabled:opacity-50"
                        >
                          <Archive className="w-3.5 h-3.5" />
                          <span>Archive</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => openEditStudyModal(item)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-[#E4E4E7] hover:border-[#5B0617] hover:text-[#5B0617] text-xs font-semibold text-[#18181B] cursor-pointer"
                        id={`bs-edit-study-btn-${item.id}`}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setReschedulingStudy(item);
                          setNewRescheduleDate(item.scheduledDate || getUpcomingTuesday());
                          setRescheduleError(null);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-white border border-[#E4E4E7] hover:bg-zinc-100 text-xs font-medium text-[#18181B] cursor-pointer"
                      >
                        Reschedule
                      </button>

                      <button
                        type="button"
                        onClick={() => handleViewOriginalPdf(item)}
                        id={`bs-original-pdf-btn-${item.id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-[#E4E4E7] hover:border-[#5B0617] text-xs font-medium text-[#18181B] cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5 text-[#5B0617]" />
                        <span>Original PDF</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => navigate(`/bible-study/read/${item.id}?preview=admin`)}
                        className="px-3 py-1.5 rounded-lg bg-white border border-[#E4E4E7] hover:bg-[#FAF8F5] text-xs font-medium text-[#18181B] cursor-pointer"
                      >
                        Preview
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SERIES MANAGEMENT */}
      {activeTab === 'series' && (
        <BibleStudySeriesPanel
          academicSessions={academicSessions}
          seriesList={seriesList}
          meta={seriesMeta}
          isLoading={isLoadingSeries}
          mutatingSeriesId={mutatingSeriesId}
          selectedSeriesDetail={selectedSeriesDetail}
          loadingDetailId={loadingSeriesDetailId}
          onRefresh={() => loadSeries(seriesMeta.page)}
          onPageChange={(page) => loadSeries(page)}
          onInspectSeries={handleInspectSeries}
          onCloseDetail={() => setSelectedSeriesDetail(null)}
          onArchiveSeries={handleArchiveSeries}
          onRestoreSeries={handleRestoreSeries}
          onUpdateSeries={handleUpdateSeries}
          onOpenManualSeriesModal={() => setShowNewSeriesModal(true)}
          onOpenLessonPreview={(lessonId) => navigate(`/bible-study/read/${lessonId}?preview=admin`)}
        />
      )}

      {/* TAB 3: IMPORT HISTORY / QUEUE */}
      {activeTab === 'imports' && (
        <BibleStudyImportsPanel
          imports={imports}
          meta={importsMeta}
          statusFilter={importStatusFilter}
          onStatusFilterChange={(status) => {
            setImportStatusFilter(status);
            loadImports(1, status);
          }}
          onPageChange={(page) => loadImports(page)}
          onRefresh={() => loadImports(importsMeta.page)}
          onOpenImport={handleOpenImport}
          loadingImportId={loadingImportId}
          isLoading={isLoadingImports}
        />
      )}

      {/* ORIGINAL PDF MODAL */}
      {pdfModalLesson && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-[#E4E4E7] shadow-xl max-w-4xl w-full p-5 space-y-4 my-6" id="bs-original-pdf-modal">
            <div className="flex items-center justify-between border-b border-[#E4E4E7] pb-3">
              <div>
                <h3 className="font-serif font-bold text-base text-[#18181B]">
                  Original Archived Manual PDF
                </h3>
                <p className="text-xs text-[#52525B]">
                  Lesson {pdfModalLesson.lessonNumber}: {pdfModalLesson.title || pdfModalLesson.topic}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPdfModalLesson(null);
                  setPdfModalInfo(null);
                  setOriginalPdfError(null);
                }}
                aria-label="Close original PDF modal"
                className="p-1.5 rounded-lg text-[#52525B] hover:text-[#18181B] hover:bg-[#FAF8F5] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isLoadingOriginalPdf ? (
              <div className="py-16 flex flex-col items-center justify-center gap-2 text-xs text-[#52525B]">
                <Loader2 className="w-6 h-6 animate-spin text-[#5B0617]" />
                <span>Retrieving original PDF metadata...</span>
              </div>
            ) : originalPdfError ? (
              <div className="p-6 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Original PDF Unavailable</p>
                  <p className="mt-0.5">{originalPdfError}</p>
                </div>
              </div>
            ) : (
              <StudyDocumentViewer
                originalPdf={pdfModalInfo}
                documentUrl={pdfModalInfo?.url}
                title={pdfModalLesson.title || pdfModalLesson.topic || 'Study Manual'}
                lessonNumber={pdfModalLesson.lessonNumber}
              />
            )}
          </div>
        </div>
      )}

      {/* RESCHEDULE LESSON MODAL */}
      {reschedulingStudy && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#E4E4E7] shadow-xl max-w-md w-full p-6 space-y-4">
            <div>
              <h3 className="font-serif font-bold text-lg text-[#18181B]">
                Reschedule Lesson {reschedulingStudy.lessonNumber}
              </h3>
              <p className="text-xs text-[#52525B] mt-0.5">
                &ldquo;{reschedulingStudy.title || reschedulingStudy.topic}&rdquo;
              </p>
            </div>

            <form onSubmit={handleRescheduleSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-[#18181B] mb-1">
                  New Scheduled Date (Must be a Tuesday) *
                </label>
                <input
                  type="date"
                  required
                  value={newRescheduleDate}
                  onChange={(e) => setNewRescheduleDate(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl border text-xs font-medium ${
                    isDateTuesday(newRescheduleDate)
                      ? 'border-[#E4E4E7] focus:border-[#5B0617]'
                      : 'border-amber-400 bg-amber-50'
                  }`}
                />
                {!isDateTuesday(newRescheduleDate) ? (
                  <p className="text-[11px] text-amber-700 mt-1 flex items-center gap-1 font-medium">
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>Date must fall on a Tuesday.</span>
                  </p>
                ) : (
                  <p className="text-[11px] text-emerald-700 mt-1 flex items-center gap-1 font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Valid: {formatStudyDate(newRescheduleDate)}</span>
                  </p>
                )}
              </div>

              {rescheduleError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
                  {rescheduleError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReschedulingStudy(null)}
                  className="px-4 py-2 rounded-xl border border-[#E4E4E7] bg-white hover:bg-[#FAF8F5] font-bold text-[#18181B] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isRescheduling || !isDateTuesday(newRescheduleDate)}
                  className="px-4 py-2 rounded-xl bg-[#5B0617] hover:bg-[#7A1F2B] text-white font-bold cursor-pointer disabled:opacity-50"
                >
                  {isRescheduling ? 'Rescheduling...' : 'Confirm Reschedule'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT BIBLE STUDY LESSON MODAL */}
      {editingStudy && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div
            className="bg-white rounded-2xl border border-[#E4E4E7] shadow-xl max-w-3xl w-full p-6 space-y-5 my-8 max-h-[90vh] overflow-y-auto"
            id="bs-edit-study-modal"
          >
            <div className="flex items-center justify-between border-b border-[#E4E4E7] pb-3">
              <div>
                <h3 className="font-serif font-bold text-lg text-[#18181B]">
                  Edit Bible Study Lesson
                </h3>
                <p className="text-xs text-[#52525B]">
                  Update lesson outline fields, nested study guide, and Tuesday schedule.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingStudy(null)}
                aria-label="Close edit Bible study modal"
                className="p-1.5 rounded-lg text-[#52525B] hover:text-[#18181B] hover:bg-[#FAF8F5] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEditStudySubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-6 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-bold text-[#18181B] mb-1">Study Heading</label>
                  <input
                    type="text"
                    value={editForm.studyHeading}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, studyHeading: e.target.value }))}
                    placeholder="e.g. Study 1"
                    className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7] focus:outline-none focus:border-[#5B0617]"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block font-bold text-[#18181B] mb-1">Lesson Topic / Title *</label>
                  <input
                    type="text"
                    required
                    value={editForm.topic}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, topic: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7] focus:outline-none focus:border-[#5B0617] font-medium"
                  />
                </div>
                <div className="sm:col-span-1">
                  <label className="block font-bold text-[#18181B] mb-1">Lesson #</label>
                  <input
                    type="number"
                    min={1}
                    value={editForm.lessonNumber}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, lessonNumber: Number(e.target.value) || 1 }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7] focus:outline-none focus:border-[#5B0617] font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#18181B] mb-1">Theme</label>
                  <input
                    type="text"
                    value={editForm.theme}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, theme: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7] focus:outline-none focus:border-[#5B0617]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#18181B] mb-1">Text Reference *</label>
                  <input
                    type="text"
                    required
                    value={editForm.textRef}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, textRef: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7] focus:outline-none focus:border-[#5B0617]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#18181B] mb-1">Memory Verse Reference</label>
                  <input
                    type="text"
                    value={editForm.memoryVerseRef}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, memoryVerseRef: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7] focus:outline-none focus:border-[#5B0617]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#18181B] mb-1">Scheduled Date (Tuesday)</label>
                  <input
                    type="date"
                    value={editForm.scheduledDate}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, scheduledDate: e.target.value }))
                    }
                    className={`w-full px-3 py-2 rounded-xl border ${
                      !editForm.scheduledDate || isDateTuesday(editForm.scheduledDate)
                        ? 'border-[#E4E4E7]'
                        : 'border-amber-400 bg-amber-50'
                    }`}
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#18181B] mb-1">Memory Verse Text</label>
                <input
                  type="text"
                  value={editForm.memoryVerseText}
                  onChange={(e) =>
                    setEditForm((prev) => ({ ...prev, memoryVerseText: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7] focus:outline-none focus:border-[#5B0617]"
                />
              </div>

              <div>
                <label className="block font-bold text-[#18181B] mb-1">
                  Printed Scripture Text Content (Optional)
                </label>
                <textarea
                  rows={2}
                  value={editForm.textContent}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, textContent: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7] focus:outline-none focus:border-[#5B0617]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#18181B] mb-1">Primary Aim</label>
                  <input
                    type="text"
                    value={editForm.aim}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, aim: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7] focus:outline-none focus:border-[#5B0617]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#18181B] mb-1">Aims (one per line)</label>
                  <textarea
                    rows={2}
                    value={editForm.aimsText}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, aimsText: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7] focus:outline-none focus:border-[#5B0617]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#18181B] mb-1">Introduction</label>
                <textarea
                  rows={3}
                  value={editForm.introduction}
                  onChange={(e) =>
                    setEditForm((prev) => ({ ...prev, introduction: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7] focus:outline-none focus:border-[#5B0617]"
                />
              </div>

              <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] space-y-2">
                <label className="block font-bold text-[#18181B]">
                  Nested Study Guide (Hierarchical)
                </label>
                <NestedStudyGuideEditor
                  items={editNestedGuide}
                  onChange={setEditNestedGuide}
                  idPrefix="edit-lesson-guide"
                />
              </div>

              <div>
                <label className="block font-bold text-[#18181B] mb-1">
                  Discussion Questions (one per line)
                </label>
                <textarea
                  rows={3}
                  value={editForm.questionsText}
                  onChange={(e) =>
                    setEditForm((prev) => ({ ...prev, questionsText: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7] focus:outline-none focus:border-[#5B0617]"
                />
              </div>

              <div>
                <label className="block font-bold text-[#18181B] mb-1">
                  Food for Thought (Optional)
                </label>
                <textarea
                  rows={2}
                  value={editForm.foodForThought}
                  onChange={(e) =>
                    setEditForm((prev) => ({ ...prev, foodForThought: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7] focus:outline-none focus:border-[#5B0617]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#18181B] mb-1">Conclusion</label>
                  <textarea
                    rows={2}
                    value={editForm.conclusion}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, conclusion: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7] focus:outline-none focus:border-[#5B0617]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#18181B] mb-1">
                    Prayer Points (one per line)
                  </label>
                  <textarea
                    rows={2}
                    value={editForm.prayerPointsText}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, prayerPointsText: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7] focus:outline-none focus:border-[#5B0617]"
                  />
                </div>
              </div>

              {editError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
                  {editError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E4E4E7]">
                <button
                  type="button"
                  onClick={() => setEditingStudy(null)}
                  className="px-4 py-2 rounded-xl border border-[#E4E4E7] bg-white hover:bg-[#FAF8F5] font-bold text-[#18181B] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingEdit}
                  className="px-5 py-2 rounded-xl bg-[#5B0617] hover:bg-[#7A1F2B] text-white font-bold cursor-pointer disabled:opacity-50"
                  id="bs-save-edit-study-btn"
                >
                  {isSavingEdit ? 'Saving Changes...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE MANUAL SERIES MODAL */}
      {showNewSeriesModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-[#E4E4E7] shadow-xl max-w-2xl w-full p-6 space-y-5 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#E4E4E7] pb-3">
              <div>
                <h3 className="font-serif font-bold text-lg text-[#18181B]">
                  Create Bible Study Series (Manual)
                </h3>
                <p className="text-xs text-[#52525B]">
                  Manually create and schedule a multi-week Tuesday curriculum series without uploading a syllabus PDF.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowNewSeriesModal(false)}
                aria-label="Close create series modal"
                className="p-1.5 rounded-lg text-[#52525B] hover:text-[#18181B] hover:bg-[#FAF8F5] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateManualSeries} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-[#18181B] mb-1">Series Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Walking in Divine Alignment"
                    value={manualSeriesTitle}
                    onChange={(e) => setManualSeriesTitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7] focus:outline-none focus:border-[#5B0617] text-xs font-medium"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#18181B] mb-1">Series Theme</label>
                  <input
                    type="text"
                    placeholder="Optional umbrella theme"
                    value={manualTheme}
                    onChange={(e) => setManualTheme(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7] focus:outline-none focus:border-[#5B0617] text-xs font-medium"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#18181B] mb-1">
                    Start Date (Must be a Tuesday) *
                  </label>
                  <input
                    type="date"
                    required
                    value={manualStartDate}
                    onChange={(e) => setManualStartDate(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl border text-xs font-medium ${
                      isDateTuesday(manualStartDate) ? 'border-[#E4E4E7]' : 'border-amber-400 bg-amber-50'
                    }`}
                  />
                  {!isDateTuesday(manualStartDate) && (
                    <p className="text-[11px] text-amber-700 mt-1">Start date must fall on a Tuesday.</p>
                  )}
                </div>

                <div>
                  <label className="block font-bold text-[#18181B] mb-1">
                    Academic Session (Optional)
                  </label>
                  <select
                    value={manualSessionId}
                    onChange={(e) => setManualSessionId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7] bg-white text-xs font-medium"
                  >
                    <option value="">Default / Unassigned</option>
                    {academicSessions.map((sess) => (
                      <option key={sess.id} value={sess.id}>
                        {sess.name || sess.id} {sess.isActive ? '(Active)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Dynamic Lessons Container */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-[#18181B] uppercase tracking-wider text-[11px]">
                    Lessons in this Series ({manualLessons.length})
                  </h4>
                  <button
                    type="button"
                    onClick={handleManualAddLesson}
                    className="flex items-center gap-1 text-[#5B0617] font-bold hover:underline cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Lesson</span>
                  </button>
                </div>

                <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                  {manualLessons.map((lesson, idx) => (
                    <div key={idx} className="p-3.5 bg-[#FAF8F5] rounded-xl border border-[#E4E4E7] space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[#5B0617] text-xs">
                          Lesson {idx + 1}
                        </span>
                        {manualLessons.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleManualRemoveLesson(idx)}
                            className="text-red-600 hover:text-red-700 p-1 cursor-pointer"
                            title="Remove lesson"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] font-semibold text-[#52525B] mb-0.5">
                            Topic Title *
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="e.g. Faith and Obedience"
                            value={lesson.topic}
                            onChange={(e) => handleManualLessonChange(idx, 'topic', e.target.value)}
                            className="w-full px-2.5 py-1.5 bg-white rounded-lg border border-[#E4E4E7] text-xs"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-[#52525B] mb-0.5">
                            Scripture Reference *
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="e.g. James 2:14-26"
                            value={lesson.textRef}
                            onChange={(e) => handleManualLessonChange(idx, 'textRef', e.target.value)}
                            className="w-full px-2.5 py-1.5 bg-white rounded-lg border border-[#E4E4E7] text-xs"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-[#52525B] mb-0.5">
                          Lesson Aim
                        </label>
                        <input
                          type="text"
                          placeholder="To understand faith demonstrated by works"
                          value={lesson.aim || ''}
                          onChange={(e) => handleManualLessonChange(idx, 'aim', e.target.value)}
                          className="w-full px-2.5 py-1.5 bg-white rounded-lg border border-[#E4E4E7] text-xs"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {manualSeriesError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
                  {manualSeriesError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E4E4E7]">
                <button
                  type="button"
                  onClick={() => setShowNewSeriesModal(false)}
                  className="px-4 py-2 rounded-xl border border-[#E4E4E7] bg-white hover:bg-[#FAF8F5] font-bold text-[#18181B] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreatingManualSeries || !isDateTuesday(manualStartDate)}
                  className="px-5 py-2 rounded-xl bg-[#5B0617] hover:bg-[#7A1F2B] text-white font-bold cursor-pointer disabled:opacity-50"
                >
                  {isCreatingManualSeries ? 'Creating Series...' : 'Save & Schedule Series'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE MANUAL STANDALONE LESSON MODAL */}
      {showNewLessonModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-[#E4E4E7] shadow-xl max-w-2xl w-full p-6 space-y-5 my-8 max-h-[90vh] overflow-y-auto" id="bs-create-lesson-modal">
            <div className="flex items-center justify-between border-b border-[#E4E4E7] pb-3">
              <div>
                <h3 className="font-serif font-bold text-lg text-[#18181B]">
                  Create Standalone Bible Study Lesson
                </h3>
                <p className="text-xs text-[#52525B]">
                  Creates a single Tuesday lesson in draft status ready for review and publication.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowNewLessonModal(false)}
                aria-label="Close create lesson modal"
                className="p-1.5 rounded-lg text-[#52525B] hover:text-[#18181B] hover:bg-[#FAF8F5] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateManualLesson} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-6 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-bold text-[#18181B] mb-1">Study Heading</label>
                  <input
                    type="text"
                    value={newLessonForm.studyHeading}
                    onChange={(e) => setNewLessonForm((p) => ({ ...p, studyHeading: e.target.value }))}
                    placeholder="e.g. Study 1"
                    className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7]"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block font-bold text-[#18181B] mb-1">Topic / Title *</label>
                  <input
                    type="text"
                    required
                    value={newLessonForm.topic}
                    onChange={(e) => setNewLessonForm((p) => ({ ...p, topic: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7]"
                  />
                </div>
                <div className="sm:col-span-1">
                  <label className="block font-bold text-[#18181B] mb-1">Lesson #</label>
                  <input
                    type="number"
                    min={1}
                    value={newLessonForm.lessonNumber}
                    onChange={(e) =>
                      setNewLessonForm((p) => ({ ...p, lessonNumber: Number(e.target.value) || 1 }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-[#18181B] mb-1">Theme *</label>
                  <input
                    type="text"
                    required
                    value={newLessonForm.theme}
                    onChange={(e) => setNewLessonForm((p) => ({ ...p, theme: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#18181B] mb-1">Text Reference *</label>
                  <input
                    type="text"
                    required
                    value={newLessonForm.textRef}
                    onChange={(e) => setNewLessonForm((p) => ({ ...p, textRef: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#18181B] mb-1">Study Date (Tuesday) *</label>
                  <input
                    type="date"
                    required
                    value={newLessonForm.studyDate}
                    onChange={(e) => setNewLessonForm((p) => ({ ...p, studyDate: e.target.value }))}
                    className={`w-full px-3 py-2 rounded-xl border ${
                      isDateTuesday(newLessonForm.studyDate) ? 'border-[#E4E4E7]' : 'border-amber-400 bg-amber-50'
                    }`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#18181B] mb-1">Memory Verse Ref *</label>
                  <input
                    type="text"
                    required
                    value={newLessonForm.memoryVerseRef}
                    onChange={(e) =>
                      setNewLessonForm((p) => ({ ...p, memoryVerseRef: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#18181B] mb-1">Memory Verse Text *</label>
                  <input
                    type="text"
                    required
                    value={newLessonForm.memoryVerseText}
                    onChange={(e) =>
                      setNewLessonForm((p) => ({ ...p, memoryVerseText: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#18181B] mb-1">Aim *</label>
                <input
                  type="text"
                  required
                  value={newLessonForm.aim}
                  onChange={(e) => setNewLessonForm((p) => ({ ...p, aim: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7]"
                />
              </div>

              <div>
                <label className="block font-bold text-[#18181B] mb-1">Introduction *</label>
                <textarea
                  rows={2}
                  required
                  value={newLessonForm.introduction}
                  onChange={(e) => setNewLessonForm((p) => ({ ...p, introduction: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7]"
                />
              </div>

              <div className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] space-y-2">
                <label className="block font-bold text-[#18181B]">Nested Study Guide</label>
                <NestedStudyGuideEditor
                  items={newLessonNestedGuide}
                  onChange={setNewLessonNestedGuide}
                  idPrefix="new-lesson-guide"
                />
              </div>

              <div>
                <label className="block font-bold text-[#18181B] mb-1">
                  Discussion Questions (one per line)
                </label>
                <textarea
                  rows={2}
                  value={newLessonForm.discussionQuestionsText}
                  onChange={(e) =>
                    setNewLessonForm((p) => ({ ...p, discussionQuestionsText: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#18181B] mb-1">Conclusion *</label>
                  <textarea
                    rows={2}
                    required
                    value={newLessonForm.conclusion}
                    onChange={(e) => setNewLessonForm((p) => ({ ...p, conclusion: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#18181B] mb-1">
                    Prayer Points (one per line)
                  </label>
                  <textarea
                    rows={2}
                    value={newLessonForm.prayerPointsText}
                    onChange={(e) =>
                      setNewLessonForm((p) => ({ ...p, prayerPointsText: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7]"
                  />
                </div>
              </div>

              {newLessonError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
                  {newLessonError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E4E4E7]">
                <button
                  type="button"
                  onClick={() => setShowNewLessonModal(false)}
                  className="px-4 py-2 rounded-xl border border-[#E4E4E7] bg-white font-bold text-[#18181B] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreatingLesson || !isDateTuesday(newLessonForm.studyDate)}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#5B0617] hover:bg-[#7A1F2B] text-white font-bold cursor-pointer disabled:opacity-50"
                  id="bs-submit-create-lesson-btn"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isCreatingLesson ? 'Creating...' : 'Create Draft Lesson'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
