import Constants from 'expo-constants';

/**
 * 하이브리드 1단계: RN 쉘 + WebView에 웹 앱(GitHub Pages 또는 로컬 dev)을 띄움.
 *
 * - 배포 URL: EXPO_PUBLIC_WEB_APP_URL=https://your-user.github.io/routine-challenger/
 * - 에뮬레이터 + 로컬 Next: http://10.0.2.2:3000
 * - 실기기 + 로컬 Next: http://PC_LAN_IP:3000 (같은 Wi‑Fi)
 */
export function getWebAppUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_WEB_APP_URL?.trim();
  if (fromEnv) return fromEnv.replace(/\/$/, '');

  const extra = Constants.expoConfig?.extra as { webAppUrl?: string } | undefined;
  const fromExtra = extra?.webAppUrl?.trim();
  if (fromExtra) return fromExtra.replace(/\/$/, '');

  return '';
}

export function isHybridWebMode(): boolean {
  return getWebAppUrl().length > 0;
}
