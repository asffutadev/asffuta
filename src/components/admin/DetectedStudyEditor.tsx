/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  BookOpen,
  AlertTriangle,
  FileText,
  Send,
  Plus,
  Trash2,
  CheckCircle2,
  Bookmark,
} from 'lucide-react';
import {
  DetectedStudyItem,
  ExtractedStudy,
  ExtractedStudyFields,
  DetectedScriptureReference,
  NestedListItem,
  ScriptureReference,
} from '../../types';
import { isNavigableScriptureReference } from '../../services/bibleStudy/bibleStudy.service';
import { NestedStudyGuideEditor } from './NestedStudyGuideEditor';

type EditableStudyInput = DetectedStudyItem | ExtractedStudy;

interface DetectedStudyEditorProps {
  study: EditableStudyInput;
  index: number;
  total: number;
  onChange?: (updated: ExtractedStudyFields) => void;
  onSubmitStudy?: (updated: ExtractedStudyFields) => Promise<void>;
  onOpenPassage: (ref: DetectedScriptureReference | ScriptureReference) => void;
  isSubmitted?: boolean;
  readOnly?: boolean;
}

function toInitialFields(study: EditableStudyInput, index: number): ExtractedStudyFields {
  const ext = (study.extracted || {}) as ExtractedStudyFields;
  const textRef = ext.textRef ?? ext.keyScripture ?? '';
  const memoryVerseRef = ext.memoryVerseRef ?? ext.memoryVerse?.reference ?? '';
  const memoryVerseText = ext.memoryVerseText ?? ext.memoryVerse?.text ?? '';
  const aimsArray = Array.isArray(ext.aims)
    ? ext.aims.filter(Boolean)
    : ext.aim
    ? [ext.aim]
    : [];
  const nestedGuide: NestedListItem[] = Array.isArray(ext.nestedStudyGuide)
    ? ext.nestedStudyGuide
    : [];

  return {
    ...ext,
    theme: ext.theme || '',
    subTheme: ext.subTheme || '',
    studyHeading: ext.studyHeading ?? '',
    title: ext.title || ext.topic || '',
    topic: ext.topic || ext.title || '',
    lessonNumber: ext.lessonNumber ?? study.lessonNumberGuess ?? index + 1,
    date: ext.date || '',
    textRef,
    keyScripture: textRef,
    textScriptures: Array.isArray(ext.textScriptures) ? ext.textScriptures : textRef ? [textRef] : [],
    textContent: ext.textContent ?? '',
    memoryVerseRef,
    memoryVerseText,
    memoryVerse: { reference: memoryVerseRef, text: memoryVerseText },
    aim: ext.aim || aimsArray[0] || '',
    aims: aimsArray,
    introduction: ext.introduction || '',
    nestedStudyGuide: nestedGuide,
    discussionQuestions: Array.isArray(ext.discussionQuestions) ? ext.discussionQuestions : [],
    foodForThought: ext.foodForThought ?? '',
    conclusion: ext.conclusion || '',
    prayerPoints: Array.isArray(ext.prayerPoints) ? ext.prayerPoints : [],
    scriptureReferences: Array.isArray(ext.scriptureReferences) ? ext.scriptureReferences : [],
  };
}

export const DetectedStudyEditor: React.FC<DetectedStudyEditorProps> = ({
  study,
  index,
  total,
  onChange,
  onSubmitStudy,
  onOpenPassage,
  isSubmitted = false,
  readOnly = false,
}) => {
  const [fields, setFields] = useState<ExtractedStudyFields>(() => toInitialFields(study, index));
  const [showRawText, setShowRawText] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(isSubmitted);
  const [newAim, setNewAim] = useState('');
  const [newQuestion, setNewQuestion] = useState('');
  const [newPrayer, setNewPrayer] = useState('');

  // Re-sync when switching import records or resuming saved reviewedPayload
  useEffect(() => {
    setFields(toInitialFields(study, index));
  }, [study, index]);

  useEffect(() => {
    setSubmittedSuccess(isSubmitted);
  }, [isSubmitted]);

  const commitFields = (updater: (prev: ExtractedStudyFields) => ExtractedStudyFields) => {
    setFields((prev) => {
      const next = updater(prev);
      if (onChange) {
        onChange(next);
      }
      return next;
    });
  };

  const handleFieldChange = (key: keyof ExtractedStudyFields, value: any) => {
    commitFields((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleAddAim = () => {
    if (!newAim.trim()) return;
    const trimmed = newAim.trim();
    commitFields((prev) => {
      const updatedAims = [...(prev.aims || []), trimmed];
      return {
        ...prev,
        aims: updatedAims,
        aim: prev.aim?.trim() ? prev.aim : updatedAims[0] || '',
      };
    });
    setNewAim('');
  };

  const handleRemoveAim = (aIdx: number) => {
    commitFields((prev) => {
      const updatedAims = (prev.aims || []).filter((_, idx) => idx !== aIdx);
      return {
        ...prev,
        aims: updatedAims,
        aim: updatedAims[0] || '',
      };
    });
  };

  const handleAddQuestion = () => {
    if (!newQuestion.trim()) return;
    commitFields((prev) => ({
      ...prev,
      discussionQuestions: [...(prev.discussionQuestions || []), newQuestion.trim()],
    }));
    setNewQuestion('');
  };

  const handleRemoveQuestion = (qIndex: number) => {
    commitFields((prev) => ({
      ...prev,
      discussionQuestions: (prev.discussionQuestions || []).filter((_, idx) => idx !== qIndex),
    }));
  };

  const handleAddPrayer = () => {
    if (!newPrayer.trim()) return;
    commitFields((prev) => ({
      ...prev,
      prayerPoints: [...(prev.prayerPoints || []), newPrayer.trim()],
    }));
    setNewPrayer('');
  };

  const handleRemovePrayer = (pIndex: number) => {
    commitFields((prev) => ({
      ...prev,
      prayerPoints: (prev.prayerPoints || []).filter((_, idx) => idx !== pIndex),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSubmitStudy) return;
    setIsSubmitting(true);
    try {
      await onSubmitStudy(fields);
      setSubmittedSuccess(true);
    } catch (err) {
      console.error('Failed to submit study:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Combine extracted.scriptureReferences or legacy top-level scriptureReferences
  const refs: Array<DetectedScriptureReference | ScriptureReference> =
    (Array.isArray(study.extracted?.scriptureReferences) &&
    study.extracted.scriptureReferences.length > 0
      ? study.extracted.scriptureReferences
      : 'scriptureReferences' in study && Array.isArray(study.scriptureReferences)
      ? study.scriptureReferences
      : []) || [];

  const unnavigableCount = refs.filter((r) => !isNavigableScriptureReference(r)).length;
  const pageLabel =
    study.startPage !== undefined
      ? study.endPage && study.endPage !== study.startPage
        ? `Pages ${study.startPage}–${study.endPage}`
        : `Page ${study.startPage}`
      : null;

  return (
    <div
      className={`bg-white rounded-2xl border transition-all ${
        submittedSuccess ? 'border-emerald-300 bg-emerald-50/10' : 'border-[#E4E4E7] shadow-sm'
      } p-5 sm:p-6 space-y-6`}
      id={`detected-study-card-${index}`}
    >
      {/* Top Header & Provenance */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E4E4E7] pb-4">
        <div className="flex items-start sm:items-center gap-3">
          <span className="px-2.5 py-1 rounded-md text-xs font-extrabold bg-[#5B0617] text-white shrink-0">
            Study {index + 1} of {total}
          </span>
          <div>
            <h3 className="font-serif font-bold text-lg text-[#18181B]">
              {fields.studyHeading ? `${fields.studyHeading}: ` : ''}
              {fields.title || fields.topic || `Detected Lesson ${fields.lessonNumber ?? index + 1}`}
            </h3>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#52525B] mt-0.5">
              <span>Lesson {fields.lessonNumber ?? index + 1}</span>
              {pageLabel && (
                <>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FAF8F5] border border-[#E4E4E7] font-semibold text-[#5B0617]">
                    <Bookmark className="w-3 h-3" />
                    {pageLabel}
                  </span>
                </>
              )}
              {fields.date && (
                <>
                  <span>•</span>
                  <span>{fields.date}</span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {submittedSuccess ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Saved to Series</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
              <span>Pending Review</span>
            </span>
          )}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 text-xs">
        {/* Core Themes */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-[#FAF8F5] p-4 rounded-xl border border-[#E4E4E7]">
          <div>
            <label className="block font-bold text-[#18181B] mb-1" htmlFor={`theme-input-${index}`}>
              Theme *
            </label>
            <input
              id={`theme-input-${index}`}
              type="text"
              required
              disabled={readOnly}
              value={fields.theme || ''}
              onChange={(e) => handleFieldChange('theme', e.target.value)}
              placeholder="Lesson or manual theme"
              className="w-full px-3 py-2 rounded-lg border border-[#E4E4E7] bg-white text-xs font-medium focus:outline-none focus:border-[#5B0617] disabled:bg-zinc-50"
            />
          </div>

          <div>
            <label className="block font-bold text-[#18181B] mb-1" htmlFor={`subtheme-input-${index}`}>
              Sub-Theme
            </label>
            <input
              id={`subtheme-input-${index}`}
              type="text"
              disabled={readOnly}
              value={fields.subTheme || ''}
              onChange={(e) => handleFieldChange('subTheme', e.target.value)}
              placeholder="Optional sub-theme"
              className="w-full px-3 py-2 rounded-lg border border-[#E4E4E7] bg-white text-xs font-medium focus:outline-none focus:border-[#5B0617] disabled:bg-zinc-50"
            />
          </div>
        </div>

        {/* Study Heading, Title/Topic, Lesson Number */}
        <div className="grid grid-cols-1 sm:grid-cols-6 gap-4">
          <div className="sm:col-span-2">
            <label className="block font-bold text-[#18181B] mb-1" htmlFor={`heading-input-${index}`}>
              Study Heading
            </label>
            <input
              id={`heading-input-${index}`}
              type="text"
              disabled={readOnly}
              value={fields.studyHeading || ''}
              onChange={(e) => handleFieldChange('studyHeading', e.target.value)}
              placeholder="e.g. Study 1"
              className="w-full px-3 py-2 rounded-lg border border-[#E4E4E7] focus:outline-none focus:border-[#5B0617] text-xs font-medium disabled:bg-zinc-50"
            />
          </div>

          <div className="sm:col-span-3">
            <label className="block font-bold text-[#18181B] mb-1" htmlFor={`title-input-${index}`}>
              Lesson Topic / Title *
            </label>
            <input
              id={`title-input-${index}`}
              type="text"
              required
              disabled={readOnly}
              value={fields.title || ''}
              onChange={(e) => {
                const val = e.target.value;
                commitFields((prev) => ({ ...prev, title: val, topic: val }));
              }}
              placeholder="Lesson topic"
              className="w-full px-3 py-2 rounded-lg border border-[#E4E4E7] focus:outline-none focus:border-[#5B0617] text-xs font-medium disabled:bg-zinc-50"
            />
          </div>

          <div className="sm:col-span-1">
            <label className="block font-bold text-[#18181B] mb-1" htmlFor={`lesson-num-input-${index}`}>
              Lesson #
            </label>
            <input
              id={`lesson-num-input-${index}`}
              type="number"
              min={1}
              disabled={readOnly}
              value={fields.lessonNumber ?? ''}
              onChange={(e) => handleFieldChange('lessonNumber', Number(e.target.value) || 1)}
              className="w-full px-3 py-2 rounded-lg border border-[#E4E4E7] focus:outline-none focus:border-[#5B0617] text-xs font-medium disabled:bg-zinc-50"
            />
          </div>
        </div>

        {/* Text Ref, Text Content & Memory Verse */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block font-bold text-[#18181B] mb-1" htmlFor={`text-ref-input-${index}`}>
              Text Reference (textRef) *
            </label>
            <input
              id={`text-ref-input-${index}`}
              type="text"
              required
              disabled={readOnly}
              value={fields.textRef || ''}
              onChange={(e) => {
                const val = e.target.value;
                commitFields((prev) => ({
                  ...prev,
                  textRef: val,
                  keyScripture: val,
                }));
              }}
              placeholder="Primary scripture passage reference"
              className="w-full px-3 py-2 rounded-lg border border-[#E4E4E7] focus:outline-none focus:border-[#5B0617] text-xs font-medium disabled:bg-zinc-50"
            />
          </div>

          <div>
            <label className="block font-bold text-[#18181B] mb-1" htmlFor={`mv-ref-input-${index}`}>
              Memory Verse Reference
            </label>
            <input
              id={`mv-ref-input-${index}`}
              type="text"
              disabled={readOnly}
              value={fields.memoryVerseRef || ''}
              onChange={(e) => {
                const val = e.target.value;
                commitFields((prev) => ({
                  ...prev,
                  memoryVerseRef: val,
                  memoryVerse: { ...(prev.memoryVerse || {}), reference: val },
                }));
              }}
              placeholder="e.g. Psalm 119:105"
              className="w-full px-3 py-2 rounded-lg border border-[#E4E4E7] focus:outline-none focus:border-[#5B0617] text-xs font-medium disabled:bg-zinc-50"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block font-bold text-[#18181B] mb-1" htmlFor={`mv-text-input-${index}`}>
              Memory Verse Text
            </label>
            <textarea
              id={`mv-text-input-${index}`}
              rows={2}
              disabled={readOnly}
              value={fields.memoryVerseText || ''}
              onChange={(e) => {
                const val = e.target.value;
                commitFields((prev) => ({
                  ...prev,
                  memoryVerseText: val,
                  memoryVerse: { ...(prev.memoryVerse || {}), text: val },
                }));
              }}
              placeholder="Enter verbatim text of memory verse..."
              className="w-full px-3 py-2 rounded-lg border border-[#E4E4E7] focus:outline-none focus:border-[#5B0617] text-xs disabled:bg-zinc-50"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block font-bold text-[#18181B] mb-1" htmlFor={`text-content-input-${index}`}>
              Extracted Scripture Text Content (Optional)
            </label>
            <textarea
              id={`text-content-input-${index}`}
              rows={2}
              disabled={readOnly}
              value={fields.textContent || ''}
              onChange={(e) => handleFieldChange('textContent', e.target.value)}
              placeholder="Printed scripture passage text from manual (if provided)..."
              className="w-full px-3 py-2 rounded-lg border border-[#E4E4E7] focus:outline-none focus:border-[#5B0617] text-xs disabled:bg-zinc-50"
            />
          </div>
        </div>

        {/* Aims (primary + aims[]) & Introduction */}
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="block font-bold text-[#18181B]" htmlFor={`aim-input-${index}`}>
              Primary Aim *
            </label>
            <textarea
              id={`aim-input-${index}`}
              rows={2}
              disabled={readOnly}
              value={fields.aim || ''}
              onChange={(e) => {
                const val = e.target.value;
                commitFields((prev) => {
                  const rest = (prev.aims || []).slice(1);
                  return {
                    ...prev,
                    aim: val,
                    aims: val.trim() ? [val, ...rest] : rest,
                  };
                });
              }}
              placeholder="What should members learn or apply from this study?"
              className="w-full px-3 py-2 rounded-lg border border-[#E4E4E7] focus:outline-none focus:border-[#5B0617] text-xs disabled:bg-zinc-50"
            />

            {/* Multi-aim bullets */}
            <div className="space-y-1.5 pt-1">
              <span className="block text-[11px] font-bold text-[#52525B]">
                All Lesson Aims ({(fields.aims || []).length})
              </span>
              {(fields.aims || []).map((aimItem, aIdx) => (
                <div key={aIdx} className="flex items-center gap-2">
                  <span className="text-[11px] font-bold text-[#5B0617] w-5 shrink-0">{aIdx + 1}.</span>
                  <input
                    type="text"
                    disabled={readOnly}
                    value={aimItem}
                    onChange={(e) => {
                      const updated = [...(fields.aims || [])];
                      updated[aIdx] = e.target.value;
                      commitFields((prev) => ({
                        ...prev,
                        aims: updated,
                        aim: aIdx === 0 ? e.target.value : prev.aim,
                      }));
                    }}
                    className="flex-1 px-3 py-1.5 rounded-lg border border-[#E4E4E7] text-xs disabled:bg-zinc-50"
                  />
                  {!readOnly && (
                    <button
                      type="button"
                      onClick={() => handleRemoveAim(aIdx)}
                      className="p-1 text-zinc-400 hover:text-rose-600 cursor-pointer"
                      title="Remove aim"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
              {!readOnly && (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Add additional aim bullet..."
                    value={newAim}
                    onChange={(e) => setNewAim(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddAim();
                      }
                    }}
                    className="flex-1 px-3 py-1.5 rounded-lg border border-dashed border-[#E4E4E7] text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleAddAim}
                    className="px-3 py-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-[#18181B] font-bold text-xs flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Aim</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          <div>
            <label className="block font-bold text-[#18181B] mb-1" htmlFor={`intro-input-${index}`}>
              Introduction *
            </label>
            <textarea
              id={`intro-input-${index}`}
              rows={3}
              disabled={readOnly}
              value={fields.introduction || ''}
              onChange={(e) => handleFieldChange('introduction', e.target.value)}
              placeholder="Introductory exposition setting context for study..."
              className="w-full px-3 py-2 rounded-lg border border-[#E4E4E7] focus:outline-none focus:border-[#5B0617] text-xs disabled:bg-zinc-50"
            />
          </div>
        </div>

        {/* Recursive Nested Study Guide */}
        <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] space-y-3">
          <div className="flex items-center justify-between">
            <label className="block font-bold text-[#18181B]">
              Nested Study Guide Outline (Hierarchical)
            </label>
            <span className="text-[11px] text-[#71717A]">
              Preserves nested sub-points &amp; markers
            </span>
          </div>
          <NestedStudyGuideEditor
            items={fields.nestedStudyGuide || []}
            onChange={(updated) => handleFieldChange('nestedStudyGuide', updated)}
            idPrefix={`study-${index}-guide`}
          />
        </div>

        {/* Discussion Questions */}
        <div className="space-y-2">
          <label className="block font-bold text-[#18181B]">Discussion Questions</label>
          <div className="space-y-2">
            {(fields.discussionQuestions || []).map((q, qIdx) => (
              <div key={qIdx} className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-[#5B0617]/10 text-[#5B0617] font-bold text-[10px] flex items-center justify-center shrink-0">
                  {qIdx + 1}
                </span>
                <input
                  type="text"
                  disabled={readOnly}
                  value={q}
                  onChange={(e) => {
                    const updated = [...(fields.discussionQuestions || [])];
                    updated[qIdx] = e.target.value;
                    handleFieldChange('discussionQuestions', updated);
                  }}
                  className="flex-1 px-3 py-1.5 rounded-lg border border-[#E4E4E7] text-xs disabled:bg-zinc-50"
                />
                {!readOnly && (
                  <button
                    type="button"
                    onClick={() => handleRemoveQuestion(qIdx)}
                    className="p-1.5 text-zinc-400 hover:text-rose-600 transition-colors cursor-pointer"
                    title="Remove question"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}

            {!readOnly && (
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="text"
                  placeholder="Add another discussion question..."
                  value={newQuestion}
                  onChange={(e) => setNewQuestion(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddQuestion();
                    }
                  }}
                  className="flex-1 px-3 py-1.5 rounded-lg border border-dashed border-[#E4E4E7] text-xs"
                />
                <button
                  type="button"
                  onClick={handleAddQuestion}
                  className="px-3 py-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-[#18181B] font-bold text-xs flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Food For Thought, Conclusion & Prayer Points */}
        <div>
          <label className="block font-bold text-[#18181B] mb-1" htmlFor={`fft-input-${index}`}>
            Food for Thought (Optional)
          </label>
          <textarea
            id={`fft-input-${index}`}
            rows={2}
            disabled={readOnly}
            value={fields.foodForThought || ''}
            onChange={(e) => handleFieldChange('foodForThought', e.target.value)}
            placeholder="Reflection prompt or closing challenge (optional)..."
            className="w-full px-3 py-2 rounded-lg border border-[#E4E4E7] focus:outline-none focus:border-[#5B0617] text-xs disabled:bg-zinc-50"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block font-bold text-[#18181B] mb-1" htmlFor={`conclusion-input-${index}`}>
              Conclusion *
            </label>
            <textarea
              id={`conclusion-input-${index}`}
              rows={3}
              disabled={readOnly}
              value={fields.conclusion || ''}
              onChange={(e) => handleFieldChange('conclusion', e.target.value)}
              placeholder="Closing remarks and summary takeaway..."
              className="w-full px-3 py-2 rounded-lg border border-[#E4E4E7] focus:outline-none focus:border-[#5B0617] text-xs disabled:bg-zinc-50"
            />
          </div>

          <div className="space-y-2">
            <label className="block font-bold text-[#18181B] mb-1">Prayer Points</label>
            {(fields.prayerPoints || []).map((pt, pIdx) => (
              <div key={pIdx} className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#5B0617] shrink-0" />
                <input
                  type="text"
                  disabled={readOnly}
                  value={pt}
                  onChange={(e) => {
                    const updated = [...(fields.prayerPoints || [])];
                    updated[pIdx] = e.target.value;
                    handleFieldChange('prayerPoints', updated);
                  }}
                  className="flex-1 px-3 py-1 rounded-lg border border-[#E4E4E7] text-xs disabled:bg-zinc-50"
                />
                {!readOnly && (
                  <button
                    type="button"
                    onClick={() => handleRemovePrayer(pIdx)}
                    className="p-1 text-zinc-400 hover:text-rose-600 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            ))}
            {!readOnly && (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Add prayer focus..."
                  value={newPrayer}
                  onChange={(e) => setNewPrayer(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddPrayer();
                    }
                  }}
                  className="flex-1 px-3 py-1 rounded-lg border border-dashed border-[#E4E4E7] text-xs"
                />
                <button
                  type="button"
                  onClick={handleAddPrayer}
                  className="px-2.5 py-1 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-[#18181B] font-bold text-xs cursor-pointer"
                >
                  Add
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Confidence-Gated Scripture References Inspection */}
        <div className="p-4 rounded-xl bg-zinc-50 border border-[#E4E4E7] space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#5B0617]" />
              <h4 className="font-bold text-[#18181B] text-xs">
                Detected Scripture References ({refs.length})
              </h4>
            </div>
            {unnavigableCount > 0 && (
              <span className="flex items-center gap-1 text-[11px] font-bold text-rose-700 bg-rose-100 px-2 py-0.5 rounded">
                <AlertTriangle className="w-3 h-3 text-rose-600" />
                <span>{unnavigableCount} Non-Navigable / Unresolved</span>
              </span>
            )}
          </div>

          <p className="text-[11px] text-[#71717A]">
            Only references recognized with high or medium confidence open the inline Bible passage reader. Low-confidence and unrecognised references remain non-clickable for coordinator verification.
          </p>

          {refs.length === 0 ? (
            <p className="text-[11px] text-[#71717A] italic">No scripture references extracted.</p>
          ) : (
            <div className="flex flex-wrap gap-2 pt-1">
              {refs.map((refItem, rIdx) => {
                const navigable = isNavigableScriptureReference(refItem);
                const status = refItem.confidenceStatus || (refItem.recognized ? 'high' : 'unrecognised');
                const translationBadge =
                  ('translationLabel' in refItem && refItem.translationLabel) ||
                  ('translationId' in refItem && refItem.translationId) ||
                  null;

                if (!navigable) {
                  const isLow = status === 'low' && refItem.recognized === true;
                  return (
                    <span
                      key={rIdx}
                      data-testid={`scripture-chip-blocked-${rIdx}`}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold shadow-2xs select-none ${
                        isLow
                          ? 'bg-amber-50 border-amber-300 text-amber-900'
                          : 'bg-rose-50 border-rose-300 text-rose-800'
                      }`}
                      title={
                        isLow
                          ? 'Low-confidence match: verify manually before trusting automated lookup.'
                          : 'Unrecognized reference: backend could not resolve book or chapter.'
                      }
                    >
                      <AlertTriangle
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isLow ? 'text-amber-600' : 'text-rose-600'
                        }`}
                      />
                      <span>{refItem.raw}</span>
                      <span
                        className={`text-[9px] font-bold px-1 rounded uppercase tracking-wider ${
                          isLow
                            ? 'bg-amber-200/80 text-amber-950'
                            : 'bg-rose-200/80 text-rose-900'
                        }`}
                      >
                        {isLow ? 'Low confidence' : 'Unrecognized'}
                      </span>
                    </span>
                  );
                }

                return (
                  <button
                    key={rIdx}
                    type="button"
                    data-testid={`scripture-chip-navigable-${rIdx}`}
                    onClick={() => onOpenPassage(refItem)}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-[#5B0617]/30 text-[#5B0617] hover:bg-[#5B0617] hover:text-white transition-all text-xs font-bold shadow-2xs cursor-pointer group active:scale-95"
                    title={`Preview ${refItem.raw} in inline Bible popup (${status} confidence)`}
                  >
                    <BookOpen className="w-3.5 h-3.5 shrink-0 group-hover:scale-110 transition-transform" />
                    <span>{refItem.raw}</span>
                    {translationBadge && (
                      <span className="text-[9px] font-medium opacity-80 uppercase">
                        [{translationBadge}]
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Collapsible Raw Block Text */}
        {study.rawBlockText && (
          <div className="border border-[#E4E4E7] rounded-xl overflow-hidden">
            <button
              type="button"
              onClick={() => setShowRawText(!showRawText)}
              className="w-full flex items-center justify-between px-4 py-2.5 bg-zinc-50 hover:bg-zinc-100 transition-colors text-xs font-bold text-[#18181B] cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#52525B]" />
                <span>
                  Extracted Raw Block Text{pageLabel ? ` (${pageLabel})` : ''}
                </span>
              </div>
              {showRawText ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>

            {showRawText && (
              <div className="p-4 bg-white border-t border-[#E4E4E7] text-[11px] font-mono text-zinc-700 whitespace-pre-wrap max-h-60 overflow-y-auto leading-relaxed">
                {study.rawBlockText}
              </div>
            )}
          </div>
        )}

        {/* Optional Single-Lesson Submit Button */}
        {onSubmitStudy && !readOnly && (
          <div className="flex items-center justify-between pt-3 border-t border-[#E4E4E7]">
            <span className="text-[11px] text-[#71717A]">
              Save edits to import draft above, or submit this lesson directly as a standalone lesson.
            </span>

            <button
              type="submit"
              disabled={isSubmitting}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs transition-all shadow-sm cursor-pointer ${
                submittedSuccess
                  ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                  : 'bg-[#5B0617] hover:bg-[#7A1F2B] text-white active:scale-95'
              }`}
              id={`submit-study-btn-${index}`}
            >
              {isSubmitting ? (
                <span>Saving...</span>
              ) : submittedSuccess ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Saved Lesson</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Save Standalone Lesson {index + 1}</span>
                </>
              )}
            </button>
          </div>
        )}
      </form>
    </div>
  );
};
