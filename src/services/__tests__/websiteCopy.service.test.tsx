/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { apiClient } from '../api/client';
import { APP_CONFIG } from '../../config/app.config';
import {
  websiteCopyService,
  normalizeWebsiteConfiguration,
  normalizeWebsiteDraftConfiguration,
  DEFAULT_WEBSITE_COPY,
  DEFAULT_WEBSITE_SECTIONS,
} from '../websiteCopy/websiteCopy.service';
import PublicHome from '../../screens/public/PublicHome';
import { AdminWebsiteContentEditor } from '../../screens/admin/AdminWebsiteContentEditor';

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useOutletContext: () => ({
      activeRole: 'Publicity Coordinator',
    }),
  };
});

describe('Website CMS Authoritative Integration & Fallback Audit Verification', () => {
  const originalUseMock = APP_CONFIG.features.useMockServices;

  beforeEach(() => {
    APP_CONFIG.features.useMockServices = false;
    localStorage.clear();
    vi.restoreAllMocks();
    window.scrollTo = vi.fn();
  });

  afterEach(() => {
    APP_CONFIG.features.useMockServices = originalUseMock;
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('1 & 2. Renders the exact CMS headline "Faith. Friends. FUTA." when returned by GET /api/content/website', async () => {
    const getSpy = vi.spyOn(apiClient, 'get').mockImplementation(async (url: string) => {
      if (url === '/api/content/website') {
        return {
          success: true,
          data: {
            id: '4e35ef1c-242b-4d91-9c7b-8a2927635a0f',
            version: 17,
            status: 'published',
            copy: {
              hero: {
                headline: 'Faith. Friends. FUTA.',
                supportingText: 'Custom CMS supporting text.',
                primaryCtaText: 'Come Along',
                secondaryCtaText: 'See This Week',
              },
            },
            sections: [
              {
                id: 'dc9aec61-59e5-4af5-a5a8-6d56cc54cfee',
                sectionKey: 'sec-hero',
                type: 'hero',
                title: 'Hero Welcome',
                isCore: true,
                order: 1,
                isVisible: true,
                configuration: {},
              },
            ],
          },
        } as any;
      }
      return { success: true, data: [] } as any;
    });
    const postSpy = vi.spyOn(apiClient, 'post');

    render(
      <MemoryRouter>
        <PublicHome />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Faith. Friends. FUTA.');
    });

    expect(screen.getByText('Custom CMS supporting text.')).toBeInTheDocument();
    expect(getSpy).toHaveBeenCalledWith('/api/content/website');
    expect(postSpy).not.toHaveBeenCalled();
  });

  it('3. Preserves non-empty CMS field values while falling back per-field to DEFAULT_WEBSITE_COPY for empty fields inside active slices', async () => {
    vi.spyOn(apiClient, 'get').mockImplementation(async (url: string) => {
      if (url === '/api/content/website') {
        return {
          success: true,
          data: {
            id: 'cms-uuid-empty-fields',
            version: 18,
            status: 'published',
            copy: {
              hero: {
                headline: 'Authoritative CMS Headline',
                supportingText: '',
                primaryCtaText: 'Join Us',
                secondaryCtaText: '',
              },
              about: {
                headline: 'Custom About Headline',
                description: '',
                worshipTitle: 'Custom Worship',
                worshipDesc: '',
                learnTitle: '',
                learnDesc: '',
                prayTitle: '',
                prayDesc: '',
                lifeTitle: '',
                lifeDesc: '',
              },
            },
            sections: [
              {
                id: 'uuid-hero-1',
                sectionKey: 'sec-hero',
                type: 'hero',
                title: '',
                isCore: true,
                order: 1,
                isVisible: true,
                configuration: {},
              },
              {
                id: 'uuid-about-2',
                sectionKey: 'sec-about',
                type: 'about',
                title: 'About Section',
                isCore: true,
                order: 2,
                isVisible: true,
                configuration: {},
              },
            ],
          },
        } as any;
      }
      return { success: true, data: [] } as any;
    });

    const config = await websiteCopyService.fetchPublishedConfig();

    // Non-empty admin fields must be preserved; empty fields in active slices fall back to defaults
    expect(config.copy.hero.headline).toBe('Authoritative CMS Headline');
    expect(config.copy.hero.primaryCtaText).toBe('Join Us');
    expect(config.copy.hero.supportingText).toBe(DEFAULT_WEBSITE_COPY.hero.supportingText);
    expect(config.copy.hero.secondaryCtaText).toBe(DEFAULT_WEBSITE_COPY.hero.secondaryCtaText);
    expect(config.copy.about.headline).toBe('Custom About Headline');
    expect(config.copy.about.worshipTitle).toBe('Custom Worship');
    expect(config.copy.about.description).toBe(DEFAULT_WEBSITE_COPY.about.description);
    expect(config.copy.about.worshipDesc).toBe(DEFAULT_WEBSITE_COPY.about.worshipDesc);
    expect(config.copy.about.learnTitle).toBe(DEFAULT_WEBSITE_COPY.about.learnTitle);
    // Sections absent from CMS sections list remain empty
    expect(config.copy.cta.heading).toBe('');
    expect(config.sections[0].title).toBe('');

    render(
      <MemoryRouter>
        <PublicHome />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Authoritative CMS Headline')).toBeInTheDocument();
    });

    expect(screen.getByText('Custom About Headline')).toBeInTheDocument();
    expect(screen.getByText('Custom Worship')).toBeInTheDocument();
    expect(screen.getByText(DEFAULT_WEBSITE_COPY.about.worshipDesc)).toBeInTheDocument();
    expect(screen.getByText(DEFAULT_WEBSITE_COPY.about.learnTitle)).toBeInTheDocument();
  });

  it('4. Does NOT pad a CMS response containing fewer sections with DEFAULT_WEBSITE_SECTIONS', async () => {
    // Matches the exact live CMS payload shape where only 1 section is returned
    const livePayload = {
      id: '4e35ef1c-242b-4d91-9c7b-8a2927635a0f',
      version: 16,
      status: 'published',
      copy: {
        hero: {
          headline: 'Vitest Headline 1790494917804',
          primaryCtaText: 'Go',
          supportingText: 'test',
          secondaryCtaText: 'See',
        },
      },
      sections: [
        {
          id: 'dc9aec61-59e5-4af5-a5a8-6d56cc54cfee',
          configId: '4e35ef1c-242b-4d91-9c7b-8a2927635a0f',
          sectionKey: 'sec-hero',
          type: 'hero',
          title: 'Hero Welcome',
          subtitle: null,
          description: null,
          imageUrl: null,
          items: [],
          configuration: {},
          isCore: true,
          order: 1,
          isVisible: true,
          updatedBy: '99355661-59d6-4ab0-97fa-9c5aa197ed98',
          createdAt: '2026-09-28T06:23:19.520Z',
          updatedAt: '2026-09-28T06:23:19.520Z',
        },
      ],
      updatedBy: null,
      publishedAt: '2026-09-28T06:23:12.611Z',
    };

    const normalized = normalizeWebsiteConfiguration(livePayload);
    expect(normalized.sections).toHaveLength(1);
    expect(normalized.sections[0].id).toBe('dc9aec61-59e5-4af5-a5a8-6d56cc54cfee');
    expect(normalized.sections[0].sectionKey).toBe('sec-hero');

    vi.spyOn(apiClient, 'get').mockImplementation(async (url: string) => {
      if (url === '/api/content/website') {
        return { success: true, data: livePayload } as any;
      }
      return { success: true, data: [] } as any;
    });

    render(
      <MemoryRouter>
        <PublicHome />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Vitest Headline 1790494917804')).toBeInTheDocument();
    });

    // None of the unreturned sections (About, Life, Visit, CTA) should be rendered
    expect(screen.queryByText(DEFAULT_WEBSITE_COPY.about.headline)).not.toBeInTheDocument();
    expect(screen.queryByText(DEFAULT_WEBSITE_COPY.life.heading)).not.toBeInTheDocument();
    expect(screen.queryByText(DEFAULT_WEBSITE_COPY.visit.headline)).not.toBeInTheDocument();
    expect(screen.queryByText(DEFAULT_WEBSITE_COPY.cta.heading)).not.toBeInTheDocument();
  });

  it('5. Exposes an explicit error state and does NOT display DEFAULT_WEBSITE_COPY when GET /api/content/website fails and no cache exists', async () => {
    vi.spyOn(apiClient, 'get').mockImplementation(async (url: string) => {
      if (url === '/api/content/website') {
        throw new Error('CMS network request failed');
      }
      return { success: true, data: [] } as any;
    });
    const postSpy = vi.spyOn(apiClient, 'post');

    render(
      <MemoryRouter>
        <PublicHome />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('website-cms-error')).toBeInTheDocument();
    });

    expect(screen.getByText('Unable to Load Website Content')).toBeInTheDocument();
    expect(screen.getByText('CMS network request failed')).toBeInTheDocument();

    // Must NOT render DEFAULT_WEBSITE_COPY headlines or sections
    expect(screen.queryByText(DEFAULT_WEBSITE_COPY.hero.headline)).not.toBeInTheDocument();
    expect(screen.queryByText(DEFAULT_WEBSITE_COPY.about.headline)).not.toBeInTheDocument();
    expect(screen.queryByText(DEFAULT_WEBSITE_COPY.cta.heading)).not.toBeInTheDocument();
    expect(postSpy).not.toHaveBeenCalled();
  });

  it('6. Uses previously cached published CMS configuration when GET /api/content/website fails', async () => {
    const cachedCmsConfig = {
      id: 'cached-cms-uuid-99',
      version: 12,
      status: 'published',
      copy: {
        ...DEFAULT_WEBSITE_COPY,
        hero: {
          headline: 'Cached Published CMS Headline',
          supportingText: 'Cached supporting copy from previous visit.',
          primaryCtaText: 'Cached CTA',
          secondaryCtaText: 'Cached Schedule',
        },
      },
      sections: [
        {
          id: 'uuid-cached-hero',
          sectionKey: 'sec-hero',
          type: 'hero',
          title: 'Hero Welcome',
          isCore: true,
          order: 1,
          isVisible: true,
          configuration: {},
        },
      ],
      lastUpdated: '2026-09-28T00:00:00.000Z',
      updatedBy: 'Publicity Coordinator',
    };

    localStorage.setItem('asf_website_config_published', JSON.stringify(cachedCmsConfig));

    vi.spyOn(apiClient, 'get').mockImplementation(async (url: string) => {
      if (url === '/api/content/website') {
        throw new Error('Temporary backend outage');
      }
      return { success: true, data: [] } as any;
    });

    render(
      <MemoryRouter>
        <PublicHome />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Cached Published CMS Headline')).toBeInTheDocument();
    });

    expect(screen.getByText('Cached supporting copy from previous visit.')).toBeInTheDocument();
    expect(screen.queryByTestId('website-cms-error')).not.toBeInTheDocument();
  });

  it('7. Preserves explicit admin "Reset Default Copy & Sections" action via POST /api/content/website/reset', async () => {
    vi.spyOn(apiClient, 'get').mockImplementation(async (url: string) => {
      if (url === '/api/content/website/draft' || url === '/api/content/website') {
        return {
          success: true,
          data: {
            id: 'cms-config-id',
            version: 5,
            status: url.endsWith('/draft') ? 'draft' : 'published',
            copy: DEFAULT_WEBSITE_COPY,
            sections: DEFAULT_WEBSITE_SECTIONS.map((s, i) => ({
              ...s,
              id: `uuid-core-${i + 1}`,
            })),
          },
        } as any;
      }
      return { success: true, data: [] } as any;
    });

    const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValue({
      success: true,
      data: {
        id: 'cms-config-id',
        version: 5,
        status: 'draft',
        copy: DEFAULT_WEBSITE_COPY,
        sections: DEFAULT_WEBSITE_SECTIONS.map((s, i) => ({
          ...s,
          id: `uuid-reset-${i + 1}`,
        })),
      },
    } as any);

    render(
      <MemoryRouter>
        <AdminWebsiteContentEditor />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTitle('Reset website to system defaults')).toBeInTheDocument();
    });

    // Click reset button to open confirmation modal
    fireEvent.click(screen.getByTitle('Reset website to system defaults'));

    const confirmResetBtn = await screen.findByText('Reset Default Copy & Sections');
    fireEvent.click(confirmResetBtn);

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith('/api/content/website/reset');
    });
  });

  it('8. Handles 401 NO_SESSION from GET /api/content/website/draft gracefully without console.error and retains published config', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    vi.spyOn(apiClient, 'get').mockImplementation(async (url: string) => {
      if (url === '/api/content/website/draft') {
        throw {
          statusCode: 401,
          code: 'NO_SESSION',
          message: 'Not authenticated',
          details: null,
        };
      }
      if (url === '/api/content/website') {
        return {
          success: true,
          data: {
            id: 'cms-published-29',
            version: 29,
            status: 'published',
            copy: DEFAULT_WEBSITE_COPY,
            sections: DEFAULT_WEBSITE_SECTIONS,
          },
        } as any;
      }
      return { success: true, data: [] } as any;
    });

    render(
      <MemoryRouter>
        <AdminWebsiteContentEditor />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/401 NO_SESSION/i);
    });

    expect(screen.getByRole('button', { name: 'Sign In' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Retry Loading' })).toBeInTheDocument();
    expect(screen.getByText('Live v29')).toBeInTheDocument();
    expect(consoleErrorSpy).not.toHaveBeenCalled();
  });

  it('9. Restores omitted section copy slices from DEFAULT_WEBSITE_COPY when those sections are active in CMS sections while preserving populated backend slices', async () => {
    vi.spyOn(apiClient, 'get').mockImplementation(async (url: string) => {
      if (url === '/api/content/website') {
        return {
          success: true,
          data: {
            id: '4e35ef1c-242b-4d91-9c7b-8a2927635a0f',
            version: 116,
            status: 'published',
            copy: {
              visit: {
                headline: 'Visit Us',
                introText: 'Come worship with us.',
                step1Title: 'Show Up',
                step1Desc: 'Come to a Sunday gathering.',
                step2Title: 'Meet People',
                step2Desc: 'Find a welcoming fellowship community.',
                step3Title: 'Find Your Place',
                step3Desc: 'Stay, grow, and serve.',
                subheading: 'You are welcome.',
                serviceTime: '8:00 AM',
                locationName: 'Federal University of Technology, Akure',
                serviceVenue: 'ASF Glory Tabernacle, FUTA Southgate',
                visitHeadline: 'Come Worship With Us',
                visitSubheading: 'You are welcome.',
                directionsCtaText: 'Get Directions',
                mainGatheringName: 'Sunday Worship Service',
              },
            },
            sections: DEFAULT_WEBSITE_SECTIONS,
          },
        } as any;
      }
      return { success: true, data: [] } as any;
    });

    render(
      <MemoryRouter>
        <PublicHome />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(DEFAULT_WEBSITE_COPY.hero.headline);
    });

    expect(screen.getByText(DEFAULT_WEBSITE_COPY.about.headline)).toBeInTheDocument();
    expect(screen.getByText(DEFAULT_WEBSITE_COPY.about.worshipTitle)).toBeInTheDocument();
    expect(screen.getByText(DEFAULT_WEBSITE_COPY.life.heading)).toBeInTheDocument();
    expect(screen.getByText(DEFAULT_WEBSITE_COPY.cta.heading)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Visit Us' })).toBeInTheDocument();
    expect(screen.getByText('ASF Glory Tabernacle, FUTA Southgate')).toBeInTheDocument();
  });

  it('10. Hydrates DEFAULT_WEBSITE_SECTIONS and DEFAULT_WEBSITE_COPY when backend returns an uninitialized CMS record (copy: {}, sections: [], publishedAt: null), but preserves an explicitly published empty config', async () => {
    const explicitlyPublishedEmpty = normalizeWebsiteConfiguration({
      id: 'published-empty-id',
      version: 2,
      status: 'published',
      copy: {},
      sections: [],
      publishedAt: '2026-11-30T10:00:00.000Z',
    });
    expect(explicitlyPublishedEmpty.sections).toHaveLength(0);

    vi.spyOn(apiClient, 'get').mockImplementation(async (url: string) => {
      if (url === '/api/content/website') {
        return {
          success: true,
          data: {
            id: '0b282d63-7cf5-40a9-a057-75924a5c652a',
            version: 1,
            status: 'published',
            copy: {},
            sections: [],
            publishedAt: null,
            themeId: 'classic-auditoria',
          },
        } as any;
      }
      return { success: true, data: [] } as any;
    });

    render(
      <MemoryRouter>
        <PublicHome />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(DEFAULT_WEBSITE_COPY.hero.headline);
    });

    expect(screen.getByText(DEFAULT_WEBSITE_COPY.about.headline)).toBeInTheDocument();
    expect(screen.getByText(DEFAULT_WEBSITE_COPY.life.heading)).toBeInTheDocument();
    expect(screen.getByText(DEFAULT_WEBSITE_COPY.visit.headline)).toBeInTheDocument();
    expect(screen.getByText(DEFAULT_WEBSITE_COPY.cta.heading)).toBeInTheDocument();
  });

  it('11. Safely handles partially populated CMS copy slices for About, Life, Visit, and CTA without blank headings or paragraphs', () => {
    const normalized = normalizeWebsiteConfiguration({
      id: 'partial-cms-v58',
      version: 58,
      status: 'published',
      publishedAt: '2026-12-01T00:00:00.000Z',
      copy: {
        about: {
          headline: 'Who We Are at ASF',
          description: '',
          worshipTitle: '',
          worshipDesc: 'Heartfelt campus praise.',
        },
        life: {
          heading: 'Students Following Christ',
          supportingCopy: '   ',
          lifeAtAsfHeading: '',
          lifeAtAsfSubheading: 'Real campus moments.',
        },
        visit: {
          headline: 'Plan Your First Sunday',
          step1Title: '',
          step1Desc: 'Arrive ten minutes early.',
          locationName: 'FUTA',
          serviceVenue: '',
        },
        cta: {
          heading: 'Join Us This Sunday',
          text: '',
          ctaButtonText: '',
        },
      },
      sections: DEFAULT_WEBSITE_SECTIONS,
    });

    expect(normalized.copy.about.headline).toBe('Who We Are at ASF');
    expect(normalized.copy.about.description).toBe(DEFAULT_WEBSITE_COPY.about.description);
    expect(normalized.copy.about.worshipTitle).toBe(DEFAULT_WEBSITE_COPY.about.worshipTitle);
    expect(normalized.copy.about.worshipDesc).toBe('Heartfelt campus praise.');

    expect(normalized.copy.life.heading).toBe('Students Following Christ');
    expect(normalized.copy.life.supportingCopy).toBe(DEFAULT_WEBSITE_COPY.life.supportingCopy);
    expect(normalized.copy.life.lifeAtAsfHeading).toBe(DEFAULT_WEBSITE_COPY.life.lifeAtAsfHeading);
    expect(normalized.copy.life.lifeAtAsfSubheading).toBe('Real campus moments.');

    expect(normalized.copy.visit.headline).toBe('Plan Your First Sunday');
    expect(normalized.copy.visit.step1Title).toBe(DEFAULT_WEBSITE_COPY.visit.step1Title);
    expect(normalized.copy.visit.step1Desc).toBe('Arrive ten minutes early.');
    expect(normalized.copy.visit.locationName).toBe('FUTA');
    expect(normalized.copy.visit.serviceVenue).toBe(DEFAULT_WEBSITE_COPY.visit.serviceVenue);

    expect(normalized.copy.cta.heading).toBe('Join Us This Sunday');
    expect(normalized.copy.cta.text).toBe(DEFAULT_WEBSITE_COPY.cta.text);
    expect(normalized.copy.cta.ctaButtonText).toBe(DEFAULT_WEBSITE_COPY.cta.ctaButtonText);
  });

  it('12. Preserves intentionally blank draft fields in admin normalization, draft fetch/save, and AdminWebsiteContentEditor without turning defaults into saved draft copy', async () => {
    const partialDraftPayload = {
      id: 'draft-partial-v58',
      version: 58,
      status: 'draft',
      copy: {
        hero: {
          headline: 'Draft Headline',
          supportingText: '',
          primaryCtaText: 'Come Along',
          secondaryCtaText: '',
        },
        about: {
          headline: 'Draft About Headline',
          description: '',
          worshipTitle: '',
          worshipDesc: '',
        },
      },
      sections: DEFAULT_WEBSITE_SECTIONS,
    };

    const publicView = normalizeWebsiteConfiguration(partialDraftPayload);
    const adminDraft = normalizeWebsiteDraftConfiguration(partialDraftPayload);

    // Public presentation receives safe fallbacks for active sections
    expect(publicView.copy.hero.supportingText).toBe(DEFAULT_WEBSITE_COPY.hero.supportingText);
    expect(publicView.copy.about.description).toBe(DEFAULT_WEBSITE_COPY.about.description);
    expect(publicView.copy.cta.heading).toBe(DEFAULT_WEBSITE_COPY.cta.heading);

    // Admin draft normalization preserves blank strings and does NOT inject public defaults
    expect(adminDraft.copy.hero.headline).toBe('Draft Headline');
    expect(adminDraft.copy.hero.supportingText).toBe('');
    expect(adminDraft.copy.hero.secondaryCtaText).toBe('');
    expect(adminDraft.copy.about.headline).toBe('Draft About Headline');
    expect(adminDraft.copy.about.description).toBe('');
    expect(adminDraft.copy.about.worshipTitle).toBe('');
    expect(adminDraft.copy.cta.heading).toBe('');

    vi.spyOn(apiClient, 'get').mockImplementation(async (url: string) => {
      if (url === '/api/content/website/draft' || url === '/api/content/website') {
        return {
          success: true,
          data: {
            ...partialDraftPayload,
            status: url.endsWith('/draft') ? 'draft' : 'published',
          },
        } as any;
      }
      return { success: true, data: [] } as any;
    });

    const postSpy = vi.spyOn(apiClient, 'post').mockImplementation(async (url: string, body: any) => {
      return {
        success: true,
        data: {
          ...partialDraftPayload,
          copy: body.copy,
          sections: body.sections,
        },
      } as any;
    });

    render(
      <MemoryRouter>
        <AdminWebsiteContentEditor />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Live v58')).toBeInTheDocument();
    });

    const cachedDraft = websiteCopyService.getCachedDraftConfig();
    expect(cachedDraft?.copy.hero.supportingText).toBe('');
    expect(cachedDraft?.copy.about.description).toBe('');
    expect(cachedDraft?.copy.cta.heading).toBe('');

    // Save draft without editing blank fields and ensure payload keeps them empty
    fireEvent.click(screen.getAllByRole('button', { name: /Save Draft/i })[0]);

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith(
        '/api/content/website/draft',
        expect.objectContaining({
          copy: expect.objectContaining({
            hero: expect.objectContaining({
              headline: 'Draft Headline',
              supportingText: '',
              secondaryCtaText: '',
            }),
            about: expect.objectContaining({
              headline: 'Draft About Headline',
              description: '',
              worshipTitle: '',
            }),
            cta: expect.objectContaining({
              heading: '',
            }),
          }),
        })
      );
    });
  });
});
