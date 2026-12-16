/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback } from 'react';
import { publicMediaService, MEDIA_PLACEMENT_UPDATED_EVENT } from '../services/media/media.service';
import { MediaAsset } from '../types/media';

export function useMediaPlacement(key: string): { asset: MediaAsset | null; loading: boolean; refetch: () => void } {
  const [asset, setAsset] = useState<MediaAsset | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [reloadTick, setReloadTick] = useState(0);

  const refetch = useCallback(() => {
    setReloadTick((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);

    publicMediaService.getPlacement(key)
      .then((res) => {
        if (isMounted) {
          setAsset(res);
          setLoading(false);
        }
      })
      .catch(() => {
        if (isMounted) {
          setAsset(null);
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [key, reloadTick]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleUpdate = (event: Event) => {
      const customEvent = event as CustomEvent<{ key?: string }>;
      if (!customEvent.detail?.key || customEvent.detail.key === key) {
        refetch();
      }
    };
    window.addEventListener(MEDIA_PLACEMENT_UPDATED_EVENT, handleUpdate);
    return () => {
      window.removeEventListener(MEDIA_PLACEMENT_UPDATED_EVENT, handleUpdate);
    };
  }, [key, refetch]);

  return { asset, loading, refetch };
}

export function useMediaPlacements(keys: string[]): { placements: Record<string, MediaAsset | null>; loading: boolean } {
  const [placements, setPlacements] = useState<Record<string, MediaAsset | null>>({});
  const [loading, setLoading] = useState<boolean>(true);

  const keysString = keys.join(',');

  useEffect(() => {
    let isMounted = true;
    setLoading(true);

    if (keys.length === 0) {
      setPlacements({});
      setLoading(false);
      return;
    }

    publicMediaService.getPlacements(keys)
      .then((res) => {
        if (isMounted) {
          setPlacements(res);
          setLoading(false);
        }
      })
      .catch(() => {
        if (isMounted) {
          const fallbackMap: Record<string, MediaAsset | null> = {};
          keys.forEach((k) => { fallbackMap[k] = null; });
          setPlacements(fallbackMap);
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [keysString]);

  return { placements, loading };
}
