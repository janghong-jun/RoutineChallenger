'use client';

import { useEffect } from 'react';
import {
  sanitizeReactFrameworkMarkers,
  startFrameworkMarkerObserver,
} from '@/lib/reactFrameworkMarkers';

/** 하이드레이션 후에도 다시 생기는 Next/React 마커를 스크린리더에서 제거한다. */
export function ReactFrameworkMarkerCleanup() {
  useEffect(() => {
    sanitizeReactFrameworkMarkers();
    return startFrameworkMarkerObserver();
  }, []);

  return null;
}
