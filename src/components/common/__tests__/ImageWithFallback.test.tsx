/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ImageWithFallback } from '../ImageWithFallback';
import { imageCacheService } from '../../../services/image/imageCache.service';
import { MEDIA_CONFIG } from '../../../config/media.config';

describe('ImageWithFallback', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(imageCacheService, 'isOnline').mockReturnValue(true);
    vi.spyOn(imageCacheService, 'getMemoryCachedImage').mockReturnValue(null);
    vi.spyOn(imageCacheService, 'getCachedImage').mockResolvedValue(null);
    vi.spyOn(imageCacheService, 'cacheImage').mockResolvedValue('blob:cached');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('does NOT trigger eager imageCacheService.cacheImage fetch on mount when loading="lazy", and caches only after img load', async () => {
    const cacheSpy = vi.spyOn(imageCacheService, 'cacheImage');

    render(
      <ImageWithFallback
        src="https://res.cloudinary.com/chnickbm/image/upload/v1789580000/asf/media/DSC_0327.jpg"
        fallbackType="worship"
        loading="lazy"
        alt="Lazy documentary plate"
      />
    );

    const img = await screen.findByAltText('Lazy documentary plate');
    expect(img).toHaveAttribute('loading', 'lazy');
    expect(cacheSpy).not.toHaveBeenCalled();

    fireEvent.load(img);
    expect(cacheSpy).toHaveBeenCalledTimes(1);
  });

  it('renders non-lazy images progressively without waiting for cacheImage fetch, and caches on load', async () => {
    const cacheSpy = vi.spyOn(imageCacheService, 'cacheImage');

    render(
      <ImageWithFallback
        src="https://res.cloudinary.com/chnickbm/image/upload/v1789580000/asf/media/DSC_0470.jpg"
        fallbackType="worship"
        objectFit="contain"
        imgClassName="max-w-full max-h-full w-auto h-auto"
        alt="Lightbox plate"
      />
    );

    const img = screen.getByAltText('Lightbox plate');
    expect(img).toHaveAttribute(
      'src',
      expect.stringContaining('DSC_0470.jpg')
    );
    expect(img).toHaveClass('object-contain');
    expect(img).toHaveClass('max-w-full');
    expect(img).toHaveClass('max-h-full');
    expect(cacheSpy).not.toHaveBeenCalled();

    fireEvent.load(img);
    await waitFor(() => {
      expect(cacheSpy).toHaveBeenCalledTimes(1);
    });
  });

  it('uses offline cached blob URL when offline and falls back to placeholder on remote load error', async () => {
    vi.spyOn(imageCacheService, 'isOnline').mockReturnValue(false);
    vi.spyOn(imageCacheService, 'getCachedImage').mockResolvedValue('blob:offline-plate');

    render(
      <ImageWithFallback
        src="https://res.cloudinary.com/chnickbm/image/upload/v1789580000/asf/media/DSC_0010.jpg"
        fallbackType="worship"
        alt="Offline plate"
      />
    );

    await waitFor(() => {
      expect(screen.getByAltText('Offline plate')).toHaveAttribute('src', 'blob:offline-plate');
    });

    vi.spyOn(imageCacheService, 'isOnline').mockReturnValue(true);
    vi.spyOn(imageCacheService, 'getCachedImage').mockResolvedValue(null);

    render(
      <ImageWithFallback
        src="https://res.cloudinary.com/chnickbm/image/upload/v1789580000/asf/media/broken.jpg"
        fallbackType="worship"
        alt="Broken remote plate"
      />
    );

    const brokenImg = screen.getByAltText('Broken remote plate');
    fireEvent.error(brokenImg);
    await waitFor(() => {
      expect(brokenImg).toHaveAttribute('src', MEDIA_CONFIG.placeholders.worship);
    });
  });
});
