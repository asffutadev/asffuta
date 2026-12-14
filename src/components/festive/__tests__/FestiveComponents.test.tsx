/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render } from '@testing-library/react';
import {
  FestiveBellsAndSprig,
  FestiveChristmasTree,
  FestiveCornerGarland,
  FestiveDivider,
  FestiveGiftCluster,
  FestiveHangingOrnaments,
  FestiveSnowfall,
  FestiveStarMotif,
  FestiveStringLights,
  FestiveWreath,
} from '../index';
import { FESTIVE_CONFIG } from '../../../config/festive.config';

let mockReduceMotion = false;

vi.mock('motion/react', async () => {
  const actual = await vi.importActual<typeof import('motion/react')>('motion/react');
  return {
    ...actual,
    useReducedMotion: () => mockReduceMotion,
  };
});

describe('ASF FUTA Festive Components', () => {
  beforeEach(() => {
    mockReduceMotion = false;
    (FESTIVE_CONFIG as { enabled: boolean }).enabled = true;
  });

  it('renders all festive components as decorative, pointer-events-none, aria-hidden SVGs without external URLs', () => {
    const { container } = render(
      <div>
        <FestiveStringLights variant="dark" density="full" />
        <FestiveStringLights variant="light" density="compact" />
        <FestiveChristmasTree variant="scene" tone="dark" />
        <FestiveChristmasTree variant="compact" tone="light" />
        <FestiveHangingOrnaments position="top-left" variant="dark" />
        <FestiveHangingOrnaments position="top-right" variant="light" />
        <FestiveWreath tone="dark" />
        <FestiveGiftCluster tone="dark" />
        <FestiveBellsAndSprig variant="twin-bells" tone="dark" />
        <FestiveBellsAndSprig variant="candy-cane" tone="light" />
        <FestiveCornerGarland variant="dark" position="top-right" />
        <FestiveDivider variant="dark" />
        <FestiveStarMotif twinkle />
        <FestiveSnowfall intensity="subtle" />
      </div>
    );

    const festiveNodes = Array.from(container.querySelectorAll('[data-festive-component]'));
    expect(festiveNodes.length).toBeGreaterThanOrEqual(14);

    festiveNodes.forEach((node) => {
      expect(node).toHaveAttribute('aria-hidden', 'true');
      if (node.tagName.toLowerCase() !== 'svg') {
        expect(node.className).toContain('pointer-events-none');
      }
    });

    // Ensure no external image URLs or emojis are present
    expect(container.innerHTML).not.toMatch(/https?:\/\//i);
    expect(container.querySelectorAll('svg').length).toBeGreaterThanOrEqual(13);

    // String lights must preserve 1:1 uniform aspect ratio (never "none")
    const lightSvgs = Array.from(
      container.querySelectorAll('[data-festive-component="string-lights"] svg')
    );
    expect(lightSvgs.length).toBe(2);
    lightSvgs.forEach((svg) => {
      expect(svg.getAttribute('preserveAspectRatio')).toBe('xMidYMin meet');
    });
  });

  it('suppresses FestiveSnowfall motes when prefers-reduced-motion is active', () => {
    mockReduceMotion = true;
    const { container } = render(<FestiveSnowfall intensity="subtle" />);
    expect(container.querySelector('[data-festive-component="snowfall"]')).toBeNull();
  });

  it('cleanly disables all festive components when FESTIVE_CONFIG.enabled is false', () => {
    (FESTIVE_CONFIG as { enabled: boolean }).enabled = false;
    const { container } = render(
      <div>
        <FestiveStringLights />
        <FestiveChristmasTree />
        <FestiveHangingOrnaments />
        <FestiveWreath />
        <FestiveGiftCluster />
        <FestiveBellsAndSprig />
        <FestiveCornerGarland />
        <FestiveDivider />
        <FestiveStarMotif />
        <FestiveSnowfall />
      </div>
    );

    expect(container.querySelectorAll('[data-festive-component]')).toHaveLength(0);
  });
});
