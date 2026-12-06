/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ControlledSection } from '../ControlledSection';
import { DynamicWebsiteSection } from '../../../../types/websiteCopy';

function makeQuoteSection(overrides?: Partial<DynamicWebsiteSection['configuration']>): DynamicWebsiteSection {
  return {
    id: 'quote-section-7',
    sectionKey: 'quote-section-7',
    isCore: false,
    type: 'quote',
    title: 'Walk in the Light',
    subtitle: '1 John 1:7',
    description: 'Walk together in fellowship and truth across FUTA campus.',
    order: 7,
    status: 'published',
    isVisible: true,
    createdAt: '2026-10-01T00:00:00.000Z',
    updatedAt: '2026-10-01T00:00:00.000Z',
    configuration: {
      background: 'brand',
      showCta: true,
      ctaText: 'Join Fellowship',
      ctaLink: '/portal',
      ...overrides,
    },
  };
}

describe('ControlledSection quote variant CTA handling', () => {
  it('renders CTA link via React Router when showCta is true and ctaLink is an internal route', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route
            path="/"
            element={
              <ControlledSection
                section={makeQuoteSection({ showCta: true, ctaLink: '/portal', ctaText: 'Join Fellowship' })}
              />
            }
          />
          <Route path="/portal" element={<div>Portal Destination</div>} />
        </Routes>
      </MemoryRouter>
    );

    const link = screen.getByRole('link', { name: 'Join Fellowship' });
    expect(link).toHaveAttribute('href', '/portal');
    expect(link).not.toHaveAttribute('target');
    expect(screen.getByText(/Walk together in fellowship/)).toBeInTheDocument();
    expect(screen.getByText('1 John 1:7')).toBeInTheDocument();

    fireEvent.click(link);
    expect(screen.getByText('Portal Destination')).toBeInTheDocument();
  });

  it('omits CTA link when showCta is false', () => {
    render(<ControlledSection section={makeQuoteSection({ showCta: false })} />);

    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.getByText(/Walk together in fellowship/)).toBeInTheDocument();
  });
});
