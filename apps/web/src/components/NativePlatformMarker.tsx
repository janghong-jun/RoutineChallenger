'use client';

import { Capacitor } from '@capacitor/core';
import { useEffect } from 'react';

/** Capacitor WebView에서 safe-area CSS 변수가 0일 때 스타일 폴백용. */
export function NativePlatformMarker() {
  useEffect(() => {
    if (Capacitor.isNativePlatform()) {
      document.documentElement.dataset.nativeApp = 'true';
    }
  }, []);

  return null;
}
