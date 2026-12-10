/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, RefreshCw } from 'lucide-react';
import {
  holyEucharistService,
  useHolyEucharistStatus,
  usePublishedHolyEucharist,
} from '../services/holyEucharist/holyEucharist.service';
import {
  HolyEucharistReaderView,
  LiturgicalCrossMark,
} from '../components/holyEucharist/HolyEucharistReaderView';
import { ROUTES } from '../config/routes.config';

export default function HolyEucharistReader() {
  const navigate = useNavigate();
  const statusSnapshot = useHolyEucharistStatus();
  const shouldFetchContent = statusSnapshot.hasChecked && statusSnapshot.isAvailable;
  const {
    data,
    isLoading,
    isUnavailable,
    errorCode,
    errorMessage,
    reload,
  } = usePublishedHolyEucharist(shouldFetchContent);

  const isCheckingInitial = !statusSnapshot.hasChecked || statusSnapshot.isLoading;
  if (isCheckingInitial || (shouldFetchContent && isLoading && !data)) {
    return (
      <div
        className="min-h-screen bg-[#FDFBF9] text-[#18181B] flex flex-col items-center justify-center px-6 py-12"
        id="holy-eucharist-loading"
      >
        <div className="max-w-sm w-full text-center space-y-4">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full border border-[#B99A68]/50 bg-[#FAF6F0] text-[#5B0617]">
            <Loader2 className="w-5 h-5 animate-spin" />
          </div>
          <h1 className="font-serif text-xl font-semibold text-[#5B0617]">
            Preparing Holy Eucharist
          </h1>
          <p className="text-xs text-[#52525B] leading-relaxed">
            Checking service availability and loading the approved liturgy...
          </p>
        </div>
      </div>
    );
  }

  const isSessionError =
    errorCode === 'NO_SESSION' ||
    errorCode === 'INVALID_SESSION' ||
    errorCode === 'UNAUTHENTICATED' ||
    statusSnapshot.errorCode === 'NO_SESSION' ||
    statusSnapshot.errorCode === 'INVALID_SESSION';

  if (isSessionError) {
    return (
      <div
        className="min-h-screen bg-[#FDFBF9] text-[#18181B] flex flex-col items-center justify-center px-6 py-12"
        id="holy-eucharist-session-expired"
      >
        <div className="max-w-md w-full rounded-2xl border border-[#E6E0DA] bg-white p-7 text-center space-y-4 shadow-xs">
          <div className="inline-flex items-center justify-center w-11 h-11 rounded-full border border-[#B99A68]/50 bg-[#FAF6F0] text-[#5B0617]">
            <LiturgicalCrossMark className="w-5 h-5" />
          </div>
          <h1 className="font-serif text-xl font-semibold text-[#5B0617]">
            Session Verification Required
          </h1>
          <p className="text-xs sm:text-sm text-[#52525B] leading-relaxed">
            Please sign in again to access the fellowship Holy Eucharist reader.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => navigate('/sign-in')}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#5B0617] hover:bg-[#7A1F2B] text-white text-xs font-semibold cursor-pointer"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => navigate(ROUTES.HOME)}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-[#E4E4E7] text-xs font-semibold text-[#18181B] hover:bg-[#FAF8F5] cursor-pointer"
            >
              Return to Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  const showUnavailable =
    !data && (!statusSnapshot.isAvailable || isUnavailable || errorCode === 'HOLY_EUCHARIST_UNAVAILABLE');

  if (showUnavailable) {
    const isExpired = statusSnapshot.status === 'Expired';
    return (
      <div
        className="min-h-screen bg-[#FDFBF9] text-[#18181B] flex flex-col items-center justify-center px-6 py-12"
        id="holy-eucharist-unavailable"
        data-testid="holy-eucharist-unavailable"
      >
        <div className="max-w-md w-full rounded-2xl border border-[#E6E0DA] bg-white p-7 text-center space-y-4 shadow-xs">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full border border-[#B99A68]/50 bg-[#FAF6F0] text-[#5B0617]">
            <LiturgicalCrossMark className="w-5 h-5" />
          </div>
          <p className="font-sans text-[10px] font-bold uppercase tracking-[0.18em] text-[#7A1F2B]">
            ASF FUTA Fellowship Liturgy
          </p>
          <h1 className="font-serif text-xl sm:text-2xl font-semibold text-[#5B0617]">
            Holy Eucharist Currently Unavailable
          </h1>
          <p className="text-xs sm:text-sm text-[#52525B] leading-relaxed">
            {isExpired
              ? 'The 48-hour Holy Eucharist reading window has ended. The liturgy will reappear automatically when enabled for the next fellowship Communion service.'
              : 'The Holy Eucharist reader is currently closed for members. It becomes accessible when enabled by the Publicity Coordinator for fellowship Communion services.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => navigate(ROUTES.HOME)}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#5B0617] hover:bg-[#7A1F2B] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Home</span>
            </button>
            <button
              type="button"
              onClick={() => void holyEucharistService.syncAvailabilityFromBackend(true)}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-[#E4E4E7] text-xs font-semibold text-[#18181B] hover:bg-[#FAF8F5] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Check Availability</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div
        className="min-h-screen bg-[#FDFBF9] text-[#18181B] flex flex-col items-center justify-center px-6 py-12"
        id="holy-eucharist-error"
      >
        <div className="max-w-md w-full rounded-2xl border border-[#E6E0DA] bg-white p-7 text-center space-y-4 shadow-xs">
          <div className="inline-flex items-center justify-center w-11 h-11 rounded-full border border-[#B99A68]/50 bg-[#FAF6F0] text-[#5B0617]">
            <LiturgicalCrossMark className="w-5 h-5" />
          </div>
          <h1 className="font-serif text-xl font-semibold text-[#5B0617]">
            Unable to Load Liturgy
          </h1>
          <p className="text-xs sm:text-sm text-[#52525B] leading-relaxed">
            {errorMessage || 'We could not retrieve the published Holy Eucharist text right now.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => void reload()}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#5B0617] hover:bg-[#7A1F2B] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Try Again</span>
            </button>
            <button
              type="button"
              onClick={() => navigate(ROUTES.HOME)}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-[#E4E4E7] text-xs font-semibold text-[#18181B] hover:bg-[#FAF8F5] cursor-pointer"
            >
              Return to Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FDFBF9]">
      {!statusSnapshot.isAvailable && (
        <div
          role="status"
          id="holy-eucharist-expired-notice"
          className="bg-amber-100 border-b border-amber-300 px-4 py-2 text-center text-xs text-amber-950 font-semibold"
        >
          Notice: Access window has expired or been disabled, but your current reading session remains active.
        </div>
      )}
      <div className="flex-1">
        <HolyEucharistReaderView
          content={data.content}
          title={data.document.title}
          versionNumber={data.version.number}
          publishedAt={data.version.publishedAt}
          onBack={() => navigate(ROUTES.HOME)}
          backLabel="Home"
        />
      </div>
    </div>
  );
}
