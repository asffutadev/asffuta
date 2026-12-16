/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  Eye,
  FileText,
  FileUp,
  Image as ImageIcon,
  Layers,
  Lock,
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
  Unlink,
} from 'lucide-react';
import { NestedListItem, UserRole } from '../../types';
import {
  DEMO_BANNER_PRESETS,
  DEMO_PDF_PUBLIC_URL,
  DemoBibleStudyWorkspaceState,
  DemoLesson,
  DemoPublicationStatus,
} from './triumphantBelieverFixture';

interface DemoAdminWorkspaceProps {
  state: DemoBibleStudyWorkspaceState;
  activeRole: UserRole;
  onUpdateState: (
    updater: (prev: DemoBibleStudyWorkspaceState) => DemoBibleStudyWorkspaceState
  ) => void;
  onResetDemo: () => void;
  onSwitchRole: (role: UserRole) => void;
  onJumpToMemberView: (target?: { tab: 'home' | 'intro' | 'lesson'; lessonId?: string }) => void;
}

type AdminStageTab = 'overview' | 'frontMatter' | 'lessons' | 'series';
type FrontMatterSubTab = 'foreword' | 'preface' | 'introductoryStudy';
type ProvenanceMode = 'ocr' | 'pdf';

function isTuesdayIso(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay() === 2;
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function computeSha256Hex(file: File): Promise<string> {
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle && typeof file.arrayBuffer === 'function') {
      const buffer = await file.arrayBuffer();
      const digest = await crypto.subtle.digest('SHA-256', buffer);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('')
        .slice(0, 24);
    }
  } catch {
    // Fallback below if WebCrypto is unavailable in test JSDOM
  }
  return `local-${file.size}-${file.lastModified}`;
}

export const DemoAdminWorkspace: React.FC<DemoAdminWorkspaceProps> = ({
  state,
  activeRole,
  onUpdateState,
  onResetDemo,
  onSwitchRole,
  onJumpToMemberView,
}) => {
  const [stageTab, setStageTab] = useState<AdminStageTab>('overview');
  const [frontMatterTab, setFrontMatterTab] = useState<FrontMatterSubTab>('foreword');
  const [selectedLessonId, setSelectedLessonId] = useState<string>(
    state.lessons[0]?.id || 'lesson-01'
  );
  const [provenanceMode, setProvenanceMode] = useState<ProvenanceMode>('ocr');
  const [pdfPageOffset, setPdfPageOffset] = useState<number>(0);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);

  const isPublicityCoordinator = activeRole === 'Publicity Coordinator';
  const isBibleStudyCoordinator = activeRole === 'Bible Study Coordinator';
  const isExecutiveReadOnly =
    activeRole === 'President / Executive' ||
    activeRole === 'General Secretary' ||
    activeRole === 'VP / FS Coordinator';
  const canInspectAdmin = isPublicityCoordinator || isBibleStudyCoordinator || isExecutiveReadOnly;
  const canMutate = isPublicityCoordinator;

  const selectedLesson = useMemo(
    () => state.lessons.find((l) => l.id === selectedLessonId) || state.lessons[0],
    [state.lessons, selectedLessonId]
  );

  const unresolvedWarningsCount = useMemo(
    () => state.warnings.filter((w) => !w.resolved).length,
    [state.warnings]
  );

  const publishedLessonsCount = useMemo(
    () => state.lessons.filter((l) => l.publicationStatus === 'published').length,
    [state.lessons]
  );

  const activeBannerPreset = useMemo(
    () => DEMO_BANNER_PRESETS.find((b) => b.id === state.series.linkedBannerId) || null,
    [state.series.linkedBannerId]
  );

  if (!canInspectAdmin) {
    return (
      <div
        className="max-w-2xl mx-auto my-8 bg-white border border-[#E4E4E7] rounded-2xl p-6 sm:p-8 text-center space-y-4"
        data-testid="demo-admin-access-denied"
      >
        <div className="w-12 h-12 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] flex items-center justify-center mx-auto text-[#5B0617]">
          <Lock className="w-6 h-6" />
        </div>
        <div className="space-y-1.5">
          <h2 className="font-serif text-xl font-bold text-[#18181B]">
            Admin Bible Study Workspace Restricted
          </h2>
          <p className="text-sm text-[#52525B] leading-relaxed">
            Your active simulated role (<strong>{activeRole}</strong>) does not have administrative clearance for Bible Study document review or series management.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => onJumpToMemberView({ tab: 'home' })}
            className="px-4 py-2.5 rounded-xl bg-[#5B0617] hover:bg-[#7A1F2B] text-white text-xs font-semibold cursor-pointer"
          >
            Open Member Experience
          </button>
          <button
            type="button"
            onClick={() => onSwitchRole('Publicity Coordinator')}
            className="px-4 py-2.5 rounded-xl border border-[#E4E4E7] bg-white hover:bg-[#FAF8F5] text-[#18181B] text-xs font-semibold cursor-pointer"
          >
            Switch Role to Publicity Coordinator
          </button>
        </div>
      </div>
    );
  }

  const showSavedToast = (msg: string) => {
    setStatusFeedback(msg);
    setTimeout(() => {
      setStatusFeedback((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const handleSimulatedPdfFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !canMutate) return;
    const sha256 = await computeSha256Hex(file);
    onUpdateState((prev) => ({
      ...prev,
      lastUploadedFilename: file.name,
      lastUploadedSizeBytes: file.size,
      lastUploadedSha256: `sha256:${sha256}`,
      importMode: 'local_upload_simulated',
    }));
    setUploadNotice(
      `Inspected local file "${file.name}" (${formatBytes(file.size)}) in browser memory. Showing structured Triumphant Believer manual extraction without sending to backend or Cloudinary.`
    );
    e.target.value = '';
  };

  const updateLesson = (lessonId: string, updater: (lesson: DemoLesson) => DemoLesson) => {
    if (!canMutate) return;
    onUpdateState((prev) => ({
      ...prev,
      lessons: prev.lessons.map((l) => (l.id === lessonId ? updater(l) : l)),
    }));
  };

  const handleToggleWarning = (warningId: string) => {
    if (!canMutate) return;
    onUpdateState((prev) => ({
      ...prev,
      warnings: prev.warnings.map((w) =>
        w.id === warningId ? { ...w, resolved: !w.resolved } : w
      ),
    }));
  };

  const handleJumpToWarningTarget = (targetType: string, targetId: string) => {
    if (targetType === 'lesson') {
      setSelectedLessonId(targetId);
      setPdfPageOffset(0);
      setStageTab('lessons');
    } else if (
      targetType === 'foreword' ||
      targetType === 'preface' ||
      targetType === 'introductoryStudy'
    ) {
      setFrontMatterTab(targetType as FrontMatterSubTab);
      setStageTab('frontMatter');
    } else {
      setStageTab('series');
    }
  };

  const handleFixForewordCitation = () => {
    if (!canMutate) return;
    onUpdateState((prev) => {
      const updatedParagraphs = prev.foreword.paragraphs.map((p) =>
        p.replace('(2cor 2:140)', '(2 Cor 2:14)')
      );
      const updatedRefs = prev.foreword.scriptureReferences.map((ref) =>
        ref.raw === '2cor 2:140'
          ? {
              raw: '2 Cor 2:14',
              recognized: true,
              bookId: '2-corinthians',
              bookName: '2 Corinthians',
              chapter: 2,
              verseStart: 14,
              verseEnd: null,
              confidenceStatus: 'high' as const,
              confidence: 0.99,
              translationLabel: null,
            }
          : ref
      );
      const updatedWarnings = prev.warnings.map((w) =>
        w.id === 'warn-foreword-2cor' ? { ...w, resolved: true } : w
      );
      return {
        ...prev,
        foreword: {
          ...prev.foreword,
          paragraphs: updatedParagraphs,
          scriptureReferences: updatedRefs,
        },
        warnings: updatedWarnings,
      };
    });
    showSavedToast('Updated "(2cor 2:140)" to "(2 Cor 2:14)" and marked review flag resolved.');
  };

  const handleUpdateNestedNodeText = (
    lesson: DemoLesson,
    nodeIdx: number,
    newText: string,
    childIdx?: number
  ) => {
    const nextGuide: NestedListItem[] = lesson.nestedStudyGuide.map((item, idx) => {
      if (idx !== nodeIdx) return item;
      if (childIdx === undefined) {
        return { ...item, text: newText };
      }
      return {
        ...item,
        children: item.children.map((ch, cIdx) =>
          cIdx === childIdx ? { ...ch, text: newText } : ch
        ),
      };
    });
    updateLesson(lesson.id, (l) => ({ ...l, nestedStudyGuide: nextGuide }));
  };

  const handleAddStudyGuideQuestion = (lesson: DemoLesson) => {
    const nextMarker = `${lesson.nestedStudyGuide.length + 1}.`;
    const nextItem: NestedListItem = {
      marker: nextMarker,
      text: 'New discussion question...',
      level: 0,
      children: [],
    };
    updateLesson(lesson.id, (l) => ({
      ...l,
      nestedStudyGuide: [...l.nestedStudyGuide, nextItem],
    }));
  };

  const handleRemoveStudyGuideQuestion = (lesson: DemoLesson, idx: number) => {
    updateLesson(lesson.id, (l) => ({
      ...l,
      nestedStudyGuide: l.nestedStudyGuide.filter((_, i) => i !== idx),
    }));
  };

  const handleBulkPublishStatus = (status: DemoPublicationStatus) => {
    if (!canMutate) return;
    onUpdateState((prev) => ({
      ...prev,
      introductoryStudy: { ...prev.introductoryStudy, publicationStatus: status },
      lessons: prev.lessons.map((l) => ({ ...l, publicationStatus: status })),
    }));
    showSavedToast(
      status === 'published'
        ? 'Published Introductory Study and all 11 lessons in local demo state.'
        : 'Moved Introductory Study and all 11 lessons to Draft in local demo state.'
    );
  };

  const activePdfPage = selectedLesson
    ? Math.min(
        selectedLesson.endPage,
        Math.max(selectedLesson.startPage, selectedLesson.startPage + pdfPageOffset)
      )
    : 1;

  return (
    <div className="space-y-5" data-testid="demo-admin-workspace">
      {/* Role Policy & Simulation Notice */}
      {!canMutate && (
        <div
          className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          data-testid="demo-admin-readonly-guard"
        >
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="space-y-0.5 text-xs">
              <p className="font-bold text-amber-950">
                Read-Only Inspection Mode ({activeRole})
              </p>
              <p className="text-amber-900 leading-relaxed">
                {isBibleStudyCoordinator
                  ? 'Per verified backend policy, mutating Bible Study & Media Vault endpoints enforce requireOffice("publicity-coordinator"). This discrepancy against frontend role matrices is modelled faithfully: editing and publishing are locked unless Publicity Coordinator is active.'
                  : 'Executive read-only oversight: only the Publicity Coordinator office can modify, import, or publish Bible Study outlines.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onSwitchRole('Publicity Coordinator')}
            className="px-3.5 py-2 rounded-lg bg-[#5B0617] hover:bg-[#7A1F2B] text-white text-xs font-semibold shrink-0 cursor-pointer"
            data-testid="demo-switch-to-publicity-btn"
          >
            Switch to Publicity Coordinator
          </button>
        </div>
      )}

      {/* Top Workspace Bar */}
      <div className="bg-white border border-[#E4E4E7] rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#7A1F2B]">
            <span>Document Review &amp; Curriculum Workspace</span>
            <span className="text-[#D4D4D8]">•</span>
            <span className="text-[#52525B]">{state.series.academicSession}</span>
          </div>
          <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#18181B]">
            {state.series.title} — 26-Page Manual Review
          </h2>
          <p className="text-xs text-[#52525B]">
            Source: <span className="font-mono text-[#18181B]">{state.lastUploadedFilename}</span> ({state.lastUploadedPageCount} pages,{' '}
            <span className="tabular-nums">{formatBytes(state.lastUploadedSizeBytes)}</span>) •{' '}
            <span className="tabular-nums font-semibold text-[#18181B]">
              {publishedLessonsCount}/11
            </span>{' '}
            studies published •{' '}
            <span className="tabular-nums font-semibold text-amber-700">
              {unresolvedWarningsCount}
            </span>{' '}
            review items open
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onJumpToMemberView({ tab: 'home' })}
            className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#E4E4E7] bg-white hover:border-[#5B0617] text-xs font-semibold text-[#18181B] inline-flex items-center gap-1.5 cursor-pointer"
            data-testid="demo-preview-member-btn"
          >
            <Eye className="w-4 h-4 text-[#5B0617]" />
            <span>Preview Member Experience</span>
          </button>

          <button
            type="button"
            onClick={onResetDemo}
            className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#E4E4E7] bg-[#FAF8F5] hover:bg-white text-xs font-semibold text-[#52525B] hover:text-[#18181B] inline-flex items-center gap-1.5 cursor-pointer"
            data-testid="demo-reset-workspace-btn"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reset Manual Fixture</span>
          </button>
        </div>
      </div>

      {statusFeedback && (
        <div
          className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2.5 text-xs font-semibold text-emerald-900 flex items-center gap-2"
          role="status"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{statusFeedback}</span>
        </div>
      )}

      {/* Stage Sub-Navigation */}
      <nav
        className="flex flex-wrap gap-1.5 border-b border-[#E4E4E7] pb-3"
        aria-label="Admin Bible Study review stages"
      >
        {(
          [
            { id: 'overview', label: '1. Overview & Warnings', icon: Layers },
            { id: 'frontMatter', label: '2. Foreword, Preface & Intro', icon: BookOpen },
            { id: 'lessons', label: '3. Lessons (1–11) & PDF Provenance', icon: FileText },
            { id: 'series', label: '4. Series Schedule & Banner', icon: ImageIcon },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = stageTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStageTab(tab.id)}
              data-testid={`demo-admin-tab-${tab.id}`}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#5B0617] text-white'
                  : 'bg-white border border-[#E4E4E7] text-[#52525B] hover:text-[#18181B] hover:bg-[#FAF8F5]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{tab.label}</span>
              {tab.id === 'overview' && unresolvedWarningsCount > 0 && (
                <span
                  className={`tabular-nums text-[11px] font-bold px-1.5 py-0.5 rounded ${
                    active ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {unresolvedWarningsCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* STAGE A & B: OVERVIEW & WARNINGS */}
      {stageTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Manual Structure & Upload Sim */}
          <div className="lg:col-span-5 space-y-4">
            <section className="bg-white border border-[#E4E4E7] rounded-2xl p-5 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-serif font-bold text-base text-[#18181B]">
                    Stage A — PDF Ingestion &amp; Fingerprint
                  </h3>
                  <p className="text-xs text-[#52525B] mt-0.5">
                    Test PDF file inspection locally (never uploads to Render or Cloudinary).
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#52525B]">Active Manual</span>
                  <span className="font-mono font-semibold text-[#18181B] truncate">
                    {state.lastUploadedFilename}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#52525B]">SHA-256 Fingerprint</span>
                  <span className="font-mono text-[11px] text-[#52525B] truncate">
                    {state.lastUploadedSha256}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#52525B]">Pipeline Mode</span>
                  <span className="font-semibold text-[#5B0617]">
                    {state.importMode === 'preview_only_simulated'
                      ? 'Attached Manual Preview'
                      : 'Local File Drop Inspection'}
                  </span>
                </div>
              </div>

              <label
                className={`block border border-dashed rounded-xl p-4 text-center transition-colors ${
                  canMutate
                    ? 'border-[#5B0617]/35 bg-[#FAF8F5] hover:border-[#5B0617] cursor-pointer'
                    : 'border-[#E4E4E7] bg-zinc-50 opacity-60 cursor-not-allowed'
                }`}
              >
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  disabled={!canMutate}
                  onChange={handleSimulatedPdfFile}
                  className="sr-only"
                />
                <FileUp className="w-5 h-5 text-[#5B0617] mx-auto mb-1.5" />
                <p className="text-xs font-semibold text-[#18181B]">
                  Select a local PDF to simulate SHA-256 inspection
                </p>
                <p className="text-[11px] text-[#52525B] mt-0.5">
                  Reads filename, byte size, and SHA-256 in browser memory only
                </p>
              </label>

              {uploadNotice && (
                <p className="text-[11px] text-[#5B0617] bg-[#5B0617]/5 border border-[#5B0617]/20 rounded-lg p-2.5 leading-relaxed">
                  {uploadNotice}
                </p>
              )}
            </section>

            {/* Detected Structural Inventory */}
            <section className="bg-white border border-[#E4E4E7] rounded-2xl p-5 space-y-3">
              <h3 className="font-serif font-bold text-base text-[#18181B]">
                Stage B — Detected Document Anatomy
              </h3>
              <dl className="divide-y divide-[#E4E4E7] text-xs">
                <div className="py-2 flex items-center justify-between gap-2">
                  <dt className="text-[#52525B]">Cover Page / Title Page</dt>
                  <dd className="font-semibold text-amber-800">Absent in PDF (starts on Foreword)</dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-2">
                  <dt className="text-[#52525B]">Table of Contents</dt>
                  <dd className="font-semibold text-amber-800">Absent in PDF</dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-2">
                  <dt className="text-[#52525B]">Foreword (Pages 1–2)</dt>
                  <dd className="font-semibold text-[#18181B]">Amos Samuel Oluwaseyi</dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-2">
                  <dt className="text-[#52525B]">Preface (Pages 3–4)</dt>
                  <dd className="font-semibold text-[#18181B]">Eniola Temiloluwa Jogbodo</dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-2">
                  <dt className="text-[#52525B]">Introductory Study (Pages 5–6)</dt>
                  <dd className="font-semibold text-[#18181B]">Sit, Walk, Stand (Distinct)</dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-2">
                  <dt className="text-[#52525B]">Regular Weekly Studies (Pages 7–26)</dt>
                  <dd className="font-semibold text-[#18181B] tabular-nums">
                    11 Lessons (Only L11 numbered)
                  </dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-2">
                  <dt className="text-[#52525B]">Prayer Points</dt>
                  <dd className="font-semibold text-[#52525B] tabular-nums">
                    0 across all 11 lessons
                  </dd>
                </div>
              </dl>
            </section>
          </div>

          {/* Right: Human Review Warnings Queue */}
          <div className="lg:col-span-7 bg-white border border-[#E4E4E7] rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E4E7] pb-3">
              <div>
                <h3 className="font-serif font-bold text-base text-[#18181B]">
                  Human-Review Warnings &amp; Source Anomalies ({state.warnings.length})
                </h3>
                <p className="text-xs text-[#52525B]">
                  Faithful audit flags preserved from the 26-page PDF without silent invention.
                </p>
              </div>
              <span className="text-xs font-semibold tabular-nums text-[#5B0617]">
                {unresolvedWarningsCount} open
              </span>
            </div>

            <div className="space-y-2.5 max-h-[560px] overflow-y-auto pr-1">
              {state.warnings.map((w) => (
                <div
                  key={w.id}
                  data-testid={`demo-warning-${w.id}`}
                  className={`p-3.5 rounded-xl border transition-colors ${
                    w.resolved
                      ? 'bg-[#FAF8F5] border-[#E4E4E7] opacity-75'
                      : w.severity === 'error'
                      ? 'bg-rose-50/50 border-rose-200'
                      : 'bg-amber-50/50 border-amber-200'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                        <AlertTriangle
                          className={`w-3.5 h-3.5 shrink-0 ${
                            w.resolved
                              ? 'text-emerald-700'
                              : w.severity === 'error'
                              ? 'text-rose-700'
                              : 'text-amber-700'
                          }`}
                        />
                        <span className="uppercase tracking-wider text-[#18181B]">{w.pageRef}</span>
                        <span className="text-[#A1A1AA]">•</span>
                        <span className="text-[#5B0617]">{w.field}</span>
                      </div>
                      <p className="text-xs text-[#18181B] leading-relaxed">{w.message}</p>
                      <p className="text-[11px] font-mono text-[#52525B] bg-white/80 border border-[#E4E4E7] rounded px-2 py-1 inline-block max-w-full truncate">
                        Source: {w.sourceText}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleJumpToWarningTarget(w.targetType, w.targetId)}
                        className="px-2.5 py-1.5 rounded-lg border border-[#E4E4E7] bg-white hover:border-[#5B0617] text-[11px] font-semibold text-[#18181B] cursor-pointer"
                      >
                        Inspect
                      </button>
                      <button
                        type="button"
                        disabled={!canMutate}
                        onClick={() => handleToggleWarning(w.id)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 ${
                          w.resolved
                            ? 'bg-emerald-100 text-emerald-900 border border-emerald-200'
                            : 'bg-[#5B0617] text-white'
                        }`}
                      >
                        <Check className="w-3 h-3" />
                        <span>{w.resolved ? 'Resolved' : 'Mark Reviewed'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* STAGE C: DISTINCT FRONT MATTER & INTRODUCTORY STUDY */}
      {stageTab === 'frontMatter' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#E4E4E7] rounded-2xl p-3">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'foreword', label: 'Foreword (pp. 1–2)' },
                  { id: 'preface', label: 'Preface (pp. 3–4)' },
                  { id: 'introductoryStudy', label: 'Introductory Study (pp. 5–6)' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFrontMatterTab(item.id)}
                  data-testid={`demo-frontmatter-subtab-${item.id}`}
                  className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                    frontMatterTab === item.id
                      ? 'bg-[#5B0617] text-white'
                      : 'bg-[#FAF8F5] text-[#52525B] hover:text-[#18181B]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onJumpToMemberView({ tab: 'intro' })}
              className="px-3.5 py-2 rounded-xl border border-[#E4E4E7] bg-white hover:border-[#5B0617] text-xs font-semibold text-[#5B0617] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>View Distinct Member Introduction</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Editor Form */}
            <div className="lg:col-span-7 bg-white border border-[#E4E4E7] rounded-2xl p-5 space-y-4">
              {frontMatterTab === 'foreword' && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E4E7] pb-3">
                    <div>
                      <h3 className="font-serif font-bold text-lg text-[#18181B]">
                        Foreword Editor ({state.foreword.pages})
                      </h3>
                      <p className="text-xs text-[#52525B]">
                        Kept strictly separate from Preface and Introductory Study.
                      </p>
                    </div>
                    {state.foreword.paragraphs.some((p) => p.includes('2cor 2:140')) && (
                      <button
                        type="button"
                        disabled={!canMutate}
                        onClick={handleFixForewordCitation}
                        data-testid="demo-fix-2cor-btn"
                        className="px-3 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-950 text-xs font-semibold cursor-pointer disabled:opacity-50"
                      >
                        Fix &ldquo;(2cor 2:140)&rdquo; to &ldquo;(2 Cor 2:14)&rdquo;
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="block font-semibold text-[#18181B] mb-1">
                        Signatory Name
                      </label>
                      <input
                        type="text"
                        disabled={!canMutate}
                        value={state.foreword.signatoryName}
                        onChange={(e) =>
                          onUpdateState((prev) => ({
                            ...prev,
                            foreword: { ...prev.foreword, signatoryName: e.target.value },
                          }))
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7] text-xs disabled:bg-zinc-50"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#18181B] mb-1">
                        Office &amp; Session
                      </label>
                      <input
                        type="text"
                        disabled={!canMutate}
                        value={state.foreword.signatoryOffice}
                        onChange={(e) =>
                          onUpdateState((prev) => ({
                            ...prev,
                            foreword: { ...prev.foreword, signatoryOffice: e.target.value },
                          }))
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7] text-xs disabled:bg-zinc-50"
                      />
                    </div>
                  </div>

                  <div className="space-y-3">
                    <label className="block text-xs font-semibold text-[#18181B]">
                      Foreword Paragraphs ({state.foreword.paragraphs.length})
                    </label>
                    {state.foreword.paragraphs.map((para, idx) => (
                      <textarea
                        key={idx}
                        rows={idx === 0 || idx === 1 ? 5 : 3}
                        disabled={!canMutate}
                        value={para}
                        onChange={(e) =>
                          onUpdateState((prev) => ({
                            ...prev,
                            foreword: {
                              ...prev.foreword,
                              paragraphs: prev.foreword.paragraphs.map((p, i) =>
                                i === idx ? e.target.value : p
                              ),
                            },
                          }))
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7] text-xs leading-relaxed disabled:bg-zinc-50"
                      />
                    ))}
                  </div>

                  <div className="pt-2 border-t border-[#E4E4E7] space-y-2">
                    <p className="text-xs font-semibold text-[#18181B]">
                      Detected Scripture References
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {state.foreword.scriptureReferences.map((ref, i) => (
                        <span
                          key={i}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                            ref.recognized
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                              : 'bg-rose-50 border-rose-200 text-rose-900'
                          }`}
                        >
                          {ref.raw} ({ref.confidenceStatus})
                        </span>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {frontMatterTab === 'preface' && (
                <>
                  <div className="border-b border-[#E4E4E7] pb-3">
                    <h3 className="font-serif font-bold text-lg text-[#18181B]">
                      Preface Editor ({state.preface.pages})
                    </h3>
                    <p className="text-xs text-[#52525B]">
                      Prepared by Bible Study Secretary introducing the three victory dimensions.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="block font-semibold text-[#18181B] mb-1">
                        Signatory Name
                      </label>
                      <input
                        type="text"
                        disabled={!canMutate}
                        value={state.preface.signatoryName}
                        onChange={(e) =>
                          onUpdateState((prev) => ({
                            ...prev,
                            preface: { ...prev.preface, signatoryName: e.target.value },
                          }))
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7] text-xs disabled:bg-zinc-50"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#18181B] mb-1">
                        Office
                      </label>
                      <input
                        type="text"
                        disabled={!canMutate}
                        value={state.preface.signatoryOffice}
                        onChange={(e) =>
                          onUpdateState((prev) => ({
                            ...prev,
                            preface: { ...prev.preface, signatoryOffice: e.target.value },
                          }))
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7] text-xs disabled:bg-zinc-50"
                      />
                    </div>
                  </div>

                  <div className="space-y-3">
                    {state.preface.paragraphs.map((para, idx) => (
                      <textarea
                        key={idx}
                        rows={4}
                        disabled={!canMutate}
                        value={para}
                        onChange={(e) =>
                          onUpdateState((prev) => ({
                            ...prev,
                            preface: {
                              ...prev.preface,
                              paragraphs: prev.preface.paragraphs.map((p, i) =>
                                i === idx ? e.target.value : p
                              ),
                            },
                          }))
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7] text-xs leading-relaxed disabled:bg-zinc-50"
                      />
                    ))}
                  </div>
                </>
              )}

              {frontMatterTab === 'introductoryStudy' && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E4E7] pb-3">
                    <div>
                      <h3 className="font-serif font-bold text-lg text-[#18181B]">
                        Introductory Study ({state.introductoryStudy.pages})
                      </h3>
                      <p className="text-xs text-[#52525B]">
                        Dedicated doctrinal anchor: 1. Sit, 2. Walk, 3. Stand (distinct from Lessons 1–11).
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={!canMutate}
                      onClick={() =>
                        onUpdateState((prev) => ({
                          ...prev,
                          introductoryStudy: {
                            ...prev.introductoryStudy,
                            publicationStatus:
                              prev.introductoryStudy.publicationStatus === 'published'
                                ? 'draft'
                                : 'published',
                          },
                        }))
                      }
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-50 ${
                        state.introductoryStudy.publicationStatus === 'published'
                          ? 'bg-emerald-50 border border-emerald-200 text-emerald-900'
                          : 'bg-zinc-100 border border-[#E4E4E7] text-[#52525B]'
                      }`}
                    >
                      {state.introductoryStudy.publicationStatus === 'published'
                        ? 'Published to Members'
                        : 'Draft Only'}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="block font-semibold text-[#18181B] mb-1">Title</label>
                      <input
                        type="text"
                        disabled={!canMutate}
                        value={state.introductoryStudy.title}
                        onChange={(e) =>
                          onUpdateState((prev) => ({
                            ...prev,
                            introductoryStudy: { ...prev.introductoryStudy, title: e.target.value },
                          }))
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7] text-xs disabled:bg-zinc-50"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#18181B] mb-1">
                        Anchor Texts
                      </label>
                      <input
                        type="text"
                        disabled={!canMutate}
                        value={state.introductoryStudy.textRef}
                        onChange={(e) =>
                          onUpdateState((prev) => ({
                            ...prev,
                            introductoryStudy: {
                              ...prev.introductoryStudy,
                              textRef: e.target.value,
                            },
                          }))
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7] text-xs disabled:bg-zinc-50"
                      />
                    </div>
                  </div>

                  <div className="space-y-3">
                    {state.introductoryStudy.subsections.map((sub, idx) => (
                      <div
                        key={sub.id}
                        className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] space-y-2"
                      >
                        <input
                          type="text"
                          disabled={!canMutate}
                          value={sub.heading}
                          onChange={(e) =>
                            onUpdateState((prev) => ({
                              ...prev,
                              introductoryStudy: {
                                ...prev.introductoryStudy,
                                subsections: prev.introductoryStudy.subsections.map((s, i) =>
                                  i === idx ? { ...s, heading: e.target.value } : s
                                ),
                              },
                            }))
                          }
                          className="w-full px-3 py-1.5 rounded-lg border border-[#E4E4E7] bg-white text-xs font-semibold text-[#5B0617]"
                        />
                        <textarea
                          rows={3}
                          disabled={!canMutate}
                          value={sub.paragraphs.join('\n\n')}
                          onChange={(e) =>
                            onUpdateState((prev) => ({
                              ...prev,
                              introductoryStudy: {
                                ...prev.introductoryStudy,
                                subsections: prev.introductoryStudy.subsections.map((s, i) =>
                                  i === idx ? { ...s, paragraphs: e.target.value.split('\n\n') } : s
                                ),
                              },
                            }))
                          }
                          className="w-full px-3 py-2 rounded-lg border border-[#E4E4E7] bg-white text-xs leading-relaxed"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div>
                      <label className="block font-semibold text-[#18181B] mb-1">
                        Closing Verse Ref
                      </label>
                      <input
                        type="text"
                        disabled={!canMutate}
                        value={state.introductoryStudy.memoryVerseRef}
                        onChange={(e) =>
                          onUpdateState((prev) => ({
                            ...prev,
                            introductoryStudy: {
                              ...prev.introductoryStudy,
                              memoryVerseRef: e.target.value,
                            },
                          }))
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7] text-xs"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-semibold text-[#18181B] mb-1">
                        Closing Verse Text
                      </label>
                      <input
                        type="text"
                        disabled={!canMutate}
                        value={state.introductoryStudy.memoryVerseText}
                        onChange={(e) =>
                          onUpdateState((prev) => ({
                            ...prev,
                            introductoryStudy: {
                              ...prev.introductoryStudy,
                              memoryVerseText: e.target.value,
                            },
                          }))
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7] text-xs"
                      />
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Right: Side-by-side PDF Provenance */}
            <div className="lg:col-span-5 bg-white border border-[#E4E4E7] rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-serif font-bold text-base text-[#18181B]">
                  Original PDF Provenance
                </h4>
                <div className="flex border border-[#E4E4E7] rounded-lg overflow-hidden text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setProvenanceMode('ocr')}
                    className={`px-2.5 py-1 cursor-pointer ${
                      provenanceMode === 'ocr' ? 'bg-[#5B0617] text-white' : 'bg-white text-[#52525B]'
                    }`}
                  >
                    Source OCR
                  </button>
                  <button
                    type="button"
                    onClick={() => setProvenanceMode('pdf')}
                    className={`px-2.5 py-1 cursor-pointer ${
                      provenanceMode === 'pdf' ? 'bg-[#5B0617] text-white' : 'bg-white text-[#52525B]'
                    }`}
                  >
                    PDF Embed
                  </button>
                </div>
              </div>

              {(() => {
                const activeDoc =
                  frontMatterTab === 'foreword'
                    ? state.foreword
                    : frontMatterTab === 'preface'
                    ? state.preface
                    : state.introductoryStudy;
                return provenanceMode === 'pdf' ? (
                  <div className="border border-[#E4E4E7] rounded-xl overflow-hidden bg-zinc-100 h-[500px]">
                    <iframe
                      src={`${DEMO_PDF_PUBLIC_URL}#page=${activeDoc.startPage}`}
                      title={`PDF Page ${activeDoc.startPage}`}
                      className="w-full h-full border-0"
                    />
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] text-xs font-mono text-[#18181B] whitespace-pre-wrap leading-relaxed max-h-[500px] overflow-y-auto">
                    {activeDoc.rawSourceOcr}
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* STAGE D & E: LESSONS 1-11 & SIDE-BY-SIDE PDF PROVENANCE */}
      {stageTab === 'lessons' && selectedLesson && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left Rail: 11 Lessons */}
          <aside className="lg:col-span-3 bg-white border border-[#E4E4E7] rounded-2xl p-3 space-y-1.5 max-h-[760px] overflow-y-auto">
            <div className="px-2 py-1.5 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#52525B]">
              <span>Weekly Studies (1–11)</span>
              <span className="tabular-nums">{publishedLessonsCount} live</span>
            </div>
            {state.lessons.map((lesson) => {
              const isSelected = lesson.id === selectedLesson.id;
              return (
                <button
                  key={lesson.id}
                  type="button"
                  onClick={() => {
                    setSelectedLessonId(lesson.id);
                    setPdfPageOffset(0);
                  }}
                  data-testid={`demo-admin-lesson-select-${lesson.lessonNumber}`}
                  className={`w-full text-left p-2.5 rounded-xl border transition-colors cursor-pointer space-y-1 ${
                    isSelected
                      ? 'bg-[#5B0617] text-white border-[#5B0617]'
                      : 'bg-white border-[#E4E4E7] hover:bg-[#FAF8F5] text-[#18181B]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                    <span className="tabular-nums">
                      {lesson.studyHeading || `Study ${lesson.lessonNumber} (Inferred)`}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] ${
                        isSelected
                          ? 'bg-white/20 text-white'
                          : lesson.publicationStatus === 'published'
                          ? 'bg-emerald-50 text-emerald-800'
                          : 'bg-zinc-100 text-[#52525B]'
                      }`}
                    >
                      {lesson.publicationStatus === 'published' ? 'Published' : 'Draft'}
                    </span>
                  </div>
                  <p
                    className={`text-xs font-semibold line-clamp-2 ${
                      isSelected ? 'text-white' : 'text-[#18181B]'
                    }`}
                  >
                    {lesson.topic}
                  </p>
                  <p
                    className={`text-[10px] tabular-nums ${
                      isSelected ? 'text-white/80' : 'text-[#52525B]'
                    }`}
                  >
                    {lesson.subTheme || 'No Sub-theme in PDF'} • pp. {lesson.startPage}–
                    {lesson.endPage}
                  </p>
                </button>
              );
            })}
          </aside>

          {/* Center: Lesson Outline Editor */}
          <div className="lg:col-span-5 bg-white border border-[#E4E4E7] rounded-2xl p-4 sm:p-5 space-y-4 max-h-[760px] overflow-y-auto">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E4E7] pb-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#7A1F2B] tabular-nums">
                  Lesson {selectedLesson.lessonNumber} • Pages {selectedLesson.startPage}–
                  {selectedLesson.endPage}
                </p>
                <h3 className="font-serif font-bold text-lg text-[#18181B]">
                  {selectedLesson.topic}
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!canMutate}
                  onClick={() => {
                    const nextStatus: DemoPublicationStatus =
                      selectedLesson.publicationStatus === 'published' ? 'draft' : 'published';
                    updateLesson(selectedLesson.id, (l) => ({
                      ...l,
                      publicationStatus: nextStatus,
                    }));
                    showSavedToast(
                      `Lesson ${selectedLesson.lessonNumber} is now ${
                        nextStatus === 'published' ? 'Published to Members' : 'Draft Only'
                      }.`
                    );
                  }}
                  data-testid="demo-toggle-lesson-publish-btn"
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-50 ${
                    selectedLesson.publicationStatus === 'published'
                      ? 'bg-emerald-50 border border-emerald-200 text-emerald-900'
                      : 'bg-[#5B0617] text-white'
                  }`}
                >
                  {selectedLesson.publicationStatus === 'published'
                    ? 'Published (Move to Draft)'
                    : 'Publish Lesson'}
                </button>
              </div>
            </div>

            {selectedLesson.extractionNotes.length > 0 && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-1">
                <p className="font-bold flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-700" />
                  <span>PDF Extraction Notes</span>
                </p>
                <ul className="list-disc pl-4 space-y-0.5 text-[11px]">
                  {selectedLesson.extractionNotes.map((note, idx) => (
                    <li key={idx}>{note}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-[#18181B] mb-1">Topic</label>
                <input
                  type="text"
                  disabled={!canMutate}
                  value={selectedLesson.topic}
                  onChange={(e) =>
                    updateLesson(selectedLesson.id, (l) => ({ ...l, topic: e.target.value }))
                  }
                  data-testid="demo-edit-lesson-topic-input"
                  className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7] text-xs disabled:bg-zinc-50"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#18181B] mb-1">Sub-Theme</label>
                <input
                  type="text"
                  disabled={!canMutate}
                  placeholder="Missing in PDF"
                  value={selectedLesson.subTheme || ''}
                  onChange={(e) =>
                    updateLesson(selectedLesson.id, (l) => ({
                      ...l,
                      subTheme: e.target.value || null,
                    }))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7] text-xs disabled:bg-zinc-50"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#18181B] mb-1">Text Reference</label>
                <input
                  type="text"
                  disabled={!canMutate}
                  value={selectedLesson.textRef}
                  onChange={(e) =>
                    updateLesson(selectedLesson.id, (l) => ({ ...l, textRef: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7] text-xs disabled:bg-zinc-50"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#18181B] mb-1">
                  Tuesday Study Date
                </label>
                <input
                  type="date"
                  disabled={!canMutate}
                  value={selectedLesson.scheduledDate}
                  onChange={(e) =>
                    updateLesson(selectedLesson.id, (l) => ({
                      ...l,
                      scheduledDate: e.target.value,
                    }))
                  }
                  className={`w-full px-3 py-2 rounded-xl border text-xs disabled:bg-zinc-50 ${
                    isTuesdayIso(selectedLesson.scheduledDate)
                      ? 'border-[#E4E4E7]'
                      : 'border-amber-400 bg-amber-50'
                  }`}
                />
                {!isTuesdayIso(selectedLesson.scheduledDate) && (
                  <p className="text-[11px] text-amber-700 mt-0.5">
                    ASF Bible Study must fall on a Tuesday.
                  </p>
                )}
              </div>
            </div>

            <div className="text-xs space-y-1.5">
              <label className="block font-semibold text-[#18181B]">
                Aims ({selectedLesson.aims.length})
              </label>
              <textarea
                rows={2}
                disabled={!canMutate}
                value={selectedLesson.aims.join('\n')}
                onChange={(e) =>
                  updateLesson(selectedLesson.id, (l) => ({
                    ...l,
                    aims: e.target.value.split('\n').filter(Boolean),
                  }))
                }
                className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7] text-xs disabled:bg-zinc-50"
              />
            </div>

            <div className="text-xs space-y-1.5">
              <label className="block font-semibold text-[#18181B]">Introduction</label>
              <textarea
                rows={4}
                disabled={!canMutate}
                value={selectedLesson.introductionParagraphs.join('\n\n')}
                onChange={(e) =>
                  updateLesson(selectedLesson.id, (l) => ({
                    ...l,
                    introductionParagraphs: e.target.value.split('\n\n'),
                  }))
                }
                className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7] text-xs leading-relaxed disabled:bg-zinc-50"
              />
            </div>

            {/* Nested Study Guide Tree Editor */}
            <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-[#18181B]">
                  Nested Study Guide (Preserves Sub-Points &amp; Unanswered Prompts)
                </span>
                <button
                  type="button"
                  disabled={!canMutate}
                  onClick={() => handleAddStudyGuideQuestion(selectedLesson)}
                  className="px-2.5 py-1 rounded-lg bg-white border border-[#E4E4E7] hover:border-[#5B0617] text-[11px] font-semibold text-[#5B0617] inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add Item</span>
                </button>
              </div>

              <div className="space-y-2.5">
                {selectedLesson.nestedStudyGuide.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-lg bg-white border border-[#E4E4E7] space-y-2"
                  >
                    <div className="flex items-start gap-2">
                      <span className="px-1.5 py-0.5 rounded bg-[#5B0617]/10 text-[#5B0617] font-bold text-[11px] shrink-0">
                        {item.marker || '•'}
                      </span>
                      <input
                        type="text"
                        disabled={!canMutate}
                        value={item.text}
                        onChange={(e) =>
                          handleUpdateNestedNodeText(selectedLesson, idx, e.target.value)
                        }
                        className="flex-1 px-2 py-1 rounded border border-[#E4E4E7] text-xs"
                      />
                      <button
                        type="button"
                        disabled={!canMutate}
                        onClick={() => handleRemoveStudyGuideQuestion(selectedLesson, idx)}
                        aria-label="Remove item"
                        className="p-1 text-[#52525B] hover:text-rose-700 cursor-pointer disabled:opacity-40"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {item.children.length > 0 && (
                      <div className="pl-5 space-y-1.5 border-l-2 border-[#C9902B]/40">
                        {item.children.map((ch, cIdx) => (
                          <div key={cIdx} className="space-y-1">
                            <div className="flex items-start gap-1.5">
                              <span className="text-[11px] font-bold text-[#7A1F2B] pt-1 shrink-0">
                                {ch.marker || '—'}
                              </span>
                              <input
                                type="text"
                                disabled={!canMutate}
                                value={ch.text}
                                onChange={(e) =>
                                  handleUpdateNestedNodeText(
                                    selectedLesson,
                                    idx,
                                    e.target.value,
                                    cIdx
                                  )
                                }
                                className="flex-1 px-2 py-1 rounded border border-[#E4E4E7] text-[11px]"
                              />
                            </div>
                            {ch.children.length > 0 && (
                              <div className="pl-4 text-[11px] text-[#52525B] leading-relaxed">
                                {ch.children.map((grand, gIdx) => (
                                  <p key={gIdx} className="italic">
                                    {grand.text}
                                  </p>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-[#18181B] mb-1">
                  Conclusion{' '}
                  {!selectedLesson.conclusionLabelPresentInPdf &&
                    '(Unlabelled paragraph in PDF p.26)'}
                </label>
                <textarea
                  rows={3}
                  disabled={!canMutate}
                  value={selectedLesson.conclusion}
                  onChange={(e) =>
                    updateLesson(selectedLesson.id, (l) => ({ ...l, conclusion: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7] text-xs leading-relaxed disabled:bg-zinc-50"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#18181B] mb-1">Food for Thought</label>
                <textarea
                  rows={2}
                  disabled={!canMutate}
                  value={selectedLesson.foodForThought}
                  onChange={(e) =>
                    updateLesson(selectedLesson.id, (l) => ({
                      ...l,
                      foodForThought: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7] text-xs disabled:bg-zinc-50"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div>
                  <label className="block font-semibold text-[#18181B] mb-1">
                    Memory Verse Ref
                  </label>
                  <input
                    type="text"
                    disabled={!canMutate}
                    value={selectedLesson.memoryVerseRef}
                    onChange={(e) =>
                      updateLesson(selectedLesson.id, (l) => ({
                        ...l,
                        memoryVerseRef: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7] text-xs disabled:bg-zinc-50"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-[#18181B] mb-1">
                    Memory Verse Text
                  </label>
                  <input
                    type="text"
                    disabled={!canMutate}
                    value={selectedLesson.memoryVerseText}
                    onChange={(e) =>
                      updateLesson(selectedLesson.id, (l) => ({
                        ...l,
                        memoryVerseText: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7] text-xs disabled:bg-zinc-50"
                  />
                </div>
              </div>

              <div className="p-3 rounded-xl border border-dashed border-[#E4E4E7] bg-[#FAF8F5] text-[11px] text-[#52525B]">
                <strong className="text-[#18181B]">Prayer Points:</strong> Not present in the{' '}
                <em>Triumphant Believer</em> PDF (kept empty faithfully instead of inventing synthetic prompts).
              </div>
            </div>
          </div>

          {/* Right: Original PDF Page Provenance Comparison */}
          <div className="lg:col-span-4 bg-white border border-[#E4E4E7] rounded-2xl p-4 space-y-3 flex flex-col max-h-[760px]">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <h4 className="font-serif font-bold text-base text-[#18181B]">
                  Stage E — PDF Provenance
                </h4>
                <p className="text-[11px] text-[#52525B] tabular-nums truncate" title={DEMO_PDF_PUBLIC_URL.split('/').pop()}>
                  Page {activePdfPage} • {DEMO_PDF_PUBLIC_URL.split('/').pop()}
                </p>
              </div>
              <div className="flex border border-[#E4E4E7] rounded-lg overflow-hidden text-[11px] font-semibold shrink-0">
                <button
                  type="button"
                  onClick={() => setProvenanceMode('ocr')}
                  className={`px-2.5 py-1 whitespace-nowrap cursor-pointer ${
                    provenanceMode === 'ocr' ? 'bg-[#5B0617] text-white' : 'bg-white text-[#52525B]'
                  }`}
                >
                  Source OCR
                </button>
                <button
                  type="button"
                  onClick={() => setProvenanceMode('pdf')}
                  className={`px-2.5 py-1 whitespace-nowrap cursor-pointer ${
                    provenanceMode === 'pdf' ? 'bg-[#5B0617] text-white' : 'bg-white text-[#52525B]'
                  }`}
                >
                  PDF View
                </button>
              </div>
            </div>

            {selectedLesson.endPage > selectedLesson.startPage && (
              <div className="flex items-center gap-1.5 text-[11px]">
                <span className="text-[#52525B] font-semibold">Source Page:</span>
                {Array.from(
                  { length: selectedLesson.endPage - selectedLesson.startPage + 1 },
                  (_, idx) => selectedLesson.startPage + idx
                ).map((pg) => (
                  <button
                    key={pg}
                    type="button"
                    onClick={() => setPdfPageOffset(pg - selectedLesson.startPage)}
                    className={`px-2.5 py-1 rounded-md font-semibold tabular-nums cursor-pointer ${
                      activePdfPage === pg
                        ? 'bg-[#5B0617] text-white'
                        : 'bg-[#FAF8F5] border border-[#E4E4E7] text-[#18181B]'
                    }`}
                  >
                    p. {pg}
                  </button>
                ))}
              </div>
            )}

            <div className="flex-1 min-h-0">
              {provenanceMode === 'pdf' ? (
                <div className="border border-[#E4E4E7] rounded-xl overflow-hidden bg-zinc-100 h-[560px]">
                  <iframe
                    key={activePdfPage}
                    src={`${DEMO_PDF_PUBLIC_URL}#page=${activePdfPage}`}
                    title={`Triumphant Believer PDF Page ${activePdfPage}`}
                    className="w-full h-full border-0"
                  />
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] text-xs font-mono text-[#18181B] whitespace-pre-wrap leading-relaxed h-[560px] overflow-y-auto">
                  {selectedLesson.rawSourceOcr}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() =>
                onJumpToMemberView({
                  tab: 'lesson',
                  lessonId: selectedLesson.id,
                })
              }
              className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-[#5B0617] text-[#5B0617] hover:bg-[#5B0617]/5 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Inspect Lesson {selectedLesson.lessonNumber} in Member Reader</span>
            </button>
          </div>
        </div>
      )}

      {/* STAGE F: SERIES METADATA, BULK PUBLICATION & BANNER PLACEMENT */}
      {stageTab === 'series' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Series Schedule & Publication Controls */}
          <section className="lg:col-span-6 bg-white border border-[#E4E4E7] rounded-2xl p-5 space-y-4">
            <div className="border-b border-[#E4E4E7] pb-3">
              <h3 className="font-serif font-bold text-lg text-[#18181B]">
                Stage F — Series Metadata &amp; Publication
              </h3>
              <p className="text-xs text-[#52525B]">
                Controls active series banner metadata, session alignment, and member visibility.
              </p>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-[#18181B] mb-1">Series Title</label>
                <input
                  type="text"
                  disabled={!canMutate}
                  value={state.series.title}
                  onChange={(e) =>
                    onUpdateState((prev) => ({
                      ...prev,
                      series: { ...prev.series, title: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7] text-xs disabled:bg-zinc-50"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#18181B] mb-1">
                    Academic Session
                  </label>
                  <input
                    type="text"
                    disabled={!canMutate}
                    value={state.series.academicSession}
                    onChange={(e) =>
                      onUpdateState((prev) => ({
                        ...prev,
                        series: { ...prev.series, academicSession: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#E4E4E7] text-xs disabled:bg-zinc-50"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#18181B] mb-1">
                    Weekly Fellowship Slot
                  </label>
                  <div className="flex items-center gap-2 px-3 py-2 rounded-xl border border-[#E4E4E7] bg-[#FAF8F5] text-xs text-[#18181B]">
                    <Calendar className="w-3.5 h-3.5 text-[#5B0617]" />
                    <span>{state.series.meetingDay}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-[#E4E4E7] space-y-2.5">
              <p className="text-xs font-semibold text-[#18181B]">
                Bulk Publication Gating ({publishedLessonsCount}/11 lessons visible in Member View)
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={!canMutate}
                  onClick={() => handleBulkPublishStatus('published')}
                  data-testid="demo-publish-all-btn"
                  className="px-3.5 py-2 rounded-xl bg-[#5B0617] hover:bg-[#7A1F2B] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  Publish All 11 Studies + Intro
                </button>
                <button
                  type="button"
                  disabled={!canMutate}
                  onClick={() => handleBulkPublishStatus('draft')}
                  className="px-3.5 py-2 rounded-xl border border-[#E4E4E7] bg-white hover:bg-[#FAF8F5] text-xs font-semibold text-[#18181B] cursor-pointer disabled:opacity-50"
                >
                  Move All to Draft
                </button>
              </div>
            </div>
          </section>

          {/* Media Vault Banner Placement Simulation */}
          <section className="lg:col-span-6 bg-white border border-[#E4E4E7] rounded-2xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-2 border-b border-[#E4E4E7] pb-3">
              <div>
                <h3 className="font-serif font-bold text-lg text-[#18181B]">
                  Theme Banner Placement (public.bible-study.theme)
                </h3>
                <p className="text-xs text-[#52525B]">
                  Unlinking removes the active placement without deleting underlying assets.
                </p>
              </div>
              {state.series.linkedBannerId && (
                <button
                  type="button"
                  disabled={!canMutate}
                  onClick={() =>
                    onUpdateState((prev) => ({
                      ...prev,
                      series: {
                        ...prev.series,
                        linkedBannerId: null,
                        customBannerPreviewUrl: null,
                      },
                    }))
                  }
                  className="px-2.5 py-1.5 rounded-lg border border-[#E4E4E7] text-xs font-semibold text-rose-700 hover:bg-rose-50 inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  <Unlink className="w-3.5 h-3.5" />
                  <span>Unlink Placement</span>
                </button>
              )}
            </div>

            {/* Live Hero Preview */}
            <div
              className="relative overflow-hidden rounded-2xl p-5 text-white border border-black/10 min-h-[140px] flex flex-col justify-end"
              style={{
                background:
                  activeBannerPreset?.backgroundStyle ||
                  'linear-gradient(135deg, #3D000A 0%, #5B0617 100%)',
              }}
            >
              {(state.series.customBannerPreviewUrl || activeBannerPreset?.imageUrl) && (
                <>
                  <img
                    src={state.series.customBannerPreviewUrl || activeBannerPreset?.imageUrl}
                    alt={state.series.title}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-[#2D020A]/92 via-[#5B0617]/75 to-[#430410]/45"
                    aria-hidden="true"
                  />
                </>
              )}
              <div className="relative z-10 space-y-1.5">
                <p className="text-[10px] font-bold uppercase tracking-widest text-white/85">
                  {state.series.academicSession}
                </p>
                <h4 className="font-serif text-xl font-bold">{state.series.title}</h4>
                <p className="text-xs text-white/90">
                  {activeBannerPreset
                    ? activeBannerPreset.subtitle
                    : 'Default Editorial Fallback (No banner asset linked)'}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              {DEMO_BANNER_PRESETS.map((preset) => {
                const selected = state.series.linkedBannerId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    disabled={!canMutate}
                    onClick={() =>
                      onUpdateState((prev) => ({
                        ...prev,
                        series: { ...prev.series, linkedBannerId: preset.id },
                      }))
                    }
                    className={`w-full text-left p-3 rounded-xl border flex items-center justify-between gap-3 cursor-pointer disabled:opacity-60 ${
                      selected
                        ? 'border-[#5B0617] bg-[#5B0617]/5'
                        : 'border-[#E4E4E7] bg-white hover:bg-[#FAF8F5]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-10 h-10 rounded-lg shrink-0 border border-black/10 overflow-hidden relative flex items-center justify-center"
                        style={{ background: preset.backgroundStyle }}
                      >
                        {preset.imageUrl && (
                          <img
                            src={preset.imageUrl}
                            alt=""
                            className="w-full h-full object-cover"
                          />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#18181B] truncate">{preset.title}</p>
                        <p className="text-[11px] text-[#52525B] truncate">{preset.sourceLabel}</p>
                      </div>
                    </div>
                    {selected && <CheckCircle2 className="w-4 h-4 text-[#5B0617] shrink-0" />}
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};

export default DemoAdminWorkspace;
