'use client';

import { useEffect } from 'react';
import { installNativeBackBridge } from '@/lib/nativeBack';

/** APK `MainActivity`가 `window.__rcNativeBack`으로 오버레이 닫기를 호출할 수 있게 한다. */
export function NativeBackBridge() {
  useEffect(() => {
    installNativeBackBridge();
  }, []);

  return null;
}
