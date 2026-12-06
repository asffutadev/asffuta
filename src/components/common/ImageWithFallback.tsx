/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useId, useMemo, useRef } from 'react';
import { MEDIA_CONFIG, MediaPreset } from '../../config/media.config';
import { imageCacheService } from '../../services/image/imageCache.service';
import { ImageOff } from 'lucide-react';

interface ImageWithFallbackProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src?: string;
  fallbackType?: 'eventHero' | 'bibleStudy' | 'worship' | 'userAvatar' | 'announcementBanner' | 'logoSeal';
  preset?: MediaPreset;
  aspectRatio?: string;
  objectFit?: 'cover' | 'contain' | 'fill' | 'none';
  imgClassName?: string;
  alt: string;
}

export const ImageWithFallback: React.FC<ImageWithFallbackProps> = ({
  src,
  fallbackType = 'eventHero',
  preset = 'standard',
  aspectRatio = 'aspect-auto',
  objectFit = 'cover',
  imgClassName = '',
  alt,
  className = '',
  loading: loadingAttr,
  ...props
}) => {
  const targetSrc = useMemo(() => {
    return src && src.trim() !== ''
      ? MEDIA_CONFIG.getMediaUrl(
          src,
          fallbackType as 'eventHero' | 'bibleStudy' | 'worship' | 'userAvatar' | 'announcementBanner',
          preset
        )
      : MEDIA_CONFIG.placeholders[fallbackType] || MEDIA_CONFIG.placeholders.eventHero;
  }, [src, fallbackType, preset]);

  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [displaySrc, setDisplaySrc] = useState<string>('');
  const [hasTriedFallback, setHasTriedFallback] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const containerId = useId();

  useEffect(() => {
    let isMounted = true;
    setError(false);
    setHasTriedFallback(false);

    const memoryCached =
      typeof imageCacheService.getMemoryCachedImage === 'function'
        ? imageCacheService.getMemoryCachedImage(targetSrc)
        : null;
    if (memoryCached) {
      setDisplaySrc(memoryCached);
      setLoading(false);
      return;
    }

    setLoading(true);
    // Online non-lazy images render progressively right away; lazy or offline images check local cache first
    if (imageCacheService.isOnline() && loadingAttr !== 'lazy') {
      setDisplaySrc(targetSrc);
    } else {
      setDisplaySrc('');
    }

    async function resolveLocalCacheFirst() {
      const cached = await imageCacheService.getCachedImage(targetSrc);
      if (!isMounted) return;

      if (cached) {
        setDisplaySrc(cached);
        setLoading(false);
        return;
      }

      // Not cached locally: let native <img> load (respecting loading="lazy" if set)
      setDisplaySrc(targetSrc);
      if (!imageCacheService.isOnline()) {
        setLoading(false);
      }
    }

    resolveLocalCacheFirst();

    const unsubscribe = imageCacheService.onConnectivityChange((online) => {
      if (online && targetSrc && isMounted) {
        setError(false);
        setDisplaySrc((prev) => prev || targetSrc);
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [targetSrc, loadingAttr]);

  useEffect(() => {
    if (imgRef.current?.complete && imgRef.current.naturalWidth > 0) {
      setLoading(false);
    }
  }, [displaySrc]);

  const handleLoadComplete = () => {
    setLoading(false);
    if (
      imageCacheService.isOnline() &&
      displaySrc &&
      (displaySrc.startsWith('http://') || displaySrc.startsWith('https://'))
    ) {
      void imageCacheService.cacheImage(displaySrc);
    }
  };

  const handleError = () => {
    if (!hasTriedFallback) {
      setHasTriedFallback(true);
      const fallbackUrl = MEDIA_CONFIG.placeholders[fallbackType] || MEDIA_CONFIG.placeholders.eventHero;
      if (displaySrc !== fallbackUrl) {
        setDisplaySrc(fallbackUrl);
        setLoading(true);
        return;
      }
    }
    setError(true);
    setLoading(false);
  };

  const objectFitClass = {
    cover: 'object-cover',
    contain: 'object-contain',
    fill: 'object-fill',
    none: 'object-none'
  }[objectFit];

  const resolvedImgSizing = imgClassName || 'w-full h-full';

  return (
    <div className={`relative overflow-hidden ${aspectRatio} ${className}`} id={`img-container-${containerId}`}>
      {/* Shimmer skeleton loader */}
      {loading && (
        <div className="absolute inset-0 bg-[#E4E4E7] animate-pulse flex items-center justify-center text-[var(--color-text-light)]">
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-[shimmer_1.5s_infinite]" />
        </div>
      )}

      {/* Error state layout preservation */}
      {error ? (
        <div className="absolute inset-0 bg-[#FAF8F5] border border-[var(--color-border)] flex flex-col items-center justify-center p-3 text-center">
          <ImageOff className="w-5 h-5 mb-1.5 text-[var(--color-text-light)] opacity-75" />
          <span className="text-[10px] font-medium text-[var(--color-text-secondary)] line-clamp-1 px-2" title={alt}>
            {alt || 'Asset unavailable'}
          </span>
        </div>
      ) : (
        displaySrc && (
          <img
            ref={imgRef}
            src={displaySrc}
            alt={alt}
            loading={loadingAttr}
            onLoad={handleLoadComplete}
            onError={handleError}
            referrerPolicy="no-referrer"
            className={`${resolvedImgSizing} transition-all duration-300 ${objectFitClass} ${
              loading ? 'opacity-0 scale-95' : 'opacity-100 scale-100'
            }`}
            {...props}
          />
        )
      )}
    </div>
  );
};
