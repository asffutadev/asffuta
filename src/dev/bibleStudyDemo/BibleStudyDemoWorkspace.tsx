/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  FlaskConical,
  Monitor,
  ShieldCheck,
  Smartphone,
  UserCheck,
} from 'lucide-react';
import { UserRole } from '../../types';
import { devStateStore, useDevState } from '../simulations/devState';
import {
  createInitialTriumphantBelieverWorkspace,
  DEMO_STORAGE_KEYS,
  DemoBibleStudyWorkspaceState,
} from './triumphantBelieverFixture';
import { DemoAdminWorkspace } from './DemoAdminWorkspace';
import { DemoMemberExperience, MemberDemoTab } from './DemoMemberExperience';

const DEMO_ROLES: Array<{ role: UserRole; label: string; scopeHint: string }> = [
  {
    role: 'Publicity Coordinator',
    label: 'Publicity Coordinator',
    scopeHint: 'Full review, edit, publish & banner rights',
  },
  {
    role: 'Bible Study Coordinator',
    label: 'Bible Study Coordinator',
    scopeHint: 'Read-only audit (backend office guard demo)',
  },
  {
    role: 'President / Executive',
    label: 'President / Executive',
    scopeHint: 'Executive read-only oversight',
  },
  {
    role: 'Member',
    label: 'Member',
    scopeHint: 'Published Member-facing experience only',
  },
];

function loadDemoWorkspaceState(): DemoBibleStudyWorkspaceState {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEYS.workspace);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.version === 1 && Array.isArray(parsed.lessons)) {
        return parsed as DemoBibleStudyWorkspaceState;
      }
    }
  } catch {
    // ignore corrupted local dev storage
  }
  return createInitialTriumphantBelieverWorkspace();
}

export const BibleStudyDemoWorkspace: React.FC = () => {
  const devState = useDevState();
  const [activeRole, setActiveRole] = useState<UserRole>(
    () => devState.simulatedRoleOverride || 'Publicity Coordinator'
  );
  const [experienceView, setExperienceView] = useState<'admin' | 'member'>(() =>
    (devState.simulatedRoleOverride || 'Publicity Coordinator') === 'Member' ? 'member' : 'admin'
  );
  const [memberTab, setMemberTab] = useState<MemberDemoTab>('home');
  const [memberLessonId, setMemberLessonId] = useState<string>('lesson-01');
  const [isMobilePreview, setIsMobilePreview] = useState<boolean>(false);
  const [workspaceState, setWorkspaceState] = useState<DemoBibleStudyWorkspaceState>(() =>
    loadDemoWorkspaceState()
  );

  // Sync when DevToolsDrawer changes simulatedRoleOverride
  useEffect(() => {
    if (devState.simulatedRoleOverride && devState.simulatedRoleOverride !== activeRole) {
      setActiveRole(devState.simulatedRoleOverride);
      if (devState.simulatedRoleOverride === 'Member') {
        setExperienceView('member');
      }
    }
  }, [devState.simulatedRoleOverride, activeRole]);

  const persistWorkspace = (
    updater: (prev: DemoBibleStudyWorkspaceState) => DemoBibleStudyWorkspaceState
  ) => {
    setWorkspaceState((prev) => {
      const next = updater(prev);
      try {
        localStorage.setItem(DEMO_STORAGE_KEYS.workspace, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
      return next;
    });
  };

  const handleResetDemo = () => {
    const fresh = createInitialTriumphantBelieverWorkspace();
    setWorkspaceState(fresh);
    try {
      localStorage.setItem(DEMO_STORAGE_KEYS.workspace, JSON.stringify(fresh));
      localStorage.removeItem(DEMO_STORAGE_KEYS.bookmarks);
      Object.keys(localStorage).forEach((k) => {
        if (k.startsWith(DEMO_STORAGE_KEYS.notesPrefix)) {
          localStorage.removeItem(k);
        }
      });
    } catch {
      // ignore
    }
  };

  const handleSwitchRole = (role: UserRole) => {
    setActiveRole(role);
    devStateStore.setSimulatedRole(role);
    if (role === 'Member') {
      setExperienceView('member');
    }
  };

  const handleJumpToMember = (target?: { tab: MemberDemoTab; lessonId?: string }) => {
    if (target) {
      setMemberTab(target.tab);
      if (target.lessonId) setMemberLessonId(target.lessonId);
    }
    setExperienceView('member');
  };

  return (
    <div
      className="min-h-screen bg-[#FDFBF9] text-[#18181B] font-sans pb-16"
      data-testid="bible-study-demo-shell"
    >
      {/* Strictly Dev-Only Header Bar */}
      <header className="sticky top-0 z-30 bg-white border-b border-[#E4E4E7]">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 sm:py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <Link
              to="/home"
              className="min-h-[38px] px-2.5 py-1.5 rounded-xl border border-[#E4E4E7] hover:border-[#5B0617] text-xs font-semibold text-[#18181B] inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#5B0617]" />
              <span>Exit</span>
            </Link>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 text-amber-950 text-[10px] font-bold uppercase tracking-wider">
                  <FlaskConical className="w-3 h-3" />
                  <span>Dev-Only Sandbox</span>
                </span>
                <span className="text-[11px] font-mono text-[#52525B] hidden sm:inline">
                  Storage: dev_bs_demo_* • Zero production writes
                </span>
              </div>
              <h1 className="font-serif text-sm sm:text-lg font-bold text-[#5B0617] truncate mt-0.5">
                ASF Bible Study — The Triumphant Believer
              </h1>
            </div>
          </div>

          {/* Role & Experience Switchers */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Experience Toggle */}
            <div className="flex border border-[#E4E4E7] rounded-xl overflow-hidden bg-[#FAF8F5] p-0.5">
              <button
                type="button"
                onClick={() => setExperienceView('admin')}
                data-testid="demo-switch-view-admin"
                className={`min-h-[36px] px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  experienceView === 'admin'
                    ? 'bg-[#5B0617] text-white'
                    : 'text-[#52525B] hover:text-[#18181B]'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Admin Review</span>
              </button>
              <button
                type="button"
                onClick={() => setExperienceView('member')}
                data-testid="demo-switch-view-member"
                className={`min-h-[36px] px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  experienceView === 'member'
                    ? 'bg-[#5B0617] text-white'
                    : 'text-[#52525B] hover:text-[#18181B]'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Member View</span>
              </button>
            </div>

            {/* Viewport Toggle for Member Experience */}
            {experienceView === 'member' && (
              <div className="flex border border-[#E4E4E7] rounded-xl overflow-hidden bg-[#FAF8F5] p-0.5">
                <button
                  type="button"
                  onClick={() => setIsMobilePreview(false)}
                  data-testid="demo-viewport-desktop"
                  aria-label="Desktop preview"
                  className={`min-h-[36px] px-2.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                    !isMobilePreview ? 'bg-white text-[#5B0617] shadow-2xs' : 'text-[#52525B]'
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Desktop</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsMobilePreview(true)}
                  data-testid="demo-viewport-mobile"
                  aria-label="Mobile 360px preview"
                  className={`min-h-[36px] px-2.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                    isMobilePreview ? 'bg-white text-[#5B0617] shadow-2xs' : 'text-[#52525B]'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">360px</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Simulated Role Bar */}
        <div className="border-t border-[#E4E4E7] bg-[#FAF8F5]">
          <div className="max-w-7xl mx-auto px-3 sm:px-6 py-1.5 sm:py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5 text-[#52525B]">
              <UserCheck className="w-3.5 h-3.5 text-[#5B0617] shrink-0" />
              <span className="font-semibold text-[#18181B]">Role:</span>
              <span className="hidden md:inline text-[11px]">
                {DEMO_ROLES.find((r) => r.role === activeRole)?.scopeHint || activeRole}
              </span>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto max-w-full pb-0.5 sm:pb-0 sm:flex-wrap">
              {DEMO_ROLES.map((item) => {
                const selected = activeRole === item.role;
                return (
                  <button
                    key={item.role}
                    type="button"
                    onClick={() => handleSwitchRole(item.role)}
                    data-testid={`demo-role-btn-${item.role
                      .replace(/[^a-zA-Z0-9]/g, '-')
                      .toLowerCase()}`}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                      selected
                        ? 'bg-[#5B0617] text-white'
                        : 'bg-white border border-[#E4E4E7] text-[#52525B] hover:border-[#5B0617] hover:text-[#18181B]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </header>

      {/* Main Demo Canvas */}
      <main
        className={
          experienceView === 'member' && isMobilePreview
            ? 'max-w-7xl mx-auto px-2 sm:px-6 pt-3'
            : 'max-w-7xl mx-auto px-2.5 sm:px-6 pt-4 sm:pt-5'
        }
      >
        {experienceView === 'admin' ? (
          <DemoAdminWorkspace
            state={workspaceState}
            activeRole={activeRole}
            onUpdateState={persistWorkspace}
            onResetDemo={handleResetDemo}
            onSwitchRole={handleSwitchRole}
            onJumpToMemberView={handleJumpToMember}
          />
        ) : (
          <DemoMemberExperience
            state={workspaceState}
            activeTab={memberTab}
            activeLessonId={memberLessonId}
            isMobilePreview={isMobilePreview}
            onChangeTab={(tab, lessonId) => {
              setMemberTab(tab);
              if (lessonId) setMemberLessonId(lessonId);
            }}
          />
        )}
      </main>
    </div>
  );
};

export default BibleStudyDemoWorkspace;
