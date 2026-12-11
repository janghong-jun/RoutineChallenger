'use client';

import { useState, useSyncExternalStore } from 'react';
import { Capacitor } from '@capacitor/core';
import { Icon } from '@routine-challenger/ui';
import styles from './AndroidApkBanner.module.scss';

const APK_DOWNLOAD_URL =
  'https://github.com/janghong-jun/RoutineChallenger/releases/latest/download/app-release.apk';

const subscribe = () => () => {};
const getIsAndroidMobile = () => {
  if (typeof navigator === 'undefined') return false;

  const userAgent = navigator.userAgent;
  return /Android/i.test(userAgent) && /Mobile/i.test(userAgent) && !Capacitor.isNativePlatform();
};

export function AndroidApkBanner() {
  const isAndroidMobile = useSyncExternalStore(subscribe, getIsAndroidMobile, () => false);
  const [isDismissed, setIsDismissed] = useState(false);

  if (!isAndroidMobile || isDismissed) return null;

  return (
    <aside className={styles.banner} aria-label="Android 앱 다운로드 안내">
      <div className={styles.message}>
        <strong className={styles.title}>Android 앱으로 더 편하게</strong>
        <span className={styles.description}>공식 APK를 다운로드해 설치할 수 있어요.</span>
      </div>
      <a className={styles.downloadButton} href={APK_DOWNLOAD_URL}>
        앱 다운로드
      </a>
      <button
        className={styles.dismissButton}
        type="button"
        onClick={() => setIsDismissed(true)}
        aria-label="앱 다운로드 안내 닫기"
      >
        <Icon name="x" size={18} />
      </button>
    </aside>
  );
}
