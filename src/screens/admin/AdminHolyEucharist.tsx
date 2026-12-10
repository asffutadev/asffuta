/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  ExternalLink,
  Eye,
  FileEdit,
  FileText,
  FileUp,
  GitBranch,
  Loader2,
  Monitor,
  Plus,
  Power,
  RefreshCw,
  Save,
  Send,
  ShieldCheck,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { AdminContextType } from './AdminLayout';
import {
  extractHolyEucharistReviewIssues,
  getHolyEucharistErrorMessage,
  HOLY_EUCHARIST_DURATION_HOURS,
  holyEucharistService,
  isApiError,
  useHolyEucharistStatus,
} from '../../services/holyEucharist/holyEucharist.service';
import {
  generateHolyEucharistUuid,
  HOLY_EUCHARIST_SEASONS,
  HolyEucharistAlternativeBranch,
  HolyEucharistAlternativeGroupNode,
  HolyEucharistContent,
  HolyEucharistNode,
  HolyEucharistSeason,
  HolyEucharistSection,
  HolyEucharistSectionKind,
  HolyEucharistVersionDetail,
  HolyEucharistVersionListMeta,
  HolyEucharistVersionStatus,
  HolyEucharistVersionSummary,
  sanitizeHolyEucharistContentForUpdate,
  sortByOrder,
} from '../../types/holyEucharist';
import { HolyEucharistReaderView } from '../../components/holyEucharist/HolyEucharistReaderView';
import { ROUTES } from '../../config/routes.config';

type WorkspaceTab = 'content' | 'preview';
type PreviewViewport = 'mobile' | 'desktop';

const NODE_TYPE_OPTIONS: Array<{ value: HolyEucharistNode['type']; label: string }> = [
  { value: 'rubric', label: 'Rubric / Instruction' },
  { value: 'speaker_line', label: 'Speaker Line' },
  { value: 'text', label: 'Liturgical Text' },
  { value: 'heading', label: 'Sub-Heading' },
  { value: 'alternative_group', label: 'Alternative Group (OR)' },
  { value: 'alternative_marker', label: 'Alternative Marker (Needs Grouping)' },
];

const SECTION_KIND_OPTIONS: Array<{ value: HolyEucharistSectionKind; label: string }> = [
  { value: 'main_order', label: 'Main Order' },
  { value: 'seasonal', label: 'Seasonal' },
  { value: 'other', label: 'Other' },
];

const MAX_PDF_BYTES = 10 * 1024 * 1024;
const VERSIONS_PAGE_LIMIT = 20;

function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return 'Not scheduled';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Not scheduled';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getVersionStatusBadgeClass(status: HolyEucharistVersionStatus): string {
  switch (status) {
    case 'published':
      return 'border-emerald-200 bg-emerald-50 text-emerald-900';
    case 'approved':
      return 'border-sky-200 bg-sky-50 text-sky-900';
    case 'draft':
      return 'border-amber-200 bg-amber-50 text-amber-900';
    case 'archived':
    default:
      return 'border-[#E4E4E7] bg-[#FAF8F5] text-[#52525B]';
  }
}

function countNodeReviewIssues(node: HolyEucharistNode): number {
  let count = 0;
  if (node.needsReview || node.type === 'alternative_marker') {
    count += 1;
  }
  if (node.type === 'alternative_group') {
    for (const branch of node.branches || []) {
      for (const child of branch.nodes || []) {
        count += countNodeReviewIssues(child);
      }
    }
  }
  return count;
}

function buildNewNode(type: HolyEucharistNode['type'], order: number, initialText = ''): HolyEucharistNode {
  const base = {
    id: generateHolyEucharistUuid(),
    order,
    sourcePageRange: null,
    seasonTags: [] as HolyEucharistSeason[],
    needsReview: type === 'alternative_marker',
    reviewNotes: [] as string[],
  };

  switch (type) {
    case 'heading':
      return { ...base, type: 'heading', text: initialText };
    case 'text':
      return { ...base, type: 'text', text: initialText };
    case 'rubric':
      return { ...base, type: 'rubric', text: initialText };
    case 'alternative_marker':
      return { ...base, type: 'alternative_marker', text: initialText || 'OR' };
    case 'speaker_line':
      return { ...base, type: 'speaker_line', speaker: 'President', text: initialText };
    case 'alternative_group':
      return {
        ...base,
        type: 'alternative_group',
        label: 'Alternative Form',
        branches: [
          {
            id: generateHolyEucharistUuid(),
            label: 'Primary Form',
            order: 0,
            enabled: true,
            primary: true,
            nodes: [
              {
                id: generateHolyEucharistUuid(),
                type: 'text',
                text: initialText,
                order: 0,
                sourcePageRange: null,
                seasonTags: [],
                needsReview: false,
                reviewNotes: [],
              },
            ],
          },
          {
            id: generateHolyEucharistUuid(),
            label: 'Alternative Form',
            order: 1,
            enabled: true,
            primary: false,
            nodes: [
              {
                id: generateHolyEucharistUuid(),
                type: 'text',
                text: '',
                order: 0,
                sourcePageRange: null,
                seasonTags: [],
                needsReview: false,
                reviewNotes: [],
              },
            ],
          },
        ],
      };
  }
}

export const AdminHolyEucharist: React.FC = () => {
  const navigate = useNavigate();
  const outletContext = useOutletContext<AdminContextType | null>();
  const hasPermission = outletContext?.hasPermission ?? (() => false);
  const canManage = Boolean(outletContext && hasPermission('holyEucharist.manage'));

  const statusSnapshot = useHolyEucharistStatus();

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('content');
  const [previewViewport, setPreviewViewport] = useState<PreviewViewport>('mobile');

  // Authoritative version history + selected version state
  const [versions, setVersions] = useState<HolyEucharistVersionSummary[]>([]);
  const [versionsMeta, setVersionsMeta] = useState<HolyEucharistVersionListMeta>({
    total: 0,
    page: 1,
    limit: VERSIONS_PAGE_LIMIT,
  });
  const [selectedVersion, setSelectedVersion] = useState<HolyEucharistVersionDetail | null>(null);
  const [draftContent, setDraftContent] = useState<HolyEucharistContent>({
    schemaVersion: 1,
    sections: [],
  });
  const [selectedSectionId, setSelectedSectionId] = useState<string>('');
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Loading / feedback / error states
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isBusy, setIsBusy] = useState(false);
  const [isUploadingPdf, setIsUploadingPdf] = useState(false);
  const [forbiddenMessage, setForbiddenMessage] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reviewIssues, setReviewIssues] = useState<string[]>([]);
  const [extractionWarnings, setExtractionWarnings] = useState<string[]>([]);
  const [expandedBranches, setExpandedBranches] = useState<Record<string, boolean>>({});

  const previewScrollRef = useRef<HTMLDivElement | null>(null);
  const pdfInputRef = useRef<HTMLInputElement | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const showFeedback = useCallback((msg: string) => {
    setErrorMessage(null);
    setReviewIssues([]);
    setFeedbackMessage(msg);
    window.setTimeout(() => {
      if (isMountedRef.current) {
        setFeedbackMessage((curr) => (curr === msg ? null : curr));
      }
    }, 5000);
  }, []);

  const applySelectedVersionDetail = useCallback(
    (detail: HolyEucharistVersionDetail, warningsOverride?: string[]) => {
      const normalizedContent = sanitizeHolyEucharistContentForUpdate(detail.content);
      setSelectedVersion(detail);
      setDraftContent(normalizedContent);
      setSelectedSectionId((prev) =>
        normalizedContent.sections.some((s) => s.id === prev)
          ? prev
          : normalizedContent.sections[0]?.id || ''
      );
      setHasUnsavedChanges(false);
      setExtractionWarnings(warningsOverride ?? detail.extractionWarnings ?? []);
      setReviewIssues([]);
    },
    []
  );

  const loadWorkspaceData = useCallback(
    async (page: number = 1, preferredVersionId?: string) => {
      setIsInitialLoading(true);
      setErrorMessage(null);
      setForbiddenMessage(null);

      try {
        const [, listRes] = await Promise.all([
          holyEucharistService.fetchAdminActivation(),
          holyEucharistService.fetchVersions(page, VERSIONS_PAGE_LIMIT),
        ]);

        if (!isMountedRef.current) return;

        setVersions(listRes.versions);
        setVersionsMeta(listRes.meta);

        const targetVersion =
          (preferredVersionId &&
            listRes.versions.find((v) => v.id === preferredVersionId)) ||
          listRes.versions.find((v) => v.status === 'draft') ||
          listRes.versions.find((v) => v.status === 'published') ||
          listRes.versions[0] ||
          null;

        if (targetVersion) {
          const detail = await holyEucharistService.fetchVersionDetail(targetVersion.id);
          if (isMountedRef.current) {
            applySelectedVersionDetail(detail);
          }
        } else {
          setSelectedVersion(null);
          setDraftContent({ schemaVersion: 1, sections: [] });
          setSelectedSectionId('');
          setExtractionWarnings([]);
          setHasUnsavedChanges(false);
        }
      } catch (err) {
        if (!isMountedRef.current) return;
        if (isApiError(err) && err.code === 'OFFICE_REQUIRED') {
          setForbiddenMessage(getHolyEucharistErrorMessage(err));
        } else {
          setErrorMessage(getHolyEucharistErrorMessage(err));
        }
      } finally {
        if (isMountedRef.current) {
          setIsInitialLoading(false);
        }
      }
    },
    [applySelectedVersionDetail]
  );

  useEffect(() => {
    void loadWorkspaceData(1);
  }, [loadWorkspaceData]);

  const handleSelectVersion = async (versionId: string) => {
    if (isBusy || selectedVersion?.id === versionId) return;
    setIsBusy(true);
    setErrorMessage(null);
    setReviewIssues([]);
    try {
      const detail = await holyEucharistService.fetchVersionDetail(versionId);
      if (isMountedRef.current) {
        applySelectedVersionDetail(detail);
      }
    } catch (err) {
      if (isMountedRef.current) {
        setErrorMessage(getHolyEucharistErrorMessage(err));
      }
    } finally {
      if (isMountedRef.current) setIsBusy(false);
    }
  };

  const hasPublishedVersion = useMemo(
    () => versions.some((v) => v.status === 'published'),
    [versions]
  );

  const publishedSummary = useMemo(
    () => versions.find((v) => v.status === 'published') || null,
    [versions]
  );

  const orderedSections = useMemo(
    () => sortByOrder(draftContent.sections || []),
    [draftContent.sections]
  );

  const selectedSection = useMemo(
    () =>
      orderedSections.find((s) => s.id === selectedSectionId) ||
      orderedSections[0] ||
      null,
    [orderedSections, selectedSectionId]
  );

  const isDraftEditable = Boolean(canManage && selectedVersion?.status === 'draft');

  // ---------------------------------------------------------------------------
  // Activation Handlers (PUT /admin/activation)
  // ---------------------------------------------------------------------------

  const handleToggleEnable = async () => {
    if (!canManage || isBusy) return;
    setIsBusy(true);
    setErrorMessage(null);
    try {
      if (statusSnapshot.isAvailable) {
        await holyEucharistService.setAdminActivation(false);
        showFeedback('Holy Eucharist disabled for members. Published and draft versions remain preserved.');
      } else {
        await holyEucharistService.setAdminActivation(true);
        showFeedback(
          `Holy Eucharist enabled for members for ${HOLY_EUCHARIST_DURATION_HOURS} hours.`
        );
      }
    } catch (err) {
      setErrorMessage(getHolyEucharistErrorMessage(err));
    } finally {
      setIsBusy(false);
    }
  };

  const handleRenew48Hours = async () => {
    if (!canManage || isBusy) return;
    setIsBusy(true);
    setErrorMessage(null);
    try {
      await holyEucharistService.setAdminActivation(true);
      showFeedback('Holy Eucharist 48-hour availability window restarted by server.');
    } catch (err) {
      setErrorMessage(getHolyEucharistErrorMessage(err));
    } finally {
      setIsBusy(false);
    }
  };

  // ---------------------------------------------------------------------------
  // PDF Upload Handler (POST /admin/versions)
  // ---------------------------------------------------------------------------

  const handlePdfUploadChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !canManage || isBusy) return;

    const isPdfExt = file.name.toLowerCase().endsWith('.pdf');
    const isPdfMime = !file.type || file.type === 'application/pdf';
    if (!isPdfExt || !isPdfMime) {
      setErrorMessage('Please select a valid PDF file (.pdf, application/pdf).');
      return;
    }
    if (file.size <= 0) {
      setErrorMessage('The selected PDF file is empty.');
      return;
    }
    if (file.size > MAX_PDF_BYTES) {
      setErrorMessage('The selected PDF exceeds the maximum allowed 10 MiB upload limit.');
      return;
    }

    setIsBusy(true);
    setIsUploadingPdf(true);
    setErrorMessage(null);
    setReviewIssues([]);

    try {
      const uploaded = await holyEucharistService.uploadPdfVersion(file);
      const listRes = await holyEucharistService.fetchVersions(1, VERSIONS_PAGE_LIMIT);
      if (!isMountedRef.current) return;

      setVersions(listRes.versions);
      setVersionsMeta(listRes.meta);
      applySelectedVersionDetail(uploaded.version, uploaded.extractionWarnings);
      showFeedback(
        `Uploaded "${file.name}" as Draft v${uploaded.version.version}. Review all extracted sections and warnings before approving.`
      );
    } catch (err) {
      if (isMountedRef.current) {
        setErrorMessage(getHolyEucharistErrorMessage(err));
      }
    } finally {
      if (isMountedRef.current) {
        setIsBusy(false);
        setIsUploadingPdf(false);
      }
    }
  };

  // ---------------------------------------------------------------------------
  // Lifecycle Handlers (Save Draft, Revise, Approve, Publish)
  // ---------------------------------------------------------------------------

  const handleSaveDraft = async (): Promise<HolyEucharistVersionDetail | null> => {
    if (!isDraftEditable || !selectedVersion || isBusy) return null;
    setIsBusy(true);
    setErrorMessage(null);
    setReviewIssues([]);
    try {
      const updated = await holyEucharistService.updateVersionContent(
        selectedVersion.id,
        draftContent
      );
      const listRes = await holyEucharistService.fetchVersions(
        versionsMeta.page,
        versionsMeta.limit
      );
      if (!isMountedRef.current) return updated;
      setVersions(listRes.versions);
      setVersionsMeta(listRes.meta);
      applySelectedVersionDetail(updated);
      showFeedback(`Draft v${updated.version} saved to server.`);
      return updated;
    } catch (err) {
      if (isMountedRef.current) {
        setErrorMessage(getHolyEucharistErrorMessage(err));
      }
      return null;
    } finally {
      if (isMountedRef.current) setIsBusy(false);
    }
  };

  const handleCreateRevision = async () => {
    if (!canManage || !selectedVersion || isBusy) return;
    setIsBusy(true);
    setErrorMessage(null);
    setReviewIssues([]);
    try {
      const revised = await holyEucharistService.reviseVersion(selectedVersion.id);
      const listRes = await holyEucharistService.fetchVersions(1, VERSIONS_PAGE_LIMIT);
      if (!isMountedRef.current) return;
      setVersions(listRes.versions);
      setVersionsMeta(listRes.meta);
      applySelectedVersionDetail(revised);
      showFeedback(
        `Created editable Draft v${revised.version} from v${selectedVersion.version}.`
      );
    } catch (err) {
      if (isMountedRef.current) {
        setErrorMessage(getHolyEucharistErrorMessage(err));
      }
    } finally {
      if (isMountedRef.current) setIsBusy(false);
    }
  };

  const handleApproveDraft = async () => {
    if (!isDraftEditable || !selectedVersion || isBusy) return;
    setIsBusy(true);
    setErrorMessage(null);
    setReviewIssues([]);
    try {
      let targetVersionId = selectedVersion.id;
      if (hasUnsavedChanges) {
        const saved = await holyEucharistService.updateVersionContent(
          selectedVersion.id,
          draftContent
        );
        targetVersionId = saved.id;
        if (isMountedRef.current) {
          setSelectedVersion(saved);
          setDraftContent(sanitizeHolyEucharistContentForUpdate(saved.content));
          setHasUnsavedChanges(false);
        }
      }

      const approved = await holyEucharistService.approveVersion(targetVersionId);
      const listRes = await holyEucharistService.fetchVersions(
        versionsMeta.page,
        versionsMeta.limit
      );
      if (!isMountedRef.current) return;
      setVersions(listRes.versions);
      setVersionsMeta(listRes.meta);
      applySelectedVersionDetail(approved);
      showFeedback(
        `Version v${approved.version} approved. Click "Publish Version" when ready to promote it for members.`
      );
    } catch (err) {
      if (!isMountedRef.current) return;
      // Preserve editable draft on 409 HOLY_EUCHARIST_REVIEW_REQUIRED and present details.issues
      const issues = extractHolyEucharistReviewIssues(err);
      setReviewIssues(issues);
      setErrorMessage(getHolyEucharistErrorMessage(err));
    } finally {
      if (isMountedRef.current) setIsBusy(false);
    }
  };

  const handlePublishApproved = async () => {
    if (!canManage || !selectedVersion || selectedVersion.status !== 'approved' || isBusy) {
      return;
    }
    setIsBusy(true);
    setErrorMessage(null);
    setReviewIssues([]);
    try {
      const published = await holyEucharistService.publishVersion(selectedVersion.id);
      const listRes = await holyEucharistService.fetchVersions(
        versionsMeta.page,
        versionsMeta.limit
      );
      if (!isMountedRef.current) return;
      setVersions(listRes.versions);
      setVersionsMeta(listRes.meta);
      applySelectedVersionDetail(published);
      showFeedback(
        `Version v${published.version} is now Published. ${
          statusSnapshot.isAvailable
            ? 'Members will receive the newly published edition.'
            : 'Enable the 48-hour member access window above when ready.'
        }`
      );
    } catch (err) {
      if (isMountedRef.current) {
        setErrorMessage(getHolyEucharistErrorMessage(err));
      }
    } finally {
      if (isMountedRef.current) setIsBusy(false);
    }
  };

  // ---------------------------------------------------------------------------
  // Draft Content Editing Helpers
  // ---------------------------------------------------------------------------

  const updateDraft = (updater: (prev: HolyEucharistContent) => HolyEucharistContent) => {
    if (!isDraftEditable) return;
    setDraftContent((prev) => updater(prev));
    setHasUnsavedChanges(true);
  };

  const updateSelectedSection = (
    updater: (section: HolyEucharistSection) => HolyEucharistSection
  ) => {
    if (!selectedSection || !isDraftEditable) return;
    updateDraft((prev) => ({
      ...prev,
      sections: prev.sections.map((s) => (s.id === selectedSection.id ? updater(s) : s)),
    }));
  };

  const handleAddSection = () => {
    if (!isDraftEditable) return;
    const newId = generateHolyEucharistUuid();
    const newSection: HolyEucharistSection = {
      id: newId,
      title: 'New Liturgical Section',
      kind: 'main_order',
      order: orderedSections.length,
      sourcePageRange: null,
      seasonTags: [],
      nodes: [buildNewNode('rubric', 0, '')],
    };
    updateDraft((prev) => ({
      ...prev,
      sections: [...prev.sections, newSection],
    }));
    setSelectedSectionId(newId);
  };

  const handleDeleteSection = (sectionId: string) => {
    if (!isDraftEditable || orderedSections.length <= 1) return;
    const remaining = orderedSections
      .filter((s) => s.id !== sectionId)
      .map((s, idx) => ({ ...s, order: idx }));
    updateDraft((prev) => ({ ...prev, sections: remaining }));
    if (selectedSectionId === sectionId && remaining[0]) {
      setSelectedSectionId(remaining[0].id);
    }
  };

  const handleAddNode = (type: HolyEucharistNode['type']) => {
    if (!selectedSection || !isDraftEditable) return;
    const nextOrder = selectedSection.nodes.length;
    const newNode = buildNewNode(type, nextOrder);
    updateSelectedSection((sec) => ({
      ...sec,
      nodes: [...sec.nodes, newNode],
    }));
  };

  const handleChangeNodeType = (nodeId: string, nextType: HolyEucharistNode['type']) => {
    if (!isDraftEditable) return;
    updateSelectedSection((sec) => ({
      ...sec,
      nodes: sec.nodes.map((node) => {
        if (node.id !== nodeId) return node;
        const currentText = 'text' in node ? node.text : '';
        const base = {
          id: node.id,
          order: node.order,
          sourcePageRange: node.sourcePageRange,
          seasonTags: node.seasonTags,
          needsReview: nextType === 'alternative_marker' ? true : node.needsReview,
          reviewNotes: node.reviewNotes,
        };
        switch (nextType) {
          case 'heading':
            return { ...base, type: 'heading', text: currentText };
          case 'text':
            return { ...base, type: 'text', text: currentText };
          case 'rubric':
            return { ...base, type: 'rubric', text: currentText };
          case 'alternative_marker':
            return { ...base, type: 'alternative_marker', text: currentText || 'OR' };
          case 'speaker_line':
            return {
              ...base,
              type: 'speaker_line',
              speaker: node.type === 'speaker_line' ? node.speaker : 'President',
              text: currentText,
            };
          case 'alternative_group':
            if (node.type === 'alternative_group') return node;
            return {
              ...base,
              type: 'alternative_group',
              label: 'Alternative Form',
              needsReview: false,
              branches: [
                {
                  id: generateHolyEucharistUuid(),
                  label: 'Primary Form',
                  order: 0,
                  enabled: true,
                  primary: true,
                  nodes: [
                    {
                      id: generateHolyEucharistUuid(),
                      type: 'text',
                      text: node.type === 'alternative_marker' ? '' : currentText,
                      order: 0,
                      sourcePageRange: node.sourcePageRange,
                      seasonTags: node.seasonTags,
                      needsReview: false,
                      reviewNotes: [],
                    },
                  ],
                },
                {
                  id: generateHolyEucharistUuid(),
                  label: 'Alternative Form',
                  order: 1,
                  enabled: true,
                  primary: false,
                  nodes: [
                    {
                      id: generateHolyEucharistUuid(),
                      type: 'text',
                      text: '',
                      order: 0,
                      sourcePageRange: node.sourcePageRange,
                      seasonTags: node.seasonTags,
                      needsReview: false,
                      reviewNotes: [],
                    },
                  ],
                },
              ],
            };
        }
      }),
    }));
  };

  const handleUpdateNode = (
    nodeId: string,
    updater: (node: HolyEucharistNode) => HolyEucharistNode
  ) => {
    if (!isDraftEditable) return;
    updateSelectedSection((sec) => ({
      ...sec,
      nodes: sec.nodes.map((n) => (n.id === nodeId ? updater(n) : n)),
    }));
  };

  const handleMoveNode = (index: number, direction: -1 | 1) => {
    if (!selectedSection || !isDraftEditable) return;
    const sorted = sortByOrder(selectedSection.nodes);
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= sorted.length) return;
    const [moved] = sorted.splice(index, 1);
    sorted.splice(targetIdx, 0, moved);
    updateSelectedSection((sec) => ({
      ...sec,
      nodes: sorted.map((n, idx) => ({ ...n, order: idx })),
    }));
  };

  const handleDeleteNode = (nodeId: string) => {
    if (!isDraftEditable) return;
    updateSelectedSection((sec) => ({
      ...sec,
      nodes: sortByOrder(sec.nodes)
        .filter((n) => n.id !== nodeId)
        .map((n, idx) => ({ ...n, order: idx })),
    }));
  };

  const handleUpdateBranch = (
    groupNodeId: string,
    branchId: string,
    updater: (branch: HolyEucharistAlternativeBranch) => HolyEucharistAlternativeBranch
  ) => {
    handleUpdateNode(groupNodeId, (node) => {
      if (node.type !== 'alternative_group') return node;
      return {
        ...node,
        branches: node.branches.map((b) => (b.id === branchId ? updater(b) : b)),
      };
    });
  };

  const handleSetPrimaryBranch = (groupNodeId: string, branchId: string) => {
    handleUpdateNode(groupNodeId, (node) => {
      if (node.type !== 'alternative_group') return node;
      return {
        ...node,
        branches: node.branches.map((b) => ({
          ...b,
          primary: b.id === branchId,
          enabled: b.id === branchId ? true : b.enabled,
        })),
      };
    });
  };

  const handleToggleBranchEnabled = (
    groupNodeId: string,
    branchId: string,
    nextEnabled: boolean
  ) => {
    handleUpdateNode(groupNodeId, (node) => {
      if (node.type !== 'alternative_group') return node;
      const updated = node.branches.map((b) =>
        b.id === branchId
          ? {
              ...b,
              enabled: nextEnabled,
              primary: nextEnabled ? b.primary : false,
            }
          : b
      );
      // Ensure one enabled branch remains primary if possible
      const enabledList = updated.filter((b) => b.enabled);
      if (enabledList.length > 0 && !enabledList.some((b) => b.primary)) {
        const firstEnabledId = enabledList[0].id;
        return {
          ...node,
          branches: updated.map((b) =>
            b.id === firstEnabledId ? { ...b, primary: true } : b
          ),
        };
      }
      return { ...node, branches: updated };
    });
  };

  const handleMoveBranch = (
    groupNodeId: string,
    branchIndex: number,
    direction: -1 | 1
  ) => {
    handleUpdateNode(groupNodeId, (node) => {
      if (node.type !== 'alternative_group') return node;
      const sorted = sortByOrder(node.branches);
      const targetIdx = branchIndex + direction;
      if (targetIdx < 0 || targetIdx >= sorted.length) return node;
      const [moved] = sorted.splice(branchIndex, 1);
      sorted.splice(targetIdx, 0, moved);
      return {
        ...node,
        branches: sorted.map((b, idx) => ({ ...b, order: idx })),
      };
    });
  };

  const handleAddBranch = (groupNodeId: string) => {
    handleUpdateNode(groupNodeId, (node) => {
      if (node.type !== 'alternative_group') return node;
      const sorted = sortByOrder(node.branches);
      const newBranch: HolyEucharistAlternativeBranch = {
        id: generateHolyEucharistUuid(),
        label: `Option ${sorted.length + 1}`,
        order: sorted.length,
        enabled: true,
        primary: false,
        nodes: [buildNewNode('text', 0, '')],
      };
      return {
        ...node,
        branches: [...sorted, newBranch],
      };
    });
  };

  const handleDeleteBranch = (groupNodeId: string, branchId: string) => {
    handleUpdateNode(groupNodeId, (node) => {
      if (node.type !== 'alternative_group' || node.branches.length <= 2) return node;
      const remaining = sortByOrder(node.branches)
        .filter((b) => b.id !== branchId)
        .map((b, idx) => ({ ...b, order: idx }));
      const enabled = remaining.filter((b) => b.enabled);
      if (enabled.length > 0 && !enabled.some((b) => b.primary)) {
        enabled[0].primary = true;
      }
      return { ...node, branches: remaining };
    });
  };

  const statusTone =
    statusSnapshot.status === 'Active'
      ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
      : statusSnapshot.status === 'Expired'
      ? 'border-amber-200 bg-amber-50/70 text-amber-900'
      : 'border-[#E4E4E7] bg-[#FAF8F5] text-[#18181B]';

  if (forbiddenMessage) {
    return (
      <div
        className="max-w-2xl mx-auto my-8 rounded-2xl border border-rose-200 bg-rose-50 p-6 space-y-3"
        id="admin-eucharist-forbidden"
      >
        <div className="flex items-center gap-2 text-rose-900 font-bold text-sm">
          <AlertCircle className="w-5 h-5 text-rose-700 shrink-0" />
          <span>Publicity Coordinator Authorization Required</span>
        </div>
        <p className="text-xs sm:text-sm text-rose-900 leading-relaxed">
          {forbiddenMessage}
        </p>
        <button
          type="button"
          onClick={() => navigate(ROUTES.ADMIN_DASHBOARD)}
          className="min-h-[40px] px-4 py-2 rounded-xl bg-[#5B0617] text-white text-xs font-semibold cursor-pointer"
        >
          Back to Admin Workspace
        </button>
      </div>
    );
  }

  const totalPages = Math.max(1, Math.ceil(versionsMeta.total / versionsMeta.limit));

  return (
    <div className="space-y-6 select-none" id="admin-holy-eucharist-workspace">
      {/* Top Breadcrumb & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <button
            type="button"
            onClick={() => navigate(ROUTES.ADMIN_DASHBOARD)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5B0617] hover:underline mb-2 cursor-pointer"
            id="admin-eucharist-back-btn"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Publicity Workspace</span>
          </button>
          <h1 className="text-xl sm:text-2xl font-serif font-bold text-[#18181B]">
            Holy Eucharist Liturgy
          </h1>
          <p className="text-xs sm:text-sm text-[#52525B] mt-0.5">
            Church of Nigeria (Anglican Communion) · PDF extraction review, approval, publishing &amp; 48-hour member access
          </p>
        </div>

        {/* Workspace View Switcher */}
        <div
          className="inline-flex rounded-xl border border-[#E4E4E7] bg-white p-1 self-start sm:self-auto"
          role="tablist"
          aria-label="Holy Eucharist workspace mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'content'}
            onClick={() => setActiveTab('content')}
            id="eucharist-tab-content"
            className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'content'
                ? 'bg-[#5B0617] text-white'
                : 'text-[#52525B] hover:text-[#18181B]'
            }`}
          >
            <FileEdit className="w-3.5 h-3.5" />
            <span>Manage Content</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'preview'}
            onClick={() => setActiveTab('preview')}
            disabled={!selectedVersion}
            id="eucharist-tab-preview"
            className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-45 ${
              activeTab === 'preview'
                ? 'bg-[#5B0617] text-white'
                : 'text-[#52525B] hover:text-[#18181B]'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Reader Preview</span>
          </button>
        </div>
      </div>

      {/* Transient Feedback & Error Banners */}
      {feedbackMessage && (
        <div
          role="status"
          id="admin-eucharist-feedback"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900 flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{feedbackMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          id="admin-eucharist-error"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-900 space-y-2"
        >
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle className="w-4 h-4 text-rose-700 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          {reviewIssues.length > 0 && (
            <ul
              className="list-disc pl-6 space-y-1 text-rose-800 font-normal"
              id="admin-eucharist-review-issues"
            >
              {reviewIssues.map((issue, idx) => (
                <li key={idx}>{issue}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Extraction Warnings Disclosure */}
      {extractionWarnings.length > 0 && (
        <div
          role="status"
          id="admin-eucharist-extraction-warnings"
          className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 space-y-1.5"
        >
          <div className="flex items-center gap-2 font-bold">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
            <span>Manual Liturgical Review Warnings</span>
          </div>
          <ul className="list-disc pl-6 space-y-0.5 text-amber-900">
            {extractionWarnings.map((warning, idx) => (
              <li key={idx}>{warning}</li>
            ))}
          </ul>
        </div>
      )}

      {/* 48-Hour Activation & Visibility Control Panel */}
      <section
        className="bg-white rounded-2xl border border-[#E4E4E7] p-5 sm:p-6 shadow-xs space-y-5"
        id="eucharist-activation-panel"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                id="eucharist-availability-status"
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-bold ${statusTone}`}
              >
                <Power className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {statusSnapshot.status === 'Active'
                    ? 'Active for Members'
                    : statusSnapshot.status === 'Expired'
                    ? 'Expired (Hidden from Members)'
                    : 'Disabled (Hidden from Members)'}
                </span>
              </span>

              <span className="text-xs font-semibold text-[#7A1F2B] tabular-nums">
                {HOLY_EUCHARIST_DURATION_HOURS}-hour server-timed visibility window
              </span>
            </div>

            <p className="text-xs text-[#52525B] max-w-2xl leading-relaxed">
              Enabling Holy Eucharist exposes the published edition in member navigation for{' '}
              <strong className="text-[#18181B]">{HOLY_EUCHARIST_DURATION_HOURS} hours</strong> using authoritative server timestamps. Requires a published version.
            </p>
          </div>

          {canManage && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {statusSnapshot.isAvailable && (
                <button
                  type="button"
                  onClick={handleRenew48Hours}
                  disabled={isBusy}
                  id="eucharist-restart-48h-btn"
                  className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E4E4E7] bg-[#FAF8F5] hover:bg-white text-xs font-semibold text-[#18181B] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Clock className="w-3.5 h-3.5 text-[#5B0617]" />
                  <span>Reset 48h Timer</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleToggleEnable}
                disabled={isBusy || (!statusSnapshot.isAvailable && !hasPublishedVersion)}
                title={
                  !statusSnapshot.isAvailable && !hasPublishedVersion
                    ? 'Publish an approved version before enabling member access'
                    : undefined
                }
                id="eucharist-toggle-activation-btn"
                className={`min-h-[44px] px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                  statusSnapshot.isAvailable
                    ? 'border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-900'
                    : 'bg-[#5B0617] hover:bg-[#7A1F2B] text-white'
                }`}
              >
                <Power className="w-4 h-4 shrink-0" />
                <span>
                  {statusSnapshot.isAvailable ? 'Disable Early' : 'Enable for 48 Hours'}
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Structured Timestamps & Remaining Countdown */}
        <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-[#E4E4E7]">
          <div className="rounded-xl bg-[#FAF8F5] border border-[#E4E4E7]/80 px-4 py-3">
            <dt className="text-[10px] font-bold uppercase tracking-wider text-[#52525B]">
              Enabled At
            </dt>
            <dd
              id="eucharist-activated-at"
              className="mt-1 text-xs font-semibold text-[#18181B] tabular-nums"
            >
              {formatDateTime(statusSnapshot.state.enabledAt)}
            </dd>
          </div>

          <div className="rounded-xl bg-[#FAF8F5] border border-[#E4E4E7]/80 px-4 py-3">
            <dt className="text-[10px] font-bold uppercase tracking-wider text-[#52525B]">
              Expires At (48h Window)
            </dt>
            <dd
              id="eucharist-expires-at"
              className="mt-1 text-xs font-semibold text-[#18181B] tabular-nums"
            >
              {formatDateTime(statusSnapshot.state.expiresAt)}
            </dd>
          </div>

          <div className="rounded-xl bg-[#FAF8F5] border border-[#E4E4E7]/80 px-4 py-3">
            <dt className="text-[10px] font-bold uppercase tracking-wider text-[#52525B]">
              Time Remaining
            </dt>
            <dd
              id="eucharist-remaining-time"
              className="mt-1 text-xs font-bold text-[#5B0617] tabular-nums"
            >
              {statusSnapshot.isAvailable
                ? statusSnapshot.formattedRemaining
                : statusSnapshot.status === 'Expired'
                ? 'Window elapsed (00h 00m)'
                : 'Inactive'}
            </dd>
          </div>
        </dl>
      </section>

      {/* PDF Upload, Version History & Explicit Lifecycle Pipeline */}
      <section
        className="bg-white rounded-2xl border border-[#E4E4E7] p-5 shadow-xs space-y-5"
        id="eucharist-pdf-extraction-panel"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-bold text-[#18181B]">
                Source PDF Extraction &amp; Version Lifecycle
              </h2>
              {selectedVersion && (
                <span
                  id="eucharist-publication-status"
                  className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold capitalize ${getVersionStatusBadgeClass(
                    selectedVersion.status
                  )}`}
                >
                  {selectedVersion.status}
                </span>
              )}
              {isUploadingPdf && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-amber-200 bg-amber-50 text-[11px] font-semibold text-amber-900">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  <span>Uploading &amp; Extracting...</span>
                </span>
              )}
            </div>
            <p className="text-xs text-[#52525B]">
              Upload an official PDF (max 10 MiB / 100 pages) to create a draft, review &amp; save changes, explicitly approve, then separately publish.
            </p>
          </div>

          {canManage && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <input
                ref={pdfInputRef}
                type="file"
                accept="application/pdf,.pdf"
                onChange={handlePdfUploadChange}
                className="hidden"
                aria-label="Upload Holy Eucharist PDF"
                id="eucharist-pdf-file-input"
              />

              <button
                type="button"
                onClick={() => void loadWorkspaceData(versionsMeta.page, selectedVersion?.id)}
                disabled={isBusy || isInitialLoading}
                id="eucharist-refresh-btn"
                className="min-h-[42px] px-3 py-2 rounded-xl border border-[#E4E4E7] bg-white hover:bg-[#FAF8F5] text-xs font-semibold text-[#18181B] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isInitialLoading ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>

              <button
                type="button"
                onClick={() => pdfInputRef.current?.click()}
                disabled={isBusy}
                id="eucharist-upload-pdf-btn"
                className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#E4E4E7] bg-[#FAF8F5] hover:bg-white text-xs font-semibold text-[#18181B] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <FileUp className="w-3.5 h-3.5 text-[#5B0617]" />
                <span>Upload PDF</span>
              </button>

              {selectedVersion && selectedVersion.status !== 'draft' && (
                <button
                  type="button"
                  onClick={handleCreateRevision}
                  disabled={isBusy}
                  id="eucharist-revise-btn"
                  className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#5B0617] text-[#5B0617] hover:bg-[#5B0617]/5 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <GitBranch className="w-3.5 h-3.5" />
                  <span>Create Revision</span>
                </button>
              )}

              {selectedVersion && selectedVersion.status === 'draft' && (
                <button
                  type="button"
                  onClick={handleApproveDraft}
                  disabled={isBusy}
                  id="eucharist-approve-btn"
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Approve Draft</span>
                </button>
              )}

              {selectedVersion && selectedVersion.status === 'approved' && (
                <button
                  type="button"
                  onClick={handlePublishApproved}
                  disabled={isBusy}
                  id="eucharist-publish-btn"
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Publish Version</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Selected Version Metadata */}
        {selectedVersion && (
          <dl className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-3 border-t border-[#E4E4E7] text-xs">
            <div>
              <dt className="text-[10px] font-bold uppercase tracking-wider text-[#52525B]">
                Selected Version
              </dt>
              <dd className="mt-0.5 font-mono text-[11px] font-semibold text-[#18181B]">
                v{selectedVersion.version} ({selectedVersion.status})
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-bold uppercase tracking-wider text-[#52525B]">
                Source PDF
              </dt>
              <dd className="mt-0.5 font-medium text-[#18181B] flex items-center gap-1.5 truncate">
                <span className="truncate">
                  {selectedVersion.originalPdf.filename || 'Uploaded PDF'} ({selectedVersion.pageCount} pp ·{' '}
                  {formatBytes(selectedVersion.originalPdf.bytes)})
                </span>
                {selectedVersion.originalPdf.url && (
                  <a
                    href={selectedVersion.originalPdf.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#5B0617] hover:underline shrink-0 inline-flex items-center gap-0.5"
                    aria-label="Open archived source PDF"
                  >
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-bold uppercase tracking-wider text-[#52525B]">
                Published Edition
              </dt>
              <dd className="mt-0.5 font-mono text-[11px] text-[#5B0617] font-semibold">
                {publishedSummary ? `v${publishedSummary.version}` : 'None published'}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-bold uppercase tracking-wider text-[#52525B]">
                Updated / Published
              </dt>
              <dd className="mt-0.5 text-[11px] text-[#52525B] tabular-nums">
                {selectedVersion.publishedAt
                  ? `Pub ${formatDateTime(selectedVersion.publishedAt)}`
                  : formatDateTime(selectedVersion.updatedAt)}
              </dd>
            </div>
          </dl>
        )}

        {/* Version History Selector Table */}
        <div className="pt-3 border-t border-[#E4E4E7] space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#52525B]">
              Version History ({versionsMeta.total})
            </h3>
            {totalPages > 1 && (
              <div className="flex items-center gap-1.5 text-xs">
                <button
                  type="button"
                  disabled={versionsMeta.page <= 1 || isBusy}
                  onClick={() => void loadWorkspaceData(versionsMeta.page - 1, selectedVersion?.id)}
                  aria-label="Previous versions page"
                  className="p-1.5 rounded-lg border border-[#E4E4E7] disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="tabular-nums text-[11px] text-[#52525B]">
                  Page {versionsMeta.page} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={versionsMeta.page >= totalPages || isBusy}
                  onClick={() => void loadWorkspaceData(versionsMeta.page + 1, selectedVersion?.id)}
                  aria-label="Next versions page"
                  className="p-1.5 rounded-lg border border-[#E4E4E7] disabled:opacity-40 cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {isInitialLoading ? (
            <div className="py-4 flex items-center gap-2 text-xs text-[#52525B]">
              <Loader2 className="w-4 h-4 animate-spin text-[#5B0617]" />
              <span>Loading Holy Eucharist versions from server...</span>
            </div>
          ) : versions.length === 0 ? (
            <div
              className="rounded-xl border border-dashed border-[#E4E4E7] bg-[#FAF8F5] px-4 py-5 text-center space-y-1.5"
              id="eucharist-empty-versions"
            >
              <FileText className="w-6 h-6 mx-auto text-[#5B0617]/70" />
              <p className="text-xs font-bold text-[#18181B]">
                No Holy Eucharist versions uploaded yet
              </p>
              <p className="text-xs text-[#52525B]">
                Upload the official Church of Nigeria English Holy Eucharist PDF above to create Draft v1 for review.
              </p>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2" id="eucharist-version-history-list">
              {versions.map((ver) => {
                const isSelected = selectedVersion?.id === ver.id;
                return (
                  <button
                    key={ver.id}
                    type="button"
                    onClick={() => void handleSelectVersion(ver.id)}
                    data-testid={`version-pill-${ver.version}`}
                    className={`px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer flex items-center gap-2 ${
                      isSelected
                        ? 'border-[#5B0617] bg-[#5B0617]/5 ring-1 ring-[#5B0617]'
                        : 'border-[#E4E4E7] bg-[#FAF8F5]/70 hover:bg-[#FAF8F5]'
                    }`}
                  >
                    <span className="font-mono text-xs font-bold text-[#18181B]">
                      v{ver.version}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold capitalize ${getVersionStatusBadgeClass(
                        ver.status
                      )}`}
                    >
                      {ver.status}
                    </span>
                    <span className="text-[11px] text-[#52525B] truncate max-w-[140px]">
                      {ver.originalPdf.filename || `${ver.pageCount} pp`}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Main Workspace Area: Content Review Editor vs Live Reader Preview */}
      {selectedVersion &&
        (activeTab === 'content' ? (
          <div
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
            id="eucharist-content-editor"
          >
            {/* Left Rail: Service Sections */}
            <aside className="lg:col-span-4 bg-white rounded-2xl border border-[#E4E4E7] p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-[#E4E4E7] pb-3">
                <div>
                  <h2 className="text-sm font-bold text-[#18181B]">Service Sections</h2>
                  <p className="text-[11px] text-[#52525B] tabular-nums">
                    {orderedSections.length} sections · ascending order
                  </p>
                </div>
                {isDraftEditable && (
                  <button
                    type="button"
                    onClick={handleAddSection}
                    id="eucharist-add-section-btn"
                    className="min-h-[36px] px-2.5 py-1.5 rounded-lg bg-[#5B0617]/8 hover:bg-[#5B0617]/15 text-[#5B0617] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                )}
              </div>

              <div className="space-y-1 max-h-[580px] overflow-y-auto pr-1">
                {orderedSections.map((section, idx) => {
                  const isSelected = selectedSection?.id === section.id;
                  const issueCount = (section.nodes || []).reduce(
                    (acc, n) => acc + countNodeReviewIssues(n),
                    0
                  );
                  return (
                    <button
                      key={section.id}
                      type="button"
                      onClick={() => setSelectedSectionId(section.id)}
                      className={`w-full text-left px-3 py-2.5 rounded-xl border transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#5B0617] border-[#5B0617] text-white'
                          : 'bg-white border-transparent hover:bg-[#FAF8F5] text-[#18181B]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-semibold leading-snug">
                          <span className="tabular-nums opacity-75 mr-1.5">
                            {String(idx + 1).padStart(2, '0')}.
                          </span>
                          {section.title}
                        </span>
                        <span
                          className={`text-[10px] tabular-nums shrink-0 ${
                            isSelected ? 'text-white/80' : 'text-[#52525B]'
                          }`}
                        >
                          {section.nodes.length}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 mt-0.5 text-[10px]">
                        {section.sourcePageRange && (
                          <span className={isSelected ? 'text-white/75' : 'text-[#71717A]'}>
                            pp. {section.sourcePageRange.startPage}–{section.sourcePageRange.endPage}
                          </span>
                        )}
                        {issueCount > 0 && (
                          <span
                            className={`font-semibold ${
                              isSelected ? 'text-amber-200' : 'text-amber-700'
                            }`}
                          >
                            {issueCount} review item{issueCount > 1 ? 's' : ''}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </aside>

            {/* Right Main Pane: Active Section & Liturgical Nodes */}
            <div className="lg:col-span-8 bg-white rounded-2xl border border-[#E4E4E7] p-5 sm:p-6 space-y-5">
              {/* Save Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E4E7] pb-4">
                <div>
                  <h2 className="text-base font-serif font-bold text-[#18181B]">
                    Section Content Review &amp; Editor
                  </h2>
                  <p className="text-xs text-[#52525B]">
                    {!isDraftEditable
                      ? `Version v${selectedVersion.version} is ${selectedVersion.status} and read-only. Click "Create Revision" above to edit a new draft.`
                      : hasUnsavedChanges
                      ? 'Unsaved draft edits — save draft before leaving.'
                      : `Draft v${selectedVersion.version} · Last saved ${formatDateTime(
                          selectedVersion.updatedAt
                        )}`}
                  </p>
                </div>

                {isDraftEditable && (
                  <button
                    type="button"
                    onClick={() => void handleSaveDraft()}
                    disabled={!hasUnsavedChanges || isBusy}
                    id="eucharist-save-content-btn"
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-[#5B0617] hover:bg-[#7A1F2B] disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save Draft</span>
                  </button>
                )}
              </div>

              {selectedSection ? (
                <div className="space-y-5">
                  {/* Section Metadata */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="eucharist-section-title"
                        className="block text-xs font-semibold text-[#18181B] mb-1"
                      >
                        Section Title
                      </label>
                      <input
                        id="eucharist-section-title"
                        type="text"
                        disabled={!isDraftEditable}
                        value={selectedSection.title}
                        onChange={(e) =>
                          updateSelectedSection((sec) => ({ ...sec, title: e.target.value }))
                        }
                        className="w-full rounded-xl border border-[#E4E4E7] px-3 py-2.5 text-sm text-[#18181B] disabled:bg-[#FAF8F5] focus:outline-none focus:border-[#5B0617]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="eucharist-section-kind"
                        className="block text-xs font-semibold text-[#18181B] mb-1"
                      >
                        Section Kind
                      </label>
                      <select
                        id="eucharist-section-kind"
                        disabled={!isDraftEditable}
                        value={selectedSection.kind}
                        onChange={(e) =>
                          updateSelectedSection((sec) => ({
                            ...sec,
                            kind: e.target.value as HolyEucharistSectionKind,
                          }))
                        }
                        className="w-full rounded-xl border border-[#E4E4E7] px-3 py-2.5 text-sm text-[#18181B] bg-white disabled:bg-[#FAF8F5] focus:outline-none focus:border-[#5B0617]"
                      >
                        {SECTION_KIND_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Season Tags & Page Provenance */}
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] px-3.5 py-2.5 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-[#52525B]">Season Tags:</span>
                      {HOLY_EUCHARIST_SEASONS.map((season) => {
                        const checked = selectedSection.seasonTags.includes(season);
                        return (
                          <label
                            key={season}
                            className="inline-flex items-center gap-1 capitalize cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              disabled={!isDraftEditable}
                              checked={checked}
                              onChange={(e) =>
                                updateSelectedSection((sec) => ({
                                  ...sec,
                                  seasonTags: e.target.checked
                                    ? [...sec.seasonTags, season]
                                    : sec.seasonTags.filter((t) => t !== season),
                                }))
                              }
                              className="accent-[#5B0617]"
                            />
                            <span>{season}</span>
                          </label>
                        );
                      })}
                    </div>
                    {selectedSection.sourcePageRange && (
                      <span className="text-[11px] font-mono text-[#52525B]">
                        PDF pp. {selectedSection.sourcePageRange.startPage}–
                        {selectedSection.sourcePageRange.endPage}
                      </span>
                    )}
                  </div>

                  {/* Ordered Liturgical Nodes */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[#52525B]">
                        Liturgical Nodes
                      </h3>
                      {isDraftEditable && orderedSections.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleDeleteSection(selectedSection.id)}
                          className="text-[11px] font-semibold text-rose-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Remove Section</span>
                        </button>
                      )}
                    </div>

                    {sortByOrder(selectedSection.nodes).map((node, nIdx, arr) => (
                      <div
                        key={node.id}
                        className={`rounded-xl border p-4 space-y-3 ${
                          node.needsReview || node.type === 'alternative_marker'
                            ? 'border-amber-300 bg-amber-50/40'
                            : 'border-[#E4E4E7] bg-[#FAF8F5]/60'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[11px] font-bold text-[#52525B] tabular-nums">
                              #{nIdx + 1}
                            </span>

                            <select
                              aria-label={`Node ${nIdx + 1} type`}
                              disabled={!isDraftEditable}
                              value={node.type}
                              onChange={(e) =>
                                handleChangeNodeType(
                                  node.id,
                                  e.target.value as HolyEucharistNode['type']
                                )
                              }
                              className="rounded-lg border border-[#E4E4E7] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#18181B]"
                            >
                              {NODE_TYPE_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>

                            {node.type === 'speaker_line' && (
                              <input
                                type="text"
                                disabled={!isDraftEditable}
                                aria-label={`Node ${nIdx + 1} speaker`}
                                placeholder="Speaker (e.g. President, All)"
                                value={node.speaker}
                                onChange={(e) =>
                                  handleUpdateNode(node.id, (curr) =>
                                    curr.type === 'speaker_line'
                                      ? { ...curr, speaker: e.target.value }
                                      : curr
                                  )
                                }
                                className="rounded-lg border border-[#E4E4E7] bg-white px-2.5 py-1.5 text-xs text-[#18181B] w-44"
                              />
                            )}

                            {node.sourcePageRange && (
                              <span className="text-[10px] font-mono text-[#71717A]">
                                p.{node.sourcePageRange.startPage}
                                {node.sourcePageRange.endPage !== node.sourcePageRange.startPage
                                  ? `-${node.sourcePageRange.endPage}`
                                  : ''}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            {isDraftEditable && (
                              <label className="inline-flex items-center gap-1 text-[11px] font-medium text-[#52525B] cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={node.needsReview}
                                  onChange={(e) =>
                                    handleUpdateNode(node.id, (curr) => ({
                                      ...curr,
                                      needsReview: e.target.checked,
                                    }))
                                  }
                                  className="accent-amber-700"
                                />
                                <span>Needs Review</span>
                              </label>
                            )}

                            {isDraftEditable && (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleMoveNode(nIdx, -1)}
                                  disabled={nIdx === 0}
                                  aria-label="Move node up"
                                  className="p-1.5 rounded-lg hover:bg-white disabled:opacity-30 cursor-pointer"
                                >
                                  <ArrowUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleMoveNode(nIdx, 1)}
                                  disabled={nIdx === arr.length - 1}
                                  aria-label="Move node down"
                                  className="p-1.5 rounded-lg hover:bg-white disabled:opacity-30 cursor-pointer"
                                >
                                  <ArrowDown className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteNode(node.id)}
                                  aria-label="Delete node"
                                  className="p-1.5 rounded-lg text-rose-700 hover:bg-rose-50 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Review Notes / Alternative Marker Alert */}
                        {(node.needsReview ||
                          node.reviewNotes.length > 0 ||
                          node.type === 'alternative_marker') && (
                          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-950 flex flex-wrap items-center justify-between gap-2">
                            <div className="space-y-0.5">
                              {node.type === 'alternative_marker' && (
                                <p className="font-bold">
                                  Unresolved OR marker: convert to an Alternative Group or resolve before approval.
                                </p>
                              )}
                              {node.reviewNotes.map((note, idx) => (
                                <p key={idx}>{note}</p>
                              ))}
                            </div>
                            {isDraftEditable && node.type === 'alternative_marker' && (
                              <button
                                type="button"
                                onClick={() => handleChangeNodeType(node.id, 'alternative_group')}
                                className="px-2.5 py-1 rounded-md bg-amber-800 text-white text-[11px] font-semibold cursor-pointer shrink-0"
                              >
                                Convert to Alternative Group
                              </button>
                            )}
                          </div>
                        )}

                        {node.type === 'alternative_group' ? (
                          <div className="space-y-3 pt-1">
                            <div>
                              <label className="block text-[11px] font-semibold text-[#52525B] mb-1">
                                Alternative Group Label
                              </label>
                              <input
                                type="text"
                                disabled={!isDraftEditable}
                                value={node.label}
                                onChange={(e) =>
                                  handleUpdateNode(node.id, (curr) =>
                                    curr.type === 'alternative_group'
                                      ? { ...curr, label: e.target.value }
                                      : curr
                                  )
                                }
                                placeholder="e.g. Opening Sentences, Eucharistic Prayer"
                                className="w-full rounded-lg border border-[#E4E4E7] bg-white px-3 py-2 text-xs font-semibold text-[#18181B]"
                              />
                            </div>

                            <div className="space-y-2">
                              {sortByOrder(node.branches).map((branch, bIdx, bArr) => {
                                const isBranchOpen = Boolean(expandedBranches[branch.id]);
                                const enabledCount = node.branches.filter((b) => b.enabled).length;

                                return (
                                  <div
                                    key={branch.id}
                                    className={`rounded-lg border p-3 space-y-2.5 ${
                                      branch.enabled
                                        ? 'border-[#E4E4E7] bg-white'
                                        : 'border-dashed border-[#D4D4D8] bg-[#FAF8F5]'
                                    }`}
                                  >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <div className="flex items-center gap-2 min-w-0 flex-1">
                                        <span className="text-[11px] font-bold text-[#7A1F2B] tabular-nums shrink-0">
                                          Branch {bIdx + 1}
                                        </span>
                                        <input
                                          type="text"
                                          disabled={!isDraftEditable}
                                          value={branch.label}
                                          onChange={(e) =>
                                            handleUpdateBranch(node.id, branch.id, (curr) => ({
                                              ...curr,
                                              label: e.target.value,
                                            }))
                                          }
                                          aria-label={`Branch ${bIdx + 1} label`}
                                          className="min-w-0 flex-1 rounded-md border border-[#E4E4E7] px-2.5 py-1 text-xs font-medium text-[#18181B]"
                                        />
                                      </div>

                                      <div className="flex flex-wrap items-center gap-2.5 text-[11px]">
                                        <label className="inline-flex items-center gap-1 font-semibold text-[#5B0617] cursor-pointer">
                                          <input
                                            type="radio"
                                            name={`primary-${node.id}`}
                                            disabled={!isDraftEditable}
                                            checked={branch.primary}
                                            onChange={() =>
                                              handleSetPrimaryBranch(node.id, branch.id)
                                            }
                                            className="accent-[#5B0617]"
                                          />
                                          <span>Primary</span>
                                        </label>

                                        <label className="inline-flex items-center gap-1 text-[#52525B] cursor-pointer">
                                          <input
                                            type="checkbox"
                                            disabled={
                                              !isDraftEditable ||
                                              (branch.enabled && enabledCount <= 1)
                                            }
                                            checked={branch.enabled}
                                            onChange={(e) =>
                                              handleToggleBranchEnabled(
                                                node.id,
                                                branch.id,
                                                e.target.checked
                                              )
                                            }
                                            className="accent-[#5B0617]"
                                          />
                                          <span>Enabled</span>
                                        </label>

                                        {isDraftEditable && (
                                          <div className="inline-flex items-center gap-0.5">
                                            <button
                                              type="button"
                                              onClick={() =>
                                                handleMoveBranch(node.id, bIdx, -1)
                                              }
                                              disabled={bIdx === 0}
                                              aria-label="Move branch up"
                                              className="p-1 rounded hover:bg-[#FAF8F5] disabled:opacity-30 cursor-pointer"
                                            >
                                              <ArrowUp className="w-3 h-3" />
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() =>
                                                handleMoveBranch(node.id, bIdx, 1)
                                              }
                                              disabled={bIdx === bArr.length - 1}
                                              aria-label="Move branch down"
                                              className="p-1 rounded hover:bg-[#FAF8F5] disabled:opacity-30 cursor-pointer"
                                            >
                                              <ArrowDown className="w-3 h-3" />
                                            </button>
                                            {bArr.length > 2 && (
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  handleDeleteBranch(node.id, branch.id)
                                                }
                                                aria-label="Delete branch"
                                                className="p-1 rounded text-rose-700 hover:bg-rose-50 cursor-pointer"
                                              >
                                                <Trash2 className="w-3 h-3" />
                                              </button>
                                            )}
                                          </div>
                                        )}

                                        <button
                                          type="button"
                                          onClick={() =>
                                            setExpandedBranches((prev) => ({
                                              ...prev,
                                              [branch.id]: !prev[branch.id],
                                            }))
                                          }
                                          className="px-2 py-1 rounded border border-[#E4E4E7] text-[#18181B] hover:bg-[#FAF8F5] inline-flex items-center gap-1 cursor-pointer"
                                        >
                                          <span>{branch.nodes.length} nodes</span>
                                          {isBranchOpen ? (
                                            <ChevronUp className="w-3 h-3" />
                                          ) : (
                                            <ChevronDown className="w-3 h-3" />
                                          )}
                                        </button>
                                      </div>
                                    </div>

                                    {isBranchOpen && (
                                      <div className="space-y-2 pt-2 border-t border-[#E4E4E7]/70">
                                        {sortByOrder(branch.nodes).map((child, cIdx) => (
                                          <div
                                            key={child.id}
                                            className="rounded-lg bg-[#FAF8F5] border border-[#E4E4E7] p-2.5 space-y-1.5"
                                          >
                                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                                              <div className="flex flex-wrap items-center gap-2">
                                                <span className="font-bold text-[#52525B]">
                                                  {child.type}
                                                </span>
                                                {child.type === 'speaker_line' && (
                                                  <input
                                                    type="text"
                                                    disabled={!isDraftEditable}
                                                    value={child.speaker}
                                                    placeholder="Speaker"
                                                    onChange={(e) =>
                                                      handleUpdateBranch(
                                                        node.id,
                                                        branch.id,
                                                        (curr) => ({
                                                          ...curr,
                                                          nodes: curr.nodes.map((cn) =>
                                                            cn.id === child.id &&
                                                            cn.type === 'speaker_line'
                                                              ? { ...cn, speaker: e.target.value }
                                                              : cn
                                                          ),
                                                        })
                                                      )
                                                    }
                                                    className="rounded border border-[#E4E4E7] bg-white px-2 py-0.5 text-[11px] w-32"
                                                  />
                                                )}
                                              </div>
                                              {isDraftEditable && branch.nodes.length > 1 && (
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    handleUpdateBranch(
                                                      node.id,
                                                      branch.id,
                                                      (curr) => ({
                                                        ...curr,
                                                        nodes: curr.nodes
                                                          .filter((cn) => cn.id !== child.id)
                                                          .map((cn, i) => ({ ...cn, order: i })),
                                                      })
                                                    )
                                                  }
                                                  aria-label="Remove branch node"
                                                  className="text-rose-700 hover:underline cursor-pointer"
                                                >
                                                  Remove
                                                </button>
                                              )}
                                            </div>
                                            {'text' in child && (
                                              <textarea
                                                rows={2}
                                                disabled={!isDraftEditable}
                                                value={child.text}
                                                onChange={(e) =>
                                                  handleUpdateBranch(
                                                    node.id,
                                                    branch.id,
                                                    (curr) => ({
                                                      ...curr,
                                                      nodes: curr.nodes.map((cn) =>
                                                        cn.id === child.id && 'text' in cn
                                                          ? { ...cn, text: e.target.value }
                                                          : cn
                                                      ),
                                                    })
                                                  )
                                                }
                                                className="w-full rounded-lg border border-[#E4E4E7] bg-white p-2 text-xs font-serif text-[#18181B]"
                                              />
                                            )}
                                          </div>
                                        ))}

                                        {isDraftEditable && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleUpdateBranch(node.id, branch.id, (curr) => ({
                                                ...curr,
                                                nodes: [
                                                  ...curr.nodes,
                                                  buildNewNode('text', curr.nodes.length, ''),
                                                ],
                                              }))
                                            }
                                            className="px-2.5 py-1 rounded border border-[#E4E4E7] bg-white text-[11px] font-semibold text-[#5B0617] inline-flex items-center gap-1 cursor-pointer"
                                          >
                                            <Plus className="w-3 h-3" />
                                            <span>Add Branch Line</span>
                                          </button>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}

                              {isDraftEditable && (
                                <button
                                  type="button"
                                  onClick={() => handleAddBranch(node.id)}
                                  className="px-3 py-1.5 rounded-lg border border-dashed border-[#D4D4D8] text-xs font-semibold text-[#5B0617] hover:bg-white inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                  <span>Add Alternative Branch</span>
                                </button>
                              )}
                            </div>
                          </div>
                        ) : (
                          <textarea
                            rows={3}
                            disabled={!isDraftEditable}
                            aria-label={`Node ${nIdx + 1} text`}
                            value={node.text}
                            onChange={(e) => {
                              const nextText = e.target.value;
                              handleUpdateNode(node.id, (curr) =>
                                'text' in curr ? { ...curr, text: nextText } : curr
                              );
                            }}
                            placeholder="Enter approved liturgical wording..."
                            className="w-full rounded-xl border border-[#E4E4E7] bg-white p-3 text-sm font-serif text-[#18181B] leading-relaxed disabled:bg-[#FAF8F5] focus:outline-none focus:border-[#5B0617]"
                          />
                        )}
                      </div>
                    ))}

                    {isDraftEditable && (
                      <div className="flex flex-wrap items-center gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => handleAddNode('rubric')}
                          className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#E4E4E7] hover:bg-[#FAF8F5] text-xs font-semibold text-[#6B6661] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Rubric</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAddNode('speaker_line')}
                          className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#E4E4E7] hover:bg-[#FAF8F5] text-xs font-semibold text-[#18181B] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Speaker Line</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAddNode('text')}
                          className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#E4E4E7] hover:bg-[#FAF8F5] text-xs font-semibold text-[#5B0617] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Text</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAddNode('alternative_group')}
                          className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#E4E4E7] hover:bg-[#FAF8F5] text-xs font-semibold text-[#7A1F2B] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Alternative Group</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="py-12 text-center text-xs text-[#52525B]">
                  <BookOpen className="w-6 h-6 mx-auto mb-2 text-[#5B0617]" />
                  Select or add a section to begin reviewing.
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Tab 2: Live Coordinator Reader Preview (Available even when disabled for members) */
          <section
            className="bg-white rounded-2xl border border-[#E4E4E7] p-4 sm:p-5 space-y-4"
            id="eucharist-reader-preview-panel"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E4E7] pb-3">
              <div>
                <h2 className="text-sm font-bold text-[#18181B]">
                  Live Member Reader Preview
                </h2>
                <p className="text-xs text-[#52525B]">
                  Previewing v{selectedVersion.version} ({selectedVersion.status})
                  {hasUnsavedChanges ? ' with unsaved draft edits' : ''}. Accessible regardless of member visibility status.
                </p>
              </div>

              <div className="inline-flex items-center gap-1 rounded-xl border border-[#E4E4E7] p-1 bg-[#FAF8F5]">
                <button
                  type="button"
                  onClick={() => setPreviewViewport('mobile')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                    previewViewport === 'mobile'
                      ? 'bg-white text-[#5B0617] shadow-2xs'
                      : 'text-[#52525B]'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Mobile</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewViewport('desktop')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                    previewViewport === 'desktop'
                      ? 'bg-white text-[#5B0617] shadow-2xs'
                      : 'text-[#52525B]'
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" />
                  <span>Desktop</span>
                </button>
              </div>
            </div>

            <div
              ref={previewScrollRef}
              className={`mx-auto rounded-2xl border border-[#E6E0DA] overflow-y-auto max-h-[75vh] shadow-sm transition-all ${
                previewViewport === 'mobile' ? 'max-w-[390px]' : 'w-full'
              }`}
            >
              <HolyEucharistReaderView
                content={sanitizeHolyEucharistContentForUpdate(draftContent)}
                title={selectedVersion.document.title}
                versionNumber={selectedVersion.version}
                publishedAt={selectedVersion.publishedAt}
                isPreviewMode
                embeddedScrollContainerRef={previewScrollRef}
              />
            </div>
          </section>
        ))}
    </div>
  );
};

export default AdminHolyEucharist;
