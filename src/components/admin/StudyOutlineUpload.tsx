/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { Upload, FileText, AlertCircle, CheckCircle2, Loader2, RotateCcw } from 'lucide-react';
import {
  bibleStudyService,
  MAX_PDF_UPLOAD_BYTES,
  MAX_PDF_PAGES,
} from '../../services/bibleStudy/bibleStudy.service';
import { UploadOutlineResponse } from '../../types';

interface StudyOutlineUploadProps {
  onUploadSuccess: (result: UploadOutlineResponse) => void;
}

function mapUploadErrorMessage(err: any): string {
  const code = err?.code;
  switch (code) {
    case 'NO_SESSION':
    case 'INVALID_SESSION':
      return 'Your session has expired or is invalid. Please sign in again before uploading.';
    case 'OFFICE_REQUIRED':
      return 'Publicity Coordinator access is required to upload and process Bible study manuals.';
    case 'NO_FILE':
      return 'No PDF file was selected. Please choose a valid .pdf document.';
    case 'EMPTY_FILE':
      return 'The selected PDF file is empty (0 bytes). Please choose a valid non-empty PDF.';
    case 'MIME_EXTENSION_MISMATCH':
    case 'INVALID_FILE':
      return 'Invalid file format: Only valid PDF documents (.pdf with application/pdf MIME type) are accepted.';
    case 'INVALID_PDF':
      return 'The uploaded file is corrupted or cannot be read as a valid PDF.';
    case 'PDF_TEXT_NOT_FOUND':
      return 'No extractable text was found in this PDF. Scanned image-only PDFs require selectable text.';
    case 'PAGE_LIMIT_EXCEEDED':
      return `PDF exceeds the maximum supported ${MAX_PDF_PAGES}-page limit. Split the manual and try again.`;
    case 'PAYLOAD_TOO_LARGE':
      return 'PDF file exceeds the 10 MB maximum upload limit.';
    case 'MEDIA_UPLOAD_FAILED':
      return 'PDF extraction completed or attempted, but Cloudinary archive storage failed. Please retry upload.';
    case 'REQUEST_TIMEOUT':
      return 'PDF processing timed out. Please retry or upload a smaller section of the manual.';
    case 'INTERNAL_ERROR':
      return 'An internal server error occurred while processing the PDF. Please retry in a moment.';
    default:
      return err?.message || 'Failed to parse study outline PDF. Please verify the file and try again.';
  }
}

export const StudyOutlineUpload: React.FC<StudyOutlineUploadProps> = ({ onUploadSuccess }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [includeRawText, setIncludeRawText] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successInfo, setSuccessInfo] = useState<string | null>(null);
  const [lastSelectedFile, setLastSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFile = async (file: File) => {
    if (isUploading) return;

    setErrorMessage(null);
    setSuccessInfo(null);
    setLastSelectedFile(file);

    // Client-side validation matching backend rules strictly
    if (file.size === 0) {
      setErrorMessage('The selected PDF file is empty (0 bytes). Please choose a valid non-empty PDF.');
      return;
    }

    if (file.size > MAX_PDF_UPLOAD_BYTES) {
      setErrorMessage('PDF file exceeds the 10 MB maximum upload limit.');
      return;
    }

    const hasPdfExtension = file.name.toLowerCase().endsWith('.pdf');
    const hasPdfMime = file.type === 'application/pdf';
    if (!hasPdfExtension || !hasPdfMime) {
      setErrorMessage('Invalid file format: Please upload a valid PDF document (.pdf, application/pdf).');
      return;
    }

    setIsUploading(true);

    try {
      const response = await bibleStudyService.uploadOutline(file, { includeRawText });
      const titleLabel = response.document?.title || response.document?.originalFilename || file.name;
      setSuccessInfo(
        `Processed "${titleLabel}": ${response.studiesFound} ${
          response.studiesFound === 1 ? 'study' : 'studies'
        } detected across ${response.pagesProcessed} pages.`
      );
      onUploadSuccess(response);
    } catch (err: any) {
      console.error('PDF outline upload failed:', err);
      setErrorMessage(mapUploadErrorMessage(err));
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (isUploading) return;
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (isUploading) return;
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-[#E4E4E7] p-5 sm:p-6 shadow-sm space-y-4" id="bs-upload-outline-container">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E4E4E7] pb-3">
        <div>
          <h2 className="font-serif font-bold text-base text-[#18181B] flex items-center gap-2">
            <Upload className="w-4 h-4 text-[#5B0617]" />
            <span>Upload Multi-Study Curriculum PDF</span>
          </h2>
          <p className="text-xs text-[#52525B]">
            Upload a Bible study manual PDF (max 10 MB, up to {MAX_PDF_PAGES} pages). Processing creates a persistent import preview before any series or lesson is saved.
          </p>
        </div>

        {/* Options */}
        <label className="inline-flex items-center gap-2 cursor-pointer text-xs text-[#52525B] select-none shrink-0">
          <input
            type="checkbox"
            checked={includeRawText}
            disabled={isUploading}
            onChange={(e) => setIncludeRawText(e.target.checked)}
            className="rounded border-[#E4E4E7] text-[#5B0617] focus:ring-[#5B0617] h-3.5 w-3.5"
            id="bs-include-raw-text-checkbox"
          />
          <span className="font-medium">Include raw text in review</span>
        </label>
      </div>

      {/* Drag & Drop Area */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!isUploading) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => {
          if (!isUploading) fileInputRef.current?.click();
        }}
        aria-disabled={isUploading}
        className={`border-2 border-dashed rounded-xl p-6 sm:p-8 text-center transition-all flex flex-col items-center justify-center gap-3 ${
          isUploading
            ? 'border-[#5B0617]/30 bg-[#FAF8F5] cursor-wait opacity-80'
            : isDragging
            ? 'border-[#5B0617] bg-[#5B0617]/5 cursor-pointer'
            : 'border-[#E4E4E7] hover:border-[#5B0617]/40 hover:bg-[#FAF8F5] cursor-pointer'
        }`}
        id="bs-dropzone"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,application/pdf"
          disabled={isUploading}
          onChange={handleFileChange}
          className="hidden"
          id="bs-file-input"
        />

        <div className="w-12 h-12 rounded-full bg-[#5B0617]/10 text-[#5B0617] flex items-center justify-center">
          {isUploading ? (
            <Loader2 className="w-6 h-6 animate-spin" />
          ) : (
            <FileText className="w-6 h-6" />
          )}
        </div>

        <div>
          <p className="text-sm font-bold text-[#18181B]">
            {isUploading
              ? `Processing "${lastSelectedFile?.name || 'PDF manual'}"...`
              : 'Click to select PDF or drag & drop outline file'}
          </p>
          <p className="text-xs text-[#71717A] mt-1">
            {isUploading
              ? 'Extracting document sections, studies, and archiving PDF (this may take up to a minute)...'
              : 'PDF only (.pdf / application/pdf) • Maximum 10 MB • No lessons published until reviewed'}
          </p>
        </div>

        {isUploading && (
          <div className="w-full max-w-xs h-1.5 bg-[#E4E4E7] rounded-full overflow-hidden mt-1">
            <div className="h-full bg-[#5B0617] w-2/3 animate-pulse rounded-full" />
          </div>
        )}
      </div>

      {/* Alerts */}
      {errorMessage && (
        <div
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs animate-in fade-in"
          id="bs-upload-error-alert"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">Upload Error: </span>
              <span>{errorMessage}</span>
            </div>
          </div>

          {lastSelectedFile && !isUploading && (
            <button
              type="button"
              onClick={() => processFile(lastSelectedFile)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-rose-300 text-rose-800 font-bold text-xs hover:bg-rose-100 shrink-0 cursor-pointer"
              id="bs-upload-retry-btn"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          )}
        </div>
      )}

      {successInfo && (
        <div
          className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium animate-in fade-in"
          id="bs-upload-success-alert"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successInfo}</span>
        </div>
      )}
    </div>
  );
};
