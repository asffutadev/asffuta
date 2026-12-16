/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import {
  createInitialTriumphantBelieverWorkspace,
  DEMO_STORAGE_KEYS,
  lookupDemoOfflineScripture,
} from '../triumphantBelieverFixture';
import { BibleStudyDemoWorkspace } from '../BibleStudyDemoWorkspace';

describe('Triumphant Believer Dev-Only Bible Study Demo', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('models the exact 26-page Triumphant Believer manual faithfully without inventing content', () => {
    const data = createInitialTriumphantBelieverWorkspace();

    expect(data.series.hasCoverPageInPdf).toBe(false);
    expect(data.series.hasTableOfContentsInPdf).toBe(false);
    expect(data.foreword.signatoryName).toBe('AMOS SAMUEL OLUWASEYI');
    expect(data.preface.signatoryName).toBe('Eniola Temiloluwa Jogbodo');
    expect(data.introductoryStudy.subsections).toHaveLength(3);
    expect(data.introductoryStudy.memoryVerseRef).toBe('1 John 5:4');

    // Exactly 11 regular weekly studies (plus separate Introductory Study)
    expect(data.lessons).toHaveLength(11);
    expect(data.lessons.every((l) => l.prayerPoints.length === 0)).toBe(true);

    // Only Lesson 11 has an explicit STUDY heading and no sub-theme in the PDF
    const explicitHeadings = data.lessons.filter((l) => l.hasExplicitStudyHeadingInPdf);
    expect(explicitHeadings).toHaveLength(1);
    expect(explicitHeadings[0].lessonNumber).toBe(11);
    expect(explicitHeadings[0].studyHeading).toBe('STUDY 11');
    expect(explicitHeadings[0].subTheme).toBeNull();
    expect(explicitHeadings[0].conclusionLabelPresentInPdf).toBe(false);

    // Source typo (2cor 2:140) is flagged unrecognised and returns null offline
    expect(lookupDemoOfflineScripture('2cor 2:140')).toBeNull();
    expect(lookupDemoOfflineScripture('2 Cor 2:14')?.reference).toBe('2 Corinthians 2:14');
  });

  it('enforces role boundaries: Member is locked out of Admin; Bible Study Coordinator sees read-only guard', () => {
    render(
      <MemoryRouter>
        <BibleStudyDemoWorkspace />
      </MemoryRouter>
    );

    // Default Publicity Coordinator can inspect and edit
    expect(screen.getByTestId('demo-admin-workspace')).toBeInTheDocument();
    expect(screen.queryByTestId('demo-admin-readonly-guard')).not.toBeInTheDocument();

    // Switch to Bible Study Coordinator -> sees read-only office policy notice
    fireEvent.click(screen.getByTestId('demo-role-btn-bible-study-coordinator'));
    expect(screen.getByTestId('demo-admin-readonly-guard')).toBeInTheDocument();

    // Switch to Member -> switches to Member view and hides Admin controls
    fireEvent.click(screen.getByTestId('demo-role-btn-member'));
    expect(screen.getByTestId('demo-member-experience')).toBeInTheDocument();
    expect(screen.queryByTestId('demo-admin-workspace')).not.toBeInTheDocument();

    // Even if Member clicks Admin Review toggle, access is denied cleanly
    fireEvent.click(screen.getByTestId('demo-switch-view-admin'));
    expect(screen.getByTestId('demo-admin-access-denied')).toBeInTheDocument();
  });

  it('syncs Admin edits and publication changes live into Member view using isolated dev_bs_demo_* storage', () => {
    render(
      <MemoryRouter>
        <BibleStudyDemoWorkspace />
      </MemoryRouter>
    );

    // Initially Lessons 1-8 published, 9-11 Draft
    fireEvent.click(screen.getByTestId('demo-switch-view-member'));
    expect(screen.getByTestId('demo-member-lesson-card-1')).toBeInTheDocument();
    expect(screen.queryByTestId('demo-member-lesson-card-11')).not.toBeInTheDocument();

    // Switch back to Admin, edit Lesson 11 topic and publish it
    fireEvent.click(screen.getByTestId('demo-switch-view-admin'));
    fireEvent.click(screen.getByTestId('demo-admin-tab-lessons'));
    fireEvent.click(screen.getByTestId('demo-admin-lesson-select-11'));
    fireEvent.click(screen.getByTestId('demo-toggle-lesson-publish-btn'));

    // Return to Member view: Lesson 11 is now visible
    fireEvent.click(screen.getByTestId('demo-switch-view-member'));
    expect(screen.getByTestId('demo-member-lesson-card-11')).toBeInTheDocument();

    // Verify zero asf_* production keys were written by the demo
    const storageKeys = Object.keys(localStorage);
    expect(storageKeys.some((k) => k.startsWith('asf_'))).toBe(false);
    expect(storageKeys).toContain(DEMO_STORAGE_KEYS.workspace);
  });

  it('keeps Foreword, Preface, and Introductory Study distinct in Member Series Introduction and opens offline Bible modal', () => {
    render(
      <MemoryRouter>
        <BibleStudyDemoWorkspace />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByTestId('demo-switch-view-member'));
    fireEvent.click(screen.getByTestId('demo-open-series-intro-btn'));

    expect(screen.getByTestId('demo-member-intro-view')).toBeInTheDocument();
    expect(screen.getByText('AMOS SAMUEL OLUWASEYI')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('demo-intro-tab-preface'));
    expect(screen.getByText('Eniola Temiloluwa Jogbodo')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('demo-intro-tab-introductoryStudy'));
    expect(
      screen.getByText(/1\. Sit – Our Position of Rest in Christ/i)
    ).toBeInTheDocument();

    // Tap anchor scripture button to open offline modal
    fireEvent.click(screen.getByRole('button', { name: 'Colossians 2:6–15' }));
    expect(screen.getByTestId('demo-bible-modal')).toBeInTheDocument();
    expect(screen.getByText(/As ye have therefore received Christ Jesus the Lord/i)).toBeInTheDocument();
  });

  it('omits outline count and PDF reader controls, renders hero banner artwork, and opens inline Lesson 2 scriptures', () => {
    render(
      <MemoryRouter>
        <BibleStudyDemoWorkspace />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByTestId('demo-switch-view-member'));

    // Weekly Study Outlines heading without published count
    expect(screen.getByText('Weekly Study Outlines')).toBeInTheDocument();
    expect(screen.queryByText(/Published\)/i)).not.toBeInTheDocument();

    // Hero banner renders generated image artwork
    const heroBanner = screen.getByTestId('demo-member-hero-banner');
    const heroImg = heroBanner.querySelector('img');
    expect(heroImg).toBeTruthy();

    // Open Lesson 2 ("Salvation: Access Through Christ")
    fireEvent.click(screen.getByTestId('demo-member-lesson-card-2'));
    const reader = screen.getByTestId('demo-member-lesson-reader');
    expect(reader).toBeInTheDocument();

    // PDF tab / iframe must not appear in member reader
    expect(screen.queryByRole('button', { name: /PDF Page/i })).not.toBeInTheDocument();
    expect(reader.querySelector('iframe')).toBeNull();

    // Inline citations in Lesson 2 Introduction open offline Bible modal with real verses
    for (const refLabel of ['John 3:16', 'Ephesians 2:16–18', 'Hebrews 4:16', 'Matthew 27:5']) {
      const btn = screen.getByRole('button', { name: refLabel });
      fireEvent.click(btn);
      const modal = screen.getByTestId('demo-bible-modal');
      expect(modal).toBeInTheDocument();
      expect(modal.textContent).not.toMatch(/does not contain/i);
      fireEvent.click(screen.getByLabelText('Close scripture modal'));
    }
  });
});
